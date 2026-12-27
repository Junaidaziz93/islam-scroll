/* The props: the bug, the road it runs on, and everything that gets in its way. */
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
const metalPaint = (rough = .3, c = '#ffffff') => new THREE.MeshStandardMaterial({ color: c, vertexColors: true, roughness: rough, metalness: .92 });
const lacquer = (c, rough = .35) => new THREE.MeshPhysicalMaterial({ color: c, roughness: rough, clearcoat: 1, clearcoatRoughness: .08 });
const seeded = s => () => (s = s * 16807 % 2147483647) / 2147483647;
/* A picture that carries numbers (height, roughness), not colours. */
const chart = (w, h) => { const p = picture(w, h); p.t.colorSpace = THREE.NoColorSpace; return p; };


/* ---- the way: a line on the ground, measured by length. The bug runs away from the viewer, so z is minus the distance. ---- */
const WAY = (() => {
  const raw = [], mark = {}, p = (x, s, name) => { if (name) mark[name] = raw.length; raw.push(new THREE.Vector3(x, 0, -s)); };
  p(0, 0); p(0, 5); p(-1, 12, 'off'); p(1.5, 19); p(4.7, 24); p(5, 27, 'page'); p(4, 32.5); p(.4, 38.5); p(-2.6, 43); p(-2.6, 48.4, 'hide'); p(-1.1, 50.4); p(.6, 53); p(.4, 57); p(-1.5, 62); p(1.3, 68); p(-1.3, 74); p(1, 80); p(0, 87, 'trail');
  p(0, 94, 'dev'); p(0, 102, 'qa'); p(0, 110, 'uat'); p(0, 116); p(-1.8, 121); p(1.8, 126.6); p(-1.8, 132.2); p(1.6, 137.8); p(-2, 143, 'stamped');
  p(-4.8, 149.4, 't0'); p(-3.6, 148); p(-2.4, 149.4, 't1'); p(-1.2, 148); p(0, 149.4, 't2'); p(1.2, 148); p(2.4, 149.4, 't3'); p(3.5, 148.2); p(4.8, 150, 't4'); p(4.8, 153.6, 'through'); p(2.4, 159); p(.2, 166, 'hall'); p(0, 180); p(0, 193.5, 'end');
  const curve = new THREE.CatmullRomCurve3(raw, false, 'centripetal'), n = 5200, pts = [], len = [0], s = {};
  for (let i = 0; i <= n; i++) { pts.push(curve.getPoint(i / n)); if (i) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1])); }
  for (const k in mark) s[k] = len[Math.round(mark[k] / (raw.length - 1) * n)];
  const total = len[n];
  const spot = (d, v) => {
    d = Math.min(total, Math.max(0, d));
    let a = 0, b = n;
    while (b - a > 1) { const m = a + b >> 1; len[m] <= d ? a = m : b = m; }
    return v.lerpVectors(pts[a], pts[b], (d - len[a]) / (len[b] - len[a] || 1));
  };
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  /* The place at a length along the way, and the angle the bug faces there. The angle is taken over half a body, so that it turns like something with weight. */
  const get = (d, out = { p: new THREE.Vector3(), turn: 0 }) => { spot(d, out.p); spot(d - .5, a); spot(d + .5, b); out.turn = Math.atan2(b.x - a.x, b.z - a.z); return out; };
  return { s, total, get, at: want => { let i = 0; while (i < n && -pts[i].z < want) i++; return len[i]; } };
})();
/* ---- the ground: a circuit board, seen by something two centimetres long ---- */
const BOARD = { w: 36, from: -16, to: 226, tile: 18 };
/* Where nothing may stand, because something else happens there. */
const CLEAR = [[15, 38], [46, 55], [92, 96], [100, 104], [108, 112], [116, 140], [145, 156], [157, 226]];
function makeRoad() {
  const g = new THREE.Group(), N = 1024, col = picture(N, N), bump = chart(N, N), orm = chart(N, N), rnd = seeded(77), U = N / BOARD.tile;
  const c = col.g, b = bump.g, m = orm.g, rm = (rough, metal) => `rgb(0,${Math.round(rough * 255)},${Math.round(metal * 255)})`;
  c.fillStyle = '#8b8a87'; c.fillRect(0, 0, N, N); b.fillStyle = '#707070'; b.fillRect(0, 0, N, N); m.fillStyle = rm(.52, 0); m.fillRect(0, 0, N, N);
  /* a woven glass grain under the paint */
  for (let i = 0; i < 26000; i++) { const x = rnd() * N, y = rnd() * N, l = rnd(); c.fillStyle = l > .5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.045)'; c.fillRect(x, y, 1 + rnd() * 3, 1); }
  /* tracks run in bundles, turn at 45 degrees and wrap round the edges of the picture */
  const line = (pts, w) => { for (const [g2, s] of [[c, '#9d9c98'], [b, '#b4b4b4'], [m, rm(.38, .15)]]) for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { g2.strokeStyle = s; g2.lineWidth = w; g2.lineJoin = 'round'; g2.beginPath(); pts.forEach(([x, y], i) => g2[i ? 'lineTo' : 'moveTo'](x + ox, y + oy)); g2.stroke(); } };
  const via = (x, y, r0) => { for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { const dot = (g2, s, r1) => { g2.fillStyle = s; g2.beginPath(); g2.arc(x + ox, y + oy, r1, 0, 7); g2.fill(); }; dot(c, '#d8d6d0', r0); dot(b, '#c8c8c8', r0); dot(m, rm(.25, .95), r0); dot(c, '#1d1e1f', r0 * .45); dot(b, '#000', r0 * .45); dot(m, rm(.9, 0), r0 * .45); } };
  for (let k = 0; k < 9; k++) {
    const n = 3 + Math.floor(rnd() * 5), w = 5 + rnd() * 3, gap = w + 7, x0 = rnd() * N, y0 = rnd() * N, len = 200 + rnd() * 420, jog = (rnd() > .5 ? 1 : -1) * (60 + rnd() * 140), down = rnd() > .3;
    for (let i = 0; i < n; i++) { const o = i * gap, sg = Math.sign(jog), q = [[x0 + o, y0], [x0 + o, y0 + len - sg * o * .42], [x0 + o + jog, y0 + len - sg * o * .42 + Math.abs(jog)], [x0 + o + jog, y0 + len * 1.7 + Math.abs(jog)]].map(([x, y]) => down ? [x, y] : [y, x]); line(q, w); via(...q[0], w * 1.35); via(...q[3], w * 1.35); }
  }
  for (let k = 0; k < 46; k++) via(rnd() * N, rnd() * N, 5 + rnd() * 4);
  /* printed part numbers */
  c.fillStyle = 'rgba(244,243,239,.85)'; c.textBaseline = 'middle';
  for (let k = 0; k < 26; k++) { c.save(); c.translate(60 + rnd() * (N - 120), 40 + rnd() * (N - 80)); c.rotate(rnd() > .6 ? -Math.PI / 2 : 0); mono(c, 20 + rnd() * 8); c.fillText('RCUQLD'[Math.floor(rnd() * 6)] + Math.floor(rnd() * 90 + 10), 0, 0); c.restore(); }
  const L = BOARD.to - BOARD.from, mid = -(BOARD.to + BOARD.from) / 2;
  for (const p of [col, bump, orm]) { p.t.wrapS = p.t.wrapT = THREE.RepeatWrapping; p.t.repeat.set(BOARD.w / BOARD.tile, L / BOARD.tile); p.t.needsUpdate = true; }
  const top = put(g, new THREE.PlaneGeometry(BOARD.w, L), new THREE.MeshStandardMaterial({ map: col.t, bumpMap: bump.t, bumpScale: 2.2, roughnessMap: orm.t, metalnessMap: orm.t, roughness: 1, metalness: 1 }), 0, .02, mid); top.rotation.x = -Math.PI / 2; top.castShadow = false;
  put(g, new THREE.BoxGeometry(BOARD.w, .9, L), paint('#5b5a57', .6), 0, -.44, mid);

  /* ---- what is soldered to it ---- */
  const box = (a, h, d) => new THREE.BoxGeometry(a, h, d), cyl = (a, h, n = 28) => new THREE.CylinderGeometry(a, a, h, n), epoxy = '#1b1c1e', tin = '#d5d3cd';
  const legs = (w, d, n) => Array.from({ length: n }, (_, i) => [-1, 1].flatMap(s => { const z = (i - (n - 1) / 2) * d / n; return [[box(.34, .07, d / n * .45), tin, at(s * (w / 2 + .12), .36, z)], [box(.07, .36, d / n * .45), tin, at(s * (w / 2 + .28), .19, z)], [box(.26, .06, d / n * .45), tin, at(s * (w / 2 + .4), .04, z)]]; })).flat();
  const KIND = {
    chip: { body: [[slab(3, 4.6, .62, .08, .05, 3).rotateX(-Math.PI / 2), epoxy, at(0, .42, 0)], [cyl(.16, .02), '#3a3c3f', at(-1.1, .735, -1.85)]], metal: legs(3, 4.4, 8), r: 3 },
    can: { body: [[cyl(1, 2.1, 36), '#26282b', at(0, 1.15, 0)], [new THREE.CylinderGeometry(1.004, 1.004, 2.1, 6, 1, true, 0, .7), '#c9c7c1', at(0, 1.15, 0)], [box(2.3, .16, 2.3), epoxy, at(0, .08, 0)]], metal: [[cyl(.93, .06, 36), tin, at(0, 2.21, 0)], [new THREE.TorusGeometry(.95, .06, 8, 36).rotateX(Math.PI / 2), tin, at(0, 2.19, 0)]], r: 1.6 },
    tiny: { body: [[box(.86, .34, .62), epoxy, at(0, .19, 0)]], metal: [-1, 1].map(s => [box(.24, .38, .66), tin, at(s * .5, .2, 0)]), r: .9 },
    pale: { body: [[box(.8, .5, .7), '#8f877b', at(0, .27, 0)]], metal: [-1, 1].map(s => [box(.24, .54, .74), tin, at(s * .5, .28, 0)]), r: .9 },
    coil: { body: [[slab(2.6, 2.6, 1.5, .5, .12, 5).rotateX(-Math.PI / 2), '#2f3134', at(0, .8, 0)], [cyl(.85, .03), '#1c1d1f', at(0, 1.56, 0)]], metal: [-1, 1].map(s => [box(.5, .3, 1.5), tin, at(s * 1.25, .15, 0)]), r: 2 },
    sink: { body: [], metal: [[box(6, .5, 5), '#b9b8b4', at(0, .35, 0)], ...Array.from({ length: 11 }, (_, i) => [box(.2, 2.6, 5), '#c4c3bf', at(-2.8 + i * .56, 1.8, 0)])], r: 4.4 }
  };
  const spots = {}, taken = [], way = []; for (const k in KIND) spots[k] = [];
  for (let d = 0; d < WAY.total; d += .6) { const f = WAY.get(d); way.push([f.p.x, -f.p.z]); }
  const free = (x, s, r) => !(Math.abs(x) - r < 7.6 && CLEAR.some(([a, b]) => s + r > a && s - r < b)) && !(s > 156 && Math.abs(x) - r < 10.5) && Math.hypot(x, s) > 5.5 + r && Math.hypot(x - 9.6, s - 71) > 1.5 + r && way.every(([a, b]) => Math.hypot(a - x, b - s) > r + 1.1) && taken.every(([a, b, q]) => Math.hypot(a - x, b - s) > r + q);
  const drop = (kind, n, pick) => { for (let i = 0, tries = 0; i < n && tries < n * 30; tries++) { const [x, s] = pick(), r = KIND[kind].r; if (!free(x, s, r) || Math.abs(x) + r > BOARD.w / 2 - .4) continue; taken.push([x, s, r]); spots[kind].push([x, s, Math.floor(rnd() * 4) * Math.PI / 2]); i++; } };
  const along = () => 2 + rnd() * 216, left = () => -(9 + rnd() * 8), right = () => 9 + rnd() * 8;
  /* the camera looks in from the right between 55 and 150, so only flat parts stand there */
  const rightTall = () => { let s = along(); while (s > 50 && s < 158) s = along(); return s; };
  drop('sink', 5, () => [left(), along()]); drop('sink', 2, () => [right(), rightTall()]); drop('can', 30, () => [left(), along()]); drop('can', 9, () => [right(), rightTall()]); drop('coil', 12, () => [left(), along()]); drop('coil', 4, () => [right(), rightTall()]);
  drop('chip', 16, () => [left(), along()]); drop('chip', 12, () => [right(), along()]); drop('tiny', 120, () => [(rnd() - .5) * 32, along()]); drop('pale', 90, () => [(rnd() - .5) * 32, along()]);
  const matte = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }), solder = metalPaint(.28), o = new THREE.Object3D();
  for (const k in KIND) for (const [parts, mat] of [[KIND[k].body, matte], [KIND[k].metal, solder]]) {
    if (!parts.length || !spots[k].length) continue;
    const im = new THREE.InstancedMesh(join(parts), mat, spots[k].length); im.frustumCulled = false; im.castShadow = im.receiveShadow = true;
    spots[k].forEach(([x, s, a], i) => { o.position.set(x, .02, -s); o.rotation.set(0, a, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); g.add(im);
  }
  return g;
}

/* ---- the line of code it was born in ---- */
function makeSource() {
  const g = new THREE.Group(), p = picture(1024, 1024), m = put(g, new THREE.PlaneGeometry(12, 12), new THREE.MeshStandardMaterial({ map: p.t, roughness: .6, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }), .9, .035, 1.35);
  m.rotation.x = -Math.PI / 2; m.castShadow = false;
  g.write = () => {
    const c = p.g; c.clearRect(0, 0, 1024, 1024); c.fillStyle = 'rgba(158,157,153,.96)'; c.beginPath(); c.roundRect(200, 40, 800, 560, 24); c.fill(); c.textBaseline = 'middle'; c.textAlign = 'left';
    ['let sum =', '', '', 'price + qty'].forEach((s, i) => { const y = 112 + i * 134; c.fillStyle = TONE.ink; mono(c, 88); c.fillText(s, 256, y); });
    c.fillStyle = TONE.bug; mono(c, 88); const w = c.measureText('x').width, y = 112 + 3 * 134;
    c.fillStyle = '#9e9d99'; c.fillRect(256 + 5.9 * w, y - 50, w * 1.2, 100); c.fillStyle = TONE.bug; c.fillText('+', 256 + 6 * w, y);
    p.t.needsUpdate = true;
  };
  g.write();
  return g;
}

/* ---- the bug ---- */
function limb(a, b, r) {
  const u = new THREE.Vector3(...a), v = new THREE.Vector3(...b), d = v.clone().sub(u), l = d.length();
  return new THREE.CapsuleGeometry(r, l, 3, 8).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(...u.add(v).multiplyScalar(.5).toArray());
}
const LEG = join([[limb([0, 0, 0], [.27, .11, .01], .046), TONE.ink], [limb([.27, .11, .01], [.41, -.17, -.02], .029), TONE.ink], [limb([.41, -.17, -.02], [.49, -.275, .01], .018), TONE.ink], [limb([.49, -.275, .01], [.54, -.285, .05], .011), TONE.ink],
  ...[.25, .45, .65, .85].map(k => [limb([.27 + .14 * k, .11 - .28 * k, 0], [.31 + .14 * k, .08 - .28 * k, .03], .006), TONE.ink])]);
const FEELER = join([...[0, 1, 2, 3, 4].map(i => { const q = i / 5, p = k => [.03 + .10 * k, .20 * Math.sin(k * 1.9), .08 + .34 * k]; return [limb(p(q), p(q + .17), .0165 - q * .006), TONE.ink]; }), [new THREE.SphereGeometry(.032, 10, 8), TONE.ink, at(.13, .19, .43, 0, 0, 0, .8, .8, 1.3)]]);
/* The shell of a ladybird: a dome that is cut along the middle, with seven spots. */
function shellPicture() {
  const p = picture(1024, 512), c = p.g, b = chart(1024, 512), q = b.g, rnd = seeded(5);
  const grad = c.createLinearGradient(0, 0, 0, 512); grad.addColorStop(0, '#d42a14'); grad.addColorStop(.35, '#c21f0e'); grad.addColorStop(.55, '#8d1408'); c.fillStyle = grad; c.fillRect(0, 0, 1024, 512); q.fillStyle = '#808080'; q.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 9000; i++) { const x = rnd() * 1024, y = rnd() * 512; q.fillStyle = `rgba(0,0,0,${rnd() * .28})`; q.beginPath(); q.arc(x, y, 1 + rnd() * 1.6, 0, 7); q.fill(); c.fillStyle = rnd() > .5 ? 'rgba(255,120,70,.05)' : 'rgba(60,0,0,.06)'; c.fillRect(x, y, 3, 2); }
  p.t.needsUpdate = b.t.needsUpdate = true;
  return [p.t, b.t];
}
function makeBug() {
  const g = new THREE.Group(), body = new THREE.Group(), ball = (a = 28, b = 18) => new THREE.SphereGeometry(1, a, b), ink = TONE.ink;
  const [skin, grain] = shellPicture(), gloss = o => new THREE.MeshPhysicalMaterial(Object.assign({ roughness: .32, clearcoat: 1, clearcoatRoughness: .06 }, o));
  const shine = gloss({ vertexColors: true, roughness: .38 }), dark = gloss({ color: '#121314' });
  /* two wing cases, each its own half dome */
  g.wings = [-1, 1].map(s => {
    const w = new THREE.Group(), geo = new THREE.SphereGeometry(1, 40, 26, s > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI, 0, Math.PI * .56), m = put(w, geo, gloss({ map: skin, bumpMap: grain, bumpScale: .35, side: THREE.DoubleSide }), s * .006, .08, -.16);
    m.scale.set(.44, .37, .62);
    for (const [x, z, r] of [[.21, .22, .085], [.27, -.16, .10], [.14, -.40, .075]]) { const y = Math.sqrt(Math.max(0, 1 - (x / .44) ** 2 - (z / .62) ** 2)) * .37, d = put(w, ball(20, 10), dark, s * (x + .004), .08 + y - .004, -.16 + z), n = new THREE.Vector3(s * x / .1936, y / .1369, z / .3844).normalize(); d.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n); d.scale.set(r, .012, r * 1.08); d.castShadow = false; }
    body.add(w); return w;
  });
  put(body, join([[ball(), ink, at(0, .02, -.14, 0, 0, 0, .385, .20, .57)], [ball(32, 20), ink, at(0, .115, .33, .12, 0, 0, .315, .215, .19)],
    ...[-1, 1].map(s => [ball(16, 10), '#e9e4d8', at(s * .225, .20, .40, .5, s * .5, s * -.7, .072, .02, .085)])]), shine);
  const head = new THREE.Group(); head.position.set(0, .09, .49);
  put(head, join([[ball(28, 18), ink, at(0, 0, 0, 0, 0, 0, .215, .165, .18)], [ball(14, 10), '#2b1d18', at(0, -.075, .13, 0, 0, 0, .10, .045, .07)], ...[-1, 1].map(s => [limb([s * .06, -.09, .16], [s * .10, -.15, .23], .016), ink])]), shine);
  g.eyes = [-1, 1].map(s => {
    const e = new THREE.Group(); e.position.set(s * .118, .085, .10);
    put(e, ball(24, 16), gloss({ color: '#efe9df', roughness: .12 })).scale.setScalar(.098);
    e.dot = put(e, ball(18, 12), gloss({ color: '#070707', roughness: .05 }), 0, 0, .058); e.dot.scale.setScalar(.054);
    e.lid = put(e, new THREE.SphereGeometry(.105, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), dark);
    e.children.forEach(x => x.castShadow = false);
    head.add(e); return e;
  });
  g.feelers = [-1, 1].map(s => { const f = new THREE.Group(); put(f, FEELER, shine).scale.x = s; f.position.set(s * .06, .11, .08); head.add(f); return f; });
  body.add(head); g.add(body);
  g.legs = [[.22, .55], [-.06, 0], [-.34, -.5]].flatMap(([z, a], i) => [-1, 1].map(s => {
    const l = new THREE.Group(), m = put(l, LEG, shine); m.scale.x = s;
    l.position.set(s * .24, .29, z); l.side = s; l.rest = -s * a; l.beat = (i + (s > 0)) % 2; g.add(l); return l;
  }));
  /* the soft dark patch where it stands */
  const p = picture(128, 128), q = p.g.createRadialGradient(64, 64, 6, 64, 64, 62); q.addColorStop(0, 'rgba(10,9,8,.62)'); q.addColorStop(1, 'rgba(10,9,8,0)'); p.g.fillStyle = q; p.g.fillRect(0, 0, 128, 128); p.t.needsUpdate = true;
  g.spot = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: p.t, transparent: true, depthWrite: false })); g.spot.position.set(0, .05, -.05); g.add(g.spot);
  g.body = body; g.head = head;
  return g;
}

