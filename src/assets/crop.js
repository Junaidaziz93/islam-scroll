'use strict';
/* Finds the part of a phone screenshot that holds the dua, and leaves out the status bar, account names,
   like / comment buttons, people and navigation bar. The picture itself is never changed: only the area
   to show is remembered. When it is unsure it keeps a larger area, so that no dua text is cut off. */

const RD = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));
function modes(list, n = 1) {                       // the most common colours, and how much each covers
  const m = new Map();
  for (const c of list) { const k = (c[0] >> 4) << 8 | (c[1] >> 4) << 4 | c[2] >> 4; const e = m.get(k); if (e) e.n++; else m.set(k, { n: 1, c }); }
  const out = [];
  for (const e of [...m.values()].sort((x, y) => y.n - x.n)) { if (out.every(o => RD(o.c, e.c) > 30)) out.push(e); if (out.length === n) break; }
  return out.map(e => ({ c: e.c, share: list.filter(c => RD(c, e.c) < 20).length / list.length }));
}
/* Step 1, colours and shapes. Returns null for an ordinary picture, or
   {area, card, reel}: the post's picture, a text card lying on it, and whether icons lie over it. */
function analyse(d, W, H, isShot) {
  const px = (x, y) => { const i = (y * W + x) * 4; return [d[i], d[i + 1], d[i + 2]]; };
  const ratio = H / W;
  if (ratio < 1.6 || ratio > 2.6) return null;
  const Y = f => Math.round(H * f), X = f => Math.round(W * f);
  const bar = Y(.038), strip = [];
  for (let y = 1; y < bar; y++) for (let x = 0; x < W; x++) strip.push(px(x, y));
  const top = modes(strip)[0], ui = top.c;
  { // a status bar has the clock on the left and icons on the right, on one colour
    let l = 0, r = 0;
    for (let y = 1; y < bar; y++) for (let x = 0; x < W; x++) if (RD(px(x, y), ui) > 60) x < W / 3 ? l++ : x > W * .6 ? r++ : 0;
    const n = W * bar, seen = top.share > .7 && l / n > .001 && r / n > .003;
    if (!seen && !(isShot && ratio > 1.9)) return null;
  }
  const area = (x0, y0, x1, y1) => [x0 / W, y0 / H, (x1 - x0) / W, (y1 - y0) / H];
  const mx = [X(.008), X(.02), W - 1 - X(.008), W - 1 - X(.02)];
  const end = Y(.978), plainRow = [];
  for (let y = 0; y < H; y++) plainRow.push(mx.every(x => RD(px(x, y), ui) < 10));

  /* Bands: stretches whose left and right edges are not the app's own background. */
  let bands = [], gapRun = 0;
  for (let y = Y(.039); y < end; y++) {
    if (plainRow[y]) { gapRun++; continue; }
    const p = bands[bands.length - 1];
    if (p && gapRun < Math.max(3, H * .01) && p.b + gapRun >= y - 1) p.b = y + 1; else bands.push({ a: y, b: y + 1 });
    gapRun = 0;
  }
  bands = bands.filter(b => b.b - b.a >= H * .12);
  const mid = px(X(.6), Y(.915));
  const composer = RD(mid, ui) > 10 && RD(mid, px(X(.75), Y(.915))) < 8 && RD(px(X(.01), Y(.915)), ui) < 10;
  if (!bands.length) return { area: textOnPage(d, W, H, ui, Y(.039), end) };
  let b = bands.reduce((m, s) => s.b - s.a > m.b - m.a ? s : m);
  if (b.b > H * .9 && b.b - b.a < H * .75) return { area: textOnPage(d, W, H, px(X(.01), Math.round((b.a + b.b) / 2)), b.a, b.b), caption: true };
  if (b.b > H * .9) {                               // a tall area down to the bottom: a plain page, or a full-screen picture
    const m = px(X(.01), Math.round((b.a + b.b) / 2)); let same = 0;
    for (let y = b.a; y < b.b; y++) if (mx.every(x => RD(px(x, y), m) < 14)) same++;
    if (same > (b.b - b.a) * .9) return { area: textOnPage(d, W, H, m, b.a, end) };
    b = { a: b.a, b: Math.min(b.b, end) };
  }

  /* Black bars above and below a video belong to the player. */
  const black = y => mx.every(x => Math.max(...px(x, y)) < 14);
  const sharp = y => { let n = 0; for (let x = 0; x < W; x += 2) if (RD(px(x, Math.max(0, y - 2)), px(x, Math.min(H - 1, y + 2))) > 40) n++; return n / (W / 2) > .6; };
  const near = y => { for (let k = -2; k <= 2; k++) if (sharp(y + k)) return true; return false; };
  let a0 = b.a, b0 = b.b;
  for (let y = b.a; y < b.b - H * .1 && black(y); y++) if (y + 1 - b.a > H * .02 && !black(y + 1) && near(y + 1)) { a0 = y + 1; break; }
  for (let y = b.b - 1; y > a0 + H * .1 && black(y); y--) if (b.b - y > H * .02 && !black(y - 1) && near(y)) { b0 = y; break; }
  const reel = composer;
  if (reel) b0 = Math.min(b0, Y(.71));              // the account name and caption lie over the lower part

  /* A card: a flat, straight-edged area with space on both sides. */
  const cs = 3, cw = Math.floor(W / cs), y0 = a0, ch = Math.floor((b0 - a0) / cs), all = [];
  for (let y = a0; y < b0; y += 2) for (let x = 0; x < W; x += 2) all.push(px(x, y));
  let card = null;
  for (const { c } of modes(all, 4)) {
    let g = new Uint8Array(cw * ch);
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) { let n = 0; for (let q = 0; q < cs; q++) for (let r = 0; r < cs; r++) if (RD(px(i * cs + r, y0 + j * cs + q), c) < 34) n++; if (n >= 5) g[j * cw + i] = 1; }
    const grow = (src, v, k) => { const o = src.slice(); for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) if (src[j * cw + i] === v) for (let q = -k; q <= k; q++) for (let r = -k; r <= k; r++) { const J = j + q, I = i + r; if (J >= 0 && J < ch && I >= 0 && I < cw) o[J * cw + I] = v; } return o; };
    g = grow(grow(g, 1, 2), 0, 2);                  // close the holes that letters make
    g = grow(grow(g, 0, 4), 1, 4);                  // and cut off thin outgrowths
    const done = new Uint8Array(cw * ch);
    for (let s = 0; s < g.length; s++) {
      if (!g[s] || done[s]) continue;
      const st = [s]; done[s] = 1; let n = 0, x0 = cw, x1 = 0, t = ch, u = 0;
      while (st.length) {
        const q = st.pop(), i = q % cw, j = (q - i) / cw; n++;
        if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < t) t = j; if (j > u) u = j;
        if (i && g[q - 1] && !done[q - 1]) done[q - 1] = 1, st.push(q - 1);
        if (i < cw - 1 && g[q + 1] && !done[q + 1]) done[q + 1] = 1, st.push(q + 1);
        if (j && g[q - cw] && !done[q - cw]) done[q - cw] = 1, st.push(q - cw);
        if (j < ch - 1 && g[q + cw] && !done[q + cw]) done[q + cw] = 1, st.push(q + cw);
      }
      const w = x1 - x0 + 1, h = u - t + 1, fill = n / (w * h);
      if (w < cw * .45 || h * cs < H * .09 || fill < .82 || x0 < cw * .015 || x1 > cw * .985) continue;
      if (!card || w * h > card.s) card = { s: w * h, h: h * cs / H, r: area(Math.max(0, x0 - 1) * cs, y0 + Math.max(0, t - 1) * cs, Math.min(W, (x1 + 2) * cs), Math.min(b0, y0 + (u + 2) * cs)) };
    }
  }
  if (reel) {                                       // leave out empty space above and below the text
    const busy = y => { let n = 0; for (let x = X(.03); x < W * .86; x++) if (RD(px(x, y), px(x + 2, y)) > 45) n++; return n >= 3; };
    let p = a0 + 2, q = b0 - 3;
    while (p < q && !busy(p)) p++; while (q > p && !busy(q)) q--;
    if (q - p > H * .1) { a0 = Math.max(a0, p - Y(.03)); b0 = Math.min(b0, q + Y(.03)); }
  }
  if (card) {                                       // text on a flat background around the card would be lost
    const k = card.r, out = [];
    for (let y = a0; y < b0; y += 2) for (let x = X(.03); x < W * .84; x += 2) if (x / W < k[0] || x / W > k[0] + k[2] || y / H < k[1] || y / H > k[1] + k[3]) out.push(px(x, y));
    const m = out.length > 50 && modes(out)[0];
    if (m && m.share > .5 && out.filter(c => RD(c, m.c) > 90).length / out.length > .02) card = null;
  }
  let right = 0;                                    // is there anything beside the icons' column, above the icons?
  for (let y = a0 + 2; y < Math.min(b0, H * .395); y++) for (let x = X(.89); x < W * .985; x++) if (RD(px(x, y), px(x + 1, y)) > 40) right++;
  return { area: area(0, a0 + 1, W, b0 - 1), card, reel, right: right > 6 };
}
/* Text written on the app's own background, such as a caption or a web page. */
function textOnPage(d, W, H, bg, from, to) {
  const rows = [], blocks = [], gap = Math.max(2, Math.round(H * .008));
  for (let y = from; y < to; y++) {
    let x0 = W, x1 = 0, n = 0;
    for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (RD([d[i], d[i + 1], d[i + 2]], bg) > 26) { n++; if (x < x0) x0 = x; if (x >= x1) x1 = x + 1; } }
    if (!n) continue;
    const p = blocks[blocks.length - 1];
    if (p && y - p.b <= gap) { p.b = y + 1; p.x0 = Math.min(p.x0, x0); p.x1 = Math.max(p.x1, x1); p.n += n; } else blocks.push({ a: y, b: y + 1, x0, x1, n });
  }
  for (const b of blocks) { b.h = b.b - b.a; b.fill = b.n / (b.h * (b.x1 - b.x0)); }
  const cut = b => [b.x0 / W, b.a / H, (b.x1 - b.x0) / W, b.h / H];
  const cards = blocks.filter(b => b.h >= H * .15 && b.x1 - b.x0 > W * .45 && b.fill > .6);
  if (cards.length) return cut(cards.reduce((m, b) => b.h > m.h ? b : m));
  const t = blocks.slice();
  while (t.length > 1 && (t[0].h < H * .006 || t[0].b < H * .15 && t[0].h < H * .07)) t.shift();
  while (t.length > 1 && t[t.length - 1].a > H * .865 && t[t.length - 1].h < H * .09) t.pop();
  if (!t.length) return null;
  const pad = Math.round(W * .045), x0 = Math.max(0, Math.min(...t.map(b => b.x0)) - pad), x1 = Math.min(W, Math.max(...t.map(b => b.x1)) + pad);
  const a = Math.max(from, t[0].a - pad), b = Math.min(to, t[t.length - 1].b + Math.min(pad, 6));
  return b - a < H * .06 ? null : [x0 / W, a / H, (x1 - x0) / W, (b - a) / H];
}

