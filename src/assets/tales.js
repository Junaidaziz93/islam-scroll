'use strict';
/* The full stories of the prophets to read or hear in Urdu, the advice of the Prophet to his companions, and help with leaving a sin.
   As everywhere, only references are kept here; the words are downloaded and pass the same checks. */

/* ---------- the full stories ---------- */
/* The recording reads the translation of Fateh Muhammad Jalandhri, so the page shows that one. */
const TALE_TR = 'urd-fatehmuhammadja', TALE_VOICE = 'https://everyayah.com/data/translations/urdu_shamshad_ali_khan_46kbps/';
const taleSurahs = new Map();                                // the last surahs, so that a story asks for each only once
function taleSurah(ed, s) {
  const k = ed + s; if (!taleSurahs.has(k)) { taleSurahs.set(k, gh('fawazahmed0/quran-api', QURAN_AT, `editions/${ed}/${s}.json`).then(j => j.chapter.map(v => clean(v.text))).catch(e => { taleSurahs.delete(k); throw e; })); if (taleSurahs.size > 24) taleSurahs.delete(taleSurahs.keys().next().value); }
  return taleSurahs.get(k);
}
const taleHadith = who => ((TALE_HADITH.find(x => x[0] === who) || [])[1] || '').split(' ').filter(Boolean).map(x => [LIFE_BOOK[x[0]], +x.slice(1)]);
const taleAyahs = k => PROPHETS[k].slice(1).flatMap(([t, q], part) => refs(q).flatMap(([s, a, b]) => Array.from({ length: b - a + 1 }, (_, i) => ({ part, s, a: a + i }))));
const tales = Object.assign({ last: 0, at: {}, done: [] }, load('tales', {}));
const minutesOf = n => Math.max(1, Math.round(n * .256));     // 715 ayahs of these stories take 183 minutes
function openTale(k, play) {
  const [who, ...parts] = PROPHETS[k], list = taleAyahs(k), hs = taleHadith(who), F = pageFrom(openProphets, who + ' (AS)', btn('gear', 'Settings of the stories', () => leaveTo(() => sectionOf('Topics and stories'))));
  tales.last = k; store('tales', tales); F.append(el('i', 'spin'));
  const surahs = [...new Set(list.map(x => x.s))], ask = ed => Promise.all(surahs.map(s => taleSurah(ed, s))).then(l => Object.fromEntries(surahs.map((s, i) => [s, l[i]])));
  Promise.all([ask(TALE_TR), S.taleArabic ? ask(arabicEdition()) : null]).then(([ur, ar]) => {
    if (!F.isConnected) return;
    const each = S.taleVoice === 'both' ? 2 : 1, nodes = [], now = el('span'), b = btn('play', 'Listen', () => toggle1(), 'play'), sound = { rate: S.taleRate };
    sound.audio = list.flatMap(({ s, a }) => { const u = `${TALE_VOICE}${pad(s)}${pad(a)}.mp3`; return each === 2 ? [recitation(s, a), u] : [u]; });
    let at = Math.min(tales.at[k] || 0, list.length - 1);
    const say = on => { const x = list[at]; now.replaceChildren(el('b', '', parts[x.part][0]), el('small', '', `${on ? 'Now' : at ? 'Continue from' : 'Listen in Urdu, starting with'} ${x.s}:${x.a} · ${at + 1} of ${list.length}`)); };
    sound.at = n => {
      nodes.forEach(x => x.classList.remove('on')); if (n < 0) { awake(); if (F.isConnected) say(false); return; }
      if (!F.isConnected) return auStop(); const i = Math.floor(n / each), same = i === at && n % each; at = i; tales.at[k] = i; store('tales', tales); nodes[i].classList.add('on'); say(true); if (N && N.awake) N.awake(true);
      if (S.taleFollow && !same) nodes[i].scrollIntoView({ block: 'center', behavior: 'smooth' });
    };
    sound.end = () => { delete tales.at[k]; finished(); at = 0; if (!F.isConnected) return; say(false); if (S.taleNext && k + 1 < PROPHETS.length) leaveTo(() => openTale(k + 1, true)); };
    const toggle1 = () => auToggle(sound, b, at * each), jump = i => { if (i < 0 || i >= list.length) return; at = i; auStop(); auToggle(sound, b, i * each); };
    const finished = () => { if (!tales.done.includes(k)) tales.done.push(k); store('tales', tales); };
    const go = btn('play', 'Listen', () => jump(at)); go.className = 'wide main'; go.textContent = at ? 'Continue to listen' : 'Listen to the whole story in Urdu'; go.onclick = () => jump(at);
    F.replaceChildren(el('p', 'note c', `${list.length} ayahs, about ${minutesOf(list.length)} minutes of audio${hs.length ? `, then ${hs.length} hadith to read` : ''}`), go);
    if (at) { const r = el('button', 'wide', 'Listen from the beginning'); r.onclick = () => jump(0); F.append(r); }
    let i = 0;
    parts.forEach(([t, q], n) => {
      const box = el('div', 'tale ur'), more = el('button', 'taf', 'Arabic and tafseer: Dr Israr Ahmed');
      for (; i < list.length && list[i].part === n; i++) {
        const { s, a } = list[i], m = i, x = el(ar ? 'div' : 'span', 'vsx', ...(ar ? [el('div', 'ar', ar[s][a - 1])] : []), el('span', '', ur[s][a - 1] + ' '), el('i', '', `﴿${a}﴾ `)); x.onclick = () => auPost === sound && at === m ? auStop() : jump(m); nodes.push(x); box.append(x);
      }
      more.onclick = () => more.replaceWith(...refs(q).flatMap(([s, a, z]) => { const l = []; for (let y = a; y <= z; y += S.storyAyahs) l.push(slot(() => ayahs(s, y, Math.min(z, y + S.storyAyahs - 1)).then(ayahBlock))); return l; }));
      F.append(el('h3', 'sec', t), el('div', 'ri', box, el('p', 'meta', 'Quran ' + q.replace(/ /g, ', ')), more));
    });
    if (hs.length) F.append(el('h3', 'sec', 'More of the story, in the hadith'), ...hs.map(([bk, n]) => slot(() => oneHadith(bk, n, 0, true).then(p => p && hadithBlock(p, bk)))));
    F.append(el('p', 'note', 'Everything here is the Quran in the translation of Fateh Muhammad Jalandhri, then hadith. The headings are ours. The voice is Shamshad Ali Khan (EveryAyah.com); tap an ayah to hear it from there. There is no recording of the hadith.'));
    stepper(F, k, PROPHETS.length, openTale, finished);
    F.append(el('div', 'tpl', btn('back', 'Back one ayah', () => jump(at - 1)), b, btn('back', 'On one ayah', () => jump(at + 1), 'fwd'), now)); say(false); if (play) jump(0);
  }, () => F.isConnected && retry(F, NO_NET, () => leaveTo(() => openTale(k))));
}

