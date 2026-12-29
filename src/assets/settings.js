'use strict';
/* Settings: one page of sections, each with its own page, and a search over all of them. */

function choice(opts, cur, fn) {
  const box = el('div', 'opts');
  for (const [v, t] of opts) { const b = el('button', 'chip' + (v === cur ? ' on' : ''), t); b.onclick = () => { box.querySelectorAll('.on').forEach(x => x.classList.remove('on')); b.classList.add('on'); fn(v); saveSettings(); }; box.append(b); }
  return box;
}
/* Several can be on; at least one stays on unless none is allowed. */
function several(opts, off, fn, none) {
  const box = el('div', 'opts');
  for (const [v, t] of opts) {
    const b = el('button', 'chip' + (off.includes(v) ? '' : ' on'), t);
    b.onclick = () => {
      const i = off.indexOf(v); if (i < 0 && !none && off.length >= opts.length - 1) return toast('At least one must stay on');
      if (i < 0) off.push(v); else off.splice(i, 1); b.classList.toggle('on', i >= 0); saveSettings(); fn();
    };
    box.append(b);
  }
  return box;
}
function dropdown(opts, cur, label, fn) {
  const sel = el('select'); for (const [k, t] of opts) { const o = el('option', '', t); o.value = k; sel.append(o); }
  sel.value = cur; sel.setAttribute('aria-label', label); sel.onchange = () => { fn(sel.value); saveSettings(); }; return sel;
}
function prayBarChoice() {                                  // only the line on the home screen: times and notifications go on
  const d = document.createDocumentFragment();
  d.append(el('h3', '', 'Prayer time on home screen'), choice([[true, 'Show'], [false, 'Hide']], S.prayBar, v => { S.prayBar = v; drawPrayer(); })); return d;
}
const onOff = (key, fn, a = 'On', b = 'Off') => choice([[true, a], [false, b]], S[key], v => { S[key] = v; if (fn) fn(v); });
const requeue = keep => { queue = queue.filter(keep); fill(); };
const bookOf = p => p.h ? (/^[a-z]+/.exec(p.id) || [''])[0] : p.src === 'selected' ? 'selected' : '';
const hourName = h => `${h % 12 || 12} ${h % 24 < 12 ? 'AM' : 'PM'}`;
function hours(key) {
  const l = Array.from({ length: 24 }, (_, h) => [h, hourName(h)]), one = i => dropdown(l, S[key][i], key + (i ? ' ends' : ' starts'), v => { S[key] = S[key].map((x, k) => k === i ? +v : x); if (S[key][0] === S[key][1]) toast('Choose two different times'); });
  return el('div', 'half', one(0), el('span', '', 'to'), one(1));
}
const reFonts = () => { fonts(); redraw(); };
const SIZES = [[.85, 'Small'], [1, 'Medium'], [1.2, 'Large'], [1.4, 'Larger'], [1.65, 'Largest']];
const fontNames = f => Object.keys(f).map(k => [k, f[k][0]]);
const KINDS_SET = [['quran', 'Quran'], ['hadith', 'Hadith'], ['dua', 'Duas'], ['durood', 'Durood & Salam'], ['sunnah', 'Sunnah'], ['advice', 'Advice of the Prophet ﷺ'], ['video', 'Shorts'], ['remind', 'Reminders'], ['time', 'For this time of day'], ['order', 'Quran in order'], ['seerah', 'Seerah & Companions'], ['word', 'Quranic Arabic'], ['tasbih', 'Tasbih'], ['scene', 'Dhikr Scenes'], ['insta', 'Instagram']];
function amounts() {
  const d = el('div');
  for (const [k, t] of KINDS_SET) d.append(el('div', 'am', el('span', '', t), ...choice([[0, 'Off'], [.5, 'Less'], [1, 'Normal'], [2, 'More']], S[k] ? S.amount[k] || 1 : 0, v => { S[k] = v > 0; if (v) S.amount[k] = v; delete rest[k]; bag = []; requeue(p => S[p.g]); }).childNodes));
  d.querySelectorAll('.am').forEach(x => x.addEventListener('click', e => { if (e.target.classList.contains('chip')) x.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === e.target)); }));
  return d;
}
/* A list whose order can be changed, and whose items can be switched off when off is given. */
function orderList(ids, name, off, done, edit) {
  const box = el('div');
  /* A row is moved by its handle: the finger drags it, the others make room, and near the edges the page scrolls. */
  const drag = (h, i) => h.addEventListener('pointerdown', e => {
    e.preventDefault(); h.setPointerCapture(e.pointerId); const page = h.closest('.full'), r = box.children[i], H = r.offsetHeight, id = ids[i], y0 = e.clientY + (page ? page.scrollTop : 0); let y = e.clientY, to = i, on = true;
    r.classList.add('drag');
    const place = () => {
      const d = y + (page ? page.scrollTop : 0) - y0; to = Math.max(0, Math.min(ids.length - 1, i + Math.round(d / H))); r.style.transform = `translateY(${Math.max(-i * H, Math.min((ids.length - 1 - i) * H, d))}px)`;
      [...box.children].forEach((x, k) => { if (x !== r) x.style.transform = k > i && k <= to ? `translateY(${-H}px)` : k < i && k >= to ? `translateY(${H}px)` : ''; });
    };
    (function tick() { if (!on) return; if (page) { const v = y < 110 ? -7 : y > innerHeight - 60 ? 7 : 0; if (v) { page.scrollTop += v; place(); } } requestAnimationFrame(tick); })();
    h.onpointermove = m => { y = m.clientY; place(); };
    h.onpointerup = h.onpointercancel = () => { if (!on) return; on = false; ids.splice(i, 1); ids.splice(to, 0, id); if (to !== i) done(ids); draw(); };
  });
  const draw = () => box.replaceChildren(...ids.map((id, i) => {
    const move = d => { [ids[i], ids[i + d]] = [ids[i + d], ids[i]]; done(ids); draw(); };
    const up = btn('back', 'Move up: ' + name(id), () => move(-1), 'up'), dn = btn('back', 'Move down: ' + name(id), () => move(1), 'dn'); up.disabled = !i; dn.disabled = i === ids.length - 1;
    const tg = off && btn('check', 'Show ' + name(id), () => { const k = off.indexOf(id); if (k < 0) off.push(id); else off.splice(k, 1); done(ids); draw(); }, 'tg' + (off.includes(id) ? '' : ' on'));
    const h = btn('grip', 'Drag to move: ' + name(id), () => {}, 'grip'); drag(h, i);
    const own = edit && edit(id), t = el(own ? 'button' : 'span', 'nm', el('span', '', name(id)), own ? el('small', '', 'Your topic, tap to change') : null); if (own) t.onclick = own;
    return el('div', 'od', tg || null, t, up, dn, h);
  }));
  draw(); return box;
}
function circlesPage(back) {
  const F = pageFrom(back, 'Circles at the top'), b = el('button', 'wide', 'Back to the usual order');
  b.onclick = () => { S.circles = []; S.circlesOff = []; saveSettings(); drawStories(); leaveTo(() => circlesPage(back)); };
  const add = el('button', 'wide main', 'Add your own topic'); add.onclick = () => leaveTo(() => topicPage(null, () => circlesPage(back)));
  F.append(add, el('div', 'set', el('p', 'note', 'Tick a circle to show it, take the tick away to hide it. Drag the lines at the right, or use the arrows, to move it.'), orderList(circleOrder(), circleName, S.circlesOff, l => { S.circles = [...l]; saveSettings(); drawStories(); }, id => { const t = S.topics.find(x => x.id === id); return t && (() => leaveTo(() => topicPage(t, () => circlesPage(back)))); })), b);
}
/* ---------- notifications ---------- */
const NOTIFY5 = [0, 2, 3, 4, 5];
let Q = {};                                                 // what the phone side has stored: prayers off, minutes before, daily reminder
const hhmm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
function notifyItems() {
  Q = prayer(); const phone = f => (...a) => N && N.setExtras ? f(...a) : toast('This works in the phone app');
  const put = phone(() => N.setExtras((Q.off || []).join(''), Q.before || 0)), off = (Q.off = Q.off || []);
  return {
    each: () => several(NOTIFY5.map(i => [i, PRAYERS[i]]), off, put, true),
    before: () => choice([[0, 'Off'], [5, '5 min'], [10, '10 min'], [15, '15 min'], [20, '20 min'], [30, '30 min']], Q.before || 0, v => { Q.before = v; put(); }),
    daily: () => {
      const t = el('input'); t.type = 'time'; t.value = hhmm(Q.dailyAt == null ? 420 : Q.dailyAt); t.setAttribute('aria-label', 'Time of the daily reminder');
      const send = phone(() => { const [h, m] = (t.value || '07:00').split(':'); Q.dailyAt = +h * 60 + +m; const on = !!Q.daily; N.setDaily(on, Q.dailyAt); if (on) setTimeout(fillDaily, 1500); }); t.onchange = send;
      return el('div', '', choice([[true, 'On'], [false, 'Off']], !!Q.daily, v => { Q.daily = v; send(); }), el('p', 'note', 'Time'), t);
    },
  };
}
window.onDaily = ok => { Q = prayer(); if (!ok) redoSettings(); toast(ok ? 'You will get an ayah or a dua every day at this time' : 'The daily reminder is off. If you want it, also allow notifications for this app in the phone settings.'); };
/* Texts for the daily reminder are downloaded ahead, so that they are there when the phone is offline. */
let fillingDaily = false;
async function fillDaily() {
  if (!N || !N.dailyLeft || fillingDaily) return; const p = prayer(); if (!p.daily || N.dailyLeft() >= 7) return;
  fillingDaily = true;
  try {
    const all = [...TOPICS.remind.q, ...TOPICS.mercy.q, ...QDUA.map(([s, a, b]) => [s, a, b || a])].filter(x => x[1] === x[2]), id = x => 'dn' + x[0] + ':' + x[1], out = [];
    for (let i = 0; i < 40 && out.length < 14; i++) {
      const x = pick(unshown(all, id)); shown.add(id(x));
      const [[ur], by] = await translated(x[0], [x[1]]); if (ur.length <= 260) out.push({ t: ur, r: `Surah ${SURAHS[x[0] - 1][0]} (${x[0]}:${x[1]}) · ${by}` });
    }
    store('shown', [...shown]); if (out.length) N.addDaily(JSON.stringify(out));
  } catch (e) { /* offline: tried again the next time the app is opened */ } finally { fillingDaily = false; }
}

