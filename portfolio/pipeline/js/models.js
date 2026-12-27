/* The props: the commit, the track it rolls on, and the stations along the way. */
const TONE = { ink: '#17191b', body: '#2b2e31', metal: '#b9b7b2', paper: '#f7f6f3', line: '#c9c6c0', bug: '#d8321c', pass: '#1c7f55', idle: '#a5a29c' };
const R = .6;

const paint = (c, rough = .5, metal = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal });
function put(parent, geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
const at = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

function rounded(w, h, r) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.absarc(x - r, y - r, r, 0, Math.PI / 2);
  s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
/* A flat plate with rounded corners and a softened edge, centred on its middle. */
function slab(w, h, d, r, edge = .03, fine = 8) {
  const g = new THREE.ExtrudeGeometry(rounded(w - 2 * edge, h - 2 * edge, r - edge), { depth: d - 2 * edge, bevelThickness: edge, bevelSize: edge, bevelSegments: fine > 5 ? 3 : 1, curveSegments: fine });
  g.translate(0, 0, -d / 2 + edge);
  return g;
}
/* A rounded face that takes a picture edge to edge. */
function sheet(w, h, r, fine = 10) {
  const g = new THREE.ShapeGeometry(rounded(w, h, r), fine), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5);
  return g;
}
function picture(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return { t, g: c.getContext('2d'), w, h };
}
function join(parts) {
  const pos = [], nor = [], col = [], c = new THREE.Color();
  for (const [geo, colour, m] of parts) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(m || new THREE.Matrix4());
    c.set(colour);
    for (const v of g.attributes.position.array) pos.push(v);
    for (const v of g.attributes.normal.array) nor.push(v);
    for (let i = 0; i < g.attributes.position.count; i++) col.push(c.r, c.g, c.b);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}

function tick(g, x, y, r, colour = TONE.pass) {
  g.fillStyle = colour; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = r * .24; g.lineCap = g.lineJoin = 'round';
  g.beginPath(); g.moveTo(x - r * .42, y + r * .04); g.lineTo(x - r * .1, y + r * .36); g.lineTo(x + r * .46, y - r * .32); g.stroke();
}
const type = (g, size, weight = 500) => g.font = `${weight} ${size}px "Hanken Grotesk",sans-serif`;
const mono = (g, size) => g.font = `500 ${size}px "JetBrains Mono",monospace`;
const steel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .34, metalness: .4 });

