'use strict';
/* Live content sources. No verse, hadith or dua text is stored in the app:
   every item is downloaded when it is needed. */
/* The exact versions of the texts that were checked: later changes in those places never reach the app unseen. */
const HADITH_AT = 'df57907be35291c91ad6a6691180e22ca9920784', QURAN_AT = '93e6f64925ae76273520d636fcaaf061129f2316',
  DUAS_AT = '99d36202d74175bbe87f6ec40e3bb8e2f34636bc', TAFSEER_AT = '311a038bf532fa84566ca1bb2cdbeb210da3d5ed';
const CDN = 'https://cdn.jsdelivr.net/gh/', RAW = 'https://raw.githubusercontent.com/';
const rnd = n => Math.floor(Math.random() * n), pick = a => a[rnd(a.length)];

/* ---------- stored state ---------- */
const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { toast('Phone storage is full, could not save'); } };

async function getJSON(url, ms = 12000) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(url, { signal: c.signal });
    if (!r.ok) { const e = new Error('HTTP ' + r.status); e.status = r.status; throw e; }
    return await r.json();
  } finally { clearTimeout(t); }
}
/* Two official mirrors of the same GitHub repositories; the one that works is remembered. */
let mirror = 0;
async function gh(repo, tag, path) {
  const u = [CDN + repo + '@' + tag + '/' + path, RAW + repo + '/' + tag + '/' + path];
  const first = mirror;
  try { return await getJSON(u[first], 8000); }
  catch (e) {
    if (e.status === 404) throw e;
    const j = await getJSON(u[1 - first]);
    mirror = 1 - first;
    return j;
  }
}

const BOOKS = {
  bukhari: { n: 'Sahih al-Bukhari', dua: [6304, 6411] },
  muslim: { n: 'Sahih Muslim', dua: [6805, 6936] },
  tirmidhi: { n: "Jami' at-Tirmidhi", dua: [3370, 3604] },
  abudawud: { n: 'Sunan Abi Dawud', dua: [1416, 1555] },
  nasai: { n: "Sunan an-Nasa'i" },
  ibnmajah: { n: 'Sunan Ibn Majah', dua: [3827, 3892] },
  malik: { n: 'Muwatta Malik' },
};
const TRANSLATIONS = {
  israr: 'Dr Israr Ahmed (Bayan-ul-Quran)',
  'urd-fatehmuhammadja': 'Fateh Muhammad Jalandhry',
  'urd-muhammadtaqiusm': 'Mufti Taqi Usmani',
  'urd-abulaalamaududi': "Abul A'la Maududi",
  'urd-muhammadjunagar': 'Muhammad Junagarhi',
  'urd-mahmoodulhassan': 'Mahmood ul Hassan',
  'urd-muhammadtahirul': 'Tahir ul Qadri',
};
/* Where the Quran's own duas are: [surah, first ayah, last ayah]. */
const QDUA = [[1,5,7],[2,127,128],[2,201],[2,250],[2,286],[3,8],[3,9],[3,16],[3,38],[3,53],[3,147],[3,191],[3,192],[3,193],[3,194],[5,83],[5,114],[7,23],[7,47],[7,89],[7,126],[7,151],[7,156],[10,85,86],[11,47],[12,101],[14,35],[14,38],[14,40],[14,41],[17,24],[17,80],[18,10],[20,25,28],[20,114],[21,83],[21,87],[21,89],[23,29],[23,94],[23,97,98],[23,109],[23,118],[25,65],[25,74],[26,83,85],[26,87],[26,169],[27,19],[28,16],[28,21],[28,24],[29,30],[37,100],[38,35],[40,7],[40,8],[46,15],[54,10],[59,10],[60,4],[60,5],[66,8],[66,11],[71,28]];

const clean = s => (s || '').replace(/<[^>]*>/g, ' ').replace(/[\uFFFD\uFFFC]/g, '').replace(/\s+/g, ' ')
  .replace(/ ?[۰-۹0-9]+؎/g, '').replace(/ (?=[\u0610-\u061A\u064B-\u065F\u06D6-\u06ED\u08D4-\u08FF])/g, '\u00A0').trim();   // a pause mark never starts a line
const bare = s => s.replace(/[\u064B-\u065F\u0670\u0640\u06D6-\u06ED]/g, '').replace(/[أإآٱ]/g, 'ا');
const pad = n => String(n).padStart(3, '0');

