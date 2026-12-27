'use strict';
/* Topics that people add themselves. words.txt says in which ayahs, checked hadith and duas each Urdu word stands (made by
   tools/index.py); it holds only numbers. The posts themselves are downloaded like all others, with the same checks. */

let wordIndex;
function loadIndex() {
  return wordIndex || (wordIndex = fetch('/words.txt').then(r => { if (!r.ok) throw new Error('no index'); return r.text(); }).then(t => {
    const l = t.split('\n'), books = l[0].split(' ').map(x => { const [b, n] = x.split(':'); return [b, +n]; }), at = new Map();
    for (let i = 1; i < l.length; i++) { const k = l[i].indexOf(' '); at.set(l[i].slice(0, k), l[i].slice(k + 1)); }
    return { books, at };
  }).catch(e => { wordIndex = null; throw e; }));
}
const urduKey = s => s.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u200C-\u200F]/g, '').replace(/[أإٱ]/g, 'ا').replace(/[ىيے]/g, 'ی').replace(/ك/g, 'ک').replace(/[ةۃەه]/g, 'ہ');
function placesOf(ix, w) { let n = 0; const l = ix.at.get(w); return l ? l.split(' ').map(x => n += parseInt(x, 36)) : []; }
/* 'a' = the places of one word; 'a+b' = only where both stand. */
function findAll(ix, w) {
  const [first, ...more] = w.split('+'); let l = placesOf(ix, first);
  for (const x of more) { const s = new Set(placesOf(ix, x)); l = l.filter(n => s.has(n)); }
  return l;
}
function placeName(ix, n) { for (const [b, c] of ix.books) { if (n < c) return [b, n]; n -= c; } return null; }
const allPlaces = (ix, words) => [...new Set(words.flatMap(w => findAll(ix, w)))];

/* ---------- from any script to Urdu words ---------- */
/* Words are compared by their sounds: consonants, and o or i where a long vowel or a half vowel is written. */
const HINDI = { 'क': 'k', 'ख': 'x', 'ग': 'g', 'घ': 'g', 'च': 'c', 'छ': 'c', 'ज': 'z', 'झ': 'z', 'ट': 't', 'ठ': 't', 'ड': 'd', 'ढ': 'd', 'ण': 'n', 'त': 't', 'थ': 't', 'द': 'd', 'ध': 'd', 'न': 'n', 'प': 'p', 'फ': 'f', 'ब': 'b', 'भ': 'b', 'म': 'm', 'य': 'i', 'र': 'r', 'ल': 'l', 'व': 'o', 'श': 'S', 'ष': 'S', 'स': 's', 'ं': 'n', 'ँ': 'n', 'ङ': 'n', 'ञ': 'n',
  'ु': 'o', 'ू': 'o', 'ो': 'o', 'ौ': 'o', 'उ': 'o', 'ऊ': 'o', 'ओ': 'o', 'औ': 'o', 'ि': 'i', 'ी': 'i', 'े': 'i', 'ै': 'i', 'इ': 'i', 'ई': 'i', 'ए': 'i', 'ऐ': 'i', 'ृ': 'r' };
