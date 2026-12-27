'use strict';
/* Reading pages of their own: the Quran word by word, the words of the prayer, and the seerah in order. */

const retry = (F, m, fn) => { const b = el('button', 'wide', 'Try again'); b.onclick = fn; F.replaceChildren(el('p', 'empty', m), b); };
const NO_NET = 'Could not load. Check your internet.';
function listRow(no, title, small, fn, done) {
  const b = el('button', 'sr', el('span', 'no' + (done ? ' ok' : ''), done ? '✓' : no), el('span', '', el('b', '', title), small ? el('small', '', small) : null)); b.onclick = fn; return b;
}
/* Opens a page whose Back button returns to another page instead of the home screen. */
function pageFrom(back, title, ...btns) { onClose = null; const F = fullPage(title, ...btns); onClose = () => { auStop(); back(); }; return F; }
const leaveTo = fn => { onClose = null; auStop(); fn(); };

/* ---------- word by word (Quran.com) ---------- */
const PAUSE_ART = /[\uE000-\uF8FF\uFEFF\u200B\u200F\u2002]/g;       // private signs that the app's fonts do not have
/* One ayah as [[Arabic, Urdu meaning or ''], ...]. A meaning is left out where none is published or where it stands at the wrong word. */
function verseWords(v) {
  const skip = WBW_SKIP[v.verse_key] || [], ar = S.arFont === 'amiri' ? 'text_uthmani' : 'text_indopak';
  return v.words.filter(w => w.char_type_name === 'word').map((w, i) => {
    const t = w.translation || {}, ok = t.language_name === 'urdu' && !skip.includes(0) && !skip.includes(i + 1);
    return [clean((w[ar] || w.text_uthmani).replace(PAUSE_ART, '')), ok ? clean(t.text) : ''];
  });
}
const WORDS_Q = 'language=ur&words=true&word_fields=text_uthmani,text_indopak';
const verseOf = (s, a) => getJSON(`/qc/verses/by_key/${s}:${a}?${WORDS_Q}`).then(j => j.verse);
const tiles = l => el('div', 'wt', ...l.map(([ar, ur, note]) => el('div', '', el('div', 'ar', ar), note || null, ur ? el('div', 'ur', ur) : null)));
/* The words of the ayahs of a post. */
function wordsBox(p) {
  const [s, a, b] = p.q, box = el('div', 'wp', el('i', 'spin'));
  const get = () => Promise.all(Array.from({ length: b - a + 1 }, (_, i) => verseOf(s, a + i))).then(l => box.replaceChildren(...l.map(v => tiles(verseWords(v))), el('p', 'note', 'Meanings of the words: Quran.com')),
    () => { const m = el('button', 'wide', 'Try again'); m.onclick = () => { box.replaceChildren(el('i', 'spin')); get(); }; box.replaceChildren(el('p', 'note', 'Could not load the words. Check your internet.'), m); });
  get(); return box;
}
function openAyahWords(p) {
  const [s, a, b] = p.q, F = fullPage('Word by Word'), t = el('button', 'wide', 'Tafseer: Dr Israr Ahmed'), all = el('button', 'wide', 'Open the whole surah word by word');
  t.onclick = () => openTafseer(p); all.onclick = () => openSurah(s, a);
  F.append(el('h2', '', `Surah ${SURAHS[s - 1][0]} (${s}:${a}${b > a ? '-' + b : ''})`), el('div', 'ar', p.line || p.ar), el('div', 'ur tr', p.tr || p.ur), wordsBox(p), t, all);
}
/* On the tafseer page: the words themselves, or a button for them. */
function wordsHere(p) {
  if (S.tapAyah === 'both') return wordsBox(p);
  const b = el('button', 'wide', 'Word by word'); b.onclick = () => b.replaceWith(wordsBox(p)); return b;
}
const openAyah = p => S.tapAyah === 'words' ? openAyahWords(p) : openTafseer(p);