/* ---------- the advice of the Prophet to his companions ---------- */
/* [to whom, about what, where]. Each was read in Urdu and Arabic: in each he advises this person himself. */
const ADVICE = [
  ['Abdullah ibn Abbas', 'Guard the commands of Allah', 'tirmidhi 2516'], ['Muadh ibn Jabal', 'A dua after every prayer', 'abudawud 1522'], ['Muadh ibn Jabal', 'The deed that leads to Paradise', 'tirmidhi 2616'],
  ['Abu Dharr', 'A good deed after a bad one', 'tirmidhi 1987'], ['Abu Dharr', 'A cheerful face', 'muslim 6690'], ['Abu Dharr', 'Food for the neighbours', 'muslim 6689'], ['Abu Dharr', 'Those who work for you', 'bukhari 30'], ['Abu Dharr', 'Do not seek authority', 'muslim 4720'], ['Abu Dharr', 'Three fasts in a month', 'tirmidhi 761'],
  ['Abu Hurayrah', 'Three habits for life', 'bukhari 1178'], ['Abdullah ibn Umar', 'Live like a traveller', 'bukhari 6416'], ['Abdullah ibn Amr', 'Your body has a right over you', 'bukhari 5199'], ['Abdullah ibn Amr', 'Do not give up a good habit', 'nasai 1764'],
  ['Abdur-Rahman ibn Samurah', 'Do not ask for office', 'bukhari 6622'], ['Hakim ibn Hizam', 'Wealth without greed', 'nasai 2602'], ['Sad ibn Abi Waqqas', 'What you leave to your children', 'bukhari 2742'], ['Abu Musa al-Ashari', 'A treasure of Paradise', 'bukhari 6409'],
  ['Al-Bara ibn Azib', 'The last words before sleep', 'bukhari 6311'], ['Ali and Fatimah', 'Better than a servant', 'bukhari 3705'], ['Ali', 'A dua for guidance', 'muslim 6911'], ['Juwayriyah', 'Four phrases that weigh more', 'muslim 6913'], ['Asma bint Abi Bakr', 'Give, do not hold back', 'bukhari 1434'],
  ['Umar ibn Abi Salamah', 'How to eat', 'muslim 5269'], ['Al-Abbas', 'Ask Allah for wellbeing', 'h 2932'], ['Sufyan ath-Thaqafi', 'Stay firm, and mind your tongue', 'tirmidhi 2410'], ['Thawban', 'Many prostrations', 'muslim 1093'], ['Abu ad-Darda', 'Never drink wine', 'ibnmajah 3371'], ['Jabir ibn Sulaym', 'Do not insult anyone', 'abudawud 4084'],
  ['A man who asked for advice', 'Do not be angry', 'bukhari 6116'], ['A man who asked for one thing', 'A tongue moist with dhikr', 'tirmidhi 3375'], ['A man who asked', 'Who deserves your best company', 'bukhari 5971'], ['A traveller', 'Taqwa on the way', 'tirmidhi 3445'],
  ['Some of the Ansar', 'Patience', 'bukhari 1469'], ['The men', 'Be good to women', 'bukhari 3331'], ['All the companions', 'The farewell advice', 'tirmidhi 2676'],
];
const heard = w => /^(A |The |Some|All)/.test(w) ? w : w + (/ and /.test(w) ? ' (RA both)' : ' (RA)');
let adviceRead = load('advice', { at: 0, done: [] });
async function advicePost() {
  const p = await fromList(ADVICE.map(x => x[2]), 'av'), a = ADVICE.find(x => 'av' + x[2] === p.id); return Object.assign(p, { sub: 'To ' + heard(a[0]) });
}
function openAdvice() {
  const F = fullPage('Advice of the Prophet ﷺ', btn('gear', 'Settings of the advice', () => leaveTo(() => sectionOf('Advice and leaving a sin')))), n = ADVICE.length, bar = el('div', 'bar'), i = el('input', 'find'), l = el('div'), go = el('button', 'wide main', (adviceRead.done.length ? 'Continue: ' : 'Start: ') + ADVICE[adviceRead.at][1]);
  bar.style.setProperty('--p', adviceRead.done.length / n); go.onclick = () => leaveTo(() => openAdviceOne(adviceRead.at)); i.type = 'search'; i.placeholder = 'Search: Muadh, anger, sleep';
  F.append(el('div', 'lh', el('b', '', 'To his companions'), el('span', '', `${adviceRead.done.length} of ${n} read`)), bar, go, i, l, el('p', 'note', 'Each one is a hadith that passed the checks of this app, with its number and grade. The short titles are ours.'));
  const show = () => { const q = i.value.trim().toLowerCase(); l.replaceChildren(...ADVICE.map((x, k) => q && !(x[0] + ' ' + x[1]).toLowerCase().includes(q) ? null : listRow(k + 1, x[1], 'To ' + heard(x[0]), () => leaveTo(() => openAdviceOne(k)), adviceRead.done.includes(k))).filter(Boolean)); if (!l.children.length) l.append(el('p', 'empty', 'Nothing with this word')); };
  i.oninput = show; show();
}
function openAdviceOne(i) {
  const [who, what, x] = ADVICE[i], F = pageFrom(openAdvice, 'To ' + heard(who)); adviceRead.at = i; store('advice', adviceRead);
  F.append(el('h2', '', what), slot(() => refBlock(x).then(b => { if (b && b.querySelector('button.wide')) b.querySelector('button.wide').click(); return b; })));
  stepper(F, i, ADVICE.length, openAdviceOne, () => { if (!adviceRead.done.includes(i)) adviceRead.done.push(i); adviceRead.at = Math.min(i + 1, ADVICE.length - 1); store('advice', adviceRead); });
}

