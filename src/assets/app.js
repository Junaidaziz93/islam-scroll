'use strict';
const $ = s => document.querySelector(s);
const N = window.Native || null;
function el(tag, cls, ...kids) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  for (const k of kids) if (k != null) e.append(k);
  return e;
}
const IC = {
  down: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  drop: '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11Z"/>',
  grip: '<path d="M5 8.500h14M5 12h14M5 15.500h14"/>',
  home: '<path d="M4 10.5 12 4l8 6.5V20h-5.5v-6h-5v6H4z"/>', search: '<circle cx="11" cy="11" r="7"/><path d="m16.2 16.2 4.3 4.3"/>',
  plus: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><path d="M12 8v8M8 12h8"/>', user: '<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5c.8-4 3.800-5.500 7.500-5.500s6.700 1.500 7.500 5.500"/>',
  heart: '<path d="M12 20.500S3.500 15.500 3.500 9.300A4.700 4.700 0 0 1 12 6.600a4.700 4.700 0 0 1 8.500 2.700c0 6.200-8.500 11.200-8.500 11.200z"/>',
  save: '<path d="M6 4h12v16.500l-6-5-6 5z"/>', share: '<path d="M21 3 10.500 13.500M21 3l-6.500 18-4-7.500L3 9.500z"/>', dots: '<g fill="currentColor" stroke="none"><circle cx="5" cy="12" r="1.700"/><circle cx="12" cy="12" r="1.700"/><circle cx="19" cy="12" r="1.700"/></g>',
  reels: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><path d="M3.500 8.500h17M8.500 3.500l3 5M14 3.500l3 5"/><path d="M10 11.700v5l4.300-2.500z" fill="currentColor"/>', sound: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.500 4.500 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>', mute: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>', out: '<path d="M10 5H5v14h14v-5M14 4h6v6M20 4l-9 9"/>',
  pause: '<path d="M8.500 5v14M15.500 5v14"/>', play: '<path d="M7.500 4.500v15l12-7.500z"/>', gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  x: '<path d="m5.500 5.500 13 13M18.500 5.500l-13 13"/>', back: '<path d="M15 5l-7 7 7 7"/>',
  book: '<path d="M12 6.500C10 5 7 4.500 3.500 5v13.500C7 18 10 18.500 12 20c2-1.500 5-2 8.500-1.500V5C17 4.500 14 5 12 6.500zM12 6.500V20"/>',
  star: '<path d="M6.300 6.300h11.400v11.400H6.300zM12 3.900 20.100 12 12 20.100 3.900 12z"/>', hands: '<path d="M11 20.500 5.500 16 4 9.500c0-1.500 2-1.700 2.400-.3L8 13l1.500-8.500c.2-1.400 1.500-1.300 1.500 0zM13 20.500l5.500-4.500L20 9.500c0-1.500-2-1.700-2.400-.3L16 13l-1.500-8.500c-.2-1.400-1.500-1.300-1.500 0z"/>',
  sun: '<circle cx="12" cy="12" r="4.200"/><path d="M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300 7 7M17 17l1.700 1.700M18.700 5.300 17 7M7 17l-1.700 1.700"/>', moon: '<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z"/>',
  scroll: '<path d="M6.500 4H17v13.500M6.500 4A2 2 0 0 0 4.500 6v2h3.500M8 8V18a2 2 0 0 0 2 2h8.500a2 2 0 0 0 2-2v-.500H12V18a2 2 0 0 1-2 2M6.500 4A2 2 0 0 1 8 6v2M11 8.500h3.500M11 12h3.500"/>',
  letter: '<path d="M4 15c0 4 14 5 16-1 .8-2.500-1-5-1-5M12 20.500v.100M9 5.500h.100M13 5.500h.100"/>', smile: '<circle cx="12" cy="12" r="8.700"/><path d="M8 14c1.800 2.700 6.200 2.700 8 0M9 9.500v.100M15 9.500v.100"/>',
  sad: '<circle cx="12" cy="12" r="8.700"/><path d="M8.300 16c1.600-2.300 5.800-2.300 7.400 0M9 9.500v.100M15 9.500v.100"/>', worried: '<circle cx="12" cy="12" r="8.700"/><path d="M8.500 15.500c1-1.300 2.200 1.300 3.500 0s2.500 1.300 3.500 0M8 9l2-1M16 9l-2-1M9 11v.100M15 11v.100"/>',
  flat: '<circle cx="12" cy="12" r="8.700"/><path d="M8.500 15.500h7M8 10h2M14 10h2"/>', angry: '<circle cx="12" cy="12" r="8.700"/><path d="M8.500 16.200c1.700-2 5.300-2 7 0M7.800 8.700l2.700 1.500M16.200 8.700l-2.700 1.500"/>',
  sleepy: '<circle cx="12" cy="12" r="8.700"/><path d="M9.500 15.500h5M7.500 10.500c.8.900 2 .900 2.800 0M13.700 10.500c.8.900 2 .900 2.800 0"/>', check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', folder: '<path d="M3.500 6.500h6l2 2.500h9v10h-17z"/>',
  image: '<rect x="3.500" y="4.500" width="17" height="15" rx="3"/><circle cx="8.700" cy="9.700" r="1.600"/><path d="m4 17.500 5-4.500 3.500 3 3.500-3.500 4.500 4"/>',
};
const svg = n => { const t = document.createElement('template'); t.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`; return t.content.firstChild; };
function btn(icon, label, fn, cls) { const b = el('button', cls, svg(icon)); b.setAttribute('aria-label', label); b.onclick = fn; return b; }
const setIcon = (b, n) => b.replaceChildren(svg(n));

/* ---------- stored state ---------- */
const old = load('settings', {});
/* Every setting as it is at the start; Reset puts these back. */
const DEFAULTS = () => ({ prayBar: true, quran: true, hadith: true, dua: true, time: true, video: true, remind: true, seerah: true, word: true, order: true, tasbih: true, scene: true, sceneOff: [], sceneDhikrOff: [], sceneGoal: 33, updates: true, actions: true, daily: 10,
  photoEvery: 4, autoCrop: true, tr: 'israr', arSize: old.size || 1, urSize: old.size || 1, arFont: 'scheherazade', urFont: 'nastaliq', hijri: /Karachi|Kolkata|Calcutta|Dhaka/.test(Intl.DateTimeFormat().resolvedOptions().timeZone) ? -1 : 0,
  amount: {}, hideBooks: [], offChannels: [], longHadith: true, hadithAr: true, circles: [], circlesOff: [], topics: [], channels: [], durood: true, sunnah: true, duroodGoal: 100, duroodFriday: 300, duroodNote: false, duroodAt: 600, friday: true, ramadan: true, kahfNote: false, kahfAt: 540, suhoorNote: 0, iftarNote: false,
  fasts: [], fastAt: 1200, giveNote: false, giveDays: [5], giveAt: 660, nightNote: false, nightAt: 1320, nightOff: [], occasionsOff: [], topicsOff: [], topicMix: false, storyAyahs: 3, colors: 'mixed', accent: 'green', paper: 'white', night: 'black', reciter: 'Alafasy_128kbps', tr2: '', autoplay: false, card: 'green', simple: false,
  gap: 1, bold: false, tapAyah: 'tafseer', morning: [4, 12], evening: [15, 21], tbGoal: 0, vibrate: true, awake: false, rest: 0, nav: ['home', 'explore', 'shorts', 'add', 'profile'], reels: true, reelOff: [], reelSound: true, reelNext: false, seerahShorts: .3, advice: true, taleVoice: 'ur', taleRate: 1, taleArabic: false, taleFollow: true, taleNext: false, helpOff: [], leaveNote: false, leaveAt: 1260 });
const S = Object.assign(DEFAULTS(), old);
if (!old.v2) { S.v2 = true; S.tr = 'israr'; }
if (!['light', 'dark', 'auto', 'phone'].includes(S.theme)) S.theme = (N ? N.systemDark() : matchMedia('(prefers-color-scheme:dark)').matches) ? 'dark' : 'light';
for (const k of ['insta', 'instaPages', 'instaPosts', 'instaOff', 'instaOn']) delete S[k];      // left from 2.9
const on = g => S[g];
const saveSettings = () => store('settings', S);
let seenList = load('seen', []);
const seen = new Set(seenList);
/* Duas come from finite lists: none repeats, even after a restart, until its whole list has been shown. */
const shown = new Set(load('shown', []));
function unshown(all, id) {
  let left = all.filter(x => !shown.has(id(x)));
  if (!left.length) { all.forEach(x => shown.delete(id(x))); left = all; }
  return left;
}
let seenTimer;
function remember(p) {
  if (p.again) { shown.add(p.id); store('shown', [...shown]); return; }
  if (seen.has(p.id)) return;
  seen.add(p.id); seenList.push(p.id);
  if (seenList.length > 6000) for (const x of seenList.splice(0, 1000)) seen.delete(x);
  clearTimeout(seenTimer); seenTimer = setTimeout(() => store('seen', seenList), 1500);
}
/* Posts kept from versions 1.0 and 1.1 carry Urdu labels: rebuild those in English. */
function english(p) {
  const v = /^qd?(\d+):(\d+)$/.exec(p.id);
  if (v && !p.q) p.q = [+v[1], +v[2], +v[2] + (p.audio ? p.audio.length - 1 : 0)];
  if (!/[\u0600-\u06FF]/.test((p.sub || '') + (p.more || ''))) return p;
  const h = /^([a-z]{5,})(\d+)$/.exec(p.id), q = /^qd?(\d+):(\d+)$/.exec(p.id);
  p.more = '';
  if (h && BOOKS[h[1]]) { p.sub = 'Hadith ' + h[2]; p.ref = BOOKS[h[1]].n + ', Hadith ' + h[2]; }
  else if (q) { const s = SURAHS[q[1] - 1][0], v = q[2] + (p.audio && p.audio.length > 1 ? '-' + (+q[2] + p.audio.length - 1) : ''); p.sub = `Surah ${s}, Ayah ${v}`; p.ref = `Surah ${s} (${q[1]}:${v})`; }
  else p.sub = '';
  return p;
}
let liked = load('liked', []).map(english), saved = load('saved', []).map(english);
const has = (list, p) => list.some(x => x.id === p.id);

/* ---------- small helpers ---------- */
let toastT;
function toast(m, act, fn) {
  const t = $('#toast'); t.replaceChildren(m); t.classList.toggle('act', !!act);
  if (act) { const b = el('button', '', act); b.onclick = () => { t.classList.remove('on'); fn(); }; t.append(b); }
  t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), act ? 4200 : 2400); }
function ago(t) {
  const m = Math.floor((Date.now() - t) / 60000);
  return m < 1 ? 'Just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.floor(m / 60) + ' h ago' : Math.floor(m / 1440) + ' d ago';
}
/* Colours of the posts: each kind its own, or one for all. */
const COLORS = { green: ['#0b5d4a', '#0a3532'], blue: ['#1d4b7a', '#12284a'], plain: ['#2b2f2d', '#2b2f2d'] };
const colorsOf = p => S.colors === 'theme' ? [mixed(accentNow()[1], '#000000', .1), mixed(accentNow()[1], '#000000', .5)] : COLORS[S.colors] || SRC[p.src].c;
const bg = p => { const c = colorsOf(p); return `linear-gradient(160deg,${c[0]},${c[1]})`; };
const buzz = ms => { if (N && S.vibrate) N.buzz(ms); };
function avatar(src) { const b = el('b', '', svg(SRC[src].ic)); b.style.background = `linear-gradient(160deg,${SRC[src].c[0]},${SRC[src].c[1]})`; return el('span', 'av', b); }
const plain = p => p.kind === 'video' ? p.title + '\nhttps://www.youtube.com/watch?v=' + p.v : [p.ar, p.ur, p.ur2, p.line, p.tr, p.ref && '— ' + p.ref].filter(Boolean).join('\n\n');

/* ---------- photos ---------- */
let photos = [];
function loadPhotos() { try { photos = N ? JSON.parse(N.listPhotos()) : []; } catch (e) { photos = []; } }
const photoPost = n => ({ id: 'ph' + n, src: 'photo', img: '/photos/' + n, file: n, sub: '', t: Date.now() });
/* A random photo; none comes twice until all of them have been shown. */
let ready = [], readying = false, lastTouch = 0;
for (const t of ['touchstart', 'touchmove']) addEventListener(t, () => lastTouch = Date.now(), { passive: true });
async function nextPhoto() {
  while (ready.length) { const p = ready.shift(); if (photos.includes(p.file)) return Object.assign(p, { t: Date.now() }); }
  return findPhoto();
}
/* Keeps a few photos cropped in advance, working only while the screen is not being touched. */
setInterval(async () => {
  if (readying || ready.length >= Math.min(4, photos.length) || document.hidden || Date.now() - lastTouch < 900) return;
  readying = true;
  try { const p = await findPhoto(); if (p) ready.push(p); } finally { readying = false; }
}, 700);
async function findPhoto() {
  for (let i = 0; i < 5 && photos.length; i++) {
    const n = pick(unshown(photos, x => 'ph' + x)); shown.add('ph' + n); store('shown', [...shown]);
    try { await cropOf(n); return photoPost(n); } catch (e) { /* unreadable file: take another */ }
  }
  return null;
}
function addPhotos() {
  if (!N) return toast('This works in the phone app');
  const s = sheet('Add photos'), row = (t, d, f) => { const b = el('button', 'row two', el('b', '', t), el('small', '', d)); b.onclick = () => { closeLayer(); f(); }; s.append(b); };
  row('Choose a folder', 'Adds every picture in an album or folder', () => N.pickFolder());
  row('Choose photos', 'Pick one or more pictures', () => N.pickPhotos());
  s.append(el('p', 'note', 'Your original pictures are not changed. New pictures you later save in a chosen folder are added by themselves.'));
}
window.onPhotosAdded = async names => {
  loadPhotos();
  if (!names.length) return toast('Could not add the photo');
  toast(names.length + (names.length === 1 ? ' photo' : ' photos') + ' added');
  drawStories(); go('home', true); scrollTo(0, 0);
  for (const n of names.slice(0, 5)) { await cropOf(n).catch(() => 0); shown.add('ph' + n); insertTop(photoPost(n)); }
};
/* Folder progress from the phone: how many are done, of how many, and whether it has ended. */
let importing = '';
window.onImport = (done, total, end, note) => {
  if (!importing && !end) toast('Adding ' + total + ' photos. You can keep scrolling.');
  importing = end ? '' : `Adding photos: ${done} of ${total}`;
  if (end || done % 20 === 0) { const had = photos.length; loadPhotos(); if (!had !== !photos.length) drawStories(); }
  if (end) toast(note === 'space' ? 'Phone storage is nearly full. ' + done + ' photos added.' : note === 'empty' ? 'No new pictures in this folder' : done + (done === 1 ? ' photo' : ' photos') + ' added');
  if (page === 'profile') { const l = $('#imp'); if (l && !end) l.textContent = importing; else drawProfile(); }
};

/* ---------- fitting text onto slides ---------- */
const M = $('#measure');
function fits(w, h, parts, fs) {
  M.style.width = w + 'px'; M.replaceChildren();
  let gap = 0;
  parts.forEach(([c, t], i) => { const d = el('div', c, t); d.style.fontSize = fs[i] + 'px'; M.append(d); if (i) gap = 28; });
  return M.offsetHeight + gap <= h;
}
function split(w, h, cls, text, max, min) {
  for (let f = max; f >= min; f--) if (fits(w, h, [[cls, text]], [f])) return [{ parts: [[cls, text]], fs: [f] }];
  const words = text.split(' '), out = [];
  let i = 0;
  while (i < words.length) {
    let lo = 1, hi = words.length - i;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; fits(w, h, [[cls, words.slice(i, i + m).join(' ') + ' …']], [min]) ? lo = m : hi = m - 1; }
    if (i + lo < words.length) {                            // prefer to end a page at a pause
      for (let k = lo; k > lo * .72; k--) if (/[۔؟،.!؛:]$/.test(words[i + k - 1])) { lo = k; break; }
    }
    const end = i + lo >= words.length;
    out.push({ parts: [[cls, words.slice(i, i + lo).join(' ') + (end ? '' : ' …')]], fs: [min] });
    i += lo;
  }
  return out;
}
function pages(p, W, H) {
  const l = firstPages(p, W, H); if (!p.ur2) return l;
  const w = W - 52, h = H - 64;                                          // the second translation has its own pages, under its name
  for (const x of split(w, h - 26, 'ur', p.ur2, Math.round(20 * S.urSize), Math.round(16 * S.urSize))) l.push({ parts: [['by2', p.by2], ...x.parts], fs: [12, ...x.fs] });
  return l;
}
function firstPages(p, W, H) {
  const w = W - 52, h = H - 64, z = S.arSize, y = S.urSize, hadithLike = p.h || SRC[p.src].g === 'hadith';
  const A = Math.round(30 * z), a = Math.round(23 * z), U = Math.round(20 * y), u = Math.round(16 * y);
  if (p.ar && !hadithLike)
    for (let k = 0; k <= 6; k++) {
      const fs = [A - (A - a) * k / 6, U - (U - u) * k / 6];
      if (fits(w, h, [['ar', p.ar], ['ur', p.ur]], fs)) return [{ parts: [['ar', p.ar], ['ur', p.ur]], fs }];
    }
  const noAr = hadithLike && !S.hadithAr && p.src !== 'masnoon', ar = p.ar && !noAr ? split(w, h, 'ar', p.ar, A, a) : [], ur = split(w, h, 'ur', p.ur, U, u);
  return hadithLike || p.src === 'masnoon' ? ur.concat(ar) : ar.concat(ur);
}
function slide(p, pg) {
  const s = el('div', 'slide' + (p.calm ? ' calm' : '')); s.style.background = p.calm ? MOODS.sukoon.c[0] : bg(p);
  pg.parts.forEach(([c, t], i) => { const d = el('div', c, t); d.style.fontSize = pg.fs[i] + 'px'; s.append(d); });
  return s;
}

/* ---------- audio ---------- */
const au = new Audio(); let auPost = null, auBtn = null, auI = 0;
function auStop() { au.pause(); au.volume = 1; if (auBtn) { setIcon(auBtn, 'play'); auBtn.classList.remove('on'); } const p = auPost; auPost = auBtn = null; if (p && p.at) p.at(-1); }
/* A post with a list of recordings. from = the one to begin with. A story also has at(n), told which one plays (-1 = stopped), end() and its own speed. */
function auToggle(p, b, from = 0) {
  if (auPost === p) return auStop();
  auStop(); auPost = p; auBtn = b; auI = from; setIcon(b, 'pause'); b.classList.add('on'); auPlay();
}
const auNext = new Audio(); auNext.preload = 'auto';
function auPlay() {
  const u = auPost.audio[auI], n = auPost.at && auPost.audio[auI + 1]; au.src = byReciter(u); au.playbackRate = auPost.rate && u.includes('/translations/') ? auPost.rate : 1; if (n) auNext.src = byReciter(n); if (auPost.at) auPost.at(auI); if (!auPost) return;
  au.play().catch(e => { if (e.name !== 'AbortError' && auPost) { auStop(); toast('Could not play the recitation, check your internet'); } });
}
au.onended = () => { if (auPost && ++auI < auPost.audio.length) auPlay(); else { const p = auPost; auStop(); if (p && p.end) p.end(); } };

/* ---------- a post ---------- */
function toggle(kind, p, b, force) {
  const list = kind === 'like' ? liked : saved, on = has(list, p);
  if (force && on) return;
  if (on) list.splice(list.findIndex(x => x.id === p.id), 1); else list.unshift(p);
  if (list.length > 1500) { list.shift(); return toast('This list is full. Remove some posts first.'); }
  if (on && kind === 'save') uncollect(p.id);
  store(kind === 'like' ? 'liked' : 'saved', list);
  document.querySelectorAll('.' + kind + '[data-id="' + CSS.escape(p.id) + '"]').forEach(x => x.classList.toggle('on', !on));
  b.classList.toggle('on', !on);
  if (kind === 'save') on ? toast('Removed from saved') : savedToast(p);
}
const shareText = p => { N ? N.share(plain(p)) : toast('Share'); };
const share = p => p.kind === 'video' ? shareText(p) : shareSheet(p);
function menu(p, node) {
  const sh = sheet('');
  const row = (t, f, c) => { const b = el('button', 'row ' + (c || ''), t); b.onclick = () => { closeLayer(); f(); }; sh.append(b); };
  if (p.img) {
    row('Save to a collection', () => collectSheet(p));
    row('Adjust crop', () => cropEditor(p.file, () => { document.querySelectorAll(`[data-post="${CSS.escape(p.id)}"].post`).forEach(x => x.replaceWith(postNode(p))); if (page === 'profile') drawProfile(); }));
    return row('Remove this photo', () => removePhoto(p, node), 'bad');
  }
  row('Copy text', () => { if (N) N.copy(plain(p)); toast('Copied'); });
  if (p.kind === 'video') row('Watch on YouTube', () => N && N.open('https://www.youtube.com/watch?v=' + p.v));
  if (p.kind !== 'tasbih' && p.kind !== 'scene') row('Save to a collection', () => collectSheet(p));
  row('Share', () => share(p));
  if (p.audio) row('Play recitation', () => auToggle(p, btn('play', '')));
  if (p.q) { row('Tafseer by Dr Israr Ahmed', () => openTafseer(p)); row('Word by word', () => openAyahWords(p)); }
  if (!p.kind) row('See only ' + SRC[p.src].n, () => openStory(p.src));
  if (p.ref || p.more) sh.append(el('p', 'note', [p.ref, p.more].filter(Boolean).join(' · ')));
}
function removePhoto(p) {
  if (N) N.deletePhoto(p.file);
  delete cropMap[p.file]; saveCrops();
  loadPhotos(); document.querySelectorAll(`[data-post="${CSS.escape(p.id)}"]`).forEach(x => x.remove());
  liked = liked.filter(x => x.id !== p.id); saved = saved.filter(x => x.id !== p.id); uncollect(p.id); store('liked', liked); store('saved', saved);
  toast('Photo removed'); drawStories(); if (page === 'profile') drawProfile();
}
function postNode(p) {
  const src = SRC[p.src], n = el('article', 'post'); n.dataset.post = p.id;
  const who = el('div', '', el('strong', '', p.who || (p.from ? BOOKS[p.from].n : src.n)), el('small', '', p.sub || (p.at ? 'YouTube' : ago(p.t))));
  n.append(el('div', 'ph', avatar(p.src), who, btn('dots', 'More options', () => menu(p, n))));
  const media = el('div', 'media'), dots = el('div', 'dots');
  let auB = null;
  const carousel = (slides) => {
    const sl = el('div', 'slides', ...slides);
    media.append(sl);
    if (slides.length > 1) {
      const c = el('div', 'count', '1/' + slides.length), ds = slides.map((_, i) => el('i', i ? '' : 'on'));
      if (slides.length <= 9) dots.append(...ds);
      media.append(c);
      sl.addEventListener('scroll', () => { const i = Math.round(Math.abs(sl.scrollLeft) / sl.clientWidth); c.textContent = (i + 1) + '/' + slides.length; ds.forEach((d, j) => d.classList.toggle('on', i === j)); }, { passive: true });
    }
  };
  if (p.img) {
    const fillIn = k => {
      const list = areas(k), box = Math.min(3, Math.max(.6, Math.min(...list.map(a => areaRatio(k, a)))));
      carousel(list.map(a => { const s = el('div', 'pslide', cropView(p.file, k, a, box)); s.style.aspectRatio = box; return s; }));
    };
    if (cropMap[p.file]) fillIn(cropMap[p.file]); else cropOf(p.file).then(fillIn, () => n.remove());
  } else if (p.kind && KINDS[p.kind]) media.append(KINDS[p.kind](p, n));
  else {
    const W = Math.min(document.documentElement.clientWidth, 700);
    carousel(pages(p, W, W * 1.25).map(x => slide(p, x)));
  }
  const like = btn('heart', 'Like', () => toggle('like', p, like), 'like' + (has(liked, p) ? ' on' : ''));
  const save = btn('save', 'Save', () => toggle('save', p, save), 'save' + (has(saved, p) ? ' on' : ''));
  like.dataset.id = save.dataset.id = p.id;
  let last = 0, tap = 0;
  media.addEventListener('click', () => {
    const t = Date.now();
    if (['tasbih', 'scene', 'video'].includes(p.kind)) return;
    clearTimeout(tap);
    if (t - last < 320) { toggle('like', p, like, true); const h = el('div', 'pop', svg('heart')); media.append(h); setTimeout(() => h.remove(), 800); last = 0; } else { last = t; if (p.q) tap = setTimeout(() => openAyah(p), 340); }
  });
  const left = el('div', '', like);
  if (!p.img) left.append(btn('share', 'Share', () => share(p)));
  if (p.audio) { auB = btn('play', 'Play recitation', () => auToggle(p, auB), 'play'); left.append(auB); }
  n.append(media, el('div', 'acts', left, dots, el('div', '', save)));
  n.classList.toggle('bare', !p.img && !p.kind); if (p.kind === 'tasbih' || p.kind === 'scene') save.hidden = like.hidden = true;
  const cap = el('div', 'cap');
  if (p.kind === 'video') cap.append(el('p', 'vt', p.title));
  if (p.q) { const b = el('button', 'taf', 'Tafseer: Dr Israr Ahmed'); b.onclick = () => openTafseer(p); cap.append(b); }
  if (p.text) {
    const t = el('p', 'txt cl', p.text), mo = el('button', 'mo', 'more');
    mo.onclick = () => { t.classList.remove('cl'); mo.remove(); };
    cap.append(t); if (p.text.length > 85) cap.append(mo);
  }
  const meta = [p.ref, p.more].filter(Boolean).join(' · ');
  if (meta) cap.append(el('p', 'meta', meta));
  const time = el('p', 'meta time', ago(p.t)); time.dataset.t = p.t; cap.append(time);
  n.append(cap);
  if (p.act && S.actions) n.append(actionRow(p));
  return n;
}
setInterval(() => document.querySelectorAll('.time').forEach(x => x.textContent = ago(+x.dataset.t)), 30000);

/* ---------- live queue: always a few downloaded posts ready ---------- */
let queue = [], busy = 0, fails = 0, retryAt = 0, sincePhoto = 0, photoGap = 2, waiters = [];
const anyOn = () => deck().some(on), rest = {};
/* The groups that are not ayahs, hadith or duas may have nothing to give (videos offline, today's portion read):
   then they sit out for a while and the next group takes the turn. */
function nextGroup() {
  const can = g => on(g) && !(rest[g] > Date.now()) && !(ONE_AT_A_TIME[g] && waiting(g)); let left = [];
  for (let round = 0; round < 2; round++) {
    left = bag.map((g, i) => i).filter(i => can(bag[i]) && apart2(asked, bag[i]));
    if (left.length) break;
    if (!round) bag = [...bag.filter(on).slice(0, 12), ...deck()];
  }
  if (!left.length) left = bag.map((g, i) => i).filter(i => can(bag[i]));                       // only one or two kinds are switched on
  if (!left.length) return null;
  const [g] = bag.splice(pick(left), 1); asked.push(g); if (asked.length > 6) asked.shift(); return g;
}
/* The mix: a bag with one round of turns, drawn at random. A kind does not come again within two posts, a Short not within three. */
let bag = [], asked = [], given = [];
const apart2 = (l, g) => !l.slice(g === 'video' ? -3 : -2).includes(g);
const kindOf = p => p.img ? 'photo' : p.g || p.src;
const gave = p => { if (p) { given.push(kindOf(p)); if (given.length > 6) given.shift(); } return p; };
/* Posts arrive in the order of their downloads: the first one that fits after the last posts is taken. */
function fitting() {
  const i = queue.findIndex(p => apart2(given, kindOf(p))); if (i >= 0) return i;
  if (!queue.length || busy && queue.length < 6) return -1;
  const k = queue.findIndex(p => kindOf(p) !== given[given.length - 1]); return Math.max(0, k);
}
const ONE_AT_A_TIME = { order: 1, word: 1 }, fetching = {};
const waiting = g => fetching[g] || queue.some(p => p.src === g) || [...document.querySelectorAll('#feed .post')].some(n => { const p = postOf.get(n); return p && p.src === g && !n.dataset.read; });
function fill() {
  while (busy < 3 && queue.length + busy < 7 && Date.now() >= retryAt) {
    const g = nextGroup();
    if (!g) { flushWaiters(); return; }
    busy++; fetching[g] = true;
    fetchFrom(pick(sourcesOf(g))).then(p => {
      fails = 0; status('');
      if (on(g)) queue.push(Object.assign(p, { g }));
      if (p.kind) return;
      recentPosts.unshift(p); recentPosts.length = Math.min(recentPosts.length, 40);
      clearTimeout(cacheT); cacheT = setTimeout(() => store('last', recentPosts), 3000);
    }, () => {
      if (!CORE.includes(g)) { rest[g] = Date.now() + 120000; if (navigator.onLine || DECK.some(x => CORE.includes(x) && on(x))) return; }
      fails++; if (fails >= 4) { retryAt = Date.now() + Math.min(30000, 3000 * (fails - 3)); offline(); }
    }).finally(() => { busy--; fetching[g] = false; flushWaiters(); if (Date.now() >= retryAt) fill(); });
  }
}
let recentPosts = load('last', []).filter(p => SRC[p.src]).map(english), cacheT;
function flushWaiters() { while (waiters.length) { const i = fitting(); if (i < 0 && !(Date.now() < retryAt || !busy && !anyOn())) return; waiters.shift()(i < 0 ? null : gave(queue.splice(i, 1)[0])); } }
function take() { fill(); const i = fitting(); if (i >= 0) { const p = gave(queue.splice(i, 1)[0]); fill(); return Promise.resolve(p); } return new Promise(r => { waiters.push(r); flushWaiters(); }); }
async function nextPost() {
  if (moodOn) return nextMoodPost();
  if (photos.length && S.photoEvery && ++sincePhoto > photoGap) {
    sincePhoto = 0; photoGap = 1 + rnd(2 * S.photoEvery - 1);           // random spacing, on average the chosen number
    const ph = await nextPhoto(); if (ph) return gave(ph);
  }
  const p = await take();
  return p || (!anyOn() ? nextPhoto() : null);
}
function status(m) {
  const s = $('#status'); s.hidden = !m; s.replaceChildren(m || '');
  if (m) { const b = el('button', '', 'Try again'); b.onclick = () => { retryAt = 0; fails = 0; fill(); more(); }; s.append(el('br'), b); }
}
function offline() {
  status('No internet connection. Trying again by itself.');
  const f = $('#feed'); if (moodOn) return;
  if (!f.children.length) recentPosts.slice(0, 15).forEach(p => f.append(postNode(p)));
}
addEventListener('online', () => { retryAt = 0; fails = 0; fill(); if (!$('#feed').children.length) more(); });

/* ---------- home feed ---------- */
let page = 'home', loading = false;
const atTop = () => scrollY < 130;
function insertTop(p) {
  const f = $('#feed'); if (!p) return;
  const old = p.img && f.querySelector(`[data-post="${CSS.escape(p.id)}"]`); if (old) old.remove();
  const n = postNode(p); n.classList.add('in'); f.prepend(n);
  while (f.children.length > 60) f.lastChild.remove();
}
async function more(n = 4) {
  if (loading) return; loading = true;
  const run = moodRun; let got = 0;
  for (let i = 0; i < n; i++) { const p = await nextPost(); if (run !== moodRun) { if (p && !p.mood) queue.unshift(p); break; } if (!p) break; got++; $('#feed').append(postNode(p)); }
  loading = false;
  if (run !== moodRun) return more();
  if ($('#feed').children.length < 3 && Date.now() < retryAt) setTimeout(more, retryAt - Date.now() + 200);
  else if (page === 'home' && endNear()) setTimeout(() => { if (page === 'home' && endNear()) more(); }, got ? 60 : Math.max(4000, retryAt - Date.now() + 200));
}
/* The observer below only tells when the end of the feed comes near, not that it still is: after a few short posts nothing would load any more. */
const endNear = () => { const r = $('#more').getBoundingClientRect(); return !document.hidden && r.height > 0 && r.top < innerHeight + 1200; };
new IntersectionObserver(e => { if (e[0].isIntersecting && page === 'home') more(); }, { rootMargin: '1200px' }).observe($('#more'));
document.addEventListener('visibilitychange', () => { if (document.hidden) { store('seen', seenList); store('last', recentPosts); } else if (page === 'home' && endNear()) more(); });
/* Like Instagram: a refresh replaces the whole feed with new posts, starting with three different kinds, each time others. */
let refreshing = null;
const fresh = g => { const i = queue.findIndex(p => p.g === g); return i < 0 ? fetchFrom(pick(sourcesOf(g))).catch(() => fetchFrom(pick(sourcesOf(g)))) : Promise.resolve(queue.splice(i, 1)[0]); };
function refresh() {
  return refreshing || (refreshing = (async () => {
    retryAt = 0; fails = 0;
    if (moodOn) return refreshMood();
    const run = moodRun, want = [...CORE, 'durood', 'sunnah'].filter(on).map(g => [Math.random(), g]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(x => x[1]);
    const got = (await Promise.all(want.map(g => fresh(g).catch(() => null)))).filter(Boolean);
    if (!want.length) { const p = await nextPost(); if (p) got.push(p); }
    if (run !== moodRun) { queue.unshift(...got.filter(p => !p.mood)); return; }
    if (got.length && got.length >= want.length) {
      auStop(); status(''); given = []; got.forEach(gave);
      $('#feed').replaceChildren(...got.map(postNode));
      if (page === 'home') scrollTo(0, 0);
      more();
    } else { queue.unshift(...got); toast('Could not load, check your internet'); }   // keep the current feed
  })().finally(() => refreshing = null));
}
{ // pull to refresh
  let y0 = null, d = 0, own = false; const box = $('#ptr'), can = () => page === 'home' && scrollY <= 0 && !$('#layer').children.length;
  const pull = by => { d = scrollY > 0 ? 0 : Math.max(0, Math.min(80, by * .45)); box.style.height = d + 'px'; }, drop = async () => { if (d > 48) { d = 0; box.style.height = '48px'; await refresh(); } box.style.height = 0; };
  addEventListener('touchstart', e => { y0 = can() ? e.touches[0].clientY : null; d = 0; own = true; }, { passive: true });
  addEventListener('touchmove', e => { if (y0 == null) return; pull(e.touches[0].clientY - y0); }, { passive: true });
  addEventListener('touchcancel', () => { y0 = null; own = false; box.style.height = 0; });
  addEventListener('touchend', () => { own = false; if (y0 == null) return; y0 = null; drop(); });
  /* A finger on YouTube's player is not reported to this page, so the phone tells how far it was pulled down; -1 = let go. */
  let far = false; window.onPull = by => { if (own || Date.now() - lastTouch < 300) far = false; else if (by >= 0) { if (can()) { far = true; pull(by); } } else if (far) { far = false; drop(); } };
}

/* ---------- stories ---------- */
const STORIES = ['advice', 'sunnah', 'remind', 'mercy', 'jannah', 'seerah', 'quran', 'qdua', 'masnoon', 'daily', 'zikr', 'selected', 'bukhari', 'muslim', 'tirmidhi', 'abudawud', 'nasai', 'ibnmajah', 'malik'];
const storySeen = new Set();
function drawStories() {
  const box = $('#stories'); box.replaceChildren();
  for (const id of circleOrder()) if (!S.circlesOff.includes(id)) box.append(circle(id));
  box.hidden = !box.children.length || !!moodOn;
}
/* The circles at the top: pages that open, the photos, and the sources as stories. Their order and which ones show is chosen in Settings. */
const circleIds = () => [...READERS.map(x => 'page:' + x[0]), 'photo', ...STORIES, ...S.topics.map(t => t.id)];
const circleOrder = () => { const all = circleIds(), kept = S.circles.filter(x => all.includes(x)); return kept.concat(all.filter(x => !kept.includes(x))); };
const circleName = id => id === 'photo' ? 'My Photos' : id.startsWith('page:') ? READERS.find(x => 'page:' + x[0] === id)[2] : SRC[id].n;
function circle(id) {
  if (id.startsWith('page:')) { const [k, src, t] = READERS.find(x => 'page:' + x[0] === id), b = el('button', 'story pin', avatar(src), el('span', '', t)); b.onclick = () => openReader(k); return b; }
  if (id !== 'photo') { const b = el('button', 'story' + (storySeen.has(id) ? ' seen' : ''), avatar(id), el('span', '', SRC[id].n)); b.onclick = () => openStory(id); return b; }
  const mine = el('button', 'story' + (photos.length ? '' : ' add'), avatar('photo'), el('span', '', photos.length ? 'My Photos' : 'Add photos'));
  if (photos.length) { const b = mine.querySelector('b'); b.replaceChildren(); b.style.backgroundImage = `url(/thumbs/${photos[0]})`; b.style.backgroundSize = 'cover'; } else mine.querySelector('b').replaceChildren(svg('plus'));
  mine.onclick = () => photos.length ? openStory('photo') : addPhotos();
  return mine;
}
function openStory(key) {
  closeLayer(); auStop(); storySeen.add(key);
  const v = el('div', 'sv'), bars = el('div', 'bars'), body = el('div'), sub = el('small');
  const head = el('div', 'sh', avatar(key), el('div', '', el('strong', '', SRC[key].n), sub), btn('x', 'Close', () => closeLayer()));
  v.append(body, bars, head); $('#layer').append(v);
  const get = () => key === 'photo' ? nextPhoto() : fetchFrom(key);
  let hist = [], pos = -1, pi = 0, prog = 0, dur = 1, hold = false, ready = false, prefetch = null, dead = false, lastT = performance.now();
  const swallow = q => { q.catch(() => {}); return q; };
  function show() {
    const it = hist[pos]; body.replaceChildren(); prog = 0; ready = true;
    if (it.p.img) { body.append(el('div', 'sp', cropView(it.p.file, cropMap[it.p.file], it.pg[pi], innerWidth / (innerHeight - 90)))); dur = 8; }
    else { const pg = it.pg[pi]; body.append(slide(it.p, pg)); dur = Math.min(30, 5 + pg.parts.reduce((s, x) => s + x[1].length, 0) / 16); }
    sub.textContent = it.p.sub || '';
    bars.replaceChildren(...it.pg.map((_, i) => { const b = el('i'); b.style.setProperty('--p', i < pi ? 1 : 0); return b; }));
  }
  async function next() {
    if (pos >= 0 && pi < hist[pos].pg.length - 1) { pi++; return show(); }
    if (pos < hist.length - 1) { pos++; pi = 0; return show(); }
    if (!ready && pos >= 0) return;
    ready = false; if (pos < 0) body.replaceChildren(el('i', 'spin'));
    try {
      const p = await (prefetch || get()); prefetch = null;
      if (dead) return; if (!p) return closeLayer();
      hist.push({ p, pg: p.img ? areas(cropMap[p.file]) : pages(p, innerWidth, innerHeight - 100) });
      if (hist.length > 30) hist.shift();
      pos = hist.length - 1; pi = 0; show();
      if (key !== 'photo') prefetch = swallow(get());
    } catch (e) { prefetch = null; if (dead) return; if (pos < 0) { closeLayer(); toast('Could not load, please try again'); } else { toast('Nothing more right now'); ready = true; prog = 0; } }
  }
  function prev() { if (pi) pi--; else if (pos > 0) { pos--; pi = 0; } if (pos >= 0) show(); }
  (function loop(t) {
    if (dead) return;
    const dt = Math.min(.1, Math.max(0, (t - lastT) / 1000)) || 0; lastT = t;
    if (ready && !hold && !document.hidden) { prog += dt / dur; const b = bars.children[pi]; if (b) b.style.setProperty('--p', Math.min(1, prog)); if (prog >= 1) next(); }
    requestAnimationFrame(loop);
  })(performance.now());
  let x0, y0, t0;
  body.addEventListener('pointerdown', e => { hold = true; x0 = e.clientX; y0 = e.clientY; t0 = Date.now(); });
  v.addEventListener('pointercancel', () => hold = false);
  v.addEventListener('pointerup', e => {
    if (!hold) return; hold = false;
    if (e.clientY - y0 > 90) return closeLayer();
    if (Date.now() - t0 < 300) e.clientX > innerWidth * .35 ? next() : prev();
  });
  onClose = () => { dead = true; drawStories(); };
  next();
}

/* ---------- layers: sheets, full pages ---------- */
let onClose = null;
function closeLayer() { const f = onClose; onClose = null; $('#layer').replaceChildren(); if (f) f(); }
function sheet(title) {
  closeLayer();
  const b = el('div', 'back'), s = el('div', 'sheet'); b.onclick = closeLayer;
  if (title) s.append(el('h2', '', title));
  $('#layer').append(b, s); return s;
}
function openPost(p, back) {
  closeLayer();
  const f = el('div', 'full', el('header', '', btn('back', 'Back', () => closeLayer()), 'Post'), postNode(p));
  $('#layer').append(f); onClose = () => { auStop(); if (page === 'profile') drawProfile(); if (back) back(); };
}
/* Android back button: returns true when the app handled it. */
window.onBack = () => { if ($('#layer').children.length) { closeLayer(); return true; } if (page !== 'home') { go('home'); return true; } return false; };

let postOf = new WeakMap();
const _postNode = postNode;
postNode = function (p) { const n = _postNode(p); postOf.set(n, p); if (ONE_AT_A_TIME[p.src]) readWatch.observe(n); return n; };
function redraw() { fonts(); document.querySelectorAll('#feed .post').forEach(n => n.replaceWith(postNode(postOf.get(n)))); }
let rw = innerWidth; addEventListener('resize', () => { if (innerWidth !== rw) { rw = innerWidth; redraw(); } });
/* From Maghrib to Fajr. Without a city: from 6 in the evening to 5 in the morning. */
function isNight(now = Date.now()) {
  const t = P.days && P.days[0], h = new Date(now).getHours();
  return t && t[0] && t[4] && new Date(t[2]).getDate() === new Date(now).getDate() ? now < t[0] || now >= t[4] : h >= 18 || h < 5;
}
function fonts() {
  const r = document.documentElement.style;
  r.setProperty('--ar', ARABIC_FONTS[S.arFont][1]); r.setProperty('--ur', URDU_FONTS[S.urFont][1]);
  r.setProperty('--arz', S.arSize); r.setProperty('--urz', S.urSize); r.setProperty('--url', URDU_FONTS[S.urFont][2] * S.gap); r.setProperty('--arl', 1.95 * S.gap); r.setProperty('--fw', S.bold ? 700 : 400);
  document.body.classList.toggle('simple', S.simple);
}

/* ---------- explore ---------- */
let filter = 'all', gLoading = 0;
function tile(p) {
  const b = el('button', 'tile'); b.dataset.post = p.id;
  if (p.img) {
    const i = el('img'), k = cropMap[p.file], a = k && areas(k)[0]; i.loading = 'lazy'; i.src = '/thumbs/' + p.file; i.alt = 'Photo';
    if (a && a[3] < 1) i.style.cssText = `width:${100 / a[2]}%;height:auto;max-width:none;object-fit:fill;position:absolute;left:${-a[0] / a[2] * 100}%;top:0;transform:translateY(${-a[1] * 100}%)`;
    b.append(i);
  } else if (p.kind === 'video') { const i = el('img'); i.loading = 'lazy'; i.src = thumbOf(p); i.alt = p.title; b.append(i, el('em', '', svg('play'))); }
  else { b.style.background = bg(p); b.append(el('span', 'ur', (p.kind === 'word' ? p.ar + ' : ' : '') + p.ur.slice(0, 110))); }
  b.onclick = () => openPost(p); return b;
}
function drawChips() {
  const c = $('#chips'); c.replaceChildren();
  for (const [k, t] of [['all', 'All'], ['quran', 'Quran'], ['hadith', 'Hadith'], ['dua', 'Duas'], ['video', 'Videos'], ...STORIES.filter(k => k !== 'quran').map(k => [k, SRC[k].n])]) {
    const b = el('button', 'chip' + (k === filter ? ' on' : ''), t);
    b.onclick = () => { filter = k; c.querySelectorAll('.on').forEach(x => x.classList.remove('on')); b.classList.add('on'); $('#grid').replaceChildren(); gLoading++; scrollTo(0, 0); gridMore(); };
    c.append(b);
  }
}
async function gridMore() {
  const run = ++gLoading; $('#gmore').hidden = false;
  const key = () => GROUPS[filter] ? pick(sourcesOf(filter)) : filter === 'all' ? pick(sourcesOf(pick(['quran', 'hadith', 'dua']))) : filter;
  const r = await Promise.all(Array.from({ length: 6 }, () => fetchFrom(key()).then(p => { if (run === gLoading && !$(`#grid [data-post="${CSS.escape(p.id)}"]`)) { $('#grid').append(tile(p)); return 1; } return 0; }, () => 0)));
  if (run !== gLoading) return;
  const got = r.reduce((a, b) => a + b, 0);
  if (!got) { $('#gmore').hidden = true; if (!$('#grid').children.length) toast('Could not load, check your internet'); return; }
  gLoading = run; gBusy = false;
  if (page === 'explore' && $('#gmore').getBoundingClientRect().top < innerHeight + 500 && $('#grid').children.length < 300) gridMore();
}
let gBusy = false;
addEventListener('scroll', () => { if (page === 'explore' && !gBusy && $('#gmore').getBoundingClientRect().top < innerHeight + 700) { gBusy = true; gridMore(); } }, { passive: true });