function openSurahs() {
  const F = fullPage('Word by Word'), at = load('wbw', null), i = el('input', 'find'), l = el('div'); i.type = 'search'; i.placeholder = 'Search for a surah by name or number';
  F.append(i, l);
  const show = () => {
    const q = flat(i.value.trim()).replace(/ /g, ''); l.replaceChildren();
    if (!q && at) l.append(el('h3', 'sec', 'Where you stopped'), listRow(at[0], SURAHS[at[0] - 1][0], 'Ayah ' + at[1], () => leaveTo(() => openSurah(...at))), el('h3', 'sec', 'All surahs'));
    SURAHS.forEach((x, k) => { if (!q || String(k + 1) === q || flat(x[0]).replace(/ /g, '').includes(q)) l.append(listRow(k + 1, x[0], x[1] + ' ayahs', () => leaveTo(() => openSurah(k + 1, 1)))); });
    if (!l.children.length) l.append(el('p', 'empty', 'No such surah'));
  };
  i.oninput = show; show();
}
const placeWatch = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && e.target.isConnected) store('wbw', e.target._at); }), { rootMargin: '-35% 0px -60% 0px' });
const PAGE = 10;
function openSurah(s, from = 1) {
  const [name, count] = SURAHS[s - 1], last = Math.ceil(count / PAGE) - 1;
  const jump = btn('search', 'Go to an ayah', () => {
    const w = prompt2(`Go to an ayah of ${name} (1 to ${count})`, n => { const k = Math.round(+n); if (!(k >= 1 && k <= count)) return toast(`Choose a number from 1 to ${count}`); w(); leaveTo(() => openSurah(s, k)); });
  });
  const F = pageFrom(openSurahs, name, jump), list = el('div'), end = el('div', 'wp'), before = el('button', 'wide', 'Earlier ayahs');
  let lo = Math.floor((from - 1) / PAGE), hi = lo - 1, busy = false, first = true;
  F.append(before, list, end);
  const block = (v, ur, two) => {
    const n = v.verse_number, p = { q: [s, n, n], ar: '', ur, audio: [recitation(s, n)] }, w = verseWords(v), b = btn('play', 'Play recitation', () => auToggle(p, b), 'play'), t = el('button', 'taf', 'Tafseer: Dr Israr Ahmed');
    p.ar = w.map(x => x[0]).join(' '); t.onclick = () => { onClose = null; auStop(); openTafseer(p); onClose = () => openSurah(s, n); };
    const c = el('div', 'ri', el('div', 'rh', el('span', 'no', n), el('strong', '', `${s}:${n}`), b), tiles(w), el('div', 'ur', ur), two ? el('div', 'ur ur2', two) : null, t); c._at = [s, n]; placeWatch.observe(c); return c;
  };
  async function get(k) {
    const list = Array.from({ length: Math.min(PAGE, count - k * PAGE) }, (_, i) => k * PAGE + i + 1);
    const [j, [ur, by], two] = await Promise.all([getJSON(`/qc/verses/by_chapter/${s}?${WORDS_Q}&per_page=${PAGE}&page=${k + 1}`), translated(s, list), second(s, list)]);
    if (j.verses.length !== list.length) throw new Error('wrong page');
    return [j.verses.map((v, i) => block(v, ur[i], two && two[0][i])), by + (two ? '; second: ' + two[1] : '')];
  }
  async function add(up) {
    const k = up ? lo - 1 : hi + 1; if (busy || k < 0 || k > last) return; busy = true;
    if (!up) end.replaceChildren(el('i', 'spin'));
    try {
      const [l, by] = await get(k); if (!F.isConnected) return;
      if (up) { const h = F.parentNode.scrollHeight; list.prepend(...l); lo = k; F.parentNode.scrollTop += F.parentNode.scrollHeight - h; } else { list.append(...l); hi = k; }
      before.hidden = lo === 0; end.replaceChildren(el('p', 'note', 'Translation: ' + by + '. Meanings of the words: Quran.com. A word without a meaning has none there that could be trusted.'));
      if (first) { first = false; store('wbw', [s, from]); const c = list.children[(from - 1) % PAGE]; if (from > 1 && c) F.parentNode.scrollTop = c.offsetTop - 52; }
      if (hi === last && s < 114) { const n = el('button', 'wide', 'Next: ' + SURAHS[s][0]); n.onclick = () => leaveTo(() => openSurah(s + 1, 1)); end.append(n); }
    } catch (e) { if (!F.isConnected) return; const b = el('button', 'wide', 'Try again'); b.onclick = () => { busy = false; add(up); }; if (up) toast(NO_NET); else end.replaceChildren(el('p', 'empty', NO_NET), b); if (!up) return; }
    busy = false; if (!up && end.getBoundingClientRect().top < innerHeight) add();
  }
  before.hidden = lo === 0; before.onclick = () => add(true);
  new IntersectionObserver(e => { if (e[0].isIntersecting && !first) add(); }, { rootMargin: '900px' }).observe(end);
  add();
}
/* A small form at the bottom of the screen, over the page that is open. Returns the function that closes it. */
function prompt2(title, done) {
  const b = el('div', 'back'), i = el('input'), f = el('form', 'nf', i, el('button', '', 'Go')), s = el('div', 'sheet', el('h2', '', title), f), close = () => { b.remove(); s.remove(); };
  i.type = 'number'; i.inputMode = 'numeric'; b.onclick = close; f.onsubmit = e => { e.preventDefault(); done(i.value); }; $('#layer').append(b, s); i.focus(); return close;
}

