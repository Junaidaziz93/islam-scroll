'use strict';
/* Durood, sunnah, special days, the night, duas for occasions, topics of the Quran, the prophets, and the reminders for them.
   Only references are kept here. The words themselves are downloaded, with the same checks as everything else. */

/* ---------- durood ---------- */
/* Forms of the durood and the salam as the hadith give them: [book, number, Arabic from word..to word, Urdu from word..to word]. */
const DUROOD = [
  ['Durood Ibrahimi', 'bukhari', 3370, 80, 114, 216, 295], ['A short durood', 'nasai', 1292, 46, 53, 57, 72], ['Upon the Prophet ﷺ', 'nasai', 1286, 50, 68, 74, 118],
  ['With his wives and children', 'bukhari', 6360, 37, 61, 100, 164], ['Your servant and messenger', 'bukhari', 6358, 34, 56, 111, 170], ['In all the worlds', 'muslim', 907, 95, 123, 150, 205],
  ['Your servant, and his family', 'nasai', 1293, 38, 57, 68, 107], ['Upon him and his family', 'nasai', 1289, 42, 70, 91, 152], ['Upon him and his family (2)', 'nasai', 1290, 36, 67, 61, 130],
  ['Taught to Ka‘b ibn Ujrah', 'tirmidhi', 483, 44, 71, 72, 141], ['His wives, his children, all the worlds', 'ibnmajah', 905, 53, 78, 66, 146], ['Salam', 'bukhari', 1202, 57, 64, 133, 148],
  ['Upon the unlettered Prophet ﷺ', 'abudawud', 981, 33, 42, 39, 54], ['As Asma bint Abi Bakr said it', 'bukhari', 1796, 29, 33, 63, 74], ['Upon His Messenger ﷺ', 'muslim', 3004, 39, 44, 76, 87],
  ['Salam, as Aisha greeted him', 'abudawud', 4153, 116, 124, 185, 201],
];
/* Those that differ clearly from Durood Ibrahimi; all the others are versions of it. */
const DUROOD_OWN = [1, 12, 11, 13, 14, 15], DUROOD_IBR = DUROOD.map((_, i) => i).filter(i => !DUROOD_OWN.includes(i));
const DUROOD_WHY = [65087, 5403, 11245, 6222, 3350, 6014, 5511, 65418];                      // its reward, numbers of HadeethEnc.com
const duroodPost = async i => {
  const [name, b, n, a1, a2, u1, u2] = DUROOD[i], [ar, ur] = await Promise.all([saidText([b, n, a1, a2], 'ara'), saidText([b, n, u1, u2], 'urd')]);
  return { id: 'dr' + i, again: true, ar, ur: ur.replace(/\s*۔$/, '۔'), sub: name, ref: `${BOOKS[b].n}, Hadith ${n}`, more: '', from2: b };
};
async function heById(i) {
  const p = hePost(await getJSON(`${HE}hadeeths/one/?language=ur&id=${i}`), 1700); return p && Object.assign(p, { h: 1 });
}
/* From a list whose items come one after another in a mixed order: s = place in DUROOD, h = HadeethEnc, others = [book, number]. */
async function fromList(all, prefix) {
  const id = x => prefix + x;
  for (let i = 0; i < 6; i++) {
    const x = pick(unshown(all, id)), [b, n] = String(x).split(' ');
    const p = b === 's' ? await duroodPost(+n) : b === 'h' ? await heById(n) : shownBook(b) ? await oneHadith(b, +n, 1700) : null;
    if (p) return Object.assign(p, { id: id(x), again: true });
    shown.add(id(x));
  }
  throw new Error('no match');
}
/* The feed goes round three lists: wordings of their own and ayahs, versions of Durood Ibrahimi, and its reward.
   Every list is shown to its end before one of it comes again, and Durood Ibrahimi has one turn in five. */
const DUROOD_FEED = { s: [...DUROOD_OWN.map(i => 's ' + i), 'q 33:56', 'q 37:181', 'q 27:59'], i: DUROOD_IBR.map(i => 's ' + i), w: [...DUROOD_WHY.map(i => 'h ' + i), 'abudawud 1481'] };
const DUROOD_TURNS = 'swsis';
async function nextDurood() {
  const t = Object.assign({ n: 0, s: [], i: [], w: [], last: '' }, load('duroodTurn', {})), k = DUROOD_TURNS[t.n++ % DUROOD_TURNS.length];
  t[k] = t[k].filter(x => DUROOD_FEED[k].includes(x));
  if (!t[k].length) { t[k] = DUROOD_FEED[k].map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]); if (t[k][0] === t.last) t[k].push(t[k].shift()); }
  const x = t[k].shift(), [b, n] = x.split(' '); if (k === 's') t.last = x; store('duroodTurn', t);
  const p = b === 's' ? await duroodPost(+n) : b === 'h' ? await heById(n) : b === 'q' ? await ayahs(...n.split(':').map(Number)) : await oneHadith(b, +n, 1700);
  if (!p) throw new Error('no match'); return Object.assign(p, { id: 'df' + x, again: true });
}
/* Sunnahs of everyday life. */
const SUNNAH = ['4298 3588 3063 3652 3730 8374 3356 10035 10036 10046 4966 5357 5384 5808 3433 6257 3018 3060 3317 58120 58122 5659 3757 6220 3440 11280 6183 65411 4538 5879 6034 6185 5394 3706 5433 8402 3758 11248 6213 5320 4225 65080 5346 65091 3173 3552 3442 6009 5732 10103 5280 5647 5369 4250 5363 11271 5797 4568'.split(' ').map(i => 'h ' + i),
  ['tirmidhi 1953', 'tirmidhi 3642', 'tirmidhi 541', 'tirmidhi 1842', 'tirmidhi 2005', 'nasai 2424', 'bukhari 6407']].flat();