/* The place of a recording. The reciter is put in when it is played, so that a change also reaches older posts. */
const recitation = (s, i) => `https://everyayah.com/data/Alafasy_128kbps/${pad(s)}${pad(i)}.mp3`;
const RECITERS = { Alafasy_128kbps: 'Mishary Alafasy', 'Abdul_Basit_Murattal_192kbps': 'Abdul Basit', 'Abdurrahmaan_As-Sudais_192kbps': 'Abdur-Rahman As-Sudais', 'Saood_ash-Shuraym_128kbps': 'Saud Ash-Shuraym', MaherAlMuaiqly128kbps: 'Maher Al-Muaiqly',
  Husary_128kbps: 'Mahmoud Al-Husary', Minshawy_Murattal_128kbps: 'Al-Minshawi', Ghamadi_40kbps: 'Saad Al-Ghamdi', 'Abu_Bakr_Ash-Shaatree_128kbps': 'Abu Bakr Ash-Shatri', Hudhaify_128kbps: 'Ali Al-Hudhaify' };
const byReciter = u => u.replace('/Alafasy_128kbps/', `/${RECITERS[S.reciter] ? S.reciter : 'Alafasy_128kbps'}/`);
const quranText = (ed, s, i) => gh('fawazahmed0/quran-api', QURAN_AT, `editions/${ed}/${s}/${i}.json`).then(v => clean(v.text));
/* Amiri is drawn for the Uthmani spelling; the other Arabic fonts show the Indo-Pak spelling. */
const arabicEdition = () => S.arFont === 'amiri' ? 'ara-quranuthmanihaf' : 'ara-quranindopak';
let israrOff = 0; const israrKept = new Map();               // his translation comes a whole surah at a time: the last few are kept
/* An Urdu translation, by default the chosen one: [texts, name of the translation that was really used]. */
async function translated(s, list, want = S.tr) {
  let tr = TRANSLATIONS[want] ? want : 'israr';
  if (tr === 'israr' && Date.now() > israrOff) {
    try {
      const j = israrKept.get(s) || await getJSON(`/qc/quran/translations/158?chapter_number=${s}&fields=verse_key`, 9000);
      israrKept.set(s, j); if (israrKept.size > 4) israrKept.delete(israrKept.keys().next().value);
      const by = {}; j.translations.forEach((t, i) => by[t.verse_key ? +t.verse_key.split(':')[1] : i + 1] = t.text);
      const out = list.map(i => clean((by[i] || '').replace(/<sup[^>]*>.*?<\/sup>/g, '').replace(/[{}]/g, '')));
      if (out.every(Boolean)) return [out, TRANSLATIONS.israr];
    } catch (e) { israrOff = Date.now() + 300000; }           // that site is not answering: try it again later
  }
  if (tr === 'israr') tr = 'urd-fatehmuhammadja';
  let out = await Promise.all(list.map(i => quranText(tr, s, i)));
  if (!out.every(Boolean)) { tr = 'urd-fatehmuhammadja'; out = await Promise.all(list.map(i => quranText(tr, s, i))); }     // that translation lacks this ayah
  return [out, TRANSLATIONS[tr]];
}
/* The second translation, when one is chosen: its texts and its name. A post is still shown when only this one is missing. */
async function second(s, list) {
  if (!TRANSLATIONS[S.tr2] || S.tr2 === S.tr) return null;
  const r = await translated(s, list, S.tr2).catch(() => null);
  return r && r[1] === TRANSLATIONS[S.tr2] ? r : null;
}
async function ayahs(s, a, b = a) {
  const list = [];
  for (let i = a; i <= b; i++) list.push(i);
  const [ar, [ur, by], two] = await Promise.all([Promise.all(list.map(i => quranText(arabicEdition(), s, i))), translated(s, list), second(s, list)]);
  const range = `${a}${b > a ? '-' + b : ''}`;
  return {
    q: [s, a, b], ar: ar.join(' ۝ '), ur: ur.join(' '),
    sub: `Surah ${SURAHS[s - 1][0]}, Ayah ${range}`, ref: `Surah ${SURAHS[s - 1][0]} (${s}:${range})`,
    ...two && { ur2: two[0].join(' '), by2: two[1] }, more: 'Translation: ' + by + (two ? '; second: ' + two[1] : ''),
    audio: list.map(i => recitation(s, i)),
  };
}
/* Dr Israr Ahmed's own words on one ayah, or null where his Bayan-ul-Quran has no note. */
const tafseer = (s, a) => gh('spa5k/tafsir_api', TAFSEER_AT, `tafsir/ur-tafsir-bayan-ul-quran/${s}/${a}.json`)
  .then(j => (j.text || '').trim() || null, e => { if (e.status === 404) return null; throw e; });

const SCHOLARS = ['Al-Albani', 'Zubair Ali Zai', 'Shuaib Al Arnaut'];
function gradeOf(list) {
  const g = list.find(x => SCHOLARS.includes(x.name)) || list[0];
  return `Grade: ${g.grade} (${g.name})`;
}
/* Bukhari and Muslim are accepted as they are. In the other books an item is used only if it has
   been graded, at least one scholar calls it sahih or hasan, and none calls it weak or worse. */