/* ---- the page of requirements ---- */
const ASK = ['Price times quantity', 'Works on every device', 'Nothing old breaks'];
function makePage() {
  const g = new THREE.Group(), p = picture(900, 900);
  put(g, slab(9, 9, .3, .3, .05, 8), paint('#dad7d0', .6), 0, 4.6, 0);
  const face = put(g, sheet(8.8, 8.8, .25), new THREE.MeshStandardMaterial({ map: p.t, roughness: .8, emissive: '#fff', emissiveMap: p.t, emissiveIntensity: .3 }), 0, 4.6, .16); face.castShadow = false;
  g.write = () => {
    const c = p.g; c.fillStyle = TONE.paper; c.fillRect(0, 0, 900, 900); c.fillStyle = TONE.ink; c.textBaseline = 'middle'; c.textAlign = 'left';
    type(c, 88); c.fillText('A customer can pay', 60, 130); c.fillStyle = '#cfccc5'; c.fillRect(60, 226, 780, 4);
    ASK.forEach((s, i) => { const y = 350 + i * 150; tick(c, 98, y, 34, TONE.ink); c.fillStyle = TONE.ink; type(c, 62); c.fillText(s, 166, y + 3); });
    c.fillStyle = TONE.bug; type(c, 54, 600); c.fillText('No bugs.', 60, 805);
    p.t.needsUpdate = true;
  };
  g.write();
  return g;
}

