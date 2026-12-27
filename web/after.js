'use strict';
/* The website: loaded last. The feed, the sources, the readers and the settings are those of the app; this file gives them
   the pages of a website: a menu at the top, an opening picture, cards in columns, a sidebar, a search. */

/* ---------- cards in columns ---------- */
/* Every card keeps its column, so that opening a long text moves only the cards under it. */
const ROW = 6, GAP = 22;
const heightOfCard = n => n._span || 0;
function measure(n) { const h = Math.ceil((n.offsetHeight + GAP) / ROW); if (h !== n._span) { n._span = h; n.style.gridRowEnd = 'span ' + h; } }
const cardSize = new ResizeObserver(es => es.forEach(e => measure(e.target)));
function columnsOf(box) { const w = box.clientWidth, min = w < 700 ? 300 : 350; return Math.max(1, Math.min(6, Math.floor((w + GAP) / (min + GAP)))); }
function place(box, all) {
  const k = columnsOf(box); if (!box.clientWidth) return; if (k !== box._k) { box._k = k; box.style.setProperty('--cols', k); all = true; }
  const h = Array(k).fill(0), l = [...box.children]; if (all) l.forEach(n => n._col = null);
  for (const n of l) if (n._col == null) { measure(n); cardSize.observe(n); }
  for (const n of l) { if (n._col == null) { n._col = h.indexOf(Math.min(...h)); n.style.gridColumn = n._col + 1; } h[n._col] += heightOfCard(n); }
}
for (const box of document.querySelectorAll('.wall')) {
  new MutationObserver(m => place(box, m.some(x => x.removedNodes.length || x.nextSibling))).observe(box, { childList: true });
  new ResizeObserver(() => { if (columnsOf(box) !== box._k) place(box); }).observe(box);
}

/* ---------- one card ---------- */
const fold = (label, node) => { const b = el('button', 'lnk', label); node.hidden = true; b.setAttribute('aria-expanded', 'false'); b.onclick = () => { node.hidden = !node.hidden; b.setAttribute('aria-expanded', String(!node.hidden)); }; return b; };
postNode = function (p) {
  const src = SRC[p.src], n = el('article', 'post'), hadithLike = p.h || src.g === 'hadith' || p.src === 'masnoon', body = el('div', 'body'), extra = [];
  n.dataset.post = p.id; n.classList.toggle('bare', !p.img && !p.kind);
  n.append(el('div', 'ph', avatar(p.src), el('div', '', el('strong', '', p.who || (p.from ? BOOKS[p.from].n : src.n)), p.sub || p.ref ? el('small', '', p.sub || p.ref) : null), btn('dots', 'More options', () => menu(p, n))));
  if (p.img) {
    const media = el('div', 'media'); n.append(media);
    const fill = k => media.append(...areas(k).map(a => { const s = el('div', 'pslide', cropView(p.file, k, a, areaRatio(k, a))); s.style.aspectRatio = areaRatio(k, a); return s; }));
    if (cropMap[p.file]) fill(cropMap[p.file]); else cropOf(p.file).then(fill, () => n.remove());
  } else if (p.kind && KINDS[p.kind]) {
    n.append(el('div', 'media', KINDS[p.kind](p, n))); if (p.kind === 'video') body.append(el('p', 'vt', p.title));
  } else {
    if (p.ar && !hadithLike) { const a = el('div', 'ay', el('div', 'ar', p.ar)); a.style.background = p.calm ? MOODS.sukoon.c[0] : bg(p); if (p.q) { a.title = 'Open the tafseer'; a.classList.add('tap'); a.onclick = () => openAyah(p); } n.append(a); }
    const ur = el('div', 'ur', p.ur); body.append(ur);
    if (p.ur.length > 620) { ur.classList.add('cl'); const b = el('button', 'lnk', 'Read all'); b.onclick = () => { b.textContent = ur.classList.toggle('cl') ? 'Read all' : 'Show less'; }; extra.push(b); }
    if (p.ur2) body.append(el('p', 'by2', p.by2), el('div', 'ur ur2', p.ur2));
    if (p.ar && hadithLike && S.hadithAr) { const a = el('div', 'ar harr', p.ar); extra.push(fold('Arabic text', a)); extra.push(a); }
    if (p.text) { const t = el('div', 'ur txt', p.text); extra.push(fold('Explanation', t)); extra.push(t); }
  }
  if (p.q) { const b = el('button', 'lnk taf', 'Tafseer'); b.title = 'Dr Israr Ahmed'; b.onclick = () => openTafseer(p); extra.unshift(b); }
  if (extra.length) body.append(el('div', 'more2', ...extra));
  const meta = [p.sub && p.ref, p.more].filter(Boolean).join(' · '); if (meta) body.append(el('p', 'meta', meta));
  if (body.children.length) n.append(body);
  if (p.act && S.actions) n.append(actionRow(p));
  if (p.kind !== 'tasbih' && p.kind !== 'scene') {
    const like = btn('heart', 'Like', () => toggle('like', p, like), 'like' + (has(liked, p) ? ' on' : '')), save = btn('save', 'Save', () => toggle('save', p, save), 'save' + (has(saved, p) ? ' on' : '')), a = el('div', 'acts', like);
    like.dataset.id = save.dataset.id = p.id;
    if (!p.img) a.append(btn('share', 'Share', () => share(p)));
    if (p.audio) { const b = btn('play', 'Listen', () => auToggle(p, b), 'play'); a.append(b); }
    a.append(save); for (const b of a.children) b.title = b.getAttribute('aria-label'); n.append(a);
  }
  postOf.set(n, p); if (ONE_AT_A_TIME[p.src]) readWatch.observe(n);
  return n;
};