const dhikr = Object.assign({ day: '', n: 0, total: 0, pick: 0 }, load('durood', {}));
const duroodToday = () => dhikr.day === today() ? dhikr.n : 0;
const duroodGoal = () => new Date().getDay() === 5 ? S.duroodFriday : S.duroodGoal;
function countDurood() {
  if (dhikr.day !== today()) Object.assign(dhikr, { day: today(), n: 0 });
  dhikr.n++; dhikr.total++; store('durood', dhikr); buzz(dhikr.n === duroodGoal() ? 350 : 18);
}
function openDurood() {
  const F = fullPage('Durood & Salam', btn('gear', 'Settings of durood', () => leaveTo(() => sectionOf('Durood')))), num = el('b'), of = el('small'), ring = el('div', 'ring', el('div', '', num, of)), said = el('div'), total = el('small', 'hint'), tap = el('button', 'card tb', said, ring, total), list = el('div'), ibr = el('div');
  tap.style.background = bg({ src: 'durood' }); ring.firstChild.style.background = colorsOf({ src: 'durood' })[1]; tap.setAttribute('aria-label', 'Count one durood');
  const draw = () => { const n = duroodToday(), g = duroodGoal(); num.textContent = n; of.textContent = 'of ' + g; ring.style.setProperty('--p', Math.min(1, n / g)); total.textContent = n >= g ? `Today's goal is reached. ${dhikr.total} in all` : `Tap anywhere here to count. ${dhikr.total} in all`; };
  const chosen = () => { const i = dhikr.pick; said.replaceChildren(el('i', 'spin')); duroodPost(i).then(p => i === dhikr.pick && said.replaceChildren(el('div', 'ar w3', p.ar), el('div', 'ur w4', p.ur)), () => said.replaceChildren(el('p', '', 'Its words could not be loaded, but you can count'))); };
  tap.onclick = () => { countDurood(); draw(); }; draw(); chosen();
  const back = el('button', 'wide', 'Start today again from 0'); back.onclick = () => { dhikr.total -= duroodToday(); dhikr.n = 0; dhikr.day = today(); store('durood', dhikr); draw(); };
  F.append(tap, back, el('h3', 'sec', 'The command of Allah'), slot(() => ayahs(33, 56).then(ayahBlock)), el('h3', 'sec', 'Forms of durood and salam from the hadith'), list, el('h3', 'sec', 'Versions of Durood Ibrahimi'), ibr, el('h3', 'sec', 'Why to send it'), ...DUROOD_WHY.map(i => slot(() => heBlock(i))),
    el('p', 'note', 'Only wordings that stand in the hadith books are here. Other well known ones are left out when no such source was found.'));
  DUROOD.forEach((x, i) => (DUROOD_OWN.includes(i) ? list : ibr).append(slot(() => duroodPost(i).then(p => {
    const b = el('button', 'cnt', 'Count this'), c = el('div', 'ri', el('div', 'rh', el('strong', '', p.sub), b), el('div', 'ar', p.ar), el('div', 'ur', p.ur), el('p', 'meta', p.ref));
    b.onclick = () => { dhikr.pick = i; store('durood', dhikr); chosen(); F.parentNode.scrollTo({ top: 0, behavior: 'smooth' }); }; return c;
  }))));
}