/* ---- a gate across the road, with a shutter that comes down ---- */
const label = (text, w, h, size, colour = TONE.ink) => {
  const p = picture(512, Math.round(512 * h / w)), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: p.t, transparent: true, depthWrite: false }));
  m.write = () => { p.g.clearRect(0, 0, p.w, p.h); p.g.fillStyle = colour; p.g.textAlign = 'center'; p.g.textBaseline = 'middle'; type(p.g, size, 600); p.g.fillText(text, 256, p.h / 2 + size * .04); p.t.needsUpdate = true; };
  m.write();
  return m;
};
function makeGate(name, w, tall, wide, thick = .7) {
  const g = new THREE.Group(), side = (wide - w) / 2, grey = new THREE.MeshStandardMaterial({ color: '#a9a8a5', roughness: .42, metalness: .75 }), head = 1.5;
  const box = (a, b, c) => new THREE.BoxGeometry(a, b, c);
  put(g, join([[box(side, tall + head, thick), '#fff', at(-(w + side) / 2, (tall + head) / 2, 0)], [box(side, tall + head, thick), '#fff', at((w + side) / 2, (tall + head) / 2, 0)], [box(w, head, thick), '#fff', at(0, tall + head / 2, 0)]]), grey);
  g.blind = put(g, box(w, 1, .16).translate(0, -.5, 0), new THREE.MeshStandardMaterial({ color: '#77787a', roughness: .35, metalness: .85 }), 0, tall, 0);
  g.edge = put(g, box(w, .16, .3), paint(TONE.ink, .4), 0, tall, 0);
  g.light = new THREE.MeshStandardMaterial({ color: TONE.idle, roughness: .4 });
  put(g, box(w, .1, .06), g.light, 0, tall + .12, thick / 2 + .02).castShadow = false;
  const s = Math.min(w, 5); g.name = label(name, s, s / 4, 100); g.name.position.set(0, tall + .82, thick / 2 + .012); g.add(g.name);
  /* The gap left under the shutter. */
  g.gap = y => { y = Math.max(.08, y); g.blind.scale.y = Math.max(.001, tall - y); g.edge.position.y = y; };
  g.gap(tall - .1);
  return g;
}

