'use strict';
/* Special posts, tafseer, reading pages, moods, collections, prayer times and settings. */

const ARABIC_FONTS = { scheherazade: ['Naskh', 'Ar,serif'], lateef: ['Lateef', 'Lateef,Ar,serif'], naskh: ['Modern', 'Naskh,Ar,serif'], amiri: ['Uthmani', 'Amiri,Ar,serif'] };
const URDU_FONTS = { nastaliq: ['Nastaliq', 'Ur,Ar,serif', 2.15], gulzar: ['Gulzar', 'Gulzar,Ur,Ar,serif', 2.1], naskh: ['Naskh', 'Naskh,Ar,serif', 1.85] };
const row = (s, title, small, fn, cls = '') => { const b = el('button', 'row two ' + cls, el('b', '', title), small ? el('small', '', small) : null); b.onclick = fn; s.append(b); return b; };
function fullPage(title, ...btns) {
  closeLayer();
  const body = el('div', 'fb'), f = el('div', 'full', el('header', '', btn('back', 'Back', () => closeLayer()), el('span', 'ft', title), ...btns), body);
  $('#layer').append(f); return body;
}

/* ---------- posts that must be seen before the next one comes ---------- */
const readTimers = new WeakMap();
const readWatch = new IntersectionObserver(es => es.forEach(e => {
  clearTimeout(readTimers.get(e.target));
  const enough = e.isIntersecting && (e.intersectionRatio > .6 || e.intersectionRect.height > innerHeight * .5);
  if (enough) readTimers.set(e.target, setTimeout(() => { if (!e.target.isConnected || document.hidden) return; readWatch.unobserve(e.target); e.target.dataset.read = 1; wasRead(postOf.get(e.target)); }, 1200));
}), { threshold: [0, .3, .6, .9] });
function wasRead(p) {
  if (p.src === 'order' && p.at === khatm.n) {
    const n = readToday() + 1;
    Object.assign(khatm, { n: khatm.n + 1, day: today(), today: n }); store('khatm', khatm);
    if (khatm.n % TOTAL === 0) toast('You have completed the whole Quran, alhamdulillah');
    else if (n === S.daily) toast(`Today's ${n} ayahs in order are done`);
  }
  if (p.src === 'word') {
    const k = learn.later.findIndex(x => x[0] === p.w);
    if (k >= 0) { const [x] = learn.later.splice(k, 1); learn.back = true; if (++x[1] < 4) learn.later.push(x); }
    else if (p.w === learn.next) { learn.next++; learn.back = false; if (!p.known) learn.later.push([p.w, 1]); }
    store('learn', learn);
  }
}