function accepted(book, grades) {
  if (book === 'bukhari' || book === 'muslim') return true;
  const all = (grades || []).map(g => g.grade).filter(Boolean);
  return all.some(g => /sahih|hasan/i.test(g)) && !all.some(g => /da.?if|weak|maw?du|munkar|shadh|batil|very|matruk|fabricat/i.test(g));
}
/* Entries that only say "the same was narrated through another chain" are not posts. */
const VARIANT = /اسی سند|اسی طرح روایت|اسی طرح حدیث|کے مانند|کی مثل|کے مثل|ہم معنی|سابقہ حدیث|گزشتہ حدیث|مذکورہ بالا|اس سند سے/;
/* One numbered hadith, or null when it has no text, is too long or is not accepted. */
async function oneHadith(book, n, max, whole) {                   // whole: a long one of the seerah, shown in parts
  if (!checked(book).has.has(n)) return null;
  let u;
  try { u = await gh('fawazahmed0/hadith-api', HADITH_AT, `editions/urd-${book}/${n}.min.json`); }
  catch (e) { if (e.status === 404) return null; throw e; }
  const h = u.hadiths && u.hadiths[0]; let ur = clean(h && h.text), text = '';
  const note = ur.indexOf('امام ترمذی کہتے ہیں');                 // the compiler's remark goes under the post
  if (note > 40) { text = ur.slice(note); ur = ur.slice(0, note).trim(); }
  if (ur.length < 40 || !whole && (ur.length > max || VARIANT.test(ur)) || !accepted(book, h.grades)) return null;
  let ar = '';
  try { ar = clean((await gh('fawazahmed0/hadith-api', HADITH_AT, `editions/ara-${book}/${n}.min.json`)).hadiths[0].text); }
  catch (e) { if (e.status !== 404) throw e; }
  return { h: 1, id: book + n, ur, ar, text, sub: `Hadith ${n}`, ref: `${BOOKS[book].n}, Hadith ${n}` + (book === 'muslim' && parseInt(h.arabicnumber) ? ` (international no. ${parseInt(h.arabicnumber)})` : ''),
    more: book === 'bukhari' || book === 'muslim' ? 'Grade: Sahih' : gradeOf(h.grades) };
}
/* Settings: a shorter limit when long hadith are hidden, and only the books that are switched on. */
const atMost = n => S.longHadith ? n : Math.min(n, 450);
const shownBook = b => !S.hideBooks.includes(b);
async function hadith(book, wantDua) {
  const [lo, hi] = wantDua ? BOOKS[book].dua : [0, 1e5], all = checked(book).l.filter(n => n >= lo && n <= hi);
  for (let i = 0; i < 24; i++) {
    const n = pick(all);
    if (seen.has(book + n) && i < 18) continue;              // repeat only when nearly everything was shown
    const p = await oneHadith(book, n, atMost(1700));
    if (p && (!wantDua || /اللهم|اعوذ ب|رب اغفر|ربنا/.test(bare(p.ar)))) return p;
  }
  throw new Error('no match');
}
async function seerah() {
  for (let i = 0; i < 24; i++) {
    const from = SEERAH.filter(x => shownBook(x[0])); if (!from.length) break;
    const [book, lo, hi, name] = pick(from), n = pick(checked(book).l.filter(n => n >= lo && n <= hi));
    if (seen.has(book + n) && i < 18) continue;
    const p = await oneHadith(book, n, atMost(900));
    if (p) return Object.assign(p, { sub: name });
  }
  throw new Error('no match');
}
/* A post from a reading list: an ayah or a short hadith. */
async function fromTopic(k) {
  const t = TOPICS[k], id = x => 't' + k + x.join('_');
  const h = t.h.filter(x => shownBook(x[0]));
  for (let i = 0; i < 9; i++) {
    const quran = i === 8 || !h.length || rnd(2), x = pick(unshown(quran ? t.q : h, id));
    const p = quran ? await ayahs(...x) : await oneHadith(x[0], x[1], atMost(1200));
    if (p) return Object.assign(p, { id: id(x), again: true });
    shown.add(id(x));
  }
  throw new Error('no match');
}