/* ---- the lamp that searches ---- */
function makeLamp() {
  const g = new THREE.Group(), ink = lacquer('#1d1f21'), pole = put(g, new THREE.CylinderGeometry(.16, .26, 11, 16), ink, 0, 5.5, 0), head = new THREE.Group();
  pole.receiveShadow = false;
  put(head, new THREE.CylinderGeometry(1, .7, 1.5, 32).rotateX(Math.PI / 2), ink, 0, 0, .1);
  g.glass = new THREE.MeshBasicMaterial({ color: '#ffffff' }); put(head, new THREE.CircleGeometry(.9, 32), g.glass, 0, 0, .86).castShadow = false;
  const beam = new THREE.ConeGeometry(1, 1, 48, 1, true).translate(0, -.5, 0).rotateX(-Math.PI / 2), c = [];
  for (let i = 0; i < beam.attributes.position.count; i++) { const k = 1 - beam.attributes.position.getZ(i); c.push(1, 1, 1, Math.min(1, Math.max(0, k)) * .9 + .1); }
  beam.setAttribute('color', new THREE.Float32BufferAttribute(c, 4));
  g.beam = new THREE.Mesh(beam, new THREE.MeshBasicMaterial({ color: '#fffaf0', vertexColors: true, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  head.position.y = 11; head.add(g.beam); g.add(head); g.head = head;
  return g;
}

/* ---- magnifying lenses: one that follows the tracks, and a hundred on stands ---- */
const lensPaint = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .22, metalness: .55, clearcoat: .6, clearcoatRoughness: .1 });
function makeLens() {
  const g = new THREE.Group();
  put(g, join([[new THREE.TorusGeometry(1, .075, 12, 64), '#8f8d88'], [new THREE.CylinderGeometry(.06, .06, .34, 12), '#8f8d88', at(0, 1.2, 0)], [new THREE.CapsuleGeometry(.12, 1.4, 6, 16), TONE.ink, at(0, 2.1, 0)]]), lensPaint);
  const glass = put(g, new THREE.CircleGeometry(.97, 64), new THREE.MeshStandardMaterial({ color: '#fff', transparent: true, opacity: .22, roughness: .05, metalness: .2, depthWrite: false, side: THREE.DoubleSide }));
  glass.castShadow = glass.receiveShadow = false;
  return g;
}
const LOOK = join([[new THREE.TorusGeometry(.8, .085, 8, 32), '#777570'], [new THREE.CapsuleGeometry(.13, 1, 4, 10), TONE.ink, at(0, -1.45, 0)]]);
const LOOKGLASS = new THREE.CircleGeometry(.76, 28);

/* ---- a rubber stamp, the size of a house ---- */
const STAMP = join([
  [slab(3, 3, .7, .3, .06, 5).rotateX(Math.PI / 2), '#b5b1a9', at(0, .5, 0)], [new THREE.BoxGeometry(2.8, .16, 2.8), TONE.ink, at(0, .08, 0)],
  [new THREE.LatheGeometry([[.95, 0], [.8, .16], [.42, .5], [.32, 1], [.4, 1.35], [.68, 1.7], [.78, 2.1], [.66, 2.5], [.36, 2.72], [0, 2.8]].map(p => new THREE.Vector2(...p)), 32), TONE.body, at(0, .84, 0)]
]);

/* ---- the last door ---- */
const DOOR = { s: 209, w: 22, h: 37 };
function makeDoor() {
  const g = new THREE.Group(), { w, h } = DOOR, ink = paint(TONE.ink, .5, .1), box = (a, b, c) => new THREE.BoxGeometry(a, b, c);
  ink.fog = false;
  put(g, join([[box(2.4, h + 6, 2.6), '#fff', at(-w / 2 - 1.2, h / 2 + 3, 0)], [box(2.4, h + 6, 2.6), '#fff', at(w / 2 + 1.2, h / 2 + 3, 0)], [box(w, 6, 2.6), '#fff', at(0, h + 3, 0)]]), ink);
  const light = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: '#fffefa', fog: false, toneMapped: false })); light.position.set(0, h / 2, -.4); g.add(light); g.glow = light.material;
  g.edge = new THREE.MeshBasicMaterial({ color: '#fffefa', fog: false }); g.edge.toneMapped = false;
  put(g, join([[box(.14, h, .1), '#fff', at(-w / 2 + .07, h / 2, 1.32)], [box(.14, h, .1), '#fff', at(w / 2 - .07, h / 2, 1.32)], [box(w, .14, .1), '#fff', at(0, h - .07, 1.32)]]), g.edge).castShadow = false;
  g.name = label('Production', 17, 4.25, 84, '#fffefa'); g.name.material.fog = false; g.name.position.set(0, h + 3, 1.33); g.add(g.name);
  const p = picture(128, 256), c = p.g;
  const f = c.createLinearGradient(0, 0, 0, 256); f.addColorStop(0, 'rgba(255,254,250,.6)'); f.addColorStop(1, 'rgba(255,254,250,0)'); c.fillStyle = f; c.fillRect(0, 0, 128, 256);
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(w, 34), new THREE.MeshBasicMaterial({ map: p.t, transparent: true, depthWrite: false, fog: false })); spill.rotation.x = -Math.PI / 2; spill.position.set(0, .06, 17); g.add(spill);
  g.position.z = -DOOR.s;
  return g;
}