/* ---------- leaving a sin ---------- */
/* Usual habits: key, name, ayahs and hadith about it. Where none names the habit itself, only the general ones are shown. */
const HABITS = [
  ['prayer', 'Missing prayers', [[29, 45, 45], [20, 14, 14], [2, 238, 238]], ['h 3591']], ['lying', 'Lying', [[9, 119, 119], [33, 70, 71]], ['h 5504']], ['backbiting', 'Backbiting', [[49, 12, 12]], ['h 5326', 'h 4229', 'bukhari 6474']],
  ['anger', 'Anger', [[3, 133, 134], [42, 37, 37]], ['bukhari 6114', 'abudawud 4782', 'h 3578']], ['gaze', 'Looking at the forbidden', [[24, 30, 30], [17, 36, 36]], ['h 5863', 'muslim 5644']], ['words', 'Bad language', [[49, 11, 11], [50, 18, 18]], ['h 5333', 'bukhari 6474']],
  ['time', 'Wasting time on the phone', [[103, 1, 3], [23, 1, 3]], ['h 5449']], ['smoking', 'Smoking', [], []], ['drink', 'Alcohol or drugs', [[5, 90, 91]], ['h 58259']], ['music', 'Music', [], []],
];
const HOPE_Q = [[39, 53, 53], [3, 135, 136], [4, 110, 110], [25, 70, 71], [66, 8, 8], [29, 69, 69], [79, 40, 41], [7, 200, 201], [11, 114, 115], [65, 2, 3], [94, 5, 6], [13, 28, 28], [20, 82, 82], [42, 25, 25]];
const HOPE_H = ['h 4313', 'h 4318', 'h 5456', 'h 4302', 'abudawud 1521', 'h 4808'], HOPE_D = [49, 50, 51, 52, 89];
const GOALS = [1, 3, 7, 14, 30, 60, 90, 180, 365];
let leaving = load('leaving', []);
const keepLeaving = () => store('leaving', leaving);
const dayNo = (d = new Date()) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5), dayText = n => new Date(n * 864e5).toISOString().slice(0, 10);
const cleanDays = h => Math.max(0, dayNo() - h.start), daysText = n => n === 1 ? '1 day' : n + ' days';
const helpOf = h => HABITS.find(x => x[0] === h.k) || ['', '', [], []];
function openLeave() {
  const F = fullPage('Leave a Sin', btn('gear', 'Settings of this page', () => leaveTo(() => sectionOf('Advice and leaving a sin')))), add = el('button', 'wide' + (leaving.length ? '' : ' main'), leaving.length ? 'Add another habit' : 'Choose a habit to leave'); add.onclick = () => leaveTo(() => habitPage());
  if (!leaving.length) F.append(slot(() => ayahs(39, 53).then(ayahBlock)), el('p', 'note c', 'Choose one habit. The app counts the days, and in a hard moment one button brings you an ayah, a hadith or a dua.'));
  F.append(...leaving.map(habitCard), add, el('p', 'note', 'What you write and the days stay in this app on your phone. The app sends them to nobody, and there is no account. If your phone makes backups of its apps, they can be in that backup.'));
}
function habitCard(h) {
  const n = cleanDays(h), goal = GOALS.find(g => g > n) || (Math.floor(n / 365) + 1) * 365, ring = el('div', 'ring', el('div', '', el('b', '', n), el('small', '', n === 1 ? 'day' : 'days'))), help = el('button', 'wide main', 'I need help now'), slip = el('button', 'wide', 'It happened again'), dots = el('div', 'dts'), t = dayNo();
  ring.style.setProperty('--p', n / goal); help.onclick = () => leaveTo(() => openHelp(h)); slip.onclick = () => slipSheet(h);
  for (let d = t - 29; d <= t; d++) { const k = h.slips.includes(d) ? 'no2' : d >= h.first && d < t ? 'yes' : d === t && !h.slips.includes(d) ? 'now' : ''; dots.append(el('i', k)); }
  return el('div', 'ri lv', el('div', 'rh', el('strong', '', h.n), btn('dots', 'Change or remove', () => habitSheet(h))), ring, el('p', 'c', n >= 365 && n % 365 === 0 ? `${daysText(n)} today` : `Next goal: ${daysText(goal)}`), dots,
    el('div', 'three', ...[[Math.max(h.best, n), 'longest'], [h.kept + n, 'good days in all'], [h.won, h.won === 1 ? 'hard moment passed' : 'hard moments passed']].map(([a, b]) => el('div', '', el('b', '', a), el('small', '', b)))), help, slip);
}
function habitPage(h) {
  const F = pageFrom(openLeave, h ? 'Change this habit' : 'Which habit?'), name = el('input', 'find'), since = el('input'), save = el('button', 'wide main', h ? 'Save' : 'Start'), box = el('div', 'opts'); let k = h ? h.k : '';
  name.maxLength = 60; name.placeholder = 'Or write it in your own words'; name.value = h ? h.n : ''; since.type = 'date'; since.max = dayText(dayNo()); since.value = dayText(h ? h.start : dayNo()); since.setAttribute('aria-label', 'Since when');
  for (const [key, t] of HABITS) { const b = el('button', 'chip' + (key === k ? ' on' : ''), t); b.onclick = () => { k = key; name.value = t; box.querySelectorAll('.on').forEach(x => x.classList.remove('on')); b.classList.add('on'); }; box.append(b); }
  name.oninput = () => { if (!h) { k = ''; box.querySelectorAll('.on').forEach(x => x.classList.remove('on')); } };
  save.onclick = () => {
    const n = name.value.trim(), d = Math.min(dayNo(), since.value ? Math.round(Date.parse(since.value) / 864e5) : dayNo()); if (!n) return toast('Choose a habit or write one');
    if (h) { Object.assign(h, { n, k, start: d, first: Math.min(h.first, d) }); h.slips = h.slips.filter(x => x <= d); } else leaving.push({ id: Date.now(), n, k, start: d, first: d, best: 0, kept: 0, won: 0, slips: [] });
    keepLeaving(); leaveTo(openLeave);
  };
  F.append(el('div', 'tp', box, name, el('h3', '', 'Without it since'), since, save, el('p', 'note', 'You can write a private word that only you understand.')));
}
/* A sheet over the open page, which stays where it is. */
function over(title) {
  const b = el('div', 'back'), s = el('div', 'sheet', el('h2', '', title)); s.close = b.onclick = () => { b.remove(); s.remove(); }; $('#layer').append(b, s); return s;
}
function habitSheet(h) {
  const s = over(h.n); row(s, 'Change the name or the date', '', () => { s.close(); leaveTo(() => habitPage(h)); });
  row(s, 'Remove it', 'The days are deleted too', () => { s.close(); leaving = leaving.filter(x => x !== h); keepLeaving(); leaveTo(openLeave); toast('Removed'); }, 'bad');
}
function slipSheet(h) {
  const s = over('Start again from today?'), n = cleanDays(h); s.append(el('p', 'note', n ? `Your ${daysText(n)} are not lost: they stay in your good days.` : 'Every day is a new beginning.'));
  row(s, 'Yes, I start again', '', () => { s.close(); slipped(h); }); row(s, 'No, go back', '', () => s.close());
}
function slipped(h) {
  const old = JSON.stringify(h), n = cleanDays(h), t = dayNo(); h.best = Math.max(h.best, n); h.kept += n; if (!h.slips.includes(t)) h.slips = [...h.slips, t].slice(-400); h.start = t; keepLeaving();
  leaveTo(() => {
    const F = pageFrom(openLeave, 'Begin again'), undo = el('button', 'wide', 'That was a mistake, undo'), go = el('button', 'wide main', 'I begin again'); go.onclick = () => leaveTo(openLeave);
    undo.onclick = () => { Object.keys(h).forEach(k => delete h[k]); Object.assign(h, JSON.parse(old)); keepLeaving(); leaveTo(openLeave); };
    F.append(slot(() => ayahs(39, 53).then(ayahBlock)), slot(() => refBlock('h 4313')), el('h3', 'sec', 'Two rak’ahs and asking forgiveness'), slot(() => refBlock('abudawud 1521')), el('h3', 'sec', 'A dua'), slot(() => duaCard(pick([49, 50, 51, 52]))), el('h3', 'sec', 'Then a good deed'), slot(() => refBlock('h 4302')), go, undo);
  });
}
function openHelp(h) {
  const F = pageFrom(openLeave, 'A hard moment'), own = helpOf(h), box = el('div'), next = el('button', 'wide', 'Show me another'), done = el('button', 'wide main', 'It has passed'), mix = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  const q = x => () => ayahs(...x).then(ayahBlock), r = x => () => refBlock(x), d = x => () => duaCard(x), last = load('helpLast', ''); let l = [], i = 0;
  const fillUp = () => {                                     // what fits this habit comes first, then a mixed row of the general ones
    const on = k => !S.helpOff.includes(k), first = mix([...on('q') ? own[2].map(x => ['q' + x, q(x)]) : [], ...on('h') ? own[3].map(x => [x, r(x)]) : []]), rest = mix([...on('q') ? HOPE_Q.map(x => ['q' + x, q(x)]) : [], ...on('h') ? HOPE_H.map(x => [x, r(x)]) : [], ...on('d') ? HOPE_D.map(x => ['d' + x, d(x)]) : []]);
    l = [...first, ...rest]; if (l[0][0] === last && l.length > 1) l.push(l.shift()); i = 0;
  };
  const show = () => { if (i >= l.length) fillUp(); const [id, get] = l[i++]; store('helpLast', id); box.replaceChildren(slot(get)); F.parentNode.scrollTop = 0; };
  next.onclick = show; done.onclick = () => { h.won++; keepLeaving(); leaveTo(openLeave); toast('Alhamdulillah. One more hard moment passed'); };
  F.append(el('p', 'note c', h.n + ' · ' + daysText(cleanDays(h))), box, next, done, el('h3', 'sec', 'What you can do now'),
    ...[['Seek refuge in Allah', q([7, 200, 201])], ...h.k === 'anger' ? [['Sit down, or lie down', r('abudawud 4782')]] : [], ...h.k === 'gaze' ? [['Turn your eyes away', r('muslim 5644')], ['Fast', r('h 5863')]] : [], ['Make wudu and pray two rak’ahs', r('abudawud 1521')], ['Remember Allah', q([13, 28, 28])], ['Say a dua', d(89)]].map(([t, get]) => { const b = el('button', 'sr', svg('star'), el('span', '', el('b', '', t))); b.onclick = () => { const x = el('div', '', slot(get)); if (b.nextSibling && b.nextSibling.dataset && b.nextSibling.dataset.x) return b.nextSibling.remove(); x.dataset.x = 1; b.after(x); }; return b; }));
  fillUp(); show();
}
