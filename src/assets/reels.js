'use strict';
/* The Shorts page: one Short fills the screen, a swipe up brings the next one. There is no end and no limit. */

/* Topics at the top. A Short belongs to one when its own title says so; the words after its # signs do not count.
   [name, what is searched in each channel, how its titles look] */
const REEL_TOPICS = [
  ['Dua', 'dua', /\bdu'?a+(s|on|en|ein|yein)?\b|supplicat|\bask(ing)? allah|دعا|दुआ/i],
  ['Namaz', 'namaz', /nama+z|\bsala+h?\b|\bsalat\b|\bprayers?\b|\bpray(s|ed|ing)?\b|sajda|sujood|tahaj+ud|\bfajr|نماز|سجدہ|नमाज/i],
  ['Quran', 'quran', /qur'?a+n|\bsurah?\b|\bayah?t?s?\b|قرآن|سورۃ|क़ुरआन|कुरआन|क़ुरान|कुरान/i],
  ['Islam', 'islam', /\bislam|\bmuslims?\b|\bdeen\b|\bima+n\b|\bfaith\b|اسلام|مسلمان|ایمان|इस्लाम/i],
  ['Seerah', 'seerat prophet muhammad', /^(?!.*(gustakh|ghadd|firq|sect|barelvi|deoband|waris|sacred|danc|jinn|fazelat|milad|birthday|faraq)).*(seera[ht]|\bprophet(?!s|'?s? (musa|moses|ibra|yus|yun|nuh|noah|adam|isa|jesus|ayy?ub|sul[ae]?y|dawo?o?d|lu?t|idris|zaka|yahya|ismail|ya'?qub))|ras(oo|u)l(?!s)|\bnabi(?! (musa|ibra|yus|yun|nuh|adam|isa|ayy?ub|sul|dawo?o?d))|ghazwa|\bbadr\b|\buhud\b|hijrah|\bmi'?raj|khadija|ﷺ|صلى الله عليه|رسول|نبی کریم|حضور|سیرت|غزوہ|सीरत|नबी|रसूल|हुज़?ूर)/is],
  ['Allah', 'allah tawakkul', /\ballah|tawak+ul|taw?heed|tauheed|اللہ|توحید|توکل|अल्लाह/i],
  ['Sabr', 'sabr patience', /\bsabr|patien|hardship|\btrials?\b|\btest(s|ed)?\b|\bpain\b|\bsad\b|sadness|grief|worr(y|ie)|depress|anxi|overthink|\bhope\b|صبر|غم|सब्र/i],
  ['Tawbah', 'tawbah istighfar', /tawba|tauba|\btoba\b|repent|isti?ghfa+r|forgiv|\bsins?\b|\bgunah|توبہ|استغفار|گناہ|तौबा/i],
  ['Akhirah', 'death akhirah', /\bdeath|\bdie(d|s)?\b|\bdying|\bgrave|\bqab[ae]?r\b|jan+ah?t?\b|paradise|\bhell\b|jahan+am|akhira|hereafter|qiya+ma|judge?ment|\bmaut\b|موت|قیامت|جنت|جہنم|قبر|आखिरत|मौत/i],
  ['Akhlaq', 'akhlaq character', /akhlaq|character|\btongue|ghe?ebat|backbit|slander|\bang(er|ry)\b|arrogan|\bpride\b|hasad|\benvy|\bkind(ness)?\b|manners|respect|humble|humility|honest|اخلاق|غیبت|حسد|غصہ|अखलाक/i],
  ['Family', 'parents marriage', /parents?\b|\bmother|\bfather|husband|\bwife|\bmarr[iy]|nikk?ah|child|daughter|famil(y|ies)|spouse|walida?in|والدین|نکاح|ماں|اولاد|निकाह/i],
  ['Ramadan', 'ramadan', /rama[dz]h?a+n|\bfast(s|ing)\b|\biftar|\bsuhoor|\bsehri|\broza|laylat|\beid\b|رمضان|روزہ|عید|रमज़ान|रोज़ा/i],
];
const reels = { list: [], at: -1, topic: '', from: '', busy: false, run: 0, paused: false, shown: new Set() };
const reelBox = () => $('#shorts .rl');
function openReels(again) {
  const F = $('#shorts');
  if (!F.children.length || again) {
    Object.assign(reels, { list: [], at: -1, busy: false, paused: false, run: reels.run + 1 }); if (again !== 'keep') reels.shown.clear();
    const box = el('div', 'rl'), chips = el('div', 'rc2', ...['', ...REEL_TOPICS.map(t => t[0]).filter(t => !S.reelOff.includes(t))].map(t => { const b = el('button', 'chip' + (t === reels.topic ? ' on' : ''), t || 'All'); b.onclick = () => { if (t === reels.topic) return; reels.topic = t; const x = chips.scrollLeft; openReels(true); $('#shorts .rc2').scrollLeft = x; }; return b; }));
    F.replaceChildren(box, el('div', 'rt', chips, btn('user', 'Choose a channel', reelChannels, reels.from ? 'on' : ''), btn('gear', 'Settings of Shorts', () => sectionOf('Videos'))));
    box.addEventListener('scroll', () => { const i = Math.round(box.scrollTop / box.clientHeight); if (i !== reels.at && Math.abs(box.scrollTop - i * box.clientHeight) < box.clientHeight * .25) reelTo(i); }, { passive: true });
    reelMore();
  } else if (reels.at >= 0) { reelBox().scrollTop = reels.at * reelBox().clientHeight; reels.paused = false; reelTo(reels.at); }
}
function leaveReels() { for (const r of reels.list) r.drop(); }

/* The Shorts of one topic. Each channel is searched on YouTube, a few at a time, and only Shorts with a fitting title stay. */
const topicKept = load('shortsBy', {});
async function searchShorts(c, [name, words, fits]) {
  const key = c.id + name, k = topicKept[key], old = (shortsKept[c.id] || { l: [] }).l; let l = k && k.l;
  if (!k || Date.now() - k.t > 48 * 36e5) try {
    const t = await getText(`/ys/channel/${c.id}/search?query=${encodeURIComponent(words + ' shorts')}`), m = /ytInitialData = (\{.*?\});<\/script>/s.exec(t); l = [];
    const walk = o => { if (!o || typeof o !== 'object') return; const v = o.videoRenderer; if (v) { if (/"url":"\/shorts\//.test(JSON.stringify(v.navigationEndpoint || ''))) l.push({ v: v.videoId, title: v.title.runs.map(r => r.text).join('') }); return; } for (const x in o) walk(o[x]); };
    walk(JSON.parse(m[1])); l = l.filter(x => /^[\w-]{11}$/.test(x.v) && !NOT_FOR_ALL.test(x.title) && fits.test(plainTitle(x.title)));
    for (const x in topicKept) if (Date.now() - topicKept[x].t > 48 * 36e5) delete topicKept[x]; topicKept[key] = { t: Date.now(), l }; store('shortsBy', topicKept);
  } catch (e) { if (!l) { if (!old.length) throw e; l = []; } }
  const more = old.filter(x => fits.test(plainTitle(x.title)) && !l.some(y => y.v === x.v)); return [...l, ...more].map(x => ({ ...x, who: c.n }));
}
/* For the feed: a Short about the life of the Prophet, from the channels that are on. */
async function seerahShort() {
  const t = REEL_TOPICS.find(x => x[0] === 'Seerah'), pool = [...new Set(channelPool().map(c => [Math.random(), c]).sort((a, b) => a[0] - b[0]).map(x => x[1]))]; let asked = 0;
  for (const c of pool) {
    const k = topicKept[c.id + t[0]]; if (!(k && Date.now() - k.t < 48 * 36e5) && ++asked > 6) continue;             // at most six new searches at a time
    const l = (await searchShorts(c, t).catch(() => [])).filter(x => !videoSeen(x)); if (!l.length) continue;
    const x = pick(l); lastChannel = c.n; return { id: 'v' + x.v, kind: 'video', v: x.v, tall: true, who: c.n, title: clean(x.title), sub: 'Seerah · YouTube Shorts', ur: '' };
  }
  throw new Error('none');
}
const plainTitle = s => s.normalize('NFKC').replace(/#\S+/g, ' ');
async function nextReel() {
  const t = REEL_TOPICS.find(x => x[0] === reels.topic); if (!t) return video(reels.from, reels.shown);
  let P = reels.pool; const run = reels.run;
  if (!P || P.run !== run) P = reels.pool = { run, l: [], left: allChannels().filter(c => reels.from ? c.n === reels.from : !S.offChannels.includes(c.n)).map(c => [Math.random(), c]).sort((a, b) => a[0] - b[0]).map(x => x[1]), going: 0, failed: 0, wake: null };
  const ask = () => { while (P.left.length && P.going < 4) { const c = P.left.pop(); P.going++; searchShorts(c, t).then(l => { for (const x of l) if (!P.l.some(y => y.v === x.v)) P.l.push(x); }, () => { P.failed++; P.lost = [...P.lost || [], c]; }).then(() => { P.going--; if (P.wake) P.wake(); }); } };
  for (;;) {
    const fresh = P.l.filter(x => !reels.shown.has(x.v) && !videoSeen(x)), other = fresh.filter(x => x.who !== P.last); if (fresh.length < 12) ask();
    let from = other.length ? other : fresh; if (!from.length && !P.going && !P.left.length) from = P.l.filter(x => !reels.shown.has(x.v));      // all seen: older ones come again
    if (from.length) { const x = pick(from); P.last = x.who; return { id: 'v' + x.v, kind: 'video', v: x.v, tall: true, who: x.who, title: clean(x.title), sub: 'YouTube Shorts', ur: '' }; }
    if (P.going) { await new Promise(r => P.wake = r); if (run !== reels.run) throw new Error('changed'); continue; }
    if (P.failed) { P.left = P.lost; P.lost = []; P.failed = 0; if (!P.l.length || !navigator.onLine) throw new Error('offline'); continue; }
    if (P.l.length > 3) { const last = reels.list.slice(-2).map(r => r.p.v); reels.shown = new Set(last); continue; }                                   // the round begins again
    throw Object.assign(new Error('none'), { none: true });
  }
}

/* Keeps three Shorts ready ahead of the one on the screen. */
async function reelMore() {
  if (reels.busy) return; reels.busy = true; const run = reels.run, box = reelBox(); let wait = box.querySelector('.rw');
  if (!wait) box.append(wait = el('div', 'reel rw', el('i', 'spin')));
  try {
    while (run === reels.run && reels.list.length < reels.at + 4) {
      const p = Object.assign(await nextReel(), { src: 'video', t: Date.now() }); if (run !== reels.run) return;
      reels.shown.add(p.v); const r = reelNode(p); reels.list.push(r); wait.replaceWith(r.node); box.append(wait = wait.cloneNode(true));      // a new waiting sign: the browser would scroll along with the old one
      if (reels.at < 0) reelTo(0); else if (reels.list.length === reels.at + 2 && page === 'shorts') r.load(false);
    }
  } catch (e) {
    if (run !== reels.run) return;
    if (e.none) { wait.replaceChildren(el('p', '', reels.at < 0 ? 'No Shorts about this were found. Choose another topic or channel.' : 'These were all of them.')); return; }
    const b = el('button', 'wide', 'Try again'); b.onclick = () => { wait.replaceChildren(el('i', 'spin')); reelMore(); }; wait.replaceChildren(el('p', '', 'Could not load more Shorts. Check your internet.'), b);
  } finally { if (run === reels.run) reels.busy = false; }
}
/* Makes one Short the current one: it plays, the next one is made ready, the others are put away. */
function reelTo(i) {
  if (!reels.list[i]) return; reels.at = i; reels.paused = false; clearTimeout(reels.timer);
  reels.list.forEach((r, k) => { if (k === i) { if (page === 'shorts') r.load(true); } else if (k === i + 1 && page === 'shorts') r.load(false); else r.drop(); });
  const p = reels.list[i].p; reels.timer = setTimeout(() => { if (page === 'shorts' && !document.hidden) remember(p); }, 1200); reelMore();
}
const reelNow = () => page === 'shorts' ? reels.list[reels.at] : null;
const reelStep = d => { const b = reelBox(); b.scrollTo({ top: (reels.at + d) * b.clientHeight, behavior: 'smooth' }); };

function reelNode(p) {
  const pic = el('img'), hit = el('button', 'rh2'), bar = el('i', 'rb'), icon = el('span', 'rp2', svg('play')), turn = el('i', 'spin rsp'), stage = el('div', 'rs', pic);
  pic.alt = ''; pic.src = `https://i.ytimg.com/vi/${p.v}/oar2.jpg`; pic.onerror = () => { pic.onerror = null; pic.src = thumbOf(p); }; hit.setAttribute('aria-label', 'Play or pause');
  const like = btn('heart', 'Like', () => toggle('like', p, like), 'like' + (has(liked, p) ? ' on' : '')), save = btn('save', 'Save', () => toggle('save', p, save), 'save' + (has(saved, p) ? ' on' : '')), sound = btn(S.reelSound ? 'sound' : 'mute', 'Sound', () => { S.reelSound = !S.reelSound; saveSettings(); reels.list.forEach(r => r.sound()); }, 'snd');
  like.dataset.id = save.dataset.id = p.id;
  const name = el('button', 'rn', p.who); name.onclick = () => reelOnly(p.who);
  const side = el('div', 'ra', like, btn('share', 'Share', () => share(p)), save, sound, btn('out', 'Open on YouTube', () => N ? N.open(YT + '/shorts/' + p.v) : 0)), node = el('div', 'reel', stage, hit, icon, turn, side, el('div', 'ri2', name, el('p', '', p.title)), bar);
  node.dataset.v = p.v;
  const r = {
    p, node, f: null, ready: false, state: -1, play: false, began: false,
    load(play) {
      r.play = play; node.classList.toggle('wait', play && r.state !== 1); if (r.f) { if (r.ready) r.go(); return; }
      const f = r.f = el('iframe'); f.dataset.v = p.v; f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.title = p.title; f.tabIndex = -1;
      f.src = `${YT}/embed/${p.v}?autoplay=1${play && S.reelSound ? '' : '&mute=1'}&playsinline=1&controls=0&rel=0&fs=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
      stage.append(f);
      clearInterval(r.call); let n = 0; r.call = setInterval(() => { if (r.f !== f || r.ready || ++n > 80) clearInterval(r.call); else tell(f, { event: 'listening', id: p.v }); }, 250);      // asked until it answers: a slow phone misses the first call
    },
    cmd(func, ...args) { if (r.f) tell(r.f, { event: 'command', func, args }); },
    go() { if (r.play && !reels.paused && !document.hidden) { r.began = r.began || r.state === 1; r.sound(); r.cmd('playVideo'); } else if (r.play || r.state === 1) r.cmd('pauseVideo'); node.classList.toggle('off', r.play && reels.paused); if (reels.paused) node.classList.remove('wait'); },
    sound() { sound.replaceChildren(svg(S.reelSound ? 'sound' : 'mute')); if (r.play) r.cmd(S.reelSound ? 'unMute' : 'mute'); },
    drop() { clearInterval(r.call); r.play = r.began = false; if (r.f) r.f.remove(); r.f = null; r.ready = false; r.state = -1; node.classList.remove('live', 'off', 'wait'); node.querySelectorAll('.vout').forEach(x => x.remove()); bar.style.transform = ''; },
    heard(m) {
      const i = m.info || {}; if (!r.ready) { r.ready = true; r.go(); }
      if (typeof i === 'object' && i.duration) r.len = i.duration;
      if (typeof i === 'object' && i.currentTime != null && r.len) bar.style.transform = `scaleX(${Math.min(1, i.currentTime / r.len)})`;
      const s = m.event === 'onStateChange' ? m.info : i.playerState; if (typeof s !== 'number' || s === r.state) return; r.state = s; node.classList.toggle('wait', r.play && !reels.paused && (s === 3 || s === -1 || s === 5));
      if (s === 1) { node.classList.add('live'); if (r.play && !reels.paused) r.began = true; else { r.cmd('pauseVideo'); if (!r.play) r.cmd('seekTo', 0, true); } }      // the next one runs for a moment, silent, so that it is loaded when its turn comes
      if (s === 0 && r.play) { if (S.reelNext && reels.list[reels.at + 1]) reelStep(1); else { r.cmd('seekTo', 0, true); r.cmd('playVideo'); } }
    },
  };
  let last = 0, tap = 0;
  hit.onclick = () => {
    if (Date.now() - nudgedAt < 400) return;
    const t = Date.now(); clearTimeout(tap);
    if (t - last < 320) { last = 0; toggle('like', p, like, true); const h = el('div', 'pop', svg('heart')); node.append(h); setTimeout(() => h.remove(), 800); return; }
    last = t; tap = setTimeout(() => { if (reelNow() !== r) return; reels.paused = r.began && (r.state === 1 || r.state === 3); r.go(); }, 330);
  };
  return r;
}
addEventListener('message', e => {
  if (e.origin !== YT || typeof e.data !== 'string') return; const r = reels.list.find(x => x.f && x.f.contentWindow === e.source); if (!r) return;
  let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m.event === 'onError') { r.node.classList.add('live'); return; } r.heard(m);
});
/* The current Short has to run by itself. When it does not: ask again, then let the phone touch the screen once, because some
   players want a touch before they start, and at last begin without sound. One that keeps loading is opened anew. */
let nudgedAt = 0, late = null, lateAt = 0, lateStep = 0;
setInterval(() => {
  const r = reelNow(); if (!r || !r.f || !r.play || reels.paused || document.hidden || r.state === 1 || r.state === 0 || $('#layer').children.length || r.node.querySelector('.vout')) { late = null; return; }
  if (late !== r) { late = r; lateAt = Date.now(); lateStep = 0; return; }
  const t = Date.now() - lateAt, step = (n, ms) => lateStep < n && t > ms && (lateStep = n);
  if (r.state === 3 || !r.ready) { if (t > 12000) { const f = r.f; f.remove(); r.f = null; r.ready = false; r.state = -1; late = null; r.load(true); } return; }
  if (step(1, 1000)) r.go();
  else if (N && N.nudge && step(2, 2200) && Date.now() - lastTouch > 500) { nudgedAt = Date.now(); N.nudge(); setTimeout(() => { if (reelNow() === r) r.go(); }, 150); }
  else if (N && N.nudge && step(3, 4000)) { r.cmd('mute'); r.cmd('playVideo'); setTimeout(() => { if (reelNow() === r && r.state === 1 && S.reelSound) r.cmd('unMute'); }, 1200); }
}, 300);
/* Stops while something is open over it or the app is not on the screen, and goes on after that. */
function reelHold(stop) { const r = reelNow(); if (!r) return; if (stop) r.cmd('pauseVideo'); else r.go(); }
new MutationObserver(() => reelHold($('#layer').children.length > 0)).observe($('#layer'), { childList: true });
document.addEventListener('visibilitychange', () => reelHold(document.hidden || $('#layer').children.length > 0));

function reelOnly(name) { closeLayer(); if (reels.from === name) return; reels.from = name; openReels(true); }
function reelChannels() {
  const s = sheet('Shorts from'), names = [...new Set(allChannels().map(c => c.n))].filter(n => !S.offChannels.includes(n));
  for (const n of ['', ...names]) row(s, n || 'All channels', '', () => reelOnly(n), n === reels.from ? 'cur' : '');
  row(s, 'Add a YouTube channel', '', () => channelPage(() => closeLayer()));
}