const URDU = { 'ب': 'b', 'پ': 'p', 'ت': 't', 'ٹ': 't', 'ط': 't', 'ث': 's', 'س': 's', 'ص': 's', 'ج': 'z', 'چ': 'c', 'خ': 'x', 'د': 'd', 'ڈ': 'd', 'ذ': 'z', 'ز': 'z', 'ض': 'z', 'ظ': 'z', 'ژ': 'z', 'ر': 'r', 'ڑ': 'r', 'ش': 'S', 'غ': 'g', 'ف': 'f', 'ق': 'k', 'ک': 'k', 'گ': 'g', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ں': 'n', 'و': 'o', 'ؤ': 'o', 'ی': 'i', 'ئ': 'i' };
const once = s => s.replace(/(.)\1+/g, '$1');
function sound(w) {
  if (/[\u0900-\u097F]/.test(w)) return once([...w.normalize('NFC').replace(/ड़|ढ़|ड़|ढ़/g, 'र').replace(/़/g, '')].map(c => HINDI[c] || '').join(''));
  if (/[\u0600-\u06FF]/.test(w)) return once([...w.replace(/کھ/g, 'خ').replace(/پھ/g, 'ف')].map(c => URDU[c] || '').join(''));
  return once(flat(w).replace(/[^a-z]/g, '').replace(/sh/g, 'S').replace(/ch/g, 'c').replace(/kh/g, 'x').replace(/ph/g, 'f').replace(/[jz]/g, 'z').replace(/q/g, 'k').replace(/([bdgtzcrklnm])h/g, '$1').replace(/oo|ou|au|aw|u|w|v/g, 'o').replace(/ee|ei|ey|ai|ay|y|e/g, 'i').replace(/[ah]/g, ''));
}
const bones = s => once(s.replace(/[oi]/g, ''));
const soft = c => /[oi]/.test(c) ? .35 : 1;                    // a vowel more or less matters little
function apart(a, b) {
  let p = [0]; for (const c of b) p.push(p[p.length - 1] + soft(c));
  for (let i = 1; i <= a.length; i++) { const q = [p[0] + soft(a[i - 1])]; for (let j = 1; j <= b.length; j++) q.push(Math.min(p[j] + soft(a[i - 1]), q[j - 1] + soft(b[j - 1]), p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))); p = q; }
  return p[b.length];
}
/* Letters that sound() treats alike but the typed text tells apart. */
function unlike(w, u) {
  if (/[\u0600-\u06FF]/.test(w)) return 0; const hi = /[\u0900-\u097F]/.test(w), t = hi ? w.normalize('NFD') : w.toLowerCase(), j = hi ? /ज(?!\u093C)|झ/.test(t) : /j/.test(t), z = hi ? /ज\u093C/.test(t) : /z/.test(t), h = hi ? /[हखघछझठढथधफभ]/.test(t) : /h/.test(t), q = hi ? /क\u093C/.test(t) : /q/.test(t);
  return (/ھ/.test(u) && !h ? .4 : 0) + (j && !/ج/.test(u) ? .6 : 0) + (z && !/[زذضظ]/.test(u) ? .6 : 0) + (q && !/ق/.test(u) ? .5 : 0) + (!q && !hi && /ق/.test(u) && !/ک/.test(u) ? .2 : 0) + (h && !/[حہھخغشچتثفکذ]/.test(u) ? .5 : 0);
}
let bySound;
function alike(ix, w) {                                       // Urdu words that sound like it, the closest and most used first
  if (!bySound) { bySound = new Map(); for (const u of ix.at.keys()) { const s = sound(u), k = bones(s); if (!k) continue; if (!bySound.has(k)) bySound.set(k, []); bySound.get(k).push([u, s]); } }
  const s = sound(w); if (!bones(s)) return [];
  return (bySound.get(bones(s)) || []).map(([u, t]) => [apart(s, t) + unlike(w, u) - Math.min(.9, Math.log10(1 + placesOf(ix, u).length) / 3), u]).filter(x => x[0] < 1.6 && !COMMON.has(x[1])).sort((a, b) => a[0] - b[0]).slice(0, 6).map(x => x[1]);
}
const COMMON = new Set('کا کی کے کو سے میں پر اور نے ہی تو یہ وہ جو بھی ایک اس ان ہو یا کر کرنا کرنے والا والی لیی کیا نہ نہیں ka ke ki ko se mein main par aur ne hai of the and in a to का के की को से में पर और ने है'.split(' '));

/* Topics to pick from, with the words that are looked for. Also found by their names in English and Urdu. */
const IDEAS = [
  ['Patience', 'sabr सब्र', 'صبر|صابر'], ['Gratitude', 'shukr thankful शुक्र', 'شکر|شکرگزار'], ['Trust in Allah', 'tawakkul', 'توکل|بھروسہ|بھروسا'], ['Parents', 'walidain mother father maa baap माँ बाप मां बाप वालिदैन', 'والدین|ماں+باپ'], ['Repentance', 'tauba taubah तौबा', 'توبہ'], ['Forgiveness', 'maghfirat maafi istighfar', 'مغفرت|استغفار'],
  ['Taqwa', 'fear of allah piety', 'تقوی|پرہیزگار|پرہیزگاری'], ['Prayer', 'namaz salah salat नमाज़ नमाज', 'نماز'], ['Fasting', 'roza ramadan sawm', 'روزہ|رمضان|سحری|افطار'], ['Charity', 'sadqa zakat zakah', 'صدقہ|زکوہ|خیرات'], ['Hajj', 'umrah pilgrimage', 'حج|عمرہ'], ['Quran', 'recitation tilawat', 'تلاوت'],
  ['Knowledge', 'ilm learning', 'علم'], ['Anger', 'ghussa ग़ुस्सा गुस्सा', 'غصہ'], ['Truth', 'sach honesty', 'سچ|سچا|سچای|سچائی'], ['Lying', 'jhoot jhooth', 'جھوٹ|جھوٹا'], ['Good character', 'akhlaq manners', 'اخلاق'], ['Kindness', 'narmi gentle', 'نرمی|مہربانی'], ['Justice', 'insaf adl', 'انصاف|عدل'], ['Neighbours', 'padosi parosi neighbor', 'پڑوسی|ہمسایہ'],
  ['Relatives', 'rishtedar silah rahmi family', 'صلہ+رحمی|رشتہ+دار|رشتہ+داروں|قرابت'], ['Marriage', 'nikah shadi husband wife शादी निकाह', 'نکاح'], ['Children', 'aulad bachay औलाद बच्चे', 'اولاد'], ['Orphans', 'yateem', 'یتیم|یتیموں'], ['The poor', 'miskeen ghareeb', 'مسکین|مسکینوں|محتاج'], ['Sustenance', 'rizq provision रिज़्क रिज्क', 'رزق'],
  ['Trials', 'azmaish test', 'آزمایش|آزمائش|مصیبت'], ['Worry and grief', 'pareshani gham sadness depression', 'پریشانی|غم'], ['Illness', 'bimari sick', 'بیماری|بیمار|شفا'], ['Death', 'maut मौत', 'موت'], ['The grave', 'qabr', 'قبر'], ['Day of Judgement', 'qayamat akhirat hereafter', 'قیامت|آخرت'], ['Paradise', 'jannat jannah जन्नत', 'جنت'], ['Hell', 'jahannam dozakh जहन्नम', 'جہنم|دوزخ'],
  ['Humility', 'tawazu aajzi', 'عاجزی|تواضع'], ['Pride', 'takabbur arrogance', 'تکبر'], ['Envy', 'hasad jealousy', 'حسد'], ['Backbiting', 'gheebat', 'غیبت'], ['Modesty', 'haya sharm', 'حیا|شرم'], ['Friendship', 'dost dosti', 'دوست|دوستی'], ['Brotherhood', 'bhai', 'بھای|بھائی'], ['Interest', 'sood riba', 'سود'],
];
const ideaWords = i => IDEAS[i][2].split('|').map(urduKey);