/* ---------- profile ---------- */
let tab = 'photos';
function drawProfile() {
  const P = $('#profile'); P.replaceChildren();
  const cnt = (n, t) => el('div', '', el('b', '', String(n)), t);
  const add = el('button', 'wide', 'Add photos'); add.onclick = addPhotos;
  P.append(el('div', 'me', avatar('photo'), cnt(photos.length, 'Photos'), cnt(liked.length, 'Liked'), cnt(saved.length, 'Saved')), add);
  const tabs = el('div', 'tabs');
  for (const [k, t] of [['photos', 'Photos'], ['liked', 'Liked'], ['saved', 'Saved']]) { const b = el('button', k === tab ? 'on' : '', t); b.onclick = () => { tab = k; drawProfile(); }; tabs.append(b); }
  P.append(tabs);
  if (tab === 'saved') return drawSaved(P);
  const list = tab === 'photos' ? photos.map(photoPost) : liked;
  if (importing && tab === 'photos') { const l = el('p', 'imp', importing); l.id = 'imp'; P.append(l); }
  if (!list.length) return P.append(el('p', 'empty', tab === 'photos' ? 'No photos yet. Add an album or some photos with the button above and they will keep appearing in your feed.' : 'Posts you like will appear here.'));
  const g = el('div', 'grid'), end = el('div'); let i = 0;
  const add60 = () => { g.append(...list.slice(i, i += 60).map(tile)); if (i >= list.length) end.remove(); };
  P.append(g, end); add60();
  if (i < list.length) new IntersectionObserver(e => { if (e[0].isIntersecting) add60(); }, { rootMargin: '900px' }).observe(end);
  if (tab === 'photos') {
    const all = el('button', 'wide bad', 'Remove all photos');
    all.onclick = () => { const s = sheet('Remove all ' + photos.length + ' photos from the app?'); s.append(el('p', 'note', 'The originals stay in your phone. Chosen folders are disconnected too.'));
      for (const [t, f, c] of [['Remove all', () => { N.clearPhotos(); for (const k in cropMap) delete cropMap[k]; saveCrops(); liked = liked.filter(x => !x.img); saved = saved.filter(x => !x.img); store('liked', liked); store('saved', saved); loadPhotos(); document.querySelectorAll('#feed [data-post^="ph"]').forEach(x => x.remove()); drawStories(); drawProfile(); toast('Photos removed'); }, 'bad'], ['Cancel', () => {}, '']]) { const b = el('button', 'row ' + c, t); b.onclick = () => { closeLayer(); f(); }; s.append(b); } };
    P.append(all);
  }
}