/* ---------- parts of pages ---------- */
/* A place on a page that loads by itself when it comes near the screen. */
function slot(get) {
  const d = el('div', 'slot', el('i', 'spin')), go = () => Promise.resolve().then(get).then(x => { if (x) d.replaceChildren(x); else d.remove(); d.classList.remove('slot'); }, () => { const b = el('button', 'wide', 'Could not load. Try again'); b.onclick = () => { d.replaceChildren(el('i', 'spin')); go(); }; d.replaceChildren(b); });
  const o = new IntersectionObserver(e => { if (e[0].isIntersecting) { o.disconnect(); go(); } }, { rootMargin: '500px' }); o.observe(d); return d;
}
const heBlock = i => heById(i).then(p => { if (!p) return null; const c = hadithBlock(p, 'selected'); return c; });
const refBlock = x => { const [b, n] = x.split(' '); return b === 'h' ? heBlock(n) : oneHadith(b, +n, 0, true).then(p => p && hadithBlock(p, b)); };
/* A page of ayahs, hadith and duas under one title. */
function listPage(back, title, { q = [], h = [], d = [], note, top }) {
  const F = pageFrom(back, title); if (top) F.append(top); if (note) F.append(el('p', 'note c', note));
  if (d.length) F.append(el('h3', 'sec', 'Duas'), ...d.map(i => slot(() => duaCard(i))));
  if (q.length) F.append(el('h3', 'sec', 'In the Quran'), ...q.map(x => slot(() => ayahs(...x).then(ayahBlock))));
  if (h.length) F.append(el('h3', 'sec', 'In the hadith'), ...h.map(x => slot(() => refBlock(x)))); return F;
}
async function duaCard(i) {
  const x = (await duaFile('Duas.json')).duas.find(y => y.id === i); if (!x || !DUA_REF['d' + i]) return null;
  const p = Object.assign(duaPost(x, 'd'), { src: 'daily', t: Date.now() }), save = btn('save', 'Save', () => toggle('save', p, save), 'save' + (has(saved, p) ? ' on' : '')), send = btn('share', 'Share', () => share(p)); save.dataset.id = p.id;
  return el('div', 'ri', el('div', 'rh', el('strong', '', p.sub), send, save), el('div', 'ar', p.ar), el('div', 'ur', p.ur), p.text ? el('p', 'ur nt', p.text) : null, el('p', 'meta', p.ref));
}

