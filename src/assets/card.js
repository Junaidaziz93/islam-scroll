'use strict';
/* Turns a post into one or more pictures to share. */
const CARDS = { green: ['#0b5d4a', '#0a3532', '#ffffff', '#e9c96b'], night: ['#1c2747', '#0c1226', '#ffffff', '#c9d4ff'], cream: ['#fbf6e9', '#efe4c8', '#25332c', '#8a5a1c'], plum: ['#6a2946', '#331530', '#ffffff', '#f0c9a0'] };
const CW = 1080, CH = 1350, PAD = 90;
let patternImg;
const loadPattern = () => patternImg || (patternImg = new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = 'pattern.svg'; }));
function wrapText(g, text, w) {
  const out = []; let cur = '';
  for (const t of text.split(' ')) { const n = cur ? cur + ' ' + t : t; if (cur && g.measureText(n).width > w) { out.push(cur); cur = t; } else cur = n; }
  if (cur) out.push(cur); return out;
}
/* All lines of the card at a given scale. */
function cardLines(g, p, k, noArabic) {
  const lines = [], A = ARABIC_FONTS[S.arFont][1], U = URDU_FONTS[S.urFont][1], lh = URDU_FONTS[S.urFont][2] * .93;
  const add = (text, fam, size, h, gap) => { if (!text) return; g.font = `${size}px ${fam}`; wrapText(g, text, CW - 2 * PAD).forEach((t, i) => lines.push({ t, font: g.font, h: size * h, gap: i ? 0 : lines.length ? gap : 0 })); };
  const ar = !noArabic && (S.hadithAr || p.src === 'masnoon' || !(p.h || SRC[p.src] && SRC[p.src].g === 'hadith')) && p.ar, big = p.kind === 'word' ? 1.7 : 1;
  const hadithLike = p.h || SRC[p.src] && SRC[p.src].g === 'hadith';
  const arabic = () => add(ar, A, 62 * k * big, 1.75, 50), urdu = () => add(p.ur, U, 44 * k * big, lh, 50);
  if (hadithLike) { urdu(); arabic(); } else { arabic(); urdu(); }
  add(p.line, A, 54 * k, 1.75, 60); add(p.tr, U, 38 * k, lh, 36);
  return lines;
}
const heightOf = l => l.reduce((s, x) => s + x.h + x.gap, 0);
async function drawCards(p, look) {
  await Promise.all([ARABIC_FONTS[S.arFont][1], URDU_FONTS[S.urFont][1]].map(f => document.fonts.load('40px ' + f.split(',')[0], 'ا')));
  const pat = await loadPattern(), g0 = document.createElement('canvas').getContext('2d'); g0.direction = 'rtl';
  const room = CH - 2 * PAD - 120, long = p.h || SRC[p.src] && SRC[p.src].g === 'hadith';
  let lines, pages = null;
  for (const no of long && p.ar ? [false, true] : [false])
    for (let k = 1.15; k >= .7 && !pages; k -= .05) { lines = cardLines(g0, p, k, no); if (heightOf(lines) <= room) pages = [lines]; }
  if (!pages) {
    pages = [[]]; let h = 0;
    for (const l of cardLines(g0, p, .85, long)) { if (h + l.h + l.gap > room) { pages.push([]); h = 0; } if (!pages[pages.length - 1].length) l.gap = 0; pages[pages.length - 1].push(l); h += l.h + l.gap; }
  }
  if (pages.length > 6) return null;                      // nobody wants to receive that many pictures: text only
  const [c1, c2, ink, gold] = CARDS[look];
  return pages.map((ls, n) => {
    const c = document.createElement('canvas'); c.width = CW; c.height = CH; const g = c.getContext('2d');
    const bgd = g.createLinearGradient(0, 0, CW * .4, CH); bgd.addColorStop(0, c1); bgd.addColorStop(1, c2); g.fillStyle = bgd; g.fillRect(0, 0, CW, CH);
    if (pat) { g.globalAlpha = look === 'cream' ? .0 : .07; for (let x = 0; x < CW; x += 270) for (let y = 0; y < CH; y += 270) g.drawImage(pat, x, y, 270, 270); g.globalAlpha = 1; }
    g.strokeStyle = gold; g.globalAlpha = .55; g.lineWidth = 3; g.strokeRect(38, 38, CW - 76, CH - 76); g.globalAlpha = 1;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillStyle = ink;
    let y = PAD + 20 + (room - heightOf(ls)) / 2;
    for (const l of ls) { y += l.gap; g.font = l.font; g.fillText(l.t, CW / 2, y + l.h / 2); y += l.h; }
    g.direction = 'ltr'; g.fillStyle = gold; let fs = 32; const ref = (p.ref || '') + (pages.length > 1 ? `   ${n + 1}/${pages.length}` : '');
    do g.font = `500 ${fs}px system-ui,Roboto,sans-serif`; while (g.measureText(ref).width > CW - 2 * PAD && --fs > 16);
    g.fillText(ref, CW / 2, CH - 128); g.fillStyle = ink; g.globalAlpha = .7; g.font = '26px system-ui,Roboto,sans-serif'; g.fillText('Islam Scroll', CW / 2, CH - 80); g.globalAlpha = 1;
    return c;
  });
}
function shareSheet(p) {
  const s = sheet('Share'), view = el('div', 'cardv', el('i', 'spin')), looks = el('div', 'looks'); let made = null, run = 0;
  const draw = async () => { const r = ++run, c = await drawCards(p, S.card); if (r !== run) return; made = c;
    if (c) view.replaceChildren(...c); else { view.replaceChildren(el('p', 'note c', 'This one is too long for a picture. It can be sent as text.')); looks.remove(); go.remove(); }
  };
  S.card = CARDS[S.card] ? S.card : 'green';
  for (const k in CARDS) { const b = el('button', k === S.card ? 'on' : ''); b.setAttribute('aria-label', k + ' card'); b.style.background = `linear-gradient(160deg,${CARDS[k][0]},${CARDS[k][1]})`; b.onclick = () => { looks.querySelectorAll('.on').forEach(x => x.classList.remove('on')); b.classList.add('on'); S.card = k; saveSettings(); made = null; draw(); }; looks.append(b); }
  const go = el('button', 'wide main', 'Send as picture'); go.onclick = () => {
    if (!made) return; if (!N) return toast('This works in the phone app');
    const l = made.map(c => c.toDataURL('image/jpeg', .92).split(',')[1]); closeLayer(); if (!N.shareCards(JSON.stringify(l))) toast('Could not make the picture');
  };
  const t = el('button', 'wide', 'Send as text'); t.onclick = () => { closeLayer(); shareText(p); };
  s.append(view, looks, go, t); draw();
}