/* Quranic Arabic, one word at a time: the words that occur most often come first. */
const WORDS = 700, BAD_INDEX = new Set('106:4 10:22 10:57 11:100 12:47 16:11 19:41 20:40 20:88 22:5 25:18 27:33 27:60 29:40 29:65 2:235 2:257 2:282 2:61 31:32 34:15 35:43 37:146 39:20 39:56 3:37 3:4 3:92 4:36 55:39 5:1 65:2 66:3 67:11 6:111 72:16 80:27 81:9 89:16 8:36 8:42 97:3 9:3 9:36 9:46'.split(' '));   // there the source counts words differently
let wordList;
function words() {
  if (wordList) return wordList;
  const kept = load('words2', null);
  if (kept) return wordList = Promise.resolve(kept);
  return wordList = getJSON(RAW + 'deanybytes/QuranicWords/544ee18615512ae9467d1a6e12524b4e788e620c/dataset/words.json', 90000).then(l => {
    const out = l.slice(0, WORDS).filter((w, i) => !WORD_SKIP.has(i)).map(w => [w.arabic, w.meaning.ur, w.occurrences, w.root || '',
      (w.senses.ur || []).slice(0, 4).filter(x => !BAD_INDEX.has(x.verse)).map(x => [x.verse, x.word_index])]);
    store('words2', out); return out;
  }).catch(e => { wordList = null; throw e; });
}
const learn = Object.assign({ next: 0, later: [], known: [], done: [] }, load('learn', {}));
function know(i, yes) {
  learn.known = learn.known.filter(x => x !== i); if (yes) learn.known.push(i);
  store('learn', learn);
}
async function word() {
  const l = await words(), back = learn.later.length && (learn.next >= l.length || learn.later.length > 5 && learn.next % 3 === 2 && !learn.back);
  let i = back ? learn.later[0][0] : learn.next;
  while (!back && learn.known.includes(i)) i = ++learn.next;            // already learned in the lessons
  if (i >= l.length) throw new Error('all words done');
  return wordPost(i);
}
async function wordPost(i) {
  const l = await words();
  const [ar, ur, count, root, where] = l[i];
  let best = null;
  for (const [v, k] of where) {                                       // the shortest of its ayahs is the easiest
    const [s, a] = v.split(':').map(Number), text = await quranText('ara-quranindopak', s, a);
    if (!best || text.length < best.text.length) best = { s, a, k, text };
    if (text.length < 90) break;
  }
  const p = { id: 'w' + i, again: true, kind: 'word', w: i, ar, ur, sub: `Word ${i + 1} of ${l.length}`, root, count, more: 'Meaning: GTAF word by word, QuranicWords dataset' };
  if (best) {
    const [[tr], by] = await translated(best.s, [best.a]);
    Object.assign(p, { q: [best.s, best.a, best.a], line: best.text, k: best.k, tr, ref: `Surah ${SURAHS[best.s - 1][0]} (${best.s}:${best.a})`, more: 'Translation: ' + by + ' · ' + p.more });
  }
  return p;
}

/* The whole Quran in order, a few ayahs a day. The place moves on only when an ayah has been on the screen. */
const TOTAL = 6236, khatm = Object.assign({ n: 0, day: '', today: 0 }, load('khatm', {}));
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const readToday = () => khatm.day === today() ? khatm.today : 0;
async function inOrder() {
  if (readToday() >= S.daily) throw new Error('done for today');
  let k = khatm.n % TOTAL, s = 0;
  while (k >= SURAHS[s][1]) k -= SURAHS[s++][1];
  const p = await ayahs(s + 1, k + 1);
  return Object.assign(p, { id: `k${s + 1}:${k + 1}`, again: true, kind: 'order', at: khatm.n, ref: p.ref + ` · Ayah ${khatm.n % TOTAL + 1} of ${TOTAL}` });
}