/* ---------- special days ---------- */
const SURAH_READERS = { mulk: 67, kahf: 18 };
const FRIDAY = ['muslim 1976', 'h 10036', 'h 5433', 'h 10551', 'h 3107', 'bukhari 935', 'muslim 1883'], RAMADAN = ['h 10107', 'h 4196', 'h 3546', 'h 3738', 'h 6105', 'muslim 2554', 'h 6185', 'h 6271', 'h 6179', 'h 4202', 'bukhari 2017', 'h 3755', 'h 2754', 'h 3591'];
const FASTS = ['h 6183', 'nasai 2358', 'muslim 2750', 'nasai 2424', 'h 4538', 'muslim 2746', 'h 6217', 'muslim 2758', 'h 6213', 'h 11261', 'h 4523', 'muslim 2677'], GIVE = ['bukhari 1417', 'h 5512', 'h 5346', 'muslim 4223', 'h 6460', 'h 4568', 'h 5363'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const noon = (k = 0) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return d; };
const dayName = d => d.toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'short' });
/* The voluntary fasts of a day. None in Ramadan and on the days when fasting is forbidden: the two Eids and 11 to 13 Dhul Hijjah. */
function fastsOf(d, want) {
  const [hd, hm] = hijri(d), w = d.getDay(); if (hm === 9 || hm === 10 && hd === 1 || hm === 12 && hd >= 10 && hd <= 13) return [];
  return [[w === 1, 'mon', 'Monday'], [w === 4, 'thu', 'Thursday'], [hd >= 13 && hd <= 15, 'white', `${hd} ${MONTHS[hm - 1]}, a white day`], [hm === 12 && hd === 9, 'arafah', 'the day of Arafah'], [hm === 1 && (hd === 9 || hd === 10), 'ashura', `${hd} Muharram, Ashura`]]
    .filter(x => x[0] && (!want || want.includes(x[1]))).map(x => x[2]);
}
const inRamadan = d => hijri(d)[1] === 9;
function ramadanDays() {                                     // the 30 days of this Ramadan or of the next one
  let k = 0; if (inRamadan(noon())) while (inRamadan(noon(k - 1))) k--; else while (k < 400 && !inRamadan(noon(k))) k++;
  const l = []; while (inRamadan(noon(k)) && l.length < 30) l.push(noon(k++)); return l;
}
const dayTimes = (from, n) => { try { return N && N.prayerDays ? JSON.parse(N.prayerDays(+from, n)) : []; } catch (e) { return []; } };
function openDays() {
  const F = fullPage('Special Days', btn('gear', 'Settings of special days', () => leaveTo(() => sectionOf('Special days and fasts')))), t = noon(), friday = t.getDay() === 5, ram = inRamadan(t), days = ramadanDays(), row1 = (n, title, small, fn) => listRow(n, title, small, () => leaveTo(fn));
  const soon = []; for (let k = 0; k < 40 && soon.length < 5; k++) { const d = noon(k), f = fastsOf(d); if (f.length) soon.push([d, f]); }
  const fri = [el('h3', 'sec', friday ? 'Today is Friday' : 'Friday'), row1('18', 'Surah Al-Kahf', '110 ayahs, with recitation', () => openReader('kahf')), row1('ﷺ', 'Durood & Salam', `Today ${duroodToday()} of ${duroodGoal()}`, openDurood), row1('✦', 'Friday in the hadith', 'Bath, going early, listening, the hour of dua', () => listPage(openDays, 'Friday', { h: FRIDAY }))];
  const rm = [el('h3', 'sec', ram ? `Ramadan, day ${hijri(t)[0]}` : `Ramadan${days.length ? ', about ' + dayName(days[0]) : ''}`), row1('◐', 'Suhoor and iftar times', P.city || 'Choose your city first', openFastTimes), row1('✋', 'Duas of fasting', 'With their sources', () => listPage(openDays, 'Duas of fasting', { d: [83, 84, 85], note: 'No dua for the intention at suhoor is here: none was found in the hadith books of this app.' })), row1('✦', 'Ramadan in the hadith', 'Its reward, suhoor, iftar, the last ten nights', () => listPage(openDays, 'Ramadan', { q: [[2, 183], [2, 185], [97, 1, 5]], h: RAMADAN }))];
  F.append(el('div', 'lh', el('b', '', hijriText()), el('span', '', dayName(t))), ...(ram ? [...rm, ...fri] : [...fri, ...rm]),
    el('h3', 'sec', 'Voluntary fasts'), ...soon.map(([d, f]) => el('div', 'pt pd', el('span', '', dayName(d)), el('b', '', f.map(x => x[0].toUpperCase() + x.slice(1)).join(' · ')))), row1('✦', 'These fasts in the hadith', 'Monday, Thursday, white days, Arafah, Ashura', () => listPage(openDays, 'Voluntary fasts', { h: FASTS })),
    el('h3', 'sec', 'Sadaqah'), row1('♡', 'Giving', 'Ayahs and hadith, and your weekly day', openGive),
    el('p', 'note', 'Islamic dates are calculated and can differ by a day from the moon in your country. Change them in Settings, Special days and fasts.'));
}
function openFastTimes() {
  P = prayer(); const F = pageFrom(openDays, 'Suhoor and iftar'); if (!P.days) { const b = el('button', 'wide main', 'Choose your city'); b.onclick = () => leaveTo(cityPage); return F.append(el('p', 'empty', 'The times need your city.'), b); }
  const l = ramadanDays(), t = l.length ? dayTimes(l[0], l.length) : [], now = today(), g = el('div', 'ft3', el('b', '', 'Day'), el('b', '', 'Suhoor ends'), el('b', '', 'Iftar'));
  F.append(el('div', 'lh', el('b', '', 'Today in ' + P.city), el('span', '', `Fajr ${clock(P.days[0][0])} · Maghrib ${clock(P.days[0][4])}`)), el('h3', 'sec', 'Ramadan ' + (l.length ? hijri(l[0])[2] : '')), g);
  t.forEach((x, i) => { const on = sameDay(l[i]) === now ? 'on' : ''; g.append(el('span', on, `${i + 1} · ${l[i].toLocaleDateString('en', { weekday: 'short', day: 'numeric', month: 'short' })}`), el('span', on, clock(x[0])), el('span', on, clock(x[4]))); });
  F.append(el('p', 'note', 'Suhoor ends when Fajr begins, and iftar is at Maghrib. The times are calculated on this phone: check them with your mosque. The first day depends on the moon.'));
}
const sameDay = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
function openGive() {
  const l = load('given', []), done = l.includes(today()), b = el('button', 'wide main', done ? 'Marked: you gave today' : 'I gave something today'); b.disabled = done;
  b.onclick = () => { store('given', [...l, today()].slice(-400)); b.disabled = true; b.textContent = 'Marked: you gave today'; };
  listPage(openDays, 'Sadaqah', { top: b, q: [[2, 261], [2, 274], [3, 92], [57, 18], [63, 10]], h: GIVE });
}