/* ---- the track: a line in space, measured by length ---- */
const TRACK = (() => {
  const raw = [], mark = {}, p = (x, y, z, name) => { if (name) mark[name] = raw.length; raw.push(new THREE.Vector3(x, y, z)); };
  p(0, 9.4, 0); p(3, 9.38, 0); p(7, 9.15, -.5); p(11, 8.85, -1.7); p(15, 8.6, -2.2, 'build'); p(19, 8.4, -1.6); p(24, 8.15, .2); p(28.5, 8, 1.2, 'gate');
  p(33, 7.8, 1.2); p(38, 7.5, .2, 'dev'); p(43.5, 7.15, -1, 'qa'); p(49, 6.8, -1, 'uat'); p(53, 6.6, -.4); p(56.5, 6.4, 0); 
  const X = 60, RR = 3.3, TURNS = 2, FINE = 48;
  mark.coil = raw.length;
  for (let i = 0; i <= FINE; i++) { const a = i / FINE * TURNS * Math.PI * 2; p(X + RR * Math.sin(a), 6.25 - 4.9 * i / FINE, RR * Math.cos(a) - RR); }
  mark.coilEnd = raw.length - 1;
p(63.4, 1.24, 0); p(69, 1.2, 0); p(76, 1.2, 0, 'split'); p(81, 1.2, 0); p(86, 1.2, 0, 'lanes'); p(91, 1.2, 0); p(97, 1.2, 0, 'join'); p(104, 1.2, 0); p(112, 1.2, 0, 'field'); p(122, 1.2, 0); p(132, 1.2, 0, 'fieldEnd'); p(141, 1.2, 0); p(150, 1.2, 0, 'end');
  const curve = new THREE.CatmullRomCurve3(raw, false, 'centripetal'), n = 3200, pts = [], len = [0], up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= n; i++) { pts.push(curve.getPoint(i / n)); if (i) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1])); }
  const total = len[n], s = {};
  for (const k in mark) s[k] = len[Math.round(mark[k] / (raw.length - 1) * n)];
  /* Position, direction of travel and sideways direction at a length along the line. */
  const get = (d, out = { p: new THREE.Vector3(), t: new THREE.Vector3(), side: new THREE.Vector3(), up: new THREE.Vector3() }) => {
    d = Math.min(total, Math.max(0, d));
    let a = 0, b = n;
    while (b - a > 1) { const m = a + b >> 1; len[m] <= d ? a = m : b = m; }
    out.p.lerpVectors(pts[a], pts[b], (d - len[a]) / (len[b] - len[a] || 1));
    const f = Math.min(n - 1, Math.max(1, (d - len[a]) / (len[b] - len[a]) > .5 ? b : a));
    out.t.subVectors(pts[f + 1], pts[f - 1]).normalize();
    out.side.crossVectors(out.t, up).normalize(); out.up.crossVectors(out.side, out.t);
    return out;
  };
  return { s, total, get, coil: { x: X, z: -RR, r: RR, from: s.coil, to: s.coilEnd, turns: TURNS } };
})();
/* A thin tube that runs beside the track, between two lengths. */
function pipe(from, to, across, drop, r, step = .3, sides = 6) {
  const n = Math.max(2, Math.round((to - from) / step)), pos = [], nor = [], idx = [], v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const d = from + (to - from) * i / n, f = TRACK.get(d), x = typeof across === 'function' ? across(f.p.x) : across;
    for (let k = 0; k < sides; k++) {
      const a = k / sides * Math.PI * 2;
      v.copy(f.side).multiplyScalar(Math.cos(a)).addScaledVector(f.up, Math.sin(a));
      nor.push(v.x, v.y, v.z);
      v.multiplyScalar(r).add(f.p).addScaledVector(f.side, x).addScaledVector(f.up, drop);
      pos.push(v.x, v.y, v.z);
      if (i < n) { const p = i * sides + k, q = i * sides + (k + 1) % sides; idx.push(p, q, p + sides, q, q + sides, p + sides); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  g.sides = sides; g.steps = n;
  return g;
}

/* Five lanes open out of the track, run side by side and close again. */
const LANES = ['Chrome', 'Firefox', 'Safari', 'Android', 'iPhone'], LANE = 2.7;
const lane = (i, x) => { const k = a => a * a * (3 - 2 * a), c = a => Math.min(1, Math.max(0, a)); return (i - 2) * LANE * k(c((x - 76) / 6)) * k(c((97 - x) / 6)); };
/* Twenty more tracks, five commits on each. */
const FIELD = { from: 111, to: 133, rows: 20, each: 5, z: i => (i < 10 ? -1 : 1) * (2.1 + (i % 10) * 1.75) };

function makeTrack() {
  const g = new THREE.Group(), rail = -.577, parts = [], box = new THREE.BoxGeometry(1, 1, 1), pole = new THREE.CylinderGeometry(1, 1, 1, 8);
  const add = (geo, m, c = TONE.metal) => parts.push([geo, c, m]);
  const rails = (from, to, across = 0) => { for (const s of [-1, 1]) add(pipe(from, to, typeof across === 'function' ? x => across(x) + s * .34 : across + s * .34, rail, .07)); };
  rails(.75, TRACK.total);
  const S = TRACK.s, c = TRACK.coil, post = (x, y, z) => add(pole, at(x, y / 2, z, 0, 0, 0, .06, y, .06), TONE.line);
  for (let d = 1.1; d < TRACK.total; d += .9) {
    const f = TRACK.get(d);
    add(box, at(f.p.x + f.up.x * -.74, f.p.y - .74 * f.up.y, f.p.z - .74 * f.up.z, 0, Math.atan2(f.t.x, f.t.z), 0, .8, .06, .12), TONE.body);
  }
  for (let d = 2.2; d < TRACK.total - 1; d += 3.4) if (d < S.coil - 1 || d > S.coilEnd + 1) { const f = TRACK.get(d); post(f.p.x, f.p.y - .75, f.p.z); }
  for (let k = 0; k < 4; k++) {
    const a = (k + .5) / 4 * Math.PI * 2, r = c.r + 1.35;
    post(c.x + r * Math.sin(a), 7.4, c.z + r * Math.cos(a));
    for (let t = 0; t < 2; t++) {
      const y = 6.25 - 4.9 * (t + (k + .5) / 4) / 2 - .78, m = c.r + .5;
      add(box, at(c.x + m * Math.sin(a), y, c.z + m * Math.cos(a), 0, a, 0, .07, .07, 1.7), TONE.line);
    }
  }
  for (const i of [0, 1, 3, 4]) { rails(S.split, S.join, x => lane(i, x)); for (const x of [82.4, 86.4, 90.4]) post(x, .45, lane(i, x)); }
  for (let i = 0; i < FIELD.rows; i++) {
    const z = FIELD.z(i), l = FIELD.to - FIELD.from, x = (FIELD.to + FIELD.from) / 2;
    for (const s of [-1, 1]) add(box, at(x, 1.2 + rail, z + s * .34, 0, 0, 0, l, .12, .12));
    for (const a of [-9, -3, 3, 9]) post(x + a, .5, z);
  }
  put(g, join(parts), steel);
  return g;
}

/* ---- the commit: a ball in two halves, so it can open ---- */
const SEAM = '#e9e6df', TURN = .35;
function makeBall() {
  const g = new THREE.Group(), skin = new THREE.MeshStandardMaterial({ color: TONE.ink, roughness: .24, metalness: .35 }), seam = paint(SEAM, .4);
  const p = picture(1024, 128);
  g.write = () => {
    p.g.clearRect(0, 0, p.w, p.h); p.g.fillStyle = SEAM; p.g.textAlign = 'center'; p.g.textBaseline = 'middle'; mono(p.g, 62);
    for (let i = 0; i < 3; i++) p.g.fillText('a3f9c1e', (i + .5) * 1024 / 3, 66);
    p.t.needsUpdate = true;
  };
  g.write();
  g.skin = skin;
  g.halves = [0, 1].map(low => {
    const h = new THREE.Group();
    put(h, new THREE.SphereGeometry(R, 48, 20, 0, Math.PI * 2, low ? Math.PI / 2 : 0, Math.PI / 2), skin);
    const lid = put(h, new THREE.CircleGeometry(R - .01, 48), seam); lid.rotation.x = low ? -Math.PI / 2 : Math.PI / 2; lid.castShadow = false;
    const rim = put(h, new THREE.TorusGeometry(R - .012, .024, 8, 64), seam); rim.rotation.x = Math.PI / 2; rim.position.y = low ? -.012 : .012; rim.castShadow = false;
    if (!low) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(R + .003, 64, 6, 0, Math.PI * 2, Math.PI * .27, Math.PI * .15), new THREE.MeshStandardMaterial({ map: p.t, transparent: true, roughness: .5, depthWrite: false }));
      m.rotation.y = TURN; h.add(m);
    }
    g.add(h);
    return h;
  });
  return g;
}
/* The same ball in one piece, for the crowd. */
const BALL = join([[new THREE.SphereGeometry(R, 22, 14), TONE.ink], [new THREE.TorusGeometry(R - .012, .026, 5, 32), SEAM, at(0, 0, 0, Math.PI / 2)],
  ...[0, 1, 2, 3].map(i => [new THREE.SphereGeometry(.09, 8, 6), SEAM, at(Math.sin(i * Math.PI / 2) * R * .74, R * .67, Math.cos(i * Math.PI / 2) * R * .74, 0, 0, 0, 1, .6, 1)])]);