/* ---------- the words of the prayer ---------- */
/* No text is kept here. a and u say where the Arabic and the Urdu translation stand: words from..to of a numbered hadith, or a
   checked dua. w names, for each word, the word of the Quran whose published meaning is shown; ~ = there it has another form. */
const SALAH = [
  { t: 'Takbir', s: 'At the start and between the positions', a: ['bukhari', 795, 53, 55], w: '2:20#16 6:78#9', h: ['bukhari', 757] },
  { t: 'Opening praise', s: 'After the first takbir', a: ['ibnmajah', 806, 36, 46], u: ['ibnmajah', 806, 34, 60], h: ['ibnmajah', 806],
    w: '21:87#19 3:26#2 ~13:13#3 67:1#1 ~55:78#2 6:100#13 ~72:3#3 1:7#8 7:59#13 ~7:59#14' },
  { t: 'Seeking refuge', s: 'Before the recitation', a: ['bukhari', 6115, 55, 60], w: '2:67#15 16:98#5 16:98#6 16:98#7 16:98#8', q: [16, 98, 98] },
  { t: 'Surah Al-Fatihah', s: 'In every rak’ah', q: [1, 1, 7], h: ['bukhari', 756] },
  { t: 'Surah Al-Ikhlas', s: 'A short surah that can follow Al-Fatihah', q: [112, 1, 4], h: ['bukhari', 5013] },
  { t: 'Ruku', s: 'While bowing', a: ['nasai', 1046, 38, 41], u: 'd18', w: '17:1#1 2:258#16 69:52#4', h: ['nasai', 1046] },
  { t: 'Rising from ruku', s: 'While standing up again', a: 'd19', u: 'd19', w: '3:181#2 2:20#16 3:129#9 ~1:2#1 2:127#8 28:9#7 1:2#1', h: ['bukhari', 795] },
  { t: 'Sujud', s: 'In prostration', a: ['nasai', 1046, 46, 49], u: 'd20', w: '17:1#1 2:258#16 87:1#4', h: ['nasai', 1046] },
  { t: 'Between the two sujud', s: 'While sitting', a: ['ibnmajah', 897, 61, 67], u: 'd21', w: '71:28#1 71:28#2 71:28#3 71:28#1 71:28#2 71:28#3', h: ['ibnmajah', 897] },
  { t: 'Tashahhud', s: 'While sitting after two rak’ahs and at the end', a: ['bukhari', 1202, 53, 81], u: ['bukhari', 1202, 118, 186], h: ['bukhari', 1202],
    w: '~4:86#3 2:22#20 ~2:157#3 7:32#9 4:94#15 2:252#5 4:133#4 3:68#8 ~11:73#6 11:73#7 11:73#8 4:94#15 2:91#12 2:7#5 7:194#7 11:73#7 3:46#7 6:19#28 2:26#5 3:18#4 3:18#5 3:18#6 2:20#16 ~6:19#28 2:26#5 3:144#2 19:2#4 5:55#4' },
  { t: 'Durood', s: 'After the tashahhud at the end', a: ['bukhari', 3370, 80, 114], u: ['bukhari', 3370, 216, 295], h: ['bukhari', 3370],
    w: '3:26#2 ~33:43#3 2:143#7 3:144#2 2:7#5 2:49#4 3:144#2 2:13#5 ~33:43#3 2:143#7 2:127#3 2:7#5 2:49#4 2:127#3 2:127#11 11:73#13 ~50:1#3 3:26#2 ~7:137#10 2:143#7 3:144#2 2:7#5 2:49#4 3:144#2 2:13#5 ~7:137#10 2:143#7 2:127#3 2:7#5 2:49#4 2:127#3 2:127#11 11:73#13 ~50:1#3' },
  { t: 'Dua before the salam', s: 'Taught to Abu Bakr (RA)', a: 'd22', u: 'd22', h: ['bukhari', 834],
    w: '3:26#2 28:16#3 28:16#4 28:16#5 4:10#6 3:41#17 1:7#8 3:135#13 3:135#14 3:135#15 2:127#12 3:16#6 71:28#3 2:268#8 2:4#8 4:81#6 ~23:118#4 2:127#11 2:127#12 18:58#2 26:9#5' },
  { t: 'Salam', s: 'To the right and to the left', a: ['ibnmajah', 914, 41, 45], w: '4:94#15 7:46#14 ~11:73#6 11:73#7', h: ['ibnmajah', 914] },
];
async function saidText(at, lang) {
  if (typeof at === 'string') { const x = (await duaFile('Duas.json')).duas.find(d => 'd' + d.id === at); return clean(lang === 'ara' ? x.arabic : x.translation_urdu); }
  const [b, n, from, to] = at, t = (await gh('fawazahmed0/hadith-api', HADITH_AT, `editions/${lang}-${b}/${n}.min.json`)).hadiths[0].text;
  return clean(t.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().split(' ').slice(from, to).join(' ').replace(/[\u200E\u200F.”“»«"]/g, '')).replace(/،$/, '');
}
const quranWords = load('qwords', {});
async function quranWord(ref) {                              // [Arabic, meaning] of one word of the Quran, kept after the first time
  if (quranWords[ref]) return quranWords[ref];
  const [v, i] = ref.split('#'), [s, a] = v.split(':'), w = (await verseOf(s, a)).words.filter(w => w.char_type_name === 'word')[i - 1];
  if (!w || w.translation.language_name !== 'urdu') throw new Error('no meaning');
  return quranWords[ref] = [clean(w.text_uthmani), clean(w.translation.text)];
}
async function salahPart(x) {
  const out = [], q = x.q && !x.a;
  if (q) {
    const [s, a, b] = x.q, list = Array.from({ length: b - a + 1 }, (_, i) => a + i), [vs, [ur, by]] = await Promise.all([Promise.all(list.map(i => verseOf(s, i))), translated(s, list)]);
    const p = { audio: list.map(i => recitation(s, i)) }, play = btn('play', 'Play recitation', () => auToggle(p, play), 'play'); out.push(el('div', 'rp', play, el('span', '', 'Listen')));
    vs.forEach((v, i) => out.push(el('div', 'ri', el('div', 'rh', el('span', 'no', a + i)), tiles(verseWords(v)), el('div', 'ur', ur[i])))); out.push(el('p', 'meta', `Quran ${s}:${a}-${b} · Translation: ${by}`));
  } else {
    const refs = x.w.split(' '), [ar, ur, ...ws] = await Promise.all([saidText(x.a, 'ara'), x.u ? saidText(x.u, 'urd') : '', ...refs.map(r => quranWord(r.replace('~', '')))]); store('qwords', quranWords);
    const said = ar.split(' ').filter(w => /[\u0621-\u064A]/.test(w)); if (said.length !== refs.length) throw new Error('words do not match');
    out.push(el('div', 'ar', ar)); if (ur) out.push(el('div', 'ur tr', ur));
    out.push(tiles(said.map((w, i) => [w.replace(/[،؛]/g, ''), ws[i][1], refs[i][0] === '~' ? el('small', '', 'as in Quran ' + refs[i].slice(1).split('#')[0], el('span', 'ar', ws[i][0])) : null])));
    out.push(el('p', 'meta', 'Meanings of the words: Quran.com, each taken from an ayah that has the word. Where the ayah has another form of the word, the meaning is of that form, which stands above it.'));
  }
  if (x.h) { const h = await oneHadith(x.h[0], x.h[1], 0, true); if (h) out.push(el('h3', 'sec', 'The hadith'), hadithBlock(h, x.h[0])); }
  if (x.q && x.a) { const p = await ayahs(...x.q); out.push(el('h3', 'sec', 'The ayah'), ayahBlock(p)); }
  return out;
}
function openPrayerWords() {
  const F = fullPage('Prayer Words'), done = load('salahDone', []);
  F.append(el('p', 'note c', 'Everything said in the prayer, in order, with the meaning of each word'), ...SALAH.map((x, i) => listRow(i + 1, x.t, x.s, () => leaveTo(() => openPart(i)), done.includes(i))));
}
function openPart(i) {
  const F = pageFrom(openPrayerWords, SALAH[i].t); F.append(el('i', 'spin'));
  salahPart(SALAH[i]).then(l => {
    if (!F.isConnected) return; F.replaceChildren(...l);
    stepper(F, i, SALAH.length, openPart, () => { const d = load('salahDone', []); if (!d.includes(i)) store('salahDone', [...d, i]); });
  }, () => F.isConnected && retry(F, NO_NET, () => leaveTo(() => openPart(i))));
}
/* Previous and Next; the page counts as read once these are on the screen. */
function stepper(F, i, n, open, read) {
  const nav = el('div', 'two2'), put = (t, k) => { const b = el('button', 'wide', t); b.disabled = k < 0 || k >= n; b.onclick = () => leaveTo(() => open(k)); nav.append(b); };
  put('Previous', i - 1); put('Next', i + 1); F.append(nav);
  const o = new IntersectionObserver(e => { if (e[0].isIntersecting) { o.disconnect(); if (F.isConnected) read(); } }); o.observe(nav);
}

/* ---------- the seerah in order ---------- */
const ERAS = { Makkah: 'In Makkah', Hijrah: 'The Hijrah', Madinah: 'In Madinah', Always: 'His character and his home' };
const LIFE_BOOK = { b: 'bukhari', m: 'muslim', t: 'tirmidhi', a: 'abudawud' };
const life = Object.assign({ at: 0, done: [] }, load('life', {}));
function openLife() {
  const F = fullPage('Seerah in Order'), n = SEERAH_BOOK.length, bar = el('div', 'bar'); bar.style.setProperty('--p', life.done.length / n);
  const go = el('button', 'wide main', (life.done.length || life.at ? 'Continue: ' : 'Start: ') + SEERAH_BOOK[life.at][0]); go.onclick = () => leaveTo(() => openChapter(life.at));
  F.append(el('div', 'lh', el('b', '', 'The life of the Prophet ﷺ'), el('span', '', `${life.done.length} of ${n} read`)), bar, go);
  let era = '';
  SEERAH_BOOK.forEach(([t, e, q, h], i) => {
    if (e !== era) F.append(el('h3', 'sec', ERAS[era = e]));
    const a = q ? q.split(' ').length : 0, c = h.split(' ').length;
    F.append(listRow(i + 1, t, [a && 'Quran', `${c} hadith`].filter(Boolean).join(' and '), () => leaveTo(() => openChapter(i)), life.done.includes(i)));
  });
  F.append(el('p', 'note c', 'Told only by the Quran and by hadith that passed the checks of this app. Well known details that have no such source are left out.'));
}
function ayahBlock(p) {
  const [s, a, b] = p.q; Object.assign(p, { src: 'quran', id: `q${s}:${a}`, t: Date.now() });
  const play = btn('play', 'Play recitation', () => auToggle(p, play), 'play'), t = el('button', 'taf', 'Tafseer: Dr Israr Ahmed'), box = el('div', 'ri', el('div', 'rh', el('strong', '', p.ref), play), el('div', 'ar', p.ar), el('div', 'ur', p.ur), p.ur2 ? el('div', 'ur ur2', p.ur2) : null, t, el('p', 'meta', p.more));
  t.onclick = () => { t.disabled = true; const x = el('div', 'taft', el('i', 'spin')); t.after(x);
    Promise.all(Array.from({ length: b - a + 1 }, (_, i) => tafseer(s, a + i))).then(l => { const y = l.filter(Boolean); x.replaceChildren(...y.length ? y.map(noteBody) : [el('p', 'note', 'His Bayan-ul-Quran has no separate note for this ayah here.')]); }, () => { x.remove(); t.disabled = false; toast(NO_NET); }); };
  return box;
}
function hadithBlock(p, book) {
  Object.assign(p, { src: book, t: Date.now() });
  const l = paragraphs(p.ur), text = el('div', 'hb'), put = x => text.append(el('p', 'ur', x)); let k = 0, len = 0;
  while (k < l.length && (len < 900 || l.length - k === 1)) { put(l[k]); len += l[k++].length; }
  if (k < l.length) { const m = el('button', 'wide', 'Read the whole hadith'); m.onclick = () => { m.remove(); l.slice(k).forEach(put); }; text.append(m); }
  const c = el('div', 'ri', el('div', 'rh', el('strong', '', p.ref)), text);
  if (p.ar) { const b = el('button', 'taf', 'Show the Arabic'); b.onclick = () => b.replaceWith(el('div', 'ar', p.ar)); c.append(b); }
  c.append(el('p', 'meta', p.more)); return c;
}
function openChapter(i) {
  const [t, , q, h] = SEERAH_BOOK[i], F = pageFrom(openLife, `${i + 1}. ${t}`); F.append(el('i', 'spin'));
  life.at = i; store('life', life);
  const hs = h.split(' ').map(x => [LIFE_BOOK[x[0]], +x.slice(1)]);
  Promise.all([Promise.all(q ? refs(q).map(x => ayahs(...x)) : []), Promise.all(hs.map(x => oneHadith(...x, 0, true)))]).then(([qs, l]) => {
    if (!F.isConnected) return; F.replaceChildren();
    if (qs.length) F.append(el('h3', 'sec', 'In the Quran'), ...qs.map(ayahBlock));
    F.append(el('h3', 'sec', 'In the hadith'), ...l.map((p, k) => p && hadithBlock(p, hs[k][0])).filter(Boolean));
    stepper(F, i, SEERAH_BOOK.length, openChapter, () => { if (!life.done.includes(i)) life.done.push(i); life.at = Math.min(i + 1, SEERAH_BOOK.length - 1); store('life', life); });
  }, () => F.isConnected && retry(F, NO_NET, () => leaveTo(() => openChapter(i))));
}