/* ---------- navigation ---------- */
const NAV = [['home', 'home', 'Home'], ['explore', 'search', 'Explore'], ['shorts', 'reels', 'Shorts'], ['add', 'plus', 'Add photos'], ['profile', 'user', 'Profile']];
const pos = {};
function go(p, quiet) {
  if (p === 'add') return addPhotos();
  if (p === page) { if (quiet) return; if (p === 'home') { if (atTop()) { const b = $('#ptr'); b.style.height = '48px'; refresh().then(() => b.style.height = 0); } else scrollTo({ top: 0, behavior: 'smooth' }); } else if (p === 'shorts') openReels('keep'); else scrollTo(0, 0); return; }
  pos[page] = scrollY; if (page === 'shorts') leaveReels(); page = p; auStop();
  document.body.classList.toggle('reels', p === 'shorts'); theme(); if (p === 'shorts') { if (N && N.awake) N.awake(true); } else awake();
  for (const x of ['home', 'explore', 'shorts', 'profile']) $('#' + x).hidden = x !== p;
  markNav();
  if (p === 'explore' && !$('#grid').children.length) gridMore();
  if (p === 'profile') drawProfile();
  if (p === 'shorts') openReels();
  scrollTo(0, pos[p] || 0);
}
const markNav = () => [...$('#nav').children].forEach(b => b.classList.toggle('on', b.dataset.k === page));
function drawNav() {
  if (!S.nav.includes('shorts')) S.nav.splice(2, 0, 'shorts');                                 // people who had the app before
  const order = [...S.nav.filter(k => NAV.some(x => x[0] === k)), ...NAV.map(x => x[0]).filter(k => !S.nav.includes(k))];
  $('#nav').replaceChildren(...order.filter(k => S.reels || k !== 'shorts').map(k => { const [, i, t] = NAV.find(x => x[0] === k), b = btn(i, t, () => go(k)); b.dataset.k = k; return b; })); markNav();
}
drawNav();
setIcon($('#gear'), 'gear'); $('#gear').onclick = settings; setIcon($('#mood'), 'smile'); $('#mood').onclick = moodSheet;

theme(); fonts(); loadPhotos(); S.topics.forEach(useTopic); drawStories(); drawChips(); if (N) N.syncFolders(); drawPrayer(); theme(); startExtras(); plan(); onOpened();
Promise.race([document.fonts.ready.then(() => Promise.all([...`${ARABIC_FONTS[S.arFont][1]},${URDU_FONTS[S.urFont][1]}`.split(',').filter(f => f !== 'serif'), 'Logo'].map(f => document.fonts.load('16px ' + f, 'ا')))), new Promise(r => setTimeout(r, 2500))]).then(() => { more(); });