/* ---- where the bug ends up: a glass turned over it, and a card slid underneath ---- */
function makeJar() {
  const g = new THREE.Group(), pts = [[.99, -1.12], [1.02, -1.1], [1.0, .75], [.97, .98], [.86, 1.1], [0, 1.14]];
  /* Glass shows at its edges, where the eye looks along it. */
  const clear = new THREE.MeshPhysicalMaterial({ color: '#a9b4b4', transparent: true, roughness: .03, metalness: .1, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide });
  clear.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a = mix(.10, .85, pow(1. - abs(dot(normalize(vViewPosition), normal)), 2.4));'); };
  const shell = put(g, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 72), clear);
  shell.castShadow = shell.receiveShadow = false; shell.renderOrder = 3;
  g.rim = put(g, new THREE.TorusGeometry(1.0, .035, 10, 72).rotateX(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#d3dada', transparent: true, opacity: .7, roughness: .05, clearcoat: 1 }), 0, -1.1, 0);
  g.card = put(g, slab(2.7, 2.7, .05, .12, .02, 4).rotateX(-Math.PI / 2), paint('#efece5', .7), 0, -1.15, 0);
  return g;
}
function makeParcel() {
  const g = new THREE.Group(), p = picture(256, 256), c = p.g;
  put(g, slab(2.6, 2.6, 2.6, .18, .08, 5), paint('#f1efea', .6), 0, 1.4, 0);
  tick(c, 128, 128, 92); p.t.needsUpdate = true;
  for (const [x, z, a] of [[0, 1.306, 0], [-1.306, 0, -Math.PI / 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), new THREE.MeshBasicMaterial({ map: p.t, transparent: true, depthWrite: false })); m.position.set(x, 1.4, z); m.rotation.y = a; g.add(m); }
  return g;
}