const ballPaint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .26, metalness: .3 });

/* ---- the key that sends it ---- */
function makeKey() {
  const g = new THREE.Group(), base = slab(3.3, 3.3, .5, .35, .06), cap = new THREE.Group(), p = picture(512, 200);
  base.rotateX(-Math.PI / 2);
  put(g, base, paint(TONE.metal, .4, .3), 0, -1.62, 0);
  const f = slab(2.7, 2.7, 1, .42, .1); f.rotateX(-Math.PI / 2);
  const q = f.attributes.position;
  for (let i = 0; i < q.count; i++) { const k = 1 - (q.getY(i) + .5) * .13; q.setX(i, q.getX(i) * k); q.setZ(i, q.getZ(i) * k); }
  f.computeVertexNormals();
  put(cap, f, paint('#d9d6cf', .5), 0, -1.12, 0);
  g.write = () => { p.g.clearRect(0, 0, p.w, p.h); p.g.fillStyle = TONE.ink; p.g.textAlign = 'center'; p.g.textBaseline = 'middle'; mono(p.g, 92); p.g.fillText('git push', 256, 104); p.t.needsUpdate = true; };
  g.write();
  const word = new THREE.MeshBasicMaterial({ map: p.t, transparent: true, depthWrite: false });
  for (const [x, z, a] of [[0, 1, 0], [-1, 0, -Math.PI / 2]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, .742), word);
    m.position.set(x * 1.29, -1.13, z * 1.29); m.rotation.set(-.17, a, 0, 'YXZ'); cap.add(m);
  }
  put(g, new THREE.CylinderGeometry(.12, .12, 7.6, 12), paint(TONE.line, .4, .3), 0, -5.6, 0);
  g.cap = cap; g.add(cap);
  return g;
}