/* A wide screen needs more posts at a time, and goes on until the space below is filled. */
const near = s => { const box = $(s), h = Array(box._k || 1).fill(0); for (const n of box.children) if (n._col != null) h[n._col] += heightOfCard(n) * ROW; const r = box.getBoundingClientRect(); return r.width > 0 && r.top + Math.min(...h) < innerHeight + 1200; };
let scrolled = 0;
addEventListener('scroll', () => { if (scrolled) return; scrolled = setTimeout(() => { scrolled = 0; if (page === 'home' && near('#feed')) more(); if (page === 'explore' && !gBusy && near('#grid')) { gBusy = true; gridMore(); } }, 150); }, { passive: true });
const moreOfApp = more; let retryMore = 0;
more = async function (n) {
  if (loading) return; const had = $('#feed').children.length;
  await moreOfApp(n || Math.max(4, columnsOf($('#feed')) * 2)); clearTimeout(retryMore);
  if (page === 'home' && near('#feed') && !loading && !(moodOn && !moodList.length)) retryMore = setTimeout(more, $('#feed').children.length > had ? 0 : 4000);
};

/* ---------- menu, theme, search ---------- */
const PAGES = [['home', 'Home'], ['explore', 'Explore'], ['shorts', 'Shorts'], ['profile', 'My library']];
drawNav = function () {
  $('#nav').replaceChildren(...PAGES.filter(x => S.reels || x[0] !== 'shorts').map(([k, t]) => { const b = el('button', '', t); b.dataset.k = k; b.onclick = () => visit(k); return b; })); markNav();
};
const noLayer = () => { onClose = null; auStop(); $('#layer').replaceChildren(); };
function visit(k) { noLayer(); go(k); }
$('#brand').onclick = () => visit('home');
const drawDark = () => setIcon($('#dark'), document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon');
$('#dark').onclick = () => { S.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; saveSettings(); theme(); };
new MutationObserver(drawDark).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
$('#fresh').onclick = async e => { const b = e.target; b.disabled = true; b.textContent = 'Loading'; await refresh().catch(() => 0); b.disabled = false; b.textContent = 'New posts'; };
scrollTo = (of => function (x, y) {                                     // new posts keep the place of the feed instead of jumping to the very top
  if (refreshing && x === 0 && y === 0) return $('#fresh').scrollIntoView({ block: 'center' }); return typeof x === 'object' ? of.call(window, x) : of.call(window, x, y);
})(window.scrollTo);
$('#search').onsubmit = async e => {
  e.preventDefault(); const q = $('#q').value.trim(); if (!q) return; $('#q').blur();
  toast('Searching'); let ix; try { ix = await loadIndex(); } catch (x) { return toast('Could not open the search. Check your internet.'); }
  const l = guesses(ix, q); if (!l.length) return toast('Nothing was found. Try another word, in Urdu if you can.');
  for (const x of [...shown]) if (x.startsWith('find.')) shown.delete(x);
  useTopic({ id: 'find', n: q, w: l[0][0], c: 0 }); noLayer(); explore('find', true);
};

/* ---------- opening picture: the sky of this hour, an ayah, the prayer times ---------- */
function drawSky() {
  const t = P.days && P.days[0], now = Date.now(), h = new Date().getHours() + new Date().getMinutes() / 60, H = 36e5;
  const day = t && t[1] ? [t[1], t[4]] : [6, 18].map(x => new Date().setHours(x, 0, 0, 0)), part = (now - day[0]) / (day[1] - day[0]);
  const kind = Math.abs(now - day[0]) < H ? 'dawn' : Math.abs(now - day[1]) < H ? 'dusk' : part > 0 && part < 1 ? 'day' : 'night';
  $('#hero').dataset.sky = kind; const x = kind === 'night' ? ((h + 6) % 24) / 12 : part, o = $('#orb');
  const a = Math.max(.04, Math.min(.96, x)); o.setAttribute('cx', 330 + a * 940); o.setAttribute('cy', 330 - Math.sin(a * Math.PI) * 270);
}
async function drawVerse() {
  const box = $('#verse'), all = [...TOPICS.mercy.q, ...MOODS.sukoon.q, ...QDUA.map(([s, a, b]) => [s, a, b || a])].filter(x => x[1] === x[2]);
  for (let i = 0; i < 6; i++) try {
    const [s, a] = pick(all), p = Object.assign(await ayahs(s, a), { id: `q${s}:${a}`, src: 'quran', t: Date.now() }); if (p.ar.length > 170 && i < 5) continue;
    const play = el('button', 'pill', svg('play'), 'Listen'), taf = el('button', 'pill', 'Tafseer'), send = el('button', 'pill', 'Share');
    const icon = btn('play', ''); play.onclick = () => auToggle(p, icon); new MutationObserver(() => play.replaceChildren(svg(icon.classList.contains('on') ? 'pause' : 'play'), icon.classList.contains('on') ? 'Stop' : 'Listen')).observe(icon, { attributes: true, attributeFilter: ['class'] });
    taf.onclick = () => openTafseer(p); send.onclick = () => share(p);
    return box.replaceChildren(el('div', 'ar', p.ar), el('div', 'ur', p.ur), el('p', 'ref', p.ref), el('div', 'pills', play, taf, send));
  } catch (e) { /* the next one */ }
  box.replaceChildren(el('div', 'ar', 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ'));
}
const drawPrayerOfApp = drawPrayer;
drawPrayer = function () {
  drawPrayerOfApp(); const box = $('#times'); box.hidden = !S.prayBar; drawSky();
  const date = el('div', 'date', el('b', '', hijriText()), el('span', '', new Date().toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' }))), n = nextPrayer();
  if (!P.days || !n) { const b = el('button', 'pill', 'Choose your city'); b.onclick = cityPage; return box.replaceChildren(date, el('p', '', 'See today’s prayer times here.'), b); }
  const m = Math.ceil((n[0] - Date.now()) / 60000), left = m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : m + ' min', city = el('button', 'lnk', P.city); city.onclick = prayerSheet;
  box.replaceChildren(date, el('p', 'nx', `${PRAYERS[n[1]]} in `, el('b', '', left)), el('div', 'tl', ...P.days[0].map((t, i) => el('div', n[1] === i && (n[0] === t || i === 0) ? 'on' : '', el('span', '', PRAYERS[i]), el('b', '', t ? clock(t) : '–')))), city);
};
setInterval(() => drawPrayer(), 20000);

/* ---------- read and learn ---------- */
drawStories = function () {
  const box = $('#stories'); box.replaceChildren();
  for (const id of circleOrder()) if (!S.circlesOff.includes(id)) { const c = circle(id); c.classList.add('tilelink'); box.append(c); }
  $('#learn').hidden = !box.children.length || !!moodOn; box.hidden = false;
};
$('#allshort').onclick = e => { e.target.textContent = $('#stories').classList.toggle('open') ? 'Show fewer' : 'Show all'; };
const setMoodOfApp = setMood;
setMood = function (k) { setMoodOfApp(k); $('#learn').hidden = !!k; $('#hero').hidden = !!k; $('#stories').hidden = false; };

/* ---------- explore: everything by kind ---------- */
const SHELVES = () => [['', ['all', 'quran', 'hadith', 'dua', 'video']], ['My topics', S.topics.map(t => t.id)], ['Reminders', ['advice', 'sunnah', 'remind', 'mercy', 'jannah', 'seerah']], ['Duas', ['qdua', 'masnoon', 'daily', 'zikr']], ['Hadith books', ['selected', ...Object.keys(BOOKS)]]];
const shelfName = k => ({ all: 'Everything', quran: 'Quran', hadith: 'All hadith', dua: 'All duas', video: 'Shorts' })[k] || SRC[k].n;
drawChips = function () {
  $('#chips').replaceChildren(...SHELVES().filter(x => x[1].length).map(([t, l]) => el('div', 'shelf', t ? el('h3', '', t) : null, ...l.map(k => { const b = el('button', k === filter ? 'on' : '', shelfName(k)); b.onclick = () => explore(k, true); return b; }))));
  $('#exname').textContent = filter === 'find' ? `Results for “${SRC.find.n}”` : shelfName(filter);
};
function explore(k, again) {
  if (k === filter && !again && page === 'explore') return;
  filter = k; drawChips(); $('#grid').replaceChildren(); gLoading++; gBusy = false; if (page === 'explore') { scrollTo(0, 0); gridMore(); } else go('explore');
}
openStory = function (k) { noLayer(); if (k === 'photo') { tab = 'photos'; return go('profile'); } explore(k, true); };
gridMore = async function () {
  const run = ++gLoading, key = () => GROUPS[filter] ? pick(sourcesOf(filter)) : filter === 'all' ? pick(sourcesOf(pick(['quran', 'hadith', 'dua']))) : filter; $('#gmore').hidden = false;
  const got = (await Promise.all(Array.from({ length: Math.max(6, columnsOf($('#grid')) * 2) }, () => { const k = key(); return fetchFrom(k).then(p => { if (run !== gLoading || $(`#grid [data-post="${CSS.escape(p.id)}"]`)) return 0; $('#grid').append(postNode(Object.assign(p, { src: p.src || k }))); return 1; }, () => 0); }))).reduce((a, b) => a + b, 0);
  if (run !== gLoading) return; gBusy = false;
  if (!got) { $('#gmore').hidden = true; if (!$('#grid').children.length) toast('Could not load, check your internet'); return; }
  if (page === 'explore' && near('#grid') && $('#grid').children.length < 300) gridMore();
};

/* ---------- my library ---------- */
const drawProfileOfApp = drawProfile;
drawProfile = function () { drawProfileOfApp(); $('#profile').prepend(el('h2', '', 'My library')); };
addPhotos = function () {
  const s = sheet('Add photos'), one = (t, d, f) => { const b = el('button', 'row two', el('b', '', t), el('small', '', d)); b.onclick = () => { closeLayer(); f(); }; s.append(b); };
  one('Choose photos', 'Pick one or more pictures', () => N.pickPhotos());
  one('Choose a folder', 'Adds every picture in a folder, where the browser allows it', () => N.pickFolder());
  s.append(el('p', 'note', 'Your pictures stay in this browser. They are not uploaded, and nobody else who opens this site sees them. If you clear the data of the browser, they are gone from here.'));
};

/* ---------- windows ---------- */
const sheetOfApp = sheet;
sheet = function (t) { const s = sheetOfApp(t), x = btn('x', 'Close', () => closeLayer(), 'sx'); s.prepend(x); s.setAttribute('role', 'dialog'); return s; };

/* ---------- settings ---------- */
const WEB_NOTE = 'On this website, notifications come only while it is open in the browser. For reminders that always come, use the Android app.';
const sectionsOfApp = sections, NOT_HERE = ['Your own channels', 'Buttons at the bottom'];              // a website cannot read YouTube by itself, and its menu is at the top
sections = function () {
  return sectionsOfApp().map(([t, icon, small, items]) => {
    items = items.filter(x => !NOT_HERE.includes(x[0])).map(x => [x[0].replace('Circles at the top', 'Read and learn: order and choice').replace('Prayer time on home screen', 'Prayer times on the home page'), ...x.slice(1)]);
    if (['Prayer and reminders', 'Durood', 'Special days and fasts'].includes(t)) items = [['', 'notification', () => el('p', 'note', WEB_NOTE)], ...items];
    return [t, icon, t === 'Videos' ? 'Channels, topics, sound, play by itself' : t === 'Look' ? 'Dark, colours, order of the home page' : small, items];
  });
};
/* The app speaks of circles at the top; here they are the links under "Read and learn". */
const APP_WORDS = [['Circles at the top', 'Read and learn'], ['Choose circles and their order', 'Choose what shows, and the order'], ['is now the first circle at the top', 'is now first under Read and learn'], ['Tick a circle to show it', 'Tick one to show it'], ['Name of the circle', 'Name'], ['It also becomes a circle at the top', 'It also shows under Read and learn'], ['in the phone settings', 'in the settings of the browser'], ['on this phone', 'in this browser'], ['on your phone', 'in your browser'], ['in this app on your phone', 'in this browser']];
new MutationObserver(ms => { for (const m of ms) for (const a of m.addedNodes) { const w = document.createTreeWalker(a, NodeFilter.SHOW_TEXT); for (let t = a.nodeType === 3 ? a : w.nextNode(); t; t = w.nextNode()) for (const [x, y] of APP_WORDS) if (t.data.includes(x)) t.data = t.data.replace(x, y); } }).observe($('#layer'), { childList: true, subtree: true });
const BLOCKED = 'Notifications are off. If you want them, allow them for this site in the settings of the browser.';
window.onNotify = on => { P = prayer(); if (!on && $('.pt')) prayerSheet(); redoSettings(); toast(on ? 'On. Keep this site open in the browser to be notified.' : BLOCKED); };
window.onDaily = ok => { Q = prayer(); if (!ok) redoSettings(); toast(ok ? 'On. It comes at this time if the site is open.' : BLOCKED); };
window.onPlan = ok => toast(ok ? 'On. It comes at its time if the site is open.' : BLOCKED);

/* ---------- addresses and the back button ---------- */
/* Each page has its own address. An open window is one more step, so that Back closes it. */
const addressOf = p => p === 'home' ? location.pathname : '#' + p, isOpen = () => $('#layer').children.length > 0;
const goOfApp = go; let quietPop = false;
go = function (p, quiet) { const was = page; goOfApp(p, quiet); if (page !== was) history.pushState({}, '', addressOf(page)); };
const arm = () => { if (isOpen() && !(history.state && history.state.layer)) history.pushState({ layer: 1 }, ''); };
addEventListener('click', () => { if (isOpen()) arm(); else if (history.state && history.state.layer) { quietPop = true; history.back(); } });
addEventListener('popstate', () => {
  if (quietPop) { quietPop = false; return; }
  if (isOpen()) { closeLayer(); return arm(); }
  const p = location.hash.slice(1) || 'home'; if (PAGES.some(x => x[0] === p) && p !== page) goOfApp(p, true);
});

/* ---------- Shorts ---------- */
/* Some browsers do not start a video with sound by itself. It then starts silent, and the speaker button turns the sound on. */
let stuck = null, stuckAt = 0;
setInterval(() => {
  const r = reelNow(); if (!r || !r.ready || !r.play || reels.paused || document.hidden || r.state === 1 || r.state === 3 || r.state === 0 || isOpen()) { stuck = null; return; }
  if (stuck !== r) { stuck = r; stuckAt = Date.now(); return; }
  if (Date.now() - stuckAt < 1500 || !S.reelSound) return;
  S.reelSound = false; reels.list.forEach(x => x.sound()); r.cmd('playVideo'); toast('Tap the speaker for sound');
}, 500);
const openReelsOfApp = openReels;
openReels = function (again) { openReelsOfApp(again); if (!$('#shorts .steps')) $('#shorts').append(el('div', 'steps', btn('back', 'Previous', () => reelStep(-1)), btn('back', 'Next', () => reelStep(1)))); };

/* ---------- keyboard ---------- */
addEventListener('keydown', e => {
  if (e.key === 'Escape' && isOpen()) return closeLayer(); if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  if (page === 'shorts' && !isOpen() && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); reelStep(e.key === 'ArrowDown' ? 1 : -1); }
  if (e.key === '/') { e.preventDefault(); $('#q').focus(); }
});

drawNav(); drawDark(); drawStories(); drawChips(); drawPrayer(); drawVerse();
{ const p = location.hash.slice(1); if (p !== 'home' && PAGES.some(x => x[0] === p)) goOfApp(p, true); }