/* Step 2, reading. Text recognition runs inside the phone and is used only to learn WHERE text is, never
   to rewrite it: a card is used alone only when the text around it would not be lost. */
let reader, readerOff = false;
const SIMD = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]);
function getReader() {
  return reader || (reader = (async () => {
    if (!window.WebAssembly || !WebAssembly.validate(SIMD)) throw new Error('no simd');
    await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'ocr/tesseract.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
    const at = f => new URL('ocr/' + f, location.href).href;
    const w = await Tesseract.createWorker('ara', 1, { workerPath: at('worker.min.js'), corePath: at('core.wasm.js'), langPath: at('').replace(/\/$/, ''), gzip: false, cacheMethod: 'none', workerBlobURL: false, errorHandler() {} });
    await w.setParameters({ tessedit_pageseg_mode: '11' });
    return w;
  })());
}
const within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('slow')), ms))]);
async function readWords(img, r) {
  if (readerOff) return null;
  try {
    const w = Math.min(720, img.naturalWidth), k = w / img.naturalWidth, cv = document.createElement('canvas');
    cv.width = Math.round(w * r[2]); cv.height = Math.round(img.naturalHeight * k * r[3]);
    cv.getContext('2d').drawImage(img, r[0] * img.naturalWidth, r[1] * img.naturalHeight, r[2] * img.naturalWidth, r[3] * img.naturalHeight, 0, 0, cv.width, cv.height);
    const rd = await within(getReader(), 15000);
    const { data } = await within(rd.recognize(cv, {}, { blocks: true }), 20000);
    const out = [];
    for (const b of data.blocks || []) for (const p of b.paragraphs) for (const l of p.lines) for (const o of l.words) {
      const n = o.text.replace(/[^\p{L}\p{N}]/gu, '').length;
      if (n >= 2 && o.confidence > 35) out.push({ n, c: o.confidence, x0: r[0] + o.bbox.x0 / cv.width * r[2], x1: r[0] + o.bbox.x1 / cv.width * r[2], y0: r[1] + o.bbox.y0 / cv.height * r[3], y1: r[1] + o.bbox.y1 / cv.height * r[3] });
    }
    return out;
  } catch (e) { readerOff = true; return null; }     // this phone cannot do it: shapes alone decide
}
async function findCrop(img, isShot) {
  const W = 270, H = Math.max(1, Math.round(img.naturalHeight * W / img.naturalWidth));
  if (H > 1200) return null;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, W, H);
  const r = analyse(g.getImageData(0, 0, W, H).data, W, H, isShot);
  if (!r || !r.area) return null;
  if (!r.card && !r.reel) return r.area;
  const words = await readWords(img, r.area);
  if (r.card) {
    const k = r.card.r; let use = r.card.h >= .135;
    if (words) {
      const inside = w => { const x = (w.x0 + w.x1) / 2, y = (w.y0 + w.y1) / 2; return x > k[0] && x < k[0] + k[2] && y > k[1] && y < k[1] + k[3]; };
      let i = 0, o = 0; for (const w of words) if (inside(w)) i += w.n; else if (w.x0 < .84 && w.c > 50) o += w.n;
      use = i >= 12 && o <= (i + o) * .2;
    }
    if (use) return k;
  }
  const a = r.area.slice();
  if (r.reel && !r.right && words && words.length > 5) {         // no text under the icons: leave the icons out
    const t = words.filter(w => w.x0 < .84 && w.c > 45);
    if (t.length > 4 && Math.max(...t.map(w => w.x1)) < .885) a[2] = .885 - a[0];
  }
  return a;
}