/* ---------- the night ---------- */
/* Each part: key, title, ayahs, the times it is said, adhkar or duas, and the hadith that teaches it. */
const NIGHT = [
  { k: 'kursi', t: 'Ayat al-Kursi', q: [2, 255, 255], h: 'bukhari 5010' },
  { k: 'baqarah', t: 'The last two ayahs of Al-Baqarah', q: [2, 285, 286], h: 'bukhari 5009' },
  { k: 'kafirun', t: 'Surah Al-Kafirun', q: [109, 1, 6], h: 'abudawud 5055' },
  { k: 'ikhlas', t: 'Surah Al-Ikhlas', q: [112, 1, 4], n: 3, h: 'bukhari 5017' }, { k: 'falaq', t: 'Surah Al-Falaq', q: [113, 1, 5], n: 3, h: 'bukhari 5017' }, { k: 'nas', t: 'Surah An-Nas', q: [114, 1, 6], n: 3, h: 'bukhari 5017' },
  { k: 'tasbih', t: 'Tasbih of Fatimah (RA)', z: [[1, 33], [2, 33], [3, 34]], h: 'h 6076' },
  { k: 'mulk', t: 'Surah Al-Mulk', open: 'mulk', h: 'tirmidhi 2891' },
  { k: 'bed', t: 'Dua when lying down', d: 2, h: 'h 6034' }, { k: 'sleep', t: 'Dua before sleep', d: 1, h: 'bukhari 6324' },
];
let nightDone = load('night', {});
function openNight() {
  if (nightDone.day !== nightDay()) nightDone = { day: nightDay(), l: [] };
  const F = fullPage('Night Routine', btn('gear', 'Settings of the night', () => leaveTo(() => sectionOf('Night and occasions')))), l = NIGHT.filter(x => !S.nightOff.includes(x.k)), head = el('span'), bar = el('div', 'bar');
  const draw = () => { const n = l.filter(x => nightDone.l.includes(x.k)).length; head.textContent = `${n} of ${l.length} done tonight`; bar.style.setProperty('--p', n / l.length); };
  F.append(el('div', 'lh', el('b', '', 'Before you sleep'), head), bar, ...l.map(x => {
    const c = el('div', 'ri'), h = el('div', 'rh', el('strong', '', x.t)), counts = (x.z || [[0, x.n || 1]]).map(z => z[1]), at = counts.map(() => 0), b = el('button', 'cnt');
    const mark = () => { const all = nightDone.l.includes(x.k), i = Math.max(0, at.findIndex((n, k) => n < counts[k])); b.classList.toggle('on', all); b.textContent = all ? 'Done' : counts.length > 1 || counts[0] > 1 ? `${at[i]} / ${counts[i]}` : 'Mark as done'; };
    b.onclick = () => {
      if (nightDone.l.includes(x.k)) { nightDone.l = nightDone.l.filter(y => y !== x.k); at.fill(0); } else { const i = at.findIndex((n, k) => n < counts[k]); at[i]++; buzz(at[i] === counts[i] ? 200 : 18); if (at.every((n, k) => n >= counts[k])) nightDone.l.push(x.k); }
      store('night', nightDone); mark(); draw();
    };
    h.append(b); c.append(h); mark();
    if (x.q) c.append(slot(() => ayahs(...x.q).then(p => { const a = ayahBlock(p); a.classList.add('in2'); return a; })));
    if (x.d) c.append(slot(() => duaCard(x.d).then(a => { a.classList.add('in2'); a.querySelector('.rh').remove(); return a; })));
    if (x.z) c.append(slot(() => duaFile('Adhkar.json').then(f => el('div', '', ...x.z.map(([i, n]) => { const y = f.find(z => z.id === i); return el('div', '', el('div', 'ar', clean(y.arabic)), el('div', 'ur', clean(y.translation_urdu)), el('p', 'meta', n + ' times')); })))));
    if (x.open) { const o = el('button', 'wide', 'Open and read'); o.onclick = () => { leaveTo(() => openReader(x.open)); onClose = () => { auStop(); openNight(); }; }; c.append(o); }
    const why = el('button', 'taf', 'The hadith about it'); why.onclick = () => why.replaceWith(slot(() => refBlock(x.h).then(a => { if (a) a.classList.add('in2'); return a; }))); c.append(why); return c;
  })); draw();
}
const nightDay = () => { const d = new Date(Date.now() - 6 * 36e5); return sameDay(d); };          // a night goes on until 6 in the morning

/* ---------- duas for occasions ---------- */
const OCCASIONS = [
  ['Leaving home', 'home', [6]], ['Travel', 'share', [33, 34, 35, 36]], ['Food and drink', 'heart', [25, 26, 27, 28, 29, 30]], ['Sleep and waking', 'moon', [2, 1, 4, 5]], ['Illness and pain', 'hands', [74, 73, 72, 71, 75]],
  ['Exams, study and work', 'letter', [59, 53, 56, 60, 41]], ['A big decision (istikhara)', 'search', [62]], ['Worry and hardship', 'worried', [38, 39, 41, 44, 47, 46]], ['Debt', 'folder', [45, 41]], ['Loss and death', 'sad', [42, 101, 100, 102]],
  ['Mosque and adhan', 'star', [14, 15, 16]], ['Wudu', 'sun', [11, 12]], ['Clothes', 'user', [31, 32]], ['Rain and wind', 'sun', [77, 79, 78, 80]], ['Parents and children', 'heart', [63, 64, 70, 66, 65, 68]], ['Marriage', 'heart', [69, 65]],
  ['Forgiveness', 'hands', [49, 50, 51, 52]], ['Sneezing', 'smile', [91, 92, 93]], ['End of a gathering', 'user', [95]], ['Leaving the toilet', 'home', [10]], ['Fasting', 'moon', [83, 84, 85]], ['Whispers and evil', 'star', [89, 86]],
];
const OCCASION_NOTE = { 'Exams, study and work': 'No hadith names a dua only for exams. These are duas for knowledge, ease and guidance.' };
function openOccasions() {
  const F = fullPage('Duas for Occasions'), i = el('input', 'find'), l = el('div'); i.type = 'search'; i.placeholder = 'Search: travel, rain, exam'; F.append(i, l);
  const show = () => { const q = i.value.trim().toLowerCase(); l.replaceChildren(...OCCASIONS.map(([t, ic, d], k) => {
    if (S.occasionsOff.includes(t) || q && !t.toLowerCase().includes(q)) return null; const b = el('button', 'sr', svg(ic), el('span', '', el('b', '', t), el('small', '', d.length === 1 ? '1 dua' : d.length + ' duas')));
    b.onclick = () => leaveTo(() => listPage(openOccasions, t, { d, note: OCCASION_NOTE[t] })); return b; }).filter(Boolean)); if (!l.children.length) l.append(el('p', 'empty', 'No such occasion here')); };
  i.oninput = show; show();
}