/* What was found for a typed text: [[words, how it is called], ...], the likeliest first. */
function guesses(ix, typed) {
  const q = typed.trim().toLowerCase(); if (!q) return [];
  const out = [], put = (w, t) => { if (!out.some(x => x[0].join() === w.join()) && allPlaces(ix, w).length) out.push([w, t]); };
  const urdu = /[\u0600-\u06FF]/.test(q);
  IDEAS.forEach(([n, other, words], i) => { const l = n.toLowerCase(); if (q === l || q.length > 2 && (l.startsWith(q) || ` ${other} `.normalize('NFC').includes(` ${q.normalize('NFC')} `)) || urdu && words.split('|').map(urduKey).includes(urduKey(q))) put(ideaWords(i).filter(w => findAll(ix, w).length), n); });
  const parts = q.split(/[\s,،]+/).filter(w => w && !COMMON.has(w) && !COMMON.has(urduKey(w))).slice(0, 4);
  const found = parts.map(w => { const k = urduKey(w); return ix.at.has(k) ? [k, ...alike(ix, k).filter(x => x !== k).slice(0, 3)] : alike(ix, w); });
  if (parts.length > 1 && found.every(l => l.length)) put([found.map(l => l[0]).join('+')], found.map(l => l[0]).join(' + '));
  if (parts.length === 1 || out.length === 0 || found.some(l => l.length)) for (const l of found) for (const w of l) put([w], w);
  return out;
}

/* ---------- a topic as a source of posts ---------- */
const topicColors = [['#1f6f5c', '#113b38'], ['#7a4a86', '#3b2447'], ['#8a5a1c', '#4b2d12'], ['#2b5d8a', '#15314f'], ['#8a3d4c', '#471f2b'], ['#4c6b35', '#26391f']];
function useTopic(t) {
  SRC[t.id] = { n: t.n, g: 'own', own: true, ic: 'star', c: topicColors[t.c % topicColors.length], f: () => topicPost(t) };
}
async function topicPost(t) {
  const ix = await loadIndex(), all = allPlaces(ix, t.w), id = n => t.id + '.' + n; if (!all.length) throw new Error('nothing');
  /* Ayahs and hadith take turns, so that a long list of one does not hide the other. */
  const [q, h] = [all.filter(n => n < ix.books[0][1]), all.filter(n => n >= ix.books[0][1])]; let last = null;
  for (let i = 0; i < 12; i++) {
    t.turn = !t.turn; const from = t.turn && q.length || !h.length ? q : h, n = pick(unshown(from, id));
    let p = null; const [b, k] = placeName(ix, n);
    try {
      if (b === 'quran') { let s = 0, a = k; while (a >= SURAHS[s][1]) a -= SURAHS[s++][1]; p = Object.assign(await ayahs(s + 1, a + 1), { id: `q${s + 1}:${a + 1}`, src: 'quran' }); }
      else if (b === 'd' || b === 'a') { const x = b === 'd' ? (await duaFile('Duas.json')).duas.find(y => y.id === k) : (await duaFile('Adhkar.json')).find(y => y.id === k); if (x && DUA_REF[b + k]) p = Object.assign(duaPost(x, b), { src: b === 'd' ? 'daily' : 'zikr' }); }
      else { p = await oneHadith(b, k, 1700); if (p) p.src = b; }
    } catch (e) { last = e; if (i > 2) throw e; continue; }
    shown.add(id(n)); store('shown', [...shown]);
    if (p) return Object.assign(p, { t: Date.now() });
  }
  throw last || new Error('nothing');
}