/* ---------- remembered areas ---------- */
const cropMap = load('crops', {}), cropJobs = {};
let cropT;
const saveCrops = () => { clearTimeout(cropT); cropT = setTimeout(() => store('crops', cropMap), 800); };
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
/* {r: width / height of the file, c: areas or null, m: 1 when set by hand} */
function cropOf(file) {
  if (cropMap[file]) return Promise.resolve(cropMap[file]);
  return cropJobs[file] || (cropJobs[file] = loadImg('/photos/' + file).then(async i => {
    let c = null;
    try { c = await findCrop(i, /s\.\w+$/.test(file)); } catch (e) { /* show it whole */ }
    cropMap[file] = { r: i.naturalWidth / i.naturalHeight, c: c && [c.map(v => Math.round(v * 1e4) / 1e4)] }; saveCrops();
    return cropMap[file];
  }).finally(() => { delete cropJobs[file]; }));
}
const areas = k => (S.autoCrop || k.m) && k.c || [[0, 0, 1, 1]];
const areaRatio = (k, a) => k.r * a[2] / a[3];
/* A box that shows one area of the picture, as large as fits, never cutting it. */
function cropView(file, k, a, boxRatio) {
  const r = areaRatio(k, a), box = el('div', 'cv'), i = el('img');
  if (r > boxRatio) { box.style.width = '100%'; box.style.aspectRatio = r; } else { box.style.height = '100%'; box.style.aspectRatio = r; }
  i.src = '/photos/' + file; i.alt = 'Your photo'; i.draggable = false;
  i.style.cssText = `width:${100 / a[2]}%;height:${100 / a[3]}%;left:${-a[0] / a[2] * 100}%;top:${-a[1] / a[3] * 100}%`;
  box.append(i); return box;
}