const timeInput = key => { const t = el('input'); t.type = 'time'; t.value = hhmm(S[key]); t.setAttribute('aria-label', 'Time'); t.onchange = () => { const [h, m] = (t.value || hhmm(S[key])).split(':'); S[key] = +h * 60 + +m; saveSettings(); plan(); }; return t; };
const planned = on => { saveSettings(); plan(!!on); };
const remindAt = (key, at) => el('div', '', choice([[true, 'On'], [false, 'Off']], S[key], v => { S[key] = v; planned(v); }), el('p', 'note', 'Time'), timeInput(at));
const needCity = v => { planned(v); if (v && !prayer().days) toast('Choose your city first, under Prayer and reminders'); };
/* Chips that add to or take from a list of chosen values. */
function pickDays(opts, list) {
  const box = el('div', 'opts');
  for (const [v, t] of opts) { const b = el('button', 'chip' + (list.includes(v) ? ' on' : ''), t); b.onclick = () => { const i = list.indexOf(v); if (i < 0) list.push(v); else list.splice(i, 1); b.classList.toggle('on', i < 0); planned(i < 0); }; box.append(b); }
  return box;
}
const amountOf = k => choice([[0, 'Off'], [.5, 'Less'], [1, 'Normal'], [2, 'More']], S[k] ? S.amount[k] || 1 : 0, v => { S[k] = v > 0; if (v) S.amount[k] = v; delete rest[k]; bag = []; requeue(p => S[p.g]); });
/* ---------- channels that the user adds ---------- */
/* The part of a link that names the channel: @name, channel/UC..., c/name or user/name. Null for anything else, '' for a link to a video. */
function channelOf(s) {
  s = s.trim(); if (/youtu\.be\/|\/watch|\/shorts\/[\w-]{11}|\/playlist|\/live\//.test(s)) return '';
  const m = /^(?:https?:\/\/)?(?:(?:www|m)\.)?youtube\.com\/([^?#]+)/i.exec(s), p = m ? m[1] : /^@?[^\s\/:?#]+$/.test(s) ? s.replace(/^@?/, '@') : null; if (!p) return null;
  const [a, b] = p.split('/').map(x => { try { return encodeURIComponent(decodeURIComponent(x)).replace('%40', '@'); } catch (e) { return ''; } });
  if (/^UC[\w-]{22}$/.test(a.replace('@', ''))) return 'channel/' + a.replace('@', '');
  if (a === 'channel') return /^UC[\w-]{22}$/.test(b || '') ? 'channel/' + b : null;
  if (a === 'c' || a === 'user') return b ? a + '/' + b : null;
  return a || null;
}
function channelPage(back) {
  const F = pageFrom(back, 'Your own channels'), name = el('input', 'find'), url = el('input', 'find'), add = el('button', 'wide main', 'Add channel'), msg = el('p', 'note c'), l = el('div');
  name.placeholder = 'Name (if empty, the name on YouTube)'; name.maxLength = 40; url.placeholder = 'Channel link, or @name'; url.inputMode = 'url'; url.autocapitalize = 'off';
  F.append(name, url, add, msg, el('div', 'set', l, el('p', 'note', 'In YouTube open the channel, tap the three dots or Share, copy the link and paste it here. Only its Shorts are shown, no long videos. The channels in the list of this app were checked by us; the ones you add are your own choice.')));
  const draw = () => l.replaceChildren(...S.channels.map(c => { const b = btn('x', 'Remove ' + c.n, () => { S.channels = S.channels.filter(x => x !== c); S.offChannels = S.offChannels.filter(n => n !== c.n); delete shortsKept[c.id]; store('shorts', shortsKept); saveSettings(); requeue(p => p.who !== c.n || p.kind !== 'video'); draw(); toast('Channel removed'); }); return el('div', 'od', el('span', 'nm', c.n), b); }));
  add.onclick = async () => {
    const at = channelOf(url.value); if (!at) { msg.textContent = at === '' ? 'This is the link of a video. Open its channel and copy the link of the channel.' : 'This is not the link of a YouTube channel.'; return; }
    add.disabled = true; msg.textContent = 'Looking for the channel…'; const about = {};
    try {
      const got = (await shortsPage(at, about)).filter(x => !NOT_FOR_ALL.test(x.title)); if (!about.id) throw new Error('no id');
      const old = allChannels().find(c => c.id === about.id); if (old) { msg.textContent = `${old.n} is already in your list.`; return; }
      let n = name.value.trim() || about.n || 'Channel'; if (allChannels().some(c => c.n === n)) n += ' (2)';
      S.channels.push({ id: about.id, n }); shortsKept[about.id] = { t: Date.now(), l: got }; store('shorts', shortsKept); saveSettings(); delete rest.video;
      name.value = url.value = ''; msg.textContent = `${n} added. ${got.length} Shorts found, they now come in your feed.`; draw();
    } catch (e) { msg.textContent = e.none ? 'This channel has no Shorts.' : /HTTP/.test(e.message) && navigator.onLine ? 'No such channel was found. Check the link.' : 'Could not reach YouTube. Check your internet and try again.'; }
    finally { add.disabled = false; }
  };
  draw();
}
/* ---------- the sections ---------- */
/* Each item: title, other words to find it by, and what it shows. */
const LAST_NOTE = () => el('p', 'note', "From Tirmidhi, Abu Dawud, Nasa'i, Ibn Majah and Muwatta, only hadith that no listed scholar graded weak are shown. Tafseer is only Dr Israr Ahmed's Bayan-ul-Quran. Sources: fawazahmed0 Quran API and Hadith API, Quran.com, tafsir_api, HadeethEnc.com, Daily Adhkar & Duas (anno143), QuranicWords. Recitations and the Urdu voice (Shamshad Ali Khan): EveryAyah.com. Videos play in YouTube's own player, from the official channels: " + allChannels().map(c => c.n).filter((x, i, a) => a.indexOf(x) === i).join(', ') + '. Cities: GeoNames.');
function sections() {
  const n = notifyItems(), link = (t, small, fn) => () => { const d = el('div'); row(d, t, small, () => leaveTo(fn)); return d; };
  const names = [...new Set(allChannels().map(c => c.n))];
  return [
    ['Theme', 'moon', THEMES.length + ' themes, light or dark, your own colours', [
      ['Choose a theme', 'colours ready made ' + THEMES.map(t => t[0]).join(' '), link('All ' + THEMES.length + ' themes', 'Now: ' + themeName(), () => themesPage(() => sectionOf('Theme')))],
      ['Appearance', 'theme dark light night automatic maghrib fajr phone system', () => choice([['light', 'Light'], ['dark', 'Dark'], ['phone', 'Same as the phone'], ['auto', 'Dark from Maghrib to Fajr']], S.theme, v => { S.theme = v; theme(); })],
      ['Colour of the app', 'theme accent buttons links', () => swatches(ACCENTS, S.accent, v => { S.accent = v; theme(); })],
      ['Background when it is light', 'theme white paper cream grey', () => swatches(PAPERS, S.paper, v => { S.paper = v; theme(); })],
      ['Background when it is dark', 'theme black grey navy blue night', () => swatches(NIGHTS, S.night, v => { S.night = v; theme(); })],
      ['Colours of posts', 'color background green blue plain', () => choice([['mixed', 'Mixed'], ['theme', 'Like the theme'], ['green', 'Green'], ['blue', 'Blue'], ['plain', 'Plain']], S.colors, v => { S.colors = v; redraw(); $('#grid').replaceChildren(); })],
    ]],
    ['Look', 'sun', 'Circles, buttons, simple feed', [
      ['Simple feed', 'hide like share save buttons only text', () => el('div', '', onOff('simple', fonts), el('p', 'note', 'Only the text and its reference. Save, share and the rest stay under the three dots.'))],
      ['Circles at the top', 'stories order hide show add topic own new', link('Choose circles and their order', 'Add your own topic, hide, move', () => circlesPage(() => sectionOf('Look')))],
      ['Buttons at the bottom', 'navigation order home explore profile', () => orderList([...S.nav], k => NAV.find(x => x[0] === k)[2], null, l => { S.nav = [...l]; saveSettings(); drawNav(); })],
      ['Prayer time on home screen', 'hide show line', () => choice([[true, 'Show'], [false, 'Hide']], S.prayBar, v => { S.prayBar = v; drawPrayer(); })],
    ]],
    ['Text', 'letter', 'Size, fonts, line spacing', [
      ['', 'example', () => el('div', 'demo', el('div', 'ar', 'بِسْمِ اللّٰهِ'), el('div', 'ur', 'اللہ کے نام سے'))],
      ['Arabic size', 'text big small', () => choice(SIZES, S.arSize, v => { S.arSize = v; reFonts(); })],
      ['Arabic font', 'naskh uthmani', () => choice(fontNames(ARABIC_FONTS), S.arFont, v => { const was = arabicEdition(); S.arFont = v; if (arabicEdition() !== was) requeue(p => !p.audio); reFonts(); })],
      ['Urdu size', 'text big small', () => choice(SIZES, S.urSize, v => { S.urSize = v; reFonts(); })],
      ['Urdu font', 'nastaliq', () => choice(fontNames(URDU_FONTS), S.urFont, v => { S.urFont = v; reFonts(); })],
      ['Line spacing', 'space lines', () => choice([[.88, 'Close'], [1, 'Normal'], [1.15, 'Wide'], [1.3, 'Widest']], S.gap, v => { S.gap = v; reFonts(); })],
      ['Bold text', 'thick', () => onOff('bold', reFonts)],
    ]],
    ['Feed', 'home', 'What comes and how much, books, photos', [
      ['How much of each kind', 'show in feed off less more quran hadith duas videos reminders seerah tasbih arabic', amounts],
      ['Small actions under posts', 'deeds', () => onOff('actions', redraw)],
      ['Hadith books', 'bukhari muslim tirmidhi abu dawud nasai ibn majah malik muwatta hadeethenc', () => several([...Object.keys(BOOKS).map(b => [b, BOOKS[b].n]), ['selected', 'HadeethEnc.com']], S.hideBooks, () => requeue(p => shownBook(bookOf(p))))],
      ['Long hadith', 'short length hide', () => choice([[true, 'Show'], [false, 'Hide']], S.longHadith, v => { S.longHadith = v; if (!v) requeue(p => !(p.h || p.src === 'selected') || p.ur.length <= 450); })],
      ['Arabic text of hadith', 'show hide', () => choice([[true, 'Show'], [false, 'Hide']], S.hadithAr, v => { S.hadithAr = v; redraw(); })],
      ['My photos', 'pictures how often', () => choice([[1, 'After every post'], [2, 'Every 2'], [4, 'Every 4'], [8, 'Every 8'], [15, 'Every 15'], [0, 'Never']], S.photoEvery, v => S.photoEvery = v)],
      ['Screenshots', 'crop photos', () => choice([[true, 'Crop automatically'], [false, 'Show whole']], S.autoCrop, v => { S.autoCrop = v; redraw(); })],
      ['Posts already seen', 'clear record history repeat again', () => { const d = el('div'); row(d, 'Clear the record of seen posts', 'Everything can come again, as on the first day', () => { seen.clear(); seenList = []; shown.clear(); lately = []; store('seen', []); store('shown', []); toast('The record is cleared'); }); return d; }],
    ]],
    ['Videos', 'play', 'Channels, add your own, play by itself', [
      ['Your own channels', 'add youtube channel url link name shorts', link('Add a YouTube channel', S.channels.length ? S.channels.map(c => c.n).join(', ') : 'With its name and link; its Shorts then come in the feed', () => channelPage(() => sectionOf('Videos')))],
      ['Channels', 'youtube shorts engineer mirza youth club israr ahmed tuaha raja zia mufti menk yasmin mogahed', () => several(names.map(x => [x, x]), S.offChannels, () => requeue(p => p.kind !== 'video' || !S.offChannels.includes(p.who)))],
      ['Shorts about the seerah in the feed', 'life prophet muhammad seerat how many', () => choice([[0, 'No extra ones'], [.3, 'Some'], [.6, 'Many']], S.seerahShorts, v => { S.seerahShorts = v; delete rest.video; })],
      ['Shorts page', 'reels full screen button', () => choice([[true, 'Show'], [false, 'Hide']], S.reels, v => { S.reels = v; if (!v && page === 'shorts') go('home'); drawNav(); })],
      ['Topics on the Shorts page', 'dua namaz islam quran chips', () => several(REEL_TOPICS.map(t => [t[0], t[0]]), S.reelOff, () => { if (S.reelOff.includes(reels.topic)) reels.topic = ''; $('#shorts').replaceChildren(); reels.list = []; reels.at = -1; reels.run++; if (page === 'shorts') openReels(true); })],
      ['When a Short ends on the Shorts page', 'repeat loop next automatic', () => choice([[false, 'Play it again'], [true, 'Go to the next']], S.reelNext, v => S.reelNext = v)],
      ['Sound on the Shorts page', 'mute silent', () => choice([[true, 'On'], [false, 'Off']], S.reelSound, v => { S.reelSound = v; reels.list.forEach(r => r.sound()); })],
      ['Play by itself', 'autoplay sound', () => el('div', '', onOff('autoplay', redraw), el('p', 'note', 'A video then starts without sound when it is on the screen. This uses more internet.'))],
    ]],
    ['Instagram', 'insta', 'Islamic pages in your feed, add your own', [
      ['Add a page or a post', 'instagram account link url name own new', link('Add from Instagram', S.instaPages.length ? S.instaPages.map(x => '@' + x.u).join(', ') : 'With its link or @name; it then comes in your feed', () => instaPage(() => sectionOf('Instagram')))],
      ['Instagram in the feed', 'how much more less off', () => amountOf('insta')],
      ['Pages that show', 'instagram accounts youth club raja zia wajih mugheerah yasmin mogahed tuaha yaqeen nouman', () => {
        const box = el('div', 'opts'); for (const x of instaPages()) { const b = el('button', 'chip' + (instaShown().includes(x) ? ' on' : ''), x.n); b.onclick = () => {
          const on = instaShown().includes(x), extra = INSTA.includes(x) && !x.on, l = extra ? S.instaOn : S.instaOff; if (extra ? on : !on) l.splice(l.indexOf(x.u), 1); else l.push(x.u); b.classList.toggle('on', !on); instaChanged(); }; box.append(b); }
        return el('div', '', box, el('p', 'note', 'These accounts were checked by us; the ones you add are your own choice. Each page comes as Instagram\'s own card with its newest posts, without a login. Tap a post to see it whole.'));
      }],
    ]],
    ['Quran', 'book', 'Translation, reciter, tap on an ayah', [
      ['Urdu translation', 'israr jalandhry taqi usmani maududi junagarhi', () => dropdown(Object.entries(TRANSLATIONS), S.tr, 'Urdu translation', v => { S.tr = v; requeue(p => !p.audio); })],
      ['Second translation', 'two translations', () => el('div', '', dropdown([['', 'None'], ...Object.entries(TRANSLATIONS)], S.tr2, 'Second translation', v => { S.tr2 = v; requeue(p => !p.audio); if (v && v === S.tr) toast('This is already your first translation'); }), el('p', 'note', 'It comes after the first one: swipe the post.'))],
      ['Reciter', 'qari voice audio alafasy sudais abdul basit husary', () => { const p = { audio: [recitation(1, 1), recitation(1, 2)] }, b = btn('play', 'Listen to the reciter', () => auToggle(p, b), 'play'); return el('div', 'half', dropdown(Object.entries(RECITERS), S.reciter, 'Reciter', v => { S.reciter = v; if (auPost) auStop(); }), b); }],
      ['A tap on an ayah opens', 'click tafseer word by word both', () => choice([['tafseer', 'Tafseer'], ['words', 'Word by word'], ['both', 'Both']], S.tapAyah, v => S.tapAyah = v)],
      ['Quran in order: ayahs a day', 'khatm daily', () => el('div', '', choice([[5, '5'], [10, '10'], [20, '20'], [40, '40'], [100, '100']], S.daily, v => { S.daily = v; delete rest.order; }), el('p', 'note', `Now at ayah ${khatm.n % TOTAL + 1} of ${TOTAL}`))],
    ]],
    ['Prayer and reminders', 'moon', 'Notifications, daily reminder, adhkar', [
      ['Prayer times', 'city method hanafi asr islamic date', link(P.city ? 'City: ' + P.city : 'Choose your city', 'Times, city, way of calculation, Islamic date', () => P.days ? prayerSheet() : cityPage())],
      ['Notification at prayer time', 'adhan alert', () => choice([[true, 'On'], [false, 'Off']], !!Q.notify, v => N ? (N.setNotify(v), v && !P.days && toast('Choose your city first, under Prayer times')) : toast('This works in the phone app'))],
      ['For which prayers', 'fajr dhuhr asr maghrib isha separately', n.each],
      ['Remind me before the prayer', 'minutes early', n.before],
      ['Daily reminder with an ayah or dua', 'every day time notification', n.daily],
      ['Morning adhkar in the feed', 'time hours', () => hours('morning')],
      ['Evening adhkar in the feed', 'time hours', () => hours('evening')],
    ]],
    ['Durood', 'heart', 'Daily goal, Friday, reminder', [
      ['Durood in the feed', 'how much more less off', () => amountOf('durood')],
      ['Goal for each day', 'count number daily', () => choice([10, 33, 100, 200, 300, 500, 1000].map(n => [n, String(n)]), S.duroodGoal, v => S.duroodGoal = v)],
      ['Goal for Friday', 'count number jumma', () => choice([10, 33, 100, 200, 300, 500, 1000].map(n => [n, String(n)]), S.duroodFriday, v => S.duroodFriday = v)],
      ['Remind me every day', 'notification time', () => remindAt('duroodNote', 'duroodAt')],
    ]],
    ['Special days and fasts', 'sun', 'Friday, Ramadan, fasts, sadaqah', [
      ['Friday posts', 'jumma kahf durood feed', () => choice([[true, 'Show'], [false, 'Hide']], S.friday, v => { S.friday = v; if (!v) requeue(p => p.g !== 'time'); })],
      ['Friday reminder: Surah Al-Kahf and durood', 'jumma notification time', () => remindAt('kahfNote', 'kahfAt')],
      ['Ramadan posts and times', 'suhoor iftar sehri feed home', () => el('div', '', choice([[true, 'Show'], [false, 'Hide']], S.ramadan, v => { S.ramadan = v; drawPrayer(); if (!v) requeue(p => p.g !== 'time'); }), el('p', 'note', 'In Ramadan, duas of fasting come in the feed, and the line at the top shows when suhoor ends and when iftar is.'))],
      ['Wake me for suhoor in Ramadan', 'sehri notification minutes before fajr', () => choice([[0, 'Off'], [20, '20 min before Fajr'], [30, '30 min'], [45, '45 min'], [60, '1 hour'], [90, '1.5 hours']], S.suhoorNote, v => { S.suhoorNote = v; needCity(v); })],
      ['Notification at iftar in Ramadan', 'maghrib', () => choice([[true, 'On'], [false, 'Off']], S.iftarNote, v => { S.iftarNote = v; needCity(v); })],
      ['Remind me of voluntary fasts', 'nafl monday thursday white days ayyam beed arafah ashura roza', () => pickDays([['mon', 'Monday'], ['thu', 'Thursday'], ['white', 'White days (13, 14, 15)'], ['arafah', 'Arafah'], ['ashura', 'Ashura (9, 10)']], S.fasts)],
      ['Time of the fast reminder, the evening before', 'nafl clock', () => timeInput('fastAt')],
      ['Sadaqah reminder', 'charity giving weekly', () => remindAt('giveNote', 'giveAt')],
      ['Days for sadaqah', 'charity friday weekly', () => pickDays(WEEKDAYS.map((n, i) => [i, n]), S.giveDays)],
      ['Islamic date', 'hijri moon day', () => choice([[-2, '−2 days'], [-1, '−1 day'], [0, 'As in Makkah'], [1, '+1 day']], S.hijri, v => { S.hijri = v; plan(); toast('Today: ' + hijriText()); })],
    ]],
    ['Night and occasions', 'moon', 'Night routine, duas for occasions', [
      ['Parts of the night routine', 'ayat kursi mulk tasbih sleep', () => several(NIGHT.map(x => [x.k, x.t]), S.nightOff, () => {})],
      ['Remind me at night', 'notification time sleep', () => remindAt('nightNote', 'nightAt')],
      ['Occasions that show', 'dua travel illness exam rain', () => several(OCCASIONS.map(x => [x[0], x[0]]), S.occasionsOff, () => {})],
    ]],
    ['Topics and stories', 'book', 'Quran topics, stories of the prophets', [
      ['Topics that show', 'quran topic sabr rizq', () => several(IDEAS.map(x => [x[0], x[0]]), S.topicsOff, () => {})],
      ['Your own topics', 'add new write circles', link('Add or change a topic', 'It also becomes a circle at the top', () => circlesPage(() => sectionOf('Topics and stories')))],
      ['Order of the ayahs of a topic', 'quran mixed random', () => choice([[false, 'As in the Quran'], [true, 'Mixed']], S.topicMix, v => S.topicMix = v)],
      ['Ayahs together in the stories of the prophets', 'how many at a time', () => choice([[1, '1'], [3, '3'], [5, '5'], [10, '10']], S.storyAyahs, v => S.storyAyahs = v)],
      ['Full stories: what you hear', 'listen audio voice urdu arabic prophets', () => choice([['ur', 'Urdu only'], ['both', 'Arabic, then Urdu']], S.taleVoice, v => S.taleVoice = v)],
      ['Full stories: speed of the Urdu voice', 'listen audio slow fast prophets', () => choice([[.85, 'Slow'], [1, 'Normal'], [1.15, 'Faster'], [1.35, 'Fast']], S.taleRate, v => S.taleRate = v)],
      ['Full stories: Arabic on the page', 'show hide prophets', () => choice([[true, 'Show'], [false, 'Hide']], S.taleArabic, v => S.taleArabic = v)],
      ['Full stories: page follows the voice', 'scroll listen prophets', () => onOff('taleFollow')],
      ['Full stories: go on to the next prophet', 'listen automatic continue', () => onOff('taleNext')],
      ['Progress in the stories', 'start again clear', () => { const d = el('div'); row(d, 'Start the stories again', `${storiesRead.done.length} of ${PARTS.length} read`, () => { storiesRead = { at: 0, done: [] }; store('prophets', storiesRead); Object.assign(tales, { last: 0, at: {}, done: [] }); store('tales', tales); toast('You start from Adam (AS) again'); }); return d; }],
    ]],
    ['Advice and leaving a sin', 'hands', 'Advice of the Prophet ﷺ, help with a habit', [
      ['Advice of the Prophet ﷺ in the feed', 'nasihat companions how much', () => amountOf('advice')],
      ['Progress in the advice', 'start again clear', () => { const d = el('div'); row(d, 'Start the advice again', `${adviceRead.done.length} of ${ADVICE.length} read`, () => { adviceRead = { at: 0, done: [] }; store('advice', adviceRead); toast('You start from the first one again'); }); return d; }],
      ['Leave a sin: what helps in a hard moment', 'ayah hadith dua button', () => several([['q', 'Ayahs'], ['h', 'Hadith'], ['d', 'Duas']], S.helpOff, () => {})],
      ['Leave a sin: remind me every day', 'notification time habit check', () => el('div', '', remindAt('leaveNote', 'leaveAt'), el('p', 'note', 'The notification only says "Your daily check-in", so nobody can read from it what it is about.'))],
      ['Leave a sin: delete everything', 'remove habits days private clear', () => { const d = el('div'); row(d, 'Delete all habits and days', leaving.length ? `${leaving.length} now` : 'There are none now', () => { leaving = []; keepLeaving(); plan(); toast('Deleted'); }, 'bad'); return d; }],
    ]],
    ['Dhikr scenes', 'drop', 'Fire, bridge, sea and more', [
      ['Dhikr scenes in the feed', 'animation how much more less off istighfar', () => amountOf('scene')],
      ['Scenes that show', 'fire bridge window sea garden road animation', () => several(Object.keys(SCENES).map(k => [k, SCENES[k].n]), S.sceneOff, () => requeue(p => p.kind !== 'scene'))],
      ['Dhikr in the scenes', 'istighfar allahu akbar subhanallah', () => several([[5, 'Astaghfirullah'], [19, 'Astaghfirullah wa atubu ilaih'], [3, 'Allahu Akbar'], [1, 'SubhanAllah'], [2, 'Alhamdulillah'], [4, 'La ilaha illallah'], [6, 'La hawla'], [17, 'SubhanAllahi wa bihamdihi']], S.sceneDhikrOff, () => requeue(p => p.kind !== 'scene'))],
      ['A scene is complete after', 'count goal 33 100', () => el('div', '', choice([[10, '10'], [33, '33'], [100, '100']], S.sceneGoal, v => { S.sceneGoal = v; requeue(p => p.kind !== 'scene'); }), el('p', 'note', 'A scene only shows your count; it does not stand for a reward.'))],
      ['Vibration when counting a scene', 'buzz', () => onOff('vibrate', v => v && buzz(40))],
    ]],
    ['Using the app', 'gear', 'Tasbih, breaks, sharing, reset', [
      ['Tasbih goal', 'count 33 100', () => choice([[0, 'As in the hadith'], [33, '33'], [34, '34'], [100, '100']], S.tbGoal, v => { S.tbGoal = v; requeue(p => p.kind !== 'tasbih'); })],
      ['Vibration when counting', 'tasbih buzz', () => onOff('vibrate', v => v && buzz(40))],
      ['Remind me to take a break', 'time limit minutes', () => choice([[0, 'Off'], [15, '15 min'], [20, '20 min'], [30, '30 min'], [45, '45 min'], [60, '1 hour']], S.rest, v => { S.rest = v; spent = 0; })],
      ['Keep the screen on', 'awake sleep reading', () => onOff('awake', awake)],
      ['Usual design of share cards', 'picture colour', () => { const c = choice(Object.keys(CARDS).map(k => [k, k[0].toUpperCase() + k.slice(1)]), S.card, v => S.card = v); [...c.children].forEach((b, i) => { const k = Object.values(CARDS)[i]; b.style.borderLeft = '18px solid ' + k[0]; }); return c; }],
      ['Saved posts', 'collections folders', link('Collections', 'Sort your saved posts into folders', openCols)],
      ['The first questions', 'start setup welcome', link('Ask the 4 questions again', 'Look, text size, what you like, your city', () => welcome())],
      ['Reset', 'default settings all original', () => { const d = el('div'); row(d, 'Put all settings back', 'Your photos, saved posts, own topics, own channels, own Instagram pages, city, habits and progress stay', resetSheet, 'bad'); return d; }],
    ]],
    ...(typeof canUpdate !== 'undefined' && canUpdate ? [['Updates', 'down', newer ? `Version ${newer.name} is here` : 'New versions of the app', [
      ['New version', 'update check download apk', updateRow],
      ['Tell me when there is a new version', 'update automatic notice', () => el('div', '', onOff('updates', v => v && (lookedAt = 0, autoUpdate())), el('p', 'note', 'The app looks when you open it. Nothing about you is sent.'))],
    ]]] : []),
    ['About', 'scroll', 'Where the content comes from', [['', 'sources about', LAST_NOTE]]],
  ];
}
const sectionOf = name => section(sections().findIndex(s => s[0] === name));
let inSettings = null;                                      // draws the open settings page again
const redoSettings = () => { if (inSettings && $('.set')) inSettings(); };
const itemNode = ([t, , f]) => { const d = document.createDocumentFragment(); if (t) d.append(el('h3', '', t)); d.append(f()); return d; };
function settings() {
  onClose = null; const F = fullPage('Settings'), i = el('input', 'find'), l = el('div', 'set'), all = sections(); i.type = 'search'; i.placeholder = 'Search settings';
  const show = () => {
    const q = i.value.trim().toLowerCase().split(/\s+/).filter(Boolean); l.replaceChildren(); l.className = q.length ? 'set' : '';
    if (!q.length) l.append((() => { const b = el('button', 'sr', svg('star'), el('span', '', el('b', '', 'Circles at the top'), el('small', '', 'Add your own topic, hide, change the order'))); b.onclick = () => leaveTo(() => circlesPage(settings)); return b; })());
    if (!q.length) return all.forEach(([t, ic, small], k) => { const b = el('button', 'sr', svg(ic), el('span', '', el('b', '', t), el('small', '', small)), null); b.onclick = () => leaveTo(() => section(k)); l.append(b); });
    for (const s of all) for (const x of s[3]) if (x[0] && q.every(w => (x[0] + ' ' + x[1] + ' ' + s[0]).toLowerCase().includes(w))) l.append(itemNode(x));
    if (!l.children.length) l.append(el('p', 'empty', 'No such setting'));
  };
  i.oninput = show; F.append(i, l); show(); inSettings = null;
}
function section(k) {
  const s = sections()[k], F = pageFrom(settings, s[0]); F.append(el('div', 'set', ...s[3].map(itemNode)));
  inSettings = () => { const y = F.parentNode.scrollTop; if (!F.isConnected || $('#layer .sheet')) return; onClose = null; section(k); $('#layer .full').scrollTop = y; };
}
function resetSheet() {
  onClose = null; const s = sheet('Put all settings back to how they were at the start?');
  row(s, 'Reset settings', '', () => {
    closeLayer(); const mine = { topics: S.topics, channels: S.channels, instaPages: S.instaPages, instaPosts: S.instaPosts }; for (const k of Object.keys(S)) delete S[k];
    Object.assign(S, DEFAULTS(), mine, { v2: true, theme: (N ? N.systemDark() : matchMedia('(prefers-color-scheme:dark)').matches) ? 'dark' : 'light' }); saveSettings();
    bag = []; plan(); if (N && N.setExtras) { N.setExtras('', 0); N.setDaily(false, 420); }
    awake(); theme(); reFonts(); drawNav(); drawStories(); drawPrayer(); requeue(() => false); toast('All settings are back to the start');
  }, 'bad');
  row(s, 'Cancel', '', closeLayer);
}

/* ---------- while the app is open: screen on, breaks, night ---------- */
const awake = () => { if (N && N.awake) N.awake(S.awake); };
let spent = 0, hiddenAt = 0;
function breakTime() {
  const s = sheet(`You have been here for ${S.rest} minutes`); spent = 0;
  s.append(el('p', 'note c', 'A good time for a short break.'));
  row(s, 'Take a break', 'Leaves the app', () => { closeLayer(); auStop(); if (N && N.leave) N.leave(); });
  row(s, 'Keep going', `Asks again after ${S.rest} minutes`, closeLayer);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) hiddenAt = Date.now(); else if (hiddenAt && Date.now() - hiddenAt > 600000) spent = 0; });
setInterval(() => { if (document.hidden) return; spent += 5; if (S.rest && spent >= S.rest * 60 && !$('#layer').children.length) breakTime(); }, 5000);
setInterval(() => { if (S.theme === 'auto') theme(); }, 20000);

/* ---------- the first start: four questions ---------- */
function welcome(step = 0) {
  const F = fullPage('Welcome'), box = el('div', 'wel'), next = () => leaveTo(() => step < 3 ? welcome(step + 1) : closeLayer());
  const ask = (t, d, opts) => { box.append(el('small', '', `Question ${step + 1} of 4`), el('h2', '', t), el('p', '', d)); for (const [n, f] of opts) { const b = el('button', 'wide', n); b.onclick = () => { f(); saveSettings(); next(); }; box.append(b); } };
  F.append(box); store('asked', 1);
  const more = l => () => { S.amount = {}; for (const k of l) S.amount[k] = 2; requeue(() => true); };
  if (step === 0) ask('How should the app look?', 'You can change every answer later in Settings.', [['Light', () => { S.theme = 'light'; theme(); }], ['Dark', () => { S.theme = 'dark'; theme(); }], ['Dark from Maghrib to Fajr', () => { S.theme = 'auto'; theme(); }]]);
  if (step === 1) { ask('How big should the text be?', '', [['Medium', 1], ['Large', 1.2], ['Larger', 1.4]].map(([n, z]) => [n, () => { S.arSize = S.urSize = z; reFonts(); }])); [...box.querySelectorAll('.wide')].forEach((b, i) => b.style.fontSize = 14 * [1, 1.2, 1.4][i] + 'px'); }
  if (step === 2) ask('What would you like more of?', '', [['An equal mix', more([])], ['Quran', more(['quran', 'order', 'word'])], ['Hadith and sunnah', more(['hadith', 'sunnah', 'seerah'])], ['Duas and durood', more(['dua', 'durood', 'time'])], ['Shorts', more(['video'])]]);
  if (step === 3) { ask('Prayer times for your city?', 'They are calculated on your phone.', [['Not now', () => {}]]); const b = el('button', 'wide main', 'Choose my city'); b.onclick = () => leaveTo(cityPage); box.insertBefore(b, box.lastChild); }
}
function startExtras() {
  awake(); setTimeout(fillDaily, 6000);
  if (N && !load('asked', 0)) { if (Object.keys(old).length) store('asked', 1); else welcome(); }
}