/* ---------- special posts ---------- */
const thumbOf = p => `https://i.ytimg.com/vi/${p.v}/hqdefault.jpg`;
const YT = 'https://www.youtube.com';
const tell = (f, m) => f.contentWindow && f.contentWindow.postMessage(JSON.stringify(m), YT);
const videoWatch = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) tell(e.target, { event: 'command', func: 'pauseVideo', args: [] }); }), { threshold: .25 });
addEventListener('message', e => {
  if (e.origin !== YT || !/onError/.test(e.data)) return;
  for (const f of document.querySelectorAll('.vid iframe, .reel iframe')) if (f.contentWindow === e.source) {
    const b = el('button', 'vout', 'This video plays only on YouTube. Open it there.'); b.onclick = () => N && N.open(YT + '/watch?v=' + f.dataset.v); (f.closest('.reel') || f.parentNode).append(b);
  }
});
const KINDS = {
  video(p) {
    const box = el('div', 'vid' + (p.tall ? ' tall' : '')), i = el('img'); i.src = thumbOf(p); i.alt = ''; i.loading = 'lazy';
    const b = el('button', 'vplay', i, el('span', '', svg('play'))); b.setAttribute('aria-label', 'Play video');
    const start = quiet => {
      if (!quiet) auStop();
      const f = el('iframe'); f.dataset.v = p.v; f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.title = p.title;
      f.src = `${YT}/embed/${p.v}?autoplay=1${quiet ? '&mute=1' : ''}&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
      f.onload = () => tell(f, { event: 'listening', id: p.v });
      b.replaceWith(f); if (!quiet) videoWatch.observe(f);
      return f;
    };
    b.onclick = () => { auto.unobserve(box); start(false); };
    let t = 0, f = null;                                    // plays by itself, without sound, while it is in view; out of view the picture comes back
    const auto = new IntersectionObserver(e => { clearTimeout(t); if (e[0].intersectionRatio >= .7) { if (!f) t = setTimeout(() => { if (S.autoplay && box.isConnected && !document.hidden) f = start(true); }, 700); } else if (f && !e[0].isIntersecting) { f.replaceWith(b); f = null; } }, { threshold: [0, .7] });
    if (S.autoplay) auto.observe(box);
    box.append(b); return box;
  },
  word(p) {
    const c = el('div', 'card'); c.style.background = bg(p);
    c.append(el('div', 'ar w1', p.ar), el('div', 'ur w2', p.ur), el('small', '', `Comes ${p.count.toLocaleString('en')} times in the Quran` + (p.root ? ' · Root ' : ''), p.root ? el('bdi', '', p.root) : ''));
    if (p.line) {
      const l = el('div', 'ar w3'); p.line.split(' ').forEach((t, i) => l.append(i ? ' ' : '', i === p.k - 1 ? el('mark', '', t) : t));
      c.append(l, el('div', 'ur w4', p.tr));
    }
    const b = el('div', 'two'), done = t => b.replaceChildren(el('span', '', t));
    const yes = el('button', '', 'I know it'), no = el('button', '', 'Show it again');
    const drop = () => { const k = learn.later.findIndex(x => x[0] === p.w); if (k >= 0) learn.later.splice(k, 1); };
    yes.onclick = e => { e.stopPropagation(); p.known = true; drop(); know(p.w, true); done('Learned. ' + learn.known.length + (learn.known.length === 1 ? ' word' : ' words') + ' so far'); };
    no.onclick = e => { e.stopPropagation(); drop(); learn.later.push([p.w, 0]); know(p.w, false); done('It will come back later'); };
    b.append(yes, no); c.append(b); return c;
  },
  tasbih(p) {
    let n = 0; const c = el('button', 'card tb'), num = el('b', '', '0'), of = el('small', '', 'of ' + p.goal), ring = el('div', 'ring', el('div', '', num, of)), hint = el('small', 'hint', 'Tap anywhere here to count');
    c.style.background = bg(p); ring.firstChild.style.background = colorsOf(p)[1]; c.append(el('div', 'ar w1', p.ar), el('div', 'ur w2', p.ur), ring, hint);
    c.onclick = () => {
      if (n >= p.goal) n = -1;
      n++; num.textContent = n; ring.style.setProperty('--p', n / p.goal); const end = n === p.goal;
      hint.textContent = end ? 'Done. Tap to start again' : 'Tap anywhere here to count'; if (n) buzz(end ? 350 : 18);
    };
    return c;
  },
};
const acts = load('acts', {});
function actionRow(p) {
  const key = p.id + '|' + today(), b = el('button', 'act' + (acts[key] ? ' on' : ''), el('span', 'tick', svg('check')), el('span', 'actt', el('span', 'ur', ACTIONS[(p.act - 1) % ACTIONS.length][0]), el('small', '', ACTIONS[(p.act - 1) % ACTIONS.length][1])));
  b.onclick = () => {
    if (acts[key]) delete acts[key]; else { acts[key] = 1; buzz(25); }
    const ks = Object.keys(acts); if (ks.length > 200) delete acts[ks[0]];
    b.classList.toggle('on', !!acts[key]); store('acts', acts);
  };
  return b;
}

/* ---------- tafseer: only Dr Israr Ahmed ---------- */
function paragraphs(t) {                                    // the same words, with breaks at sentence ends
  const out = []; let cur = '';
  for (const x of t.split(/(?<=[۔؟!])\s+/)) { cur += (cur ? ' ' : '') + x; if (cur.length > 420) { out.push(cur); cur = ''; } }
  if (cur) out.push(cur); return out;
}
/* First only the opening of his note, in his own words and up to the end of a sentence; the rest on a tap. */
function noteBody(t) {
  const l = paragraphs(t), d = el('div'), put = x => d.append(el('p', 'ur', x)); put(l[0]);
  if (l.length < 2) return d;
  const m = el('button', 'wide more-note', 'Read the full tafseer'); m.onclick = () => { m.remove(); l.slice(1).forEach(put); }; d.append(m);
  return d;
}
function openTafseer(p) {
  const [s, a, b] = p.q, F = fullPage('Tafseer'), text = el('div', 'taft', el('i', 'spin'));
  F.append(el('h2', '', `Surah ${SURAHS[s - 1][0]} (${s}:${a}${b > a ? '-' + b : ''})`), el('div', 'ar', p.line || p.ar), el('div', 'ur tr', p.tr || p.ur), p.ur2 ? el('div', 'ur tr ur2', p.ur2) : '', wordsHere(p), el('p', 'who', el('b', '', 'Dr Israr Ahmed'), ' · Bayan-ul-Quran'), text);
  const note = async i => {
    const t = await tafseer(s, i), box = el('div');
    if (b > a) box.append(el('h3', '', 'Ayah ' + i));
    if (t) { box.append(noteBody(t)); return box; }
    box.append(el('p', 'note', `Dr Israr Ahmed's Bayan-ul-Quran has no separate note for ayah ${i} here.`));
    if (i === b && i < SURAHS[s - 1][1]) {
      const m = el('button', 'wide', 'Read his note on the following ayah');
      m.onclick = async () => { m.disabled = true; for (let k = i + 1; k <= Math.min(i + 5, SURAHS[s - 1][1]); k++) { const x = await tafseer(s, k).catch(() => undefined); if (x === undefined) { m.disabled = false; return toast('Could not load, check your internet'); } if (x) { return m.replaceWith(el('div', '', el('h3', '', 'Ayah ' + k), noteBody(x))); } } m.remove(); };
      box.append(m);
    }
    return box;
  };
  const get = () => {
    text.replaceChildren(el('i', 'spin'));
    Promise.all(Array.from({ length: b - a + 1 }, (_, i) => note(a + i))).then(x => text.replaceChildren(...x), () => {
      const m = el('button', 'wide', 'Try again'); m.onclick = get; text.replaceChildren(el('p', 'note', 'Could not load the tafseer. Check your internet.'), m);
    });
  };
  get();
}

/* ---------- always at the top: morning and evening adhkar, Surah Al-Mulk ---------- */
const READERS = [['wbw', 'word', 'Word by Word'], ['prayer', 'salah', 'Prayer Words'], ['life', 'seerah', 'Seerah in Order'], ['morning', 'morning', 'Morning Adhkar'], ['evening', 'evening', 'Evening Adhkar'], ['durood', 'durood', 'Durood & Salam'], ['days', 'days', 'Special Days'], ['night', 'night', 'Night Routine'], ['leave', 'leave', 'Leave a Sin'], ['occasions', 'daily', 'Duas for Occasions'], ['topics', 'quran', 'Quran Topics'], ['prophets', 'seerah', 'Prophets'], ['counsel', 'advice', 'His ﷺ Advice'], ['scenes', 'scene', 'Dhikr Scenes'], ['mulk', 'mulk', 'Surah Al-Mulk'], ['words', 'word', 'Quranic Arabic']];
async function readerData(k) {
  const s = SURAH_READERS[k];
  if (s) {
    const list = Array.from({ length: SURAHS[s - 1][1] }, (_, i) => i + 1);
    const [first, ar, [ur, by], two] = await Promise.all([quranText(arabicEdition(), 1, 1), gh('fawazahmed0/quran-api', QURAN_AT, `editions/${arabicEdition()}/${s}.json`), translated(s, list), second(s, list)]);
    return { by: 'Translation: ' + by + (two ? '; second: ' + two[1] : ''), first, items: ar.chapter.map((v, i) => ({ ar: clean(v.text), ur: ur[i], ur2: two ? two[0][i] : '', n: i + 1 })) };
  }
  const l = (await duaFile('Adhkar.json')).filter(x => (x.category === k || x.id === 29) && DUA_REF['a' + x.id])
    .sort((a, b) => (a.id === 29 ? -1 : a.order) - (b.id === 29 ? -1 : b.order));                  // Ayat al-Kursi, said after every obligatory prayer, comes first
  return { items: l.map((x, i) => ({ ar: clean(x.arabic), ur: clean(x.translation_urdu), n: i + 1, t: x.dhikr, note: x.recommended_count_ur, ref: DUA_REF['a' + x.id], goal: +(/^(\d+)x/.exec(x.recommended_count) || [0, 1])[1] })) };
}
function openReader(k) {
  const own = { words: openLessons, wbw: openSurahs, prayer: openPrayerWords, life: openLife, durood: openDurood, days: openDays, night: openNight, occasions: openOccasions, topics: openTopics, prophets: openProphets, counsel: openAdvice, leave: openLeave, scenes: openScenes }[k]; if (own) return own();
  const surah = SURAH_READERS[k], title = k === 'kahf' ? 'Surah Al-Kahf' : READERS.find(x => x[0] === k)[2], key = 'rd3' + k, F = fullPage(title);
  const draw = d => {
    F.replaceChildren();
    if (surah) {
      const p = { audio: d.items.map(x => recitation(surah, x.n)) }, b = btn('play', 'Play the whole surah', () => auToggle(p, b), 'play');
      F.append(el('div', 'rp', b, el('span', '', 'Listen to the whole surah')), el('div', 'ar bis', d.first));
    }
    for (const x of d.items) {
      const c = el('div', 'ri', el('div', 'rh', el('span', 'no', x.n), el('strong', '', x.t || 'Ayah ' + x.n)), el('div', 'ar', x.ar), el('div', 'ur', x.ur), x.ur2 ? el('div', 'ur ur2', x.ur2) : null);
      if (x.goal) {
        let n = 0; const b = el('button', 'cnt', `0 / ${x.goal}`);
        b.onclick = () => { n = n >= x.goal ? 0 : n + 1; b.textContent = `${n} / ${x.goal}`; const end = n >= x.goal; b.classList.toggle('on', end); if (n) buzz(end ? 200 : 18); };
        c.firstChild.append(b);
        if (x.note) c.append(el('p', 'ur nt', x.note));
        c.append(el('p', 'meta', x.ref));
      }
      F.append(c);
    }
    if (d.by) F.append(el('p', 'meta', d.by));
  };
  const kept = load(key, null), want = surah ? S.tr + arabicEdition() + S.tr2 : 'a';
  if (kept) draw(kept); else F.append(el('i', 'spin'));
  onClose = k === 'kahf' ? () => { auStop(); openDays(); } : () => auStop();
  if (kept && kept.w === want) return;
  readerData(k).then(d => { d.w = want; store(key, d); if (F.isConnected) draw(d); }, () => { if (!kept && F.isConnected) { const b = el('button', 'wide', 'Try again'); b.onclick = () => openReader(k); F.replaceChildren(el('p', 'empty', 'Could not load. Check your internet. After the first time it also opens without internet.'), b); } });
}

/* ---------- Quranic Arabic lessons: ten words each, most frequent first ---------- */
const PER = 10;
function openLessons(n) {
  const F = fullPage('Quranic Arabic'); F.append(el('i', 'spin'));
  words().then(l => {
    if (!F.isConnected) return;
    const last = Math.ceil(l.length / PER) - 1, first = n == null;
    if (first) { n = 0; while (n < last && learn.done.includes(n)) n++; }
    const from = n * PER, set = l.slice(from, from + PER), share = l.slice(0, learn.known.length ? undefined : 0).reduce((s, w, i) => s + (learn.known.includes(i) ? w[2] : 0), 0);
    F.replaceChildren(el('div', 'lh', el('b', '', `Lesson ${n + 1} of ${last + 1}`), el('span', '', `${learn.known.length} words learned`)), el('div', 'bar'));
    F.querySelector('.bar').style.setProperty('--p', learn.known.length / l.length);
    if (share) F.append(el('p', 'note c', `These words come ${share.toLocaleString('en')} times in the Quran`));
    set.forEach((w, k) => {
      const i = from + k, known = learn.known.includes(i), b = el('button', 'lw' + (known ? ' on' : ''), el('span', 'ar', w[0]), el('span', 'ur', w[1]), svg('check'));
      b.onclick = async () => {
        const o = b.nextSibling; if (o && o.classList.contains('lx')) return o.remove();
        const x = el('div', 'lx', el('i', 'spin')); b.after(x);
        try { const p = await wordPost(i); p.src = 'word'; x.replaceChildren(KINDS.word(p)); } catch (e) { x.remove(); toast('Could not load, check your internet'); }
      };
      F.append(b);
    });
    const quiz = el('button', 'wide main', learn.done.includes(n) ? 'Practise again' : 'Practise these words'); quiz.onclick = () => openQuiz(n, l);
    const nav = el('div', 'two2'), go = (t, k) => { const b = el('button', 'wide', t); b.disabled = k < 0 || k > last; b.onclick = () => openLessons(k); nav.append(b); };
    go('Previous', n - 1); go('Next', n + 1);
    F.append(el('p', 'note c', 'Tap a word to see it in an ayah'), quiz, nav);
  }, () => { if (!F.isConnected) return; const b = el('button', 'wide', 'Try again'); b.onclick = () => openLessons(n); F.replaceChildren(el('p', 'empty', 'Could not load the words. Check your internet. They are downloaded only once.'), b); });
}
function openQuiz(n, l) {
  const F = fullPage('Practice'), mix = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  const from = n * PER, all = l.slice(from, from + PER).map((_, k) => from + k), todo = mix(all), missed = new Set(), again = new Set(); let right = 0;
  const shares = (a, b) => a.split(' / ').some(x => b.split(' / ').includes(x));       // never offer two right answers
  const ask = () => {
    if (!todo.length) {
      if (!learn.done.includes(n)) learn.done.push(n); store('learn', learn);
      const next = el('button', 'wide main', 'Next lesson'), back = el('button', 'wide', 'Back to this lesson'); next.onclick = () => openLessons(Math.min(n + 1, Math.ceil(l.length / PER) - 1)); back.onclick = () => openLessons(n);
      return F.replaceChildren(el('div', 'qz', el('h2', '', `${right} of ${all.length} right the first time`), el('p', 'note c', missed.size ? 'The words you missed will come back in your feed.' : 'Masha Allah, all correct.')), next, back);
    }
    const i = todo[0], w = l[i], pool = mix(l.slice(0, Math.max(60, from + 40)).map((_, k) => k)), wrong = [];
    for (const k of pool) { if (wrong.length === 3) break; if (k !== i && !shares(l[k][1], w[1]) && !wrong.some(x => shares(l[x][1], l[k][1]))) wrong.push(k); }
    const box = el('div', 'qo');
    for (const k of mix([i, ...wrong])) {
      const b = el('button', 'ur', l[k][1]);
      b.onclick = () => {
        if (k !== i) { b.classList.add('no'); b.disabled = true; if (!missed.has(i)) { missed.add(i); know(i, false); if (!learn.later.some(x => x[0] === i)) learn.later.push([i, 1]); store('learn', learn); } buzz(60); return; }
        b.classList.add('yes'); box.style.pointerEvents = 'none'; todo.shift(); if (!missed.has(i)) { right++; know(i, true); } else if (!again.has(i)) { again.add(i); todo.push(i); }       // a missed word is asked once more
        setTimeout(ask, 550);
      };
      box.append(b);
    }
    F.replaceChildren(el('div', 'qz', el('div', 'ar', w[0]), el('p', 'note c', 'What does it mean?')), box);
  };
  ask();
}

/* ---------- moods: only while switched on ---------- */
let moodOn = null, moodRun = 0, moodList = [], normal = null;
const CALM = { audio: Array.from({ length: 78 }, (_, i) => recitation(55, i + 1)) };
function moodSheet() {
  const s = sheet('How do you feel?'), g = el('div', 'moods');
  for (const k in MOODS) { const m = MOODS[k], b = el('button', k === moodOn ? 'on' : '', svg(m.face), el('span', '', m.name)); b.style.background = `linear-gradient(160deg,${m.c[0]},${m.c[1]})`; b.onclick = () => { closeLayer(); setMood(k); }; g.append(b); }
  s.append(g);
  if (moodOn) row(s, 'Turn off', 'Go back to your normal feed', () => { closeLayer(); setMood(null); });
  else s.append(el('p', 'note', 'The feed then shows only ayahs, hadith and duas that help in that state, until you turn it off.'));
}
function setMood(k) {
  const f = $('#feed'); auStop(); go('home', true);
  if (!moodOn && k) { normal = { y: scrollY, nodes: [...f.childNodes] }; status(''); }
  moodRun++; moodOn = k; moodList = k ? moodItems(k) : [];
  const bar = $('#moodbar'); bar.hidden = !k; $('#stories').hidden = !!k || !$('#stories').children.length; document.body.classList.toggle('calm', k === 'sukoon');
  if (k) {
    const m = MOODS[k], off = el('button', 'off', 'Turn off'); off.onclick = () => setMood(null);
    bar.style.background = m.c[0]; bar.replaceChildren(svg(m.face), el('span', '', 'Mood: ' + m.name));
    if (k === 'sukoon') { const b = btn('play', 'Play soft recitation', () => { auToggle(CALM, b); au.volume = .55; }, 'play'); bar.append(b); }
    bar.append(off); f.replaceChildren(); scrollTo(0, 0);
  } else { f.replaceChildren(...normal.nodes); const y = normal.y; normal = null; requestAnimationFrame(() => scrollTo(0, y)); }
  more();
}
async function nextMoodPost() {
  for (let miss = 0; moodOn && moodList.length && miss < 4;) {
    const get = moodList.shift(), run = moodRun;
    try { const p = await get(); if (run !== moodRun) return null; if (p) return Object.assign(p, { mood: true }); }
    catch (e) { if (run === moodRun) moodList.push(get); miss++; }
  }
  if (moodOn && !$('#feed .end')) {
    const again = el('button', 'wide', 'Show them again'), off = el('button', 'wide', 'Back to the normal feed'), empty = !moodList.length;
    again.onclick = () => { if (!moodList.length) moodList = moodItems(moodOn); $('#feed').replaceChildren(); scrollTo(0, 0); more(); }; off.onclick = () => setMood(null);
    if (!empty) again.textContent = 'Try again';
    $('#feed').append(el('div', 'end', el('p', 'empty', empty ? 'These are all the posts for this mood.' : 'Could not load more. Check your internet.'), again, off));
  }
  return null;
}
async function refreshMood() {
  if (!moodList.length) moodList = moodItems(moodOn);
  const run = moodRun, got = [];
  while (got.length < 3 && moodList.length) { const p = await nextMoodPost(); if (run !== moodRun) return; if (!p) break; got.push(p); }
  if (!got.length) return toast('Could not load, check your internet');
  $('#feed').replaceChildren(...got.map(p => postNode(p))); scrollTo(0, 0); more();
}

/* ---------- collections ---------- */
let cols = load('cols', []);
const saveCols = () => store('cols', cols);
const uncollect = id => { cols.forEach(c => c.ids = c.ids.filter(x => x !== id)); saveCols(); };
const savedToast = p => toast('Saved', 'Add to collection', () => collectSheet(p));
function nameForm(value, label, done) {
  const i = el('input'); i.value = value; i.maxLength = 40; i.placeholder = 'Name, for example Duas for travel';
  const f = el('form', 'nf', i, el('button', '', label)); f.onsubmit = e => { e.preventDefault(); const n = i.value.trim(); if (n) done(n); }; return f;
}
function newCollection(n, id) { cols.push({ id: 'c' + Date.now(), n, ids: id ? [id] : [] }); saveCols(); }
function putIn(p, c) {
  if (c.ids.includes(p.id)) c.ids = c.ids.filter(x => x !== p.id);
  else {
    if (!has(saved, p)) { if (saved.length >= 1500) return toast('Saved is full. Remove some posts first.'); saved.unshift(p); store('saved', saved); document.querySelectorAll('.save[data-id="' + CSS.escape(p.id) + '"]').forEach(x => x.classList.add('on')); }
    c.ids.unshift(p.id);
  }
  saveCols();
}
function collectSheet(p) {
  const s = sheet('Save to a collection');
  for (const c of cols) { const b = row(s, c.n, '', () => { putIn(p, c); b.classList.toggle('on', c.ids.includes(p.id)); }, 'pickc' + (c.ids.includes(p.id) ? ' on' : '')); b.append(svg('check')); }
  s.append(nameForm('', 'Create', n => { cols.push({ id: 'c' + Date.now(), n, ids: [] }); putIn(p, cols[cols.length - 1]); closeLayer(); toast('Saved to ' + n); }));
}
const inCol = c => c.ids.map(id => saved.find(p => p.id === id)).filter(Boolean);
function colTile(name, list, open) {
  const cover = el('div', 'cover'); list.slice(0, 4).forEach(p => { const t = tile(p); cover.append(el('div', t.className, ...t.childNodes)); cover.lastChild.style.cssText = t.style.cssText; });
  if (!list.length) cover.append(svg('folder'));
  const b = el('button', 'col', cover, el('b', '', name), el('small', '', list.length + (list.length === 1 ? ' post' : ' posts'))); b.onclick = open; return b;
}
function drawCols(box) {
  const g = el('div', 'cols', colTile('All saved', saved, () => openCol(null)));
  for (const c of cols) g.append(colTile(c.n, inCol(c), () => openCol(c)));
  const n = el('button', 'wide', 'New collection');
  n.onclick = () => { const s = sheet('New collection'); s.append(nameForm('', 'Create', v => { newCollection(v); closeLayer(); redrawCols(); })); s.querySelector('input').focus(); };
  box.append(n, g);
}
const redrawCols = () => page === 'profile' ? drawProfile() : openCols();
function drawSaved(P) { drawCols(P); if (!saved.length) P.append(el('p', 'empty', 'Posts you save will appear here. You can sort them into collections.')); }
function openCols() { drawCols(fullPage('Collections')); }
function openCol(c) {
  const list = c ? inCol(c) : saved;
  const F = c ? fullPage(c.n, btn('dots', 'Collection options', () => {
    const s = sheet(c.n); s.append(nameForm(c.n, 'Rename', n => { c.n = n; saveCols(); openCol(c); }));
    row(s, 'Delete this collection', 'The posts stay in All saved', () => { cols = cols.filter(x => x !== c); saveCols(); closeLayer(); redrawCols(); }, 'bad');
  })) : fullPage('All saved');
  if (page === 'profile') onClose = drawProfile;
  if (!list.length) return F.append(el('p', 'empty', 'Nothing here yet. Open the three dots on any post and choose Save to a collection.'));
  const g = el('div', 'grid'), end = el('div'); let i = 0;
  const add = () => { list.slice(i, i += 60).forEach(p => { const t = tile(p); t.onclick = () => { onClose = null; openPost(p, () => openCol(c)); }; g.append(t); }); if (i >= list.length) end.remove(); };
  F.append(g, end); add(); if (i < list.length) new IntersectionObserver(e => { if (e[0].isIntersecting) add(); }, { rootMargin: '900px' }).observe(end);
}

/* ---------- prayer times ---------- */
const PRAYERS = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
const METHODS = { karachi: 'Karachi (Pakistan, India, Bangladesh)', mwl: 'Muslim World League', isna: 'North America (ISNA)', makkah: 'Umm al-Qura, Makkah', egypt: 'Egypt', dubai: 'Dubai', kuwait: 'Kuwait', qatar: 'Qatar', singapore: 'Singapore, Malaysia, Indonesia', turkey: 'Turkey' };
const METHOD_OF = { PK: 'karachi', IN: 'karachi', BD: 'karachi', AF: 'karachi', LK: 'karachi', NP: 'karachi', US: 'isna', CA: 'isna', SA: 'makkah', YE: 'makkah', EG: 'egypt', SD: 'egypt', LY: 'egypt', AE: 'dubai', OM: 'dubai', KW: 'kuwait', QA: 'qatar', BH: 'kuwait', SG: 'singapore', MY: 'singapore', ID: 'singapore', BN: 'singapore', TR: 'turkey' };
const HANAFI = 'PK IN BD AF NP TR UZ TJ TM KZ KG'.split(' ');
const prayer = () => { try { return N && N.prayer ? JSON.parse(N.prayer()) : {}; } catch (e) { return {}; } };
const clock = t => new Date(t).toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' });
let P = {};
function nextPrayer() { const l = (P.days || []).flatMap(d => d.map((t, i) => [t, i])).filter(x => x[1] !== 1 && x[0] > Date.now()); return l[0]; }
function drawPrayer() {
  if (!N || !N.prayer) return;
  if (!P.days || !nextPrayer() || new Date(P.days[0][2]).getDate() !== new Date().getDate()) P = prayer();
  const b = $('#pray'), n = nextPrayer(); b.hidden = !S.prayBar; b.onclick = () => P.days ? prayerSheet() : cityPage();
  if (!P.days || !n) return b.replaceChildren(svg('moon'), el('span', '', 'Set your city for prayer times'));
  const ram = S.ramadan && hijri()[1] === 9, name = ram && n[1] === 0 ? 'Suhoor ends' : ram && n[1] === 4 ? 'Iftar' : PRAYERS[n[1]];
  const m = Math.ceil((n[0] - Date.now()) / 60000), left = m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : m + ' min';
  b.replaceChildren(svg('moon'), el('b', '', `${name} ${clock(n[0])}`), el('span', '', 'in ' + left), el('small', '', P.city));
}
window.onPrayer = () => { P = {}; drawPrayer(); if (S.suhoorNote || S.iftarNote) plan(); };
setInterval(drawPrayer, 20000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) window.onPrayer(); });
const MONTHS = ['Muharram', 'Safar', "Rabi' al-Awwal", "Rabi' al-Thani", 'Jumada al-Ula', 'Jumada al-Akhirah', 'Rajab', "Sha'ban", 'Ramadan', 'Shawwal', "Dhul Qa'dah", 'Dhul Hijjah'];
const hijriText = () => { const [d, m, y] = hijri(); return `${d} ${MONTHS[m - 1]} ${y}`; };
function prayerSheet() {
  P = prayer(); const s = sheet('Prayer times'), n = nextPrayer(), date = el('p', 'note c', hijriText());
  s.append(date);
  P.days[0].forEach((t, i) => s.append(el('div', 'pt' + (n && n[0] === t ? ' on' : ''), el('span', '', PRAYERS[i]), el('b', '', t ? clock(t) : 'None today'))));
  row(s, 'City: ' + P.city, 'Tap to change', cityPage);
  const h = t => el('h3', '', t);
  s.append(h('Notification at prayer time'), choice([[true, 'On'], [false, 'Off']], P.notify, v => N.setNotify(v)));
  const sel = el('select'); for (const k in METHODS) { const o = el('option', '', METHODS[k]); o.value = k; sel.append(o); } sel.value = P.method; sel.setAttribute('aria-label', 'Calculation method');
  const rule = (m, a) => { N.setPrayerRule(m, a); P = {}; drawPrayer(); prayerSheet(); };
  sel.onchange = () => rule(sel.value, P.hanafi);
  s.append(h('Calculation method'), sel, h('Asr'), choice([[true, 'Hanafi (later)'], [false, "Shafi'i, Maliki, Hanbali"]], P.hanafi, v => rule(P.method, v)));
  s.append(h('Islamic date'), choice([[-2, '−2 days'], [-1, '−1 day'], [0, 'As in Makkah'], [1, '+1 day']], S.hijri, v => { S.hijri = v; date.textContent = hijriText(); plan(); }));
  s.append(prayBarChoice());
  s.append(el('p', 'note', 'Times are calculated on this phone. Your mosque may differ by a few minutes.'));
}
window.onNotify = on => { P = prayer(); if (!on && $('.pt')) prayerSheet(); redoSettings(); toast(on ? 'You will be notified at each prayer time' : 'Prayer notifications are off. If you want them, also allow notifications for this app in the phone settings.'); };
let cities;
const flat = s => s.normalize('NFD').replace(/[\u0300-\u036f'’\-]/g, '').toLowerCase();
const loadCities = () => cities ? Promise.resolve(cities) : fetch('/cities.txt').then(r => r.text()).then(t => cities = t.split('\n').map(l => { const [n, c, a, o] = l.split('|'); return { n, c, lat: +a, lng: +o, f: flat(n) }; }));
const country = c => { try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(c); } catch (e) { return c; } };
function setCity(c, lat = c.lat, lng = c.lng) {
  const first = !P.days || P.country !== c.c;
  N.setPrayer(JSON.stringify({ lat, lng, city: c.n, country: c.c }));
  if (first) N.setPrayerRule(METHOD_OF[c.c] || 'mwl', HANAFI.includes(c.c));
  P = {}; drawPrayer(); prayerSheet(); plan();
}
function cityPage() {
  if (!N) return toast('This works in the phone app');
  const F = fullPage('Your city'), i = el('input', 'find'), l = el('div', 'fl'), here = el('button', 'wide', 'Use my location'); i.placeholder = 'Search for a city'; i.type = 'search';
  here.onclick = () => { here.textContent = 'Finding your location'; here.disabled = true; N.locate(); };
  F.append(i, here, l);
  const show = () => {
    const q = flat(i.value.trim()), my = Intl.DateTimeFormat().resolvedOptions().timeZone === 'Asia/Karachi' ? 'PK' : '';
    const list = q ? [...cities.filter(c => c.f.startsWith(q)), ...cities.filter(c => c.f.indexOf(q) > 0)] : cities.filter(c => !my || c.c === my);
    l.replaceChildren(...list.slice(0, 40).map(c => { const b = el('button', 'row two', el('b', '', c.n), el('small', '', country(c.c))); b.onclick = () => setCity(c); return b; }));
    if (!list.length) l.append(el('p', 'empty', 'No such city. Try a larger city near you.'));
  };
  loadCities().then(() => { show(); i.oninput = show; });
}
window.onPlace = async at => {
  if (!at) { if ($('.find')) cityPage(); return toast('Could not find your location. Choose your city from the list.'); }
  const l = await loadCities(), k = Math.cos(at[0] * Math.PI / 180), d = c => (c.lat - at[0]) ** 2 + ((c.lng - at[1]) * k) ** 2;
  setCity(l.reduce((a, c) => d(c) < d(a) ? c : a), at[0], at[1]);
};