/* ---------- topics of the Quran ---------- */
function openTopics() {
  const F = fullPage('Quran Topics'), i = el('input', 'find'), l = el('div', '', el('i', 'spin')); i.placeholder = 'Search or type any topic: sabr, صبر'; i.type = 'search'; F.append(i, l);
  const pageOf = (t, w) => () => leaveTo(() => openTopic(t, w)); let timer = 0;
  loadIndex().then(ix => {
    const inQuran = w => allPlaces(ix, w).filter(n => n < TOTAL), rowOf = ([t, w]) => { const n = inQuran(w).length; return n ? listRow(n, t, w.map(x => x.replace(/\+/g, ' + ')).join('، '), pageOf(t, w)) : null; };
    const show = () => {
      const q = i.value.trim(); if (q) { const g = guesses(ix, q).map(([w, t]) => rowOf([t, w])).filter(Boolean); return l.replaceChildren(...g.length ? g : [el('p', 'empty', 'No ayah was found for this. Try another word, in Urdu if you can.')]); }
      const own = S.topics.map(t => rowOf([t.n, t.w])).filter(Boolean);
      l.replaceChildren(...own.length ? [el('h3', 'sec', 'Your topics'), ...own, el('h3', 'sec', 'All topics')] : [], ...IDEAS.map((x, k) => S.topicsOff.includes(x[0]) ? null : rowOf([x[0], ideaWords(k).filter(w => findAll(ix, w).length)])).filter(Boolean),
        el('p', 'note', 'The number is how many ayahs have these words in at least two of six Urdu translations. Some may only mention the word.'));
    };
    show(); i.oninput = () => { clearTimeout(timer); timer = setTimeout(show, 250); };
  }, () => retry(F, 'Could not open the word list.', openTopics));
}
function openTopic(title, w) {
  const F = pageFrom(openTopics, title), l = el('div'), end = el('div', 'wp'); F.append(l, end); let at = 0, busy = false;
  loadIndex().then(ix => {
    let all = allPlaces(ix, w).filter(n => n < TOTAL).sort((a, b) => a - b); const n = all.length; if (S.topicMix) all = all.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    l.before(el('div', 'lh', el('b', '', `${n} ayahs`), el('span', '', S.topicMix ? 'Mixed order' : 'In the order of the Quran')));
    const add = async () => {
      if (busy || at >= n || !F.isConnected) return; busy = true; end.replaceChildren(el('i', 'spin'));
      try { const some = await Promise.all(all.slice(at, at + 6).map(k => ayahs(...placeOf(k)))); if (!F.isConnected) return; l.append(...some.map(ayahBlock)); at += some.length; end.replaceChildren(...at >= n ? [el('p', 'note c', 'These are all of them.')] : []); busy = false; if (end.getBoundingClientRect().top < innerHeight + 300) add(); }
      catch (e) { busy = false; const b = el('button', 'wide', 'Try again'); b.onclick = add; end.replaceChildren(el('p', 'empty', NO_NET), b); }
    };
    new IntersectionObserver(e => { if (e[0].isIntersecting && at) add(); }, { rootMargin: '900px' }).observe(end); add();
  });
}
const placeOf = k => { let s = 0; while (k >= SURAHS[s][1]) k -= SURAHS[s++][1]; return [s + 1, k + 1]; };