/* Videos: only Shorts, from the official channels. */
/* Family phones: talks on adult subjects are left out by their titles. */
const NOT_FOR_ALL = /\bsex|porn|masturbat|musht\s?zani|zair-e-naaf|\b18\s?\+|body count|epstein|slept with|gender reveal|su\*?cid/i;
const videoSeen = p => seen.has('v' + p.v), shortsKept = load('shorts', {}), shortsAsked = {};
async function getText(url, ms = 20000) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(url, { signal: c.signal }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.text(); } finally { clearTimeout(t); }
}
/* The Shorts page of a channel: about 48 at a time. */
async function shortsPage(at, about) {
  const t = await getText(`/ys/${at}/shorts`), m = /ytInitialData = (\{.*?\});<\/script>/s.exec(t), out = [];
  const walk = o => { if (!o || typeof o !== 'object') return; const s = o.shortsLockupViewModel; if (s) { const v = /shorts-shelf-item-([\w-]{11})$/.exec(s.entityId || ''), n = s.overlayMetadata && s.overlayMetadata.primaryText; if (v && n) out.push({ v: v[1], title: n.content }); return; } for (const k in o) walk(o[k]); };
  if (about) { about.id = (/"externalId":"(UC[\w-]{22})"/.exec(t) || [])[1]; about.n = ((new DOMParser().parseFromString(t, 'text/html').querySelector('meta[property="og:title"]') || {}).content || '').trim(); }
  walk(JSON.parse(m[1])); if (!out.length) throw Object.assign(new Error('no shorts'), { none: true }); return out;
}
/* The channel's own feed: only the newest 15, asked when the page above does not answer. */
async function shortsFeed(id) {
  const x = new DOMParser().parseFromString(await getText('/yt/videos.xml?playlist_id=UUSH' + id.slice(2), 12000), 'text/xml'), g = (e, n) => { const y = e.getElementsByTagName(n)[0]; return y ? y.textContent : ''; };
  const l = [...x.getElementsByTagName('entry')].map(e => ({ v: g(e, 'yt:videoId'), title: g(e, 'title') })); if (!l.length) throw new Error('no shorts'); return l;
}
/* The Shorts of a channel, kept on the phone and asked for again after 12 hours. */
function shortsOf(id) {
  const k = shortsKept[id]; if (k && Date.now() - k.t < 12 * 36e5) return Promise.resolve(k.l);
  if (shortsAsked[id]) return shortsAsked[id];
  const p = shortsAsked[id] = shortsPage('channel/' + id).catch(() => shortsFeed(id)).then(l => {
    l = l.filter(x => /^[\w-]{11}$/.test(x.v) && !NOT_FOR_ALL.test(x.title)); shortsKept[id] = { t: Date.now(), l }; store('shorts', shortsKept); delete shortsAsked[id]; return l;
  }).catch(e => { setTimeout(() => delete shortsAsked[id], 120000); if (k) return k.l; throw e; });               // an older list is better than none
  return p;
}
/* The channels of the app and those the user added. */
const allChannels = () => [...CHANNELS, ...S.channels.map(c => ({ ...c, w: 3 }))];
let lastChannel = '';
const channelPool = () => { const l = allChannels().filter(c => !S.offChannels.includes(c.n)), other = l.filter(c => c.n !== lastChannel); return (other.length ? other : l).flatMap(c => Array(c.w).fill(c)); };
/* A Short that was not seen yet; an old one only when all were seen. only = one channel; not = Shorts to leave out. */
async function video(only, not = new Set()) {
  let last = null; const pool = only ? allChannels().filter(c => c.n === only) : channelPool();
  for (let i = 0; i < 8 && pool.length; i++) {
    const c = pick(pool), l = await shortsOf(c.id).catch(() => null);
    if (!l || !l.length) continue;
    const fresh = l.filter(x => !videoSeen(x) && !not.has(x.v)), rest = l.filter(x => !not.has(x.v)); last = pick(rest.length ? rest : l);
    const x = fresh.length ? pick(fresh) : i > 5 ? last : null;
    if (x) { lastChannel = c.n; return { id: 'v' + x.v, kind: 'video', v: x.v, tall: true, who: c.n, title: clean(x.title), sub: 'YouTube Shorts', ur: '' }; }
  }
  throw new Error('no video');
}

/* A dhikr to count by tapping. The number comes from the hadith it is taken from. */
const COUNTED = [1, 2, 3, 5, 9, 12, 17, 19, 21];
async function tasbih() {
  const all = (await duaFile('Adhkar.json')).filter(x => COUNTED.includes(x.id) && DUA_REF['a' + x.id]), id = x => 'tb' + x.id, x = pick(unshown(all, id));
  return { id: id(x), again: true, kind: 'tasbih', goal: S.tbGoal || Math.min(100, +(/(\d+)x/.exec(x.recommended_count) || [0, 33])[1]), ar: clean(x.arabic), ur: clean(x.translation_urdu), sub: x.dhikr, ref: DUA_REF['a' + x.id], more: '' };
}

/* HadeethEnc: a large encyclopedia with Urdu translation and explanation.
   Requests go through the app because that site does not promise cross-origin access. */
const HE = '/px/', heLast = {};
const NARR = [[/متفق عليه/, 'Al-Bukhari and Muslim'], [/البخاري/, 'Al-Bukhari'], [/مسلم/, 'Muslim'], [/داود/, 'Abu Dawud'], [/الترمذي/, 'At-Tirmidhi'], [/النسائي/, "An-Nasa'i"],
  [/ماجه/, 'Ibn Majah'], [/أحمد/, 'Ahmad'], [/مالك/, 'Malik'], [/الدارمي/, 'Ad-Darimi'], [/الحاكم/, 'Al-Hakim'], [/البيهقي/, 'Al-Bayhaqi'], [/الطبراني/, 'At-Tabarani'], [/حبان/, 'Ibn Hibban']];