/* ---- a gate over the track, with its name on top and a light round the opening ---- */
const FRAME = (() => {
  const s = rounded(3.3, 3.95, .34), h = rounded(2.2, 2.35, .3), pts = h.getPoints(8).map(v => new THREE.Vector2(v.x, v.y - .45));
  s.holes.push(new THREE.Path(pts));
  const g = new THREE.ExtrudeGeometry(s, { depth: .42, bevelThickness: .04, bevelSize: .04, bevelSegments: 2, curveSegments: 8 });
  g.translate(0, .7, -.21);
  return g;
})();
const GLOW = (() => {
  const s = rounded(2.24, 2.39, .32), h = rounded(2.06, 2.21, .25);
  s.holes.push(new THREE.Path(h.getPoints(8)));
  const g = new THREE.ExtrudeGeometry(s, { depth: .56, bevelEnabled: false, curveSegments: 8 });
  g.translate(0, .25, -.28);
  return g;
})();
const framePaint = paint('#cfcbc4', .5, .1);
function makeGate(text, d, doors) {
  const g = new THREE.Group(), f = TRACK.get(d), p = picture(512, 128);
  put(g, FRAME, framePaint);
  g.light = new THREE.MeshStandardMaterial({ color: TONE.idle, emissive: '#000000', roughness: .4 });
  put(g, GLOW, g.light).castShadow = false;
  g.write = () => { p.g.clearRect(0, 0, p.w, p.h); p.g.fillStyle = TONE.ink; p.g.textAlign = 'center'; p.g.textBaseline = 'middle'; type(p.g, 92, 600); p.g.fillText(text, 256, 68); p.t.needsUpdate = true; };
  g.write();
  put(g, new THREE.PlaneGeometry(2.6, .65), new THREE.MeshBasicMaterial({ map: p.t, transparent: true, depthWrite: false }), 0, 2.08, .262).castShadow = false;
  const leg = f.p.y - 1.3;
  if (leg > .2) for (const x of [-1.2, 1.2]) put(g, new THREE.CylinderGeometry(.09, .09, leg, 10), steelPost, x, -1.3 - leg / 2, 0);
  if (doors) g.doors = [-1, 1].map(s => { const b = new THREE.Group(), m = put(b, slab(1.1, 2.3, .16, .05, .03, 4), paint(TONE.body, .4, .3), -s * .55, .25, 0); b.position.x = s * 1.1; m.receiveShadow = true; g.add(b); return b; });
  g.position.copy(f.p); g.rotation.y = Math.atan2(-f.t.x, -f.t.z);
  return g;
}
const steelPost = paint(TONE.line, .4, .3);

/* The blocks that build themselves into a tunnel: where each one ends up, from the gate backwards. */
const BLOCK = .66;
const BLOCKS = (() => {
  const out = [];
  for (let z = 0; z < 5; z++) for (let x = -2; x <= 2; x++) for (let y = -1; y <= 3; y++) if (Math.abs(x) === 2 || y === 3) out.push([x * BLOCK, y * BLOCK + .02, -.62 - z * BLOCK]);
  return out;
})();

/* For pictures that change while scrolling: cheaper to send to the graphics card. */
const quick = p => { p.t.generateMipmaps = false; p.t.minFilter = THREE.LinearFilter; return p; };