/* ---------- the prophets, from the Quran ---------- */
const PROPHETS = [
  ['Adam', ['His creation', '2:30-39'], ['Iblis refuses', '7:11-18'], ['In the garden', '7:19-25 20:115-123'], ['His two sons', '5:27-31']],
  ['Idris', ['A man of truth', '19:56-57 21:85-86']],
  ['Nuh', ['His call', '7:59-64 71:1-20'], ['His dua', '71:21-28'], ['The ark and the flood', '11:36-44'], ['His son', '11:45-49'], ['The years among his people', '29:14-15']],
  ['Hud', ['His call to Ad', '7:65-72 11:50-60'], ['The wind', '46:21-26 69:6-8']],
  ['Salih', ['His call to Thamud', '7:73-79 26:141-159'], ['The she-camel', '11:61-68 91:11-15']],
  ['Ibrahim', ['The star, the moon and the sun', '6:74-83'], ['With his father', '19:41-50'], ['The idols and the fire', '21:51-70'], ['With the king', '2:258'], ['The four birds', '2:260'], ['The sacrifice', '37:99-111'], ['Building the Kaaba', '2:124-129'], ['His dua', '14:35-41'], ['The guests', '11:69-76']],
  ['Lut', ['His call', '7:80-84 29:28-35'], ['The night of the punishment', '11:77-83']],
  ['Ismail', ['True to his promise', '19:54-55']],
  ['Ishaq and Yaqub', ['Good news for Ibrahim', '21:72-73'], ['The last advice of Yaqub', '2:132-133']],
  ['Yusuf', ['The dream', '12:4-6'], ['The well', '12:7-18'], ['To Egypt', '12:19-22'], ['The test', '12:23-34'], ['In prison', '12:35-42'], ['The dream of the king', '12:43-57'], ['The brothers come', '12:58-69'], ['The cup', '12:70-87'], ['Together again', '12:88-101']],
  ['Ayyub', ['His patience', '21:83-84 38:41-44']],
  ['Shuayb', ['His call to Madyan', '7:85-93'], ['The end of Madyan', '11:84-95']],
  ['Musa and Harun', ['His birth', '28:3-13'], ['To Madyan', '28:14-28'], ['The fire at Tuwa', '20:9-36'], ['Before Pharaoh', '20:42-56'], ['The magicians', '20:57-76'], ['The signs', '7:130-136'], ['The sea', '26:52-68'], ['On the mountain', '7:142-145'], ['The calf', '20:83-98'], ['The cow', '2:67-74'], ['With the servant of Allah', '18:60-82']],
  ['Dawud', ['Talut and Jalut', '2:246-251'], ['His kingdom', '38:17-26'], ['Iron and mountains', '34:10-11 21:78-80']],
  ['Sulayman', ['The ant', '27:15-19'], ['The hoopoe', '27:20-31'], ['The queen of Saba', '27:32-44'], ['His dua', '38:30-40'], ['His death', '34:12-14']],
  ['Ilyas and Al-Yasa', ['His call', '37:123-132'], ['Among the best', '38:48']],
  ['Yunus', ['In the fish', '37:139-148 68:48-50'], ['His dua', '21:87-88'], ['His people believe', '10:98']],
  ['Zakariyya and Yahya', ['His dua for a son', '19:2-11 21:89-90'], ['With Maryam', '3:37-41'], ['Yahya', '19:12-15']],
  ['Isa', ['The birth of Maryam', '3:33-37'], ['Good news', '3:42-47 19:16-26'], ['He speaks in the cradle', '19:27-36'], ['His signs', '3:48-54'], ['The table from heaven', '5:110-115'], ['Raised by Allah', '4:157-159'], ['On the Day of Judgement', '5:116-118'], ['News of Ahmad ﷺ', '61:6']],
];
const PARTS = PROPHETS.flatMap(([who, ...l]) => l.map(([t, q]) => ({ who, t, q })));
let storiesRead = load('prophets', { at: 0, done: [] });
function openProphets() {
  const F = fullPage('Stories of the Prophets', btn('gear', 'Settings of topics and stories', () => leaveTo(() => sectionOf('Topics and stories')))), n = PARTS.length, bar = el('div', 'bar'), go = el('button', 'wide main', `${storiesRead.done.length ? 'Continue' : 'Start'}: ${PARTS[storiesRead.at].who}, ${PARTS[storiesRead.at].t}`); let k = 0;
  const hear = el('button', 'wide main', `${tales.done.length || tales.last || Object.keys(tales.at).length ? 'Continue the full stories' : 'Full stories, read or listen'}: ${PROPHETS[tales.last][0]}`); hear.onclick = () => leaveTo(() => openTale(tales.last)); go.className = 'wide';
  bar.style.setProperty('--p', storiesRead.done.length / n); go.onclick = () => leaveTo(() => openStoryPart(storiesRead.at));
  F.append(el('div', 'lh', el('b', '', 'Told by the Quran'), el('span', '', `${storiesRead.done.length} of ${n} parts read`)), bar, hear, go);
  for (const [who, ...l] of PROPHETS) { const w = PROPHETS.findIndex(x => x[0] === who), hs = taleHadith(who).length, full = listRow('▶', 'The full story, read or listen', `In Urdu, about ${minutesOf(taleAyahs(w).length)} min${hs ? `, and ${hs} hadith` : ''}`, () => leaveTo(() => openTale(w)), tales.done.includes(w)); full.classList.add('full1'); F.append(el('h3', 'sec', who + ' (AS)'), full); l.forEach(([t, q], i) => { const m = k++; F.append(listRow(i + 1, t, 'Quran ' + q.replace(' ', ', '), () => leaveTo(() => openStoryPart(m)), storiesRead.done.includes(m))); }); }
  F.append(el('h3', 'sec', 'Muhammad ﷺ'), listRow('ﷺ', 'Seerah in Order', 'From his family to his last days', () => leaveTo(openLife)), el('p', 'note', 'The parts are only ayahs of the Quran. The full stories also have hadith, most from Sahih al-Bukhari. The headings are ours. The order is the usual one: the Quran does not give the years of every prophet.'));
}
function openStoryPart(i) {
  const x = PARTS[i], F = pageFrom(openProphets, x.who + ' (AS)'); storiesRead.at = i; store('prophets', storiesRead); F.append(el('h2', '', x.t));
  for (const [s, a, b] of refs(x.q)) for (let k = a; k <= b; k += S.storyAyahs) F.append(slot(() => ayahs(s, k, Math.min(b, k + S.storyAyahs - 1)).then(ayahBlock)));
  stepper(F, i, PARTS.length, openStoryPart, () => { if (!storiesRead.done.includes(i)) storiesRead.done.push(i); storiesRead.at = Math.min(i + 1, PARTS.length - 1); store('prophets', storiesRead); });
}