const narrators = s => { const n = NARR.filter(([re]) => re.test(s)).map(x => x[1]); return n.length ? 'Narrated by ' + n.join(', ') : ''; };
async function encyclopedia() {
  for (let i = 0; i < 8; i++) {
    const c = pick([1, 3, 4, 4, 5, 5, 5, 6, 7]);
    const page = 1 + rnd(heLast[c] || 1);
    const l = await getJSON(`${HE}hadeeths/list/?language=ur&category_id=${c}&page=${page}&per_page=20`);
    const first = !heLast[c]; heLast[c] = +l.meta.last_page || 1;
    if (first && heLast[c] > 1 && i < 3) continue;           // page count is known now: draw again
    const fresh = l.data.filter(x => !seen.has('he' + x.id));
    if (!fresh.length) continue;
    const d = await getJSON(`${HE}hadeeths/one/?language=ur&id=${pick(fresh).id}`);
    const p = hePost(d, atMost(1700)); if (p) return p;
  }
  throw new Error('no match');
}
/* A hadith of HadeethEnc as a post, or null when it is weak, too long or names no known book. */
function hePost(d, max) {
  const grade = d.grade_ar || d.grade || '', ur = clean(d.hadeeth), from = narrators(d.attribution_ar || d.attribution || '');
  if (!ur || ur.length > max || !from || !/صحيح|حسن/.test(grade) || grade.length > 40 || /ضعيف|موضوع|منكر|دون|مدرج/.test(grade)) return null;
  return { id: 'he' + d.id, ur, ar: clean(d.hadeeth_ar), sub: 'HadeethEnc.com', text: d.explanation ? 'تشریح: ' + clean(d.explanation) : '',
      ref: from + ` (HadeethEnc.com no. ${d.id})`, more: 'Grade: ' + (/حسن/.test(grade) ? (/صحيح/.test(grade) ? 'Hasan Sahih' : 'Hasan') : 'Sahih') };
}

let duaFiles = {};
const duaFile = f => duaFiles[f] || (duaFiles[f] = gh('anno143/Daily-Dhikr-Adhkar-JSON-Dataset', DUAS_AT, f).catch(e => { delete duaFiles[f]; throw e; }));
async function adhkar(filter, prefix) {
  const isDua = prefix === 'd';
  const all = (isDua ? (await duaFile('Duas.json')).duas : await duaFile('Adhkar.json'))
    .filter(x => filter(x) && DUA_REF[(isDua ? 'd' : 'a') + x.id]);
  const x = pick(unshown(all, x => prefix + x.id));
  return duaPost(x, prefix);
}
const duaPost = (x, prefix) => ({ id: prefix + x.id, again: true, ar: clean(x.arabic), ur: clean(x.translation_urdu), sub: x.title || x.dhikr,
  text: x.when_ur || x.recommended_count_ur || '', ref: DUA_REF[(prefix === 'd' ? 'd' : 'a') + x.id] || '', more: '' });