/* ---------- adjusting by hand ---------- */
async function cropEditor(file, done) {
  const k = await cropOf(file); closeLayer();
  let a = areas(k)[0].slice();
  const page = el('div', 'full ed'), stage = el('div', 'stage'), im = el('img'), fr = el('div', 'fr', ...['nw', 'ne', 'sw', 'se'].map(c => { const h = el('i', c); h.dataset.c = c; return h; }));
  im.src = '/photos/' + file; im.draggable = false; stage.append(im, fr);
  const save = el('button', 'txtb', 'Done'), whole = el('button', 'wide', 'Show whole picture');
  page.append(el('header', '', btn('x', 'Cancel', () => closeLayer()), el('span', 'gr', 'Crop'), save), el('div', 'hold', stage), whole);
  $('#layer').append(page);
  const hold = page.querySelector('.hold'), W = hold.clientWidth - 32, H = hold.clientHeight - 32, w = Math.min(W, H * k.r);
  stage.style.width = w + 'px'; stage.style.height = w / k.r + 'px';
  const draw = () => { fr.style.cssText = `left:${a[0] * 100}%;top:${a[1] * 100}%;width:${a[2] * 100}%;height:${a[3] * 100}%`; }; draw();
  whole.onclick = () => { a = [0, 0, 1, 1]; draw(); };
  save.onclick = () => { cropMap[file] = { r: k.r, c: [a.map(v => Math.round(v * 1e4) / 1e4)], m: 1 }; store('crops', cropMap); closeLayer(); done(); };
  let s = null; const lim = (v, lo, hi) => Math.max(lo, Math.min(hi, v)), MIN = .06;
  stage.addEventListener('pointerdown', e => { s = { x: e.clientX, y: e.clientY, a: a.slice(), c: e.target.dataset.c || (e.target === fr ? 'mv' : '') }; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointermove', e => {
    if (!s || !s.c) return;
    const dx = (e.clientX - s.x) / stage.clientWidth, dy = (e.clientY - s.y) / stage.clientHeight, b = s.a;
    let [x, y, w1, h1] = b, X = x + w1, Y = y + h1;
    if (s.c === 'mv') { x = lim(x + dx, 0, 1 - w1); y = lim(y + dy, 0, 1 - h1); X = x + w1; Y = y + h1; }
    if (/w$/.test(s.c)) x = lim(x + dx, 0, X - MIN); if (/e$/.test(s.c)) X = lim(X + dx, x + MIN, 1);
    if (/^n/.test(s.c)) y = lim(y + dy, 0, Y - MIN); if (/^s/.test(s.c)) Y = lim(Y + dy, y + MIN, 1);
    a = [x, y, X - x, Y - y]; draw();
  });
  for (const t of ['pointerup', 'pointercancel']) stage.addEventListener(t, () => s = null);
}