/* ---------- reminders ---------- */
/* The phone keeps a list of the coming reminders. It is made anew each time the app is opened and reaches four months ahead. */
const PLAN_DAYS = 120;
function planOf() {
  const out = [], at = (d, m) => { const x = new Date(d); x.setHours(Math.floor(m / 60), m % 60, 0, 0); return +x; }, add = (t, title, text, open, late) => { if (t > Date.now() + 5000) out.push({ t, title, text, open, late }); };
  const fast = S.fasts.length > 0, times = S.suhoorNote || S.iftarNote ? dayTimes(noon(), PLAN_DAYS) : [];
  for (let k = 0; k < PLAN_DAYS; k++) {
    const d = noon(k), w = d.getDay();
    if (S.kahfNote && w === 5) add(at(d, S.kahfAt), 'It is Friday', 'Surah Al-Kahf and durood', 'days');
    if (S.duroodNote) add(at(d, S.duroodAt), 'Durood', `Your goal today: ${w === 5 ? S.duroodFriday : S.duroodGoal}`, 'durood');
    if (S.giveNote && S.giveDays.includes(w)) add(at(d, S.giveAt), 'Sadaqah', 'Your day to give something, even a little', 'give');
    if (S.nightNote) add(at(d, S.nightAt), 'Night routine', 'Ayat al-Kursi, the last surahs and the duas before sleep', 'night');
    if (S.leaveNote && leaving.length) add(at(d, S.leaveAt), 'Your daily check-in', 'A moment for yourself', 'leave');
    if (fast) { const f = fastsOf(noon(k + 1), S.fasts); if (f.length) add(at(d, S.fastAt), 'Voluntary fast tomorrow', 'Tomorrow is ' + f.join(' and '), 'days'); }
    if (times[k] && inRamadan(d)) { if (S.suhoorNote && times[k][0]) add(times[k][0] - S.suhoorNote * 6e4, 'Suhoor', `Fajr begins at ${clock(times[k][0])}`, 'days', S.suhoorNote * 6e4); if (S.iftarNote && times[k][4]) add(times[k][4], 'Iftar', `Maghrib ${clock(times[k][4])}`, 'fastdua', 20 * 6e4); }
  }
  return out.sort((a, b) => a.t - b.t).slice(0, 400);
}
const wantsPlan = () => S.kahfNote || S.duroodNote || S.giveNote || S.nightNote || S.leaveNote || S.fasts.length > 0 || S.suhoorNote > 0 || S.iftarNote;
function plan(ask) {
  if (!N || !N.setPlan) { if (ask) toast('This works in the phone app'); return; }
  N.setPlan(JSON.stringify(wantsPlan() ? planOf() : [])); if (ask && wantsPlan()) N.askNotify();
}
window.onPlan = ok => { if (!ok) toast('To get this reminder, allow notifications for this app in the phone settings.'); };
/* A tap on a reminder opens its page. */
const FROM_NOTE = { days: () => openDays(), durood: () => openDurood(), give: () => openGive(), night: () => openNight(), leave: () => openLeave(), fastdua: () => listPage(openDays, 'Duas of fasting', { d: [83, 84, 85] }) };
window.onOpened = () => { const k = N && N.opened ? N.opened() : ''; if (k.startsWith('share:')) return openShared(k.slice(6)); if (FROM_NOTE[k]) { onClose = null; FROM_NOTE[k](); } };