const duaBooks = () => Object.keys(BOOKS).filter(b => BOOKS[b].dua && shownBook(b));
/* Each source is shown like an account. */
const SRC = {
  quran: { n: 'Quran', g: 'quran', ic: 'book', c: ['#0b5d4a', '#0d3b3a'], f: async () => {
    let k = rnd(6236), s = 0;
    while (k >= SURAHS[s][1]) k -= SURAHS[s++][1];
    return { id: `q${s + 1}:${k + 1}`, ...await ayahs(s + 1, k + 1) };
  } },
  qdua: { n: 'Quranic Duas', g: 'dua', ic: 'star', c: ['#7a2948', '#3d1737'], f: async () => {
    const d = pick(unshown(QDUA, d => 'qd' + d[0] + ':' + d[1]));
    return { id: 'qd' + d[0] + ':' + d[1], again: true, ...await ayahs(d[0], d[1], d[2]) };
  } },
  masnoon: { n: 'Masnoon Duas', g: 'dua', ic: 'hands', c: ['#8a4b16', '#4d2412'], f: () => hadith(pick(duaBooks()), true) },
  daily: { n: 'Daily Duas', g: 'dua', ic: 'hands', c: ['#1b5a86', '#14304f'], f: () => adhkar(x => x.topic !== 'quranic', 'd') },
  morning: { n: 'Morning Adhkar', g: 'dua', ic: 'sun', c: ['#b5651d', '#6e3a2a'], f: () => adhkar(x => x.category === 'morning', 'a') },
  evening: { n: 'Evening Adhkar', g: 'dua', ic: 'moon', c: ['#3a3f7d', '#1c1f45'], f: () => adhkar(x => x.category === 'evening', 'a') },
  zikr: { n: 'Dhikr', g: 'dua', ic: 'star', c: ['#2f6d5d', '#173b3f'], f: () => adhkar(x => !/morning|evening/.test(x.category), 'a') },
  sleep: { n: 'Duas before Sleep', g: 'dua', ic: 'moon', c: ['#2b3a67', '#141b38'], f: () => adhkar(x => x.topic === 'sleep' && x.id !== 4, 'd') },
  fasting: { n: 'Ramadan Duas', g: 'dua', ic: 'moon', c: ['#6b4a86', '#33234a'], f: () => adhkar(x => x.topic === 'fasting' || x.id === 48, 'd') },
  salawat: { n: 'Durood', g: 'dua', ic: 'star', c: ['#2f6d5d', '#173b3f'], f: () => adhkar(x => x.category === 'salawat', 'a') },
  kahf: { n: 'Surah Al-Kahf', g: 'quran', ic: 'book', c: ['#0f5c63', '#0b3440'], f: async () => {
    const x = pick(unshown(Array.from({ length: 110 }, (_, i) => i + 1), i => 'kahf' + i));
    return { again: true, ...await ayahs(18, x), id: 'kahf' + x };
  } },
  mulk: { n: 'Surah Al-Mulk', g: 'quran', ic: 'moon', c: ['#3a3f7d', '#1c1f45'], f: async () => {
    const x = pick(unshown(Array.from({ length: 30 }, (_, i) => i + 1), i => 'mulk' + i));
    return { again: true, ...await ayahs(67, x), id: 'mulk' + x };
  } },
  order: { n: 'Quran in Order', g: 'order', ic: 'book', c: ['#1d5c46', '#123a2c'], f: inOrder },
  remind: { n: 'Reminder', g: 'remind', ic: 'sun', c: ['#8a5a1c', '#4b2d12'], f: () => fromTopic('remind') },
  mercy: { n: "Allah's Mercy", g: 'remind', ic: 'heart', c: ['#2c6e6a', '#173f45'], f: () => fromTopic('mercy') },
  jannah: { n: 'Jannah', g: 'remind', ic: 'star', c: ['#4c7a3a', '#26452a'], f: () => fromTopic('jannah') },
  seerah: { n: 'Seerah & Companions', g: 'seerah', ic: 'scroll', c: ['#7a5230', '#3f2a1c'], f: seerah },
  word: { n: 'Quranic Arabic', g: 'word', ic: 'letter', c: ['#25527a', '#142c4c'], f: word },
  insta: { n: 'Instagram', g: 'insta', ic: 'insta', c: ['#8a3a6b', '#3c1a4a'], f: () => instaPost() },
  scene: { n: 'Dhikr Scenes', g: 'scene', ic: 'drop', c: ['#2a6f86', '#143a4a'], f: () => scenePost() },
  tasbih: { n: 'Tasbih', g: 'tasbih', ic: 'star', c: ['#246b54', '#12382f'], f: tasbih },
  video: { n: 'Videos', g: 'video', ic: 'play', c: ['#7d1f2b', '#3b1018'], f: () => Math.random() < S.seerahShorts ? seerahShort().catch(() => video()) : video() },
  durood: { n: 'Durood & Salam', g: 'dua', ic: 'heart', c: ['#1d6b57', '#0e3a34'], f: () => nextDurood() },
  sunnah: { n: 'Sunnah', g: 'hadith', ic: 'sun', c: ['#6b5a1e', '#383011'], f: () => fromList(SUNNAH, 'sn') },
  advice: { n: 'Advice of the Prophet ﷺ', g: 'hadith', ic: 'scroll', c: ['#1f5a52', '#0f2f33'], f: () => advicePost() },
  selected: { n: 'Selected Hadith', g: 'hadith', ic: 'scroll', c: ['#51603a', '#29331f'], f: encyclopedia },
};
const BC = { bukhari: ['#14532d', '#0c2f22'], muslim: ['#1f4e79', '#122b49'], tirmidhi: ['#5b3a75', '#2f1e44'], abudawud: ['#7b3b2a', '#40201b'], nasai: ['#0f6270', '#0b3440'], ibnmajah: ['#6a5418', '#372c12'], malik: ['#4a4f57', '#24282e'] };
for (const b in BOOKS) SRC[b] = { n: BOOKS[b].n, g: 'hadith', ic: 'scroll', c: BC[b], f: () => hadith(b) };
SRC.salah = { n: 'Prayer Words', g: 'page', ic: 'hands', c: ['#1f5f78', '#123a4d'] };
SRC.leave = { n: 'Leave a Sin', g: 'page', ic: 'hands', c: ['#2c6e6a', '#173f45'] };
SRC.days = { n: 'Special Days', g: 'page', ic: 'sun', c: ['#8a5a1c', '#4b2d12'] };
SRC.night = { n: 'Night Routine', g: 'page', ic: 'moon', c: ['#2b3a67', '#141b38'] };
SRC.photo = { n: 'My Photos', g: 'photo', ic: 'image', c: ['#555', '#222'] };