/* ---------- the page where a topic is made or changed ---------- */
function topicPage(t, back) {
  const F = pageFrom(back, t ? 'Change topic' : 'Add your own topic'), i = el('input', 'find'), list = el('div'), box = el('div', 'tp', i, list); F.append(box);
  i.placeholder = 'Topic, for example: sabr, صبر or parents'; i.maxLength = 40; i.value = t ? t.typed || t.n : ''; let ix = null, on = t ? [...t.w] : [], name = null, timer = 0;
  const count = l => { const a = allPlaces(ix, l), q = a.filter(n => n < ix.books[0][1]).length; return [a.length, q]; };
  const words = n => `${n[1]} ayahs, ${n[0] - n[1]} hadith and duas`;
  const save = () => {
    const n = name.value.trim() || i.value.trim(), x = t || { id: 'my' + Date.now(), c: S.topics.length }; Object.assign(x, { n, w: [...on], typed: i.value.trim() });
    if (!t) { S.circles = [x.id, ...circleOrder()]; S.topics.push(x); }
    saveSettings(); useTopic(x); drawStories(); toast(t ? 'Changed' : `${n} is now the first circle at the top`); leaveTo(back);
  };
  const remove = () => { S.topics = S.topics.filter(x => x !== t); S.circles = S.circles.filter(x => x !== t.id); S.circlesOff = S.circlesOff.filter(x => x !== t.id); delete SRC[t.id]; for (const x of [...shown]) if (x.startsWith(t.id + '.')) shown.delete(x); store('shown', [...shown]); saveSettings(); drawStories(); toast('Topic removed'); leaveTo(back); };
  const foot = g => {                                           // what is chosen, its name and the button
    const n = count(on), d = el('div', 'ft2'), go = el('button', 'wide main', t ? 'Save' : 'Add to the top'); go.disabled = !on.length; go.onclick = save;
    const old = name && name.isConnected ? name.value : null; name = el('input', 'find'); name.maxLength = 24; name.setAttribute('aria-label', 'Name of the circle'); name.value = old != null && name.dataset.own ? old : t ? t.n : g || i.value.trim(); name.oninput = () => name.dataset.own = 1;
    d.append(el('p', 'note', on.length ? words(n) + (n[0] < 5 ? '. That is very little: the same posts will come again soon.' : '') : 'Choose at least one word'), el('h3', '', 'Name of the circle'), name, go);
    if (t) { const r = el('button', 'wide bad', 'Remove this topic'); r.onclick = remove; d.append(r); }
    return d;
  };
  const draw = first => {
    if (!F.isConnected) return; const typed = i.value.trim(); list.replaceChildren();
    if (!typed) { list.append(el('h3', '', 'Or pick one'), el('div', 'opts', ...IDEAS.map(x => { const b = el('button', 'chip', x[0]); b.onclick = () => { i.value = x[0]; draw(); }; return b; }))); return; }
    const l = guesses(ix, typed);
    if (first) { for (const w of on) if (!l.some(x => x[0].includes(w))) l.push([[w], w]); } else on = l.length ? [...l[0][0]] : [];
    if (!l.length) { list.append(el('p', 'empty', 'Nothing was found for this in the ayahs, hadith and duas of the app. Try another word, in Urdu if you can.')); if (t) list.append(foot()); return; }
    const opts = el('div', 'opts'); let end = foot(l[0][1].includes('+') || /[\u0600-\u06FF]/.test(l[0][1]) ? '' : l[0][1]);
    for (const [w, title] of l) {
      const has = () => w.every(x => on.includes(x)), b = el('button', 'chip' + (has() ? ' on' : ''), el('bdi', '', title), el('small', '', String(count(w)[0])));
      b.onclick = () => { on = has() ? on.filter(x => !w.includes(x)) : [...new Set([...on, ...w])]; opts.querySelectorAll('.chip').forEach((c, k) => c.classList.toggle('on', l[k][0].every(x => on.includes(x)))); const keep = name.value; const f = foot(); end.replaceWith(f); end = f; name.value = keep; };
      opts.append(b);
    }
    list.append(el('h3', '', 'Show posts that have'), opts, end);
  };
  list.append(el('i', 'spin'));
  loadIndex().then(x => { ix = x; draw(!!t); i.oninput = () => { clearTimeout(timer); timer = setTimeout(draw, 250); }; }, () => retry(F, 'Could not open the word list.', () => leaveTo(() => topicPage(t, back))));
}