/* ---- the requirement: written at the start, ticked at the end ---- */
const ASK = ['Price times quantity', 'Works on every device', 'Nothing old breaks'];
const BOARD = { w: 4.6, h: 4.9, px: 690, py: 735 };
function drawBoard({ g, t }, { wrote = 1, ticks = 0, live = 0 }) {
  const w = 920, h = 980;
  g.setTransform(.75, 0, 0, .75, 0, 0);
  g.fillStyle = TONE.paper; g.fillRect(0, 0, w, h);
  g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = TONE.ink;
  const reveal = (a, b, x, y, ww, hh, f) => { const k = Math.min(1, Math.max(0, (wrote - a) / (b - a))); if (!k) return; g.save(); g.beginPath(); g.rect(x - 6, y - hh / 2, (ww + 12) * k, hh); g.clip(); f(); g.restore(); };
  reveal(0, .16, 70, 130, 780, 110, () => { type(g, 78); g.fillText('A customer can pay', 70, 134); });
  g.fillStyle = '#cfccc5'; g.fillRect(70, 232, 780 * Math.min(1, wrote * 5), 3);
  ASK.forEach((s, i) => {
    const y = 340 + i * 160, a = .2 + i * .27;
    reveal(a, a + .24, 70, y, 780, 110, () => {
      if (ticks > i) tick(g, 106, y, 36); else { g.strokeStyle = TONE.ink; g.lineWidth = 5; g.beginPath(); g.arc(106, y, 33, 0, 7); g.stroke(); }
      g.fillStyle = TONE.ink; type(g, 60); g.fillText(s, 176, y + 3);
    });
  });
  if (live) { g.fillStyle = TONE.pass; g.beginPath(); g.roundRect(70, 800, 780, 116, 26); g.fill(); g.fillStyle = '#fff'; type(g, 62, 600); g.textAlign = 'center'; g.fillText('Live', w / 2, 861); }
  t.needsUpdate = true;
}
function makeBoard() {
  const g = new THREE.Group(), p = quick(picture(BOARD.px, BOARD.py));
  put(g, slab(BOARD.w, BOARD.h, .16, .28, .04, 10), paint('#dad7d0', .6));
  put(g, sheet(BOARD.w - .1, BOARD.h - .1, .24), new THREE.MeshBasicMaterial({ map: p.t }), 0, 0, .083).castShadow = false;
  g.app = p;
  return g;
}

/* ---- the code inside the commit ---- */
const CODE = { w: 4.7, h: 3.3, px: 1128, py: 792 };
function drawCode({ g, w, h, t }, { look = -1, found = false, fixed = false }) {
  g.fillStyle = '#212427'; g.fillRect(0, 0, w, h);
  g.textBaseline = 'middle'; g.textAlign = 'left';
  mono(g, 40); g.fillStyle = '#a9aaa8'; g.fillText('checkout.ts', 56, 74);
  g.fillStyle = '#3d4144'; g.fillRect(56, 124, w - 112, 3);
  const rows = ['function total(item) {', '  let price = item.price', '  let qty = item.qty', `  return price ${fixed ? '*' : '+'} qty`, '}'];
  rows.forEach((s, i) => {
    const y = 188 + i * 92, bad = i === 3 && found;
    if (bad) { g.fillStyle = fixed ? TONE.pass : TONE.bug; g.fillRect(28, y - 43, w - 56, 86); }
    g.fillStyle = bad ? '#fff' : i === look ? '#fff' : '#c4c4c0'; mono(g, 58); g.fillText(s, 124, y + 2);
    g.fillStyle = bad ? '#fff' : '#7f8284'; mono(g, 40); g.fillText(i + 1, 56, y + 2);
  });
  if (look >= 0 && !found) { g.strokeStyle = '#e9e6df'; g.lineWidth = 4; g.strokeRect(28, 188 + look * 92 - 43, w - 56, 86); }
  g.fillStyle = fixed ? '#7fd0ab' : '#ff9583'; mono(g, 44); g.fillText(`18 x 2: expected 36, got ${fixed ? 36 : 20}`, 56, 706);
  t.needsUpdate = true;
}
function makeCode() {
  const g = new THREE.Group(), p = quick(picture(CODE.px, CODE.py));
  put(g, slab(CODE.w + .1, CODE.h + .1, .12, .2, .03, 8), paint(TONE.ink, .4));
  put(g, sheet(CODE.w, CODE.h, .16), new THREE.MeshBasicMaterial({ map: p.t, toneMapped: false }), 0, 0, .063).castShadow = false;
  g.app = p;
  return g;
}

/* ---- where it lands ---- */
function makeSocket() {
  const g = new THREE.Group(), f = TRACK.get(TRACK.total);
  put(g, new THREE.CylinderGeometry(1.9, 2.1, .5, 64), paint('#cfcbc4', .5, .1), 0, -.95, 0);
  g.light = new THREE.MeshStandardMaterial({ color: TONE.idle, roughness: .4 });
  const r = put(g, new THREE.TorusGeometry(1.25, .08, 10, 72), g.light, 0, -.68, 0); r.rotation.x = Math.PI / 2;
  g.position.copy(f.p);
  return g;
}