/* Feed mix. DECK is the order in which groups take turns; GROUPS says what each group draws from. */
const GROUPS = {
  quran: ['quran'], hadith: ['bukhari', 'bukhari', 'muslim', 'muslim', 'tirmidhi', 'abudawud', 'nasai', 'ibnmajah', 'malik', 'selected', 'selected'],
  dua: ['qdua', 'qdua', 'masnoon', 'masnoon', 'daily', 'daily', 'zikr'],
  durood: ['durood'], sunnah: ['sunnah'], advice: ['advice'], time: ['time'], video: ['video'], remind: ['remind', 'remind', 'mercy', 'jannah'], seerah: ['seerah'], word: ['word'], order: ['order'], tasbih: ['tasbih'], scene: ['scene'], insta: ['insta'],
};
/* How often each kind comes in one round. Shorts come often, but at most one after every three other posts. */
const MIX = { quran: 4, hadith: 4, dua: 4, durood: 3, sunnah: 3, advice: 2, video: 8, remind: 3, order: 3, time: 2, word: 2, seerah: 2, tasbih: 1, scene: 2, insta: 4 };
const DECK = Object.keys(MIX).flatMap(g => Array(MIX[g]).fill(g));
const CORE = ['quran', 'hadith', 'dua'];
/* What a group draws from, without the books that are switched off. */
const sourcesOf = g => GROUPS[g].filter(k => k === 'masnoon' ? duaBooks().length : g !== 'hadith' || shownBook(k));
/* One round with the chosen amounts. The feed takes from it in a new mixed order each time. */
const deck = () => Object.keys(MIX).flatMap(g => Array(Math.max(1, Math.round(MIX[g] * (S.amount[g] || 1)))).fill(g));
/* Hijri date: [day, month]. The moon is sighted by country, so the day can be moved by hand. */
function hijri(d = new Date()) {
  const p = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(new Date(+d + S.hijri * 864e5));
  const g = t => +(p.find(x => x.type === t) || {}).value || 0; return [g('day'), g('month'), g('year')];
}
/* What suits this hour and day. */
function timely(d = new Date()) {
  const h = d.getHours(), l = [];
  if (S.ramadan && hijri(d)[1] === 9) l.push('fasting');
  if (S.friday && d.getDay() === 5 && h >= 4 && h < 19) l.push('kahf', 'durood');
  const within = ([a, b]) => a <= b ? h >= a && h < b : h >= a || h < b;
  l.push(within(S.morning) ? 'morning' : within(S.evening) ? 'evening' : h >= 21 || h < 4 ? pick(['sleep', 'mulk']) : 'daily');
  return l;
}
const realSource = k => k === 'time' ? pick(timely()) : k;
let lately = [];                                             // short lists come round again, but not soon
async function fetchFrom(key) {
  if (SRC[key] && SRC[key].own) return SRC[key].f();              // a topic of the user's own keeps its own order
  const timed = key === 'time'; key = realSource(key);
  for (let i = 0; i < 3; i++) {
    const p = await SRC[key].f();
    if (!p.kind && (!p.ur || !p.ar && !p.h && SRC[key].g !== 'hadith')) continue;
    if (!p.again && seen.has(p.id) && i < 2) continue;
    if (p.again && p.kind !== 'word' && p.kind !== 'order' && key !== 'durood' && key !== 'scene' && key !== 'insta' && lately.includes(p.id)) { remember(p); if (i < 2) continue; if (timed) break; }
    lately.push(p.id); if (lately.length > 150) lately.shift();
    p.src = key; p.t = Date.now();
    if (!p.kind && !p.act && /^(hadith|dua|remind|seerah)$/.test(SRC[key].g) && !rnd(5)) p.act = 1 + rnd(ACTIONS.length);
    remember(p);
    return p;
  }
  throw new Error('no new item');
}

/* ---------- moods ---------- */
/* Everything a mood shows, in a mixed order. Nothing here touches the record of the normal feed. */
function moodItems(k) {
  const m = MOODS[k], mix = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  const as = (key, c, f) => mix(c).map(x => () => f(x).then(p => p && Object.assign(p, { src: key, t: Date.now(), calm: k === 'sukoon' })));
  const a = as('quran', m.q, x => ayahs(...x).then(p => ({ id: `q${x[0]}:${x[1]}`, ...p })));
  const h = as('selected', m.h.filter(x => shownBook(x[0])), x => oneHadith(x[0], x[1], 1200).then(p => p && Object.assign(p, { from: x[0] })));
  const d = mix([...as('qdua', m.qd, x => ayahs(...x).then(p => ({ id: `qd${x[0]}:${x[1]}`, ...p }))),
    ...as('daily', m.d, async i => { const x = (await duaFile('Duas.json')).duas.find(y => y.id === i); return x && DUA_REF['d' + i] && duaPost(x, 'd'); })]);
  const out = [];
  while (a.length || h.length || d.length) for (const l of [a, h, a, d]) if (l.length) out.push(l.shift());
  return out;
}
