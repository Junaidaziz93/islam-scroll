/* The journey. Everything is a function of scroll position `t`:
   0 start, 1 yard, 2 CareCloud, 3 DPL, 4 Systems, 5 Convo, 6 students, 7 client, 8 end.
   Scrolling back therefore plays the story backwards. */
(() => {
const root = document.documentElement, canvas = document.getElementById('world');
const still = matchMedia('(prefers-reduced-motion: reduce)');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch { root.classList.add('nogl', 'on'); return; }
root.classList.add('live');
const small = innerWidth <= 700;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = small ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;

const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1, 1, 700);
scene.fog = new THREE.Fog('#ffb27a', 60, 330);
const paint = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
const lit = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
const RED = '#e2412b', CREAM = '#fff1dc', INK = '#1d2430', STEEL = '#8b97a5', PEACH = '#ffb98a';
const V = (x, y, z) => new THREE.Vector3(x, y, z), O = new THREE.Object3D();
const put = (mesh, i, x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => {
  O.position.set(x, y, z); O.rotation.set(rx, ry, rz);
  Array.isArray(s) ? O.scale.set(...s) : O.scale.setScalar(s);
  O.updateMatrix(); mesh.setMatrixAt(i, O.matrix);
};
const many = (geo, mat, n, cast = true) => {
  const m = new THREE.InstancedMesh(geo, mat, n);
  m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m;
};

/* ---------- Land ---------- */
const railZ = x => 5 * Math.sin(x * .013) + 1.6 * Math.sin(x * .034);
const railYaw = x => -Math.atan2(railZ(x + .5) - railZ(x - .5), 1);
const GAP = [300, 330], RIVER = 315;
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, z) => {
  const i = Math.floor(x), j = Math.floor(z), u = ramp(x - i, 0, 1), v = ramp(z - j, 0, 1);
  return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v);
};
function height(x, z) {
  const d = z - railZ(x), a = -d;
  let h = -.3;
  if (d < 0) {
    const town = Math.max(1 - ramp(x, 30, 70), ramp(x, 590, 640));
    h += ramp(a, 9, 55) * (2 + 8 * noise(x * .035, z * .035)) * (1 - town * (1 - ramp(a, 40, 80)));
    const r = 1 - Math.abs(2 * noise(x * .018 + 9, z * .022) - 1);
    h += ramp(a, 55, 150) * (8 + 58 * r * r + 9 * noise(x * .09, z * .09));
  } else h += ramp(d, 9, 26) * (2.2 * noise(x * .08, z * .08) - 2.6) - ramp(d, 25, 70) * 7;
  const river = 1 - ramp(Math.abs(x - RIVER - Math.sin(z * .03) * 9 * ramp(a, 10, 50)), 10, 19 + ramp(a, 20, 120) * 14);
  return lerp(h, -13, river * (1 - ramp(a, 110, 165)));
}
{
  const xs = [], zs = [];
  for (let x = -90; x <= 790; x += 3.4) xs.push(x);
  for (let z = -185; z <= 74; z += z > -40 && z < 30 ? 2.8 : 5) zs.push(z);
  let pos = [], col = [];
  const c = new THREE.Color(), jit = (i, j) => [(hash(i, j) - .5) * 1.4, (hash(j, i) - .5) * 1.4];
  const P = (i, j) => { const [a, b] = jit(i, j), x = xs[i] + a, z = zs[j] + b; return [x, height(x, z), z]; };
  const grass = new THREE.Color('#5f9a72'), dry = new THREE.Color('#9fb06a'), rock = new THREE.Color('#77698f'), snow = new THREE.Color('#fff4ec'), bank = new THREE.Color('#a5745f');
  const tri = (p, q, r) => {
    const y = (p[1] + q[1] + r[1]) / 3, x = p[0], z = p[2];
    const steep = Math.max(p[1], q[1], r[1]) - Math.min(p[1], q[1], r[1]);
    c.copy(grass).lerp(dry, noise(x * .05, z * .05));
    if (y > 11) c.lerp(rock, ramp(y, 11, 20));
    if (y > 34) c.lerp(snow, ramp(y + hash(x, z) * 6, 38, 44));
    if (y < 12 && steep > 3.2) c.lerp(bank, .8);
    c.offsetHSL(0, 0, (hash(x, y) - .5) * .035);
    for (const v of [p, q, r]) { pos.push(...v); col.push(c.r, c.g, c.b); }
  };
  /* built in slices, so only the slices in view are drawn */
  const slice = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    const land = new THREE.Mesh(g, paint); land.receiveShadow = true; scene.add(land); pos = []; col = [];
  };
  for (let i = 0; i < xs.length - 1; i++) {
    for (let j = 0; j < zs.length - 1; j++) {
      const a = P(i, j), b = P(i + 1, j), d = P(i, j + 1), e = P(i + 1, j + 1);
      tri(a, d, b); tri(b, d, e);
    }
    if (i % 24 === 23) slice();
  }
  if (pos.length) slice();
}
const water = new THREE.Mesh(new THREE.PlaneGeometry(110, 300), new THREE.MeshLambertMaterial({ color: '#3f8fa6' }));
water.rotation.x = -Math.PI / 2; water.position.set(RIVER, -10, -60); scene.add(water);

/* Trees, rocks, poles */
{
  const pine = new Kit().cyl(.18, .26, 1.4, '#6b4a3f', 0, .5, 0, 0, 0, 0, 6)
    .cyl(0, 1.55, 2.4, '#ffffff', 0, 2, 0, 0, 0, 0, 7).cyl(0, 1.25, 2.1, '#ffffff', 0, 3.3, 0, 0, .5, 0, 7).cyl(0, .85, 1.8, '#ffffff', 0, 4.6, 0, 0, 1, 0, 7).geo();
  const round = new Kit().cyl(.2, .3, 2, '#6b4a3f', 0, .8, 0, 0, 0, 0, 6).ball(1.6, '#ffffff', 0, 3, 0).ball(1.1, '#ffffff', .9, 2.4, .5).geo();
  const greens = ['#2f7d68', '#3c8f6b', '#256a63', '#58a06a'], warm = ['#f08a5d', '#f6b352', '#d95d4e', '#7fae62'];
  for (const [geo, n, set] of [[pine, 850, greens], [round, 260, warm]]) {
    const plots = Array.from({ length: 12 }, () => []); let i = 0, guard = 0;
    while (i < n && guard++ < 40000) {
      const x = rnd(-60, 760), front = rnd() < .16, z = railZ(x) + (front ? rnd(24, 46) : -rnd(13, 20 + 75 * rnd()));
      const y = height(x, z);
      if (y < -7 || y > 26 || (Math.abs(x - 13) < 24 && z > -28) || (x > 596 && !front) || [124, 206, 392, 556].some(k => Math.abs(x - k) < 15 && z > railZ(x) - 24 && z < railZ(x) + 40)) continue;
      if (noise(x * .06, z * .06) < .36) continue;
      const tree = [x, y - .2, z, rnd(0, 6), rnd(.75, 1.55), set[Math.floor(rnd(0, 4))]]; i++;
      if (!small || z > railZ(x) - 38 || i % 2) plots[clamp(Math.floor((x + 60) / 69), 0, 11)].push(tree);
    }
    for (const plot of plots) if (plot.length) {
      const m = many(geo, paint, plot.length); m.frustumCulled = true;
      plot.forEach(([x, y, z, ry, k, color], j) => { put(m, j, x, y, z, ry, k); m.setColorAt(j, new THREE.Color(color)); });
      m.computeBoundingSphere();
    }
  }
  const rocks = many(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: '#8d839c', flatShading: true }), 130);
  for (let i = 0; i < 130; i++) { const x = i < 60 ? RIVER + rnd(-20, 20) : rnd(-40, 700), z = railZ(x) + (rnd() < .5 ? -rnd(10, 50) : rnd(8, 26)); put(rocks, i, x, height(x, z), z, rnd(0, 6), [rnd(.4, 1.7), rnd(.4, 1.3), rnd(.4, 1.5)]); }
  const poles = many(new Kit().cyl(.1, .14, 7, '#5a4640', 0, 3.5, 0, 0, 0, 0, 6).box(.15, .15, 2, '#5a4640', 0, 6.4, 0).geo(), paint, 42);
  for (let i = 0; i < 42; i++) { const x = 44 + i * 17; put(poles, i, x, Math.abs(x - RIVER) < 19 || [124, 206, 392, 418, 440, 556, 662].some(k => Math.abs(x - k) < 25) ? -30 : -.3, railZ(x) - 4.4, railYaw(x)); }
}

/* Rails, sleepers and the bridge */
{
  const free = x => x < GAP[0] || x > GAP[1];
  const sl = [], rl = [];
  for (let x = -80; x < 780; x += 1.5) if (free(x)) sl.push(x);
  for (let x = -80; x < 780; x += 3) if (free(x) && free(x + 2.9)) rl.push(x + 1.5);
  const s = many(new Kit().box(.7, .22, 3.8, '#6a4b45').geo(), paint, sl.length, false);
  sl.forEach((x, i) => put(s, i, x, .02, railZ(x), railYaw(x)));
  const r = many(new Kit().box(3.04, .24, .18, '#c4ccd6', 0, .24, 1.1).box(3.04, .24, .18, '#c4ccd6', 0, .24, -1.1).geo(), paint, rl.length, false);
  rl.forEach((x, i) => put(r, i, x, 0, railZ(x), railYaw(x)));
}
const spans = [];
{
  const piers = new Kit();
  for (const x of [300, 310, 320, 330]) {
    const z = railZ(x);
    piers.box(2, 12.5, 5, '#c98d74', x, -7.2, z).box(2.6, .8, 5.6, '#e6b195', x, -1.1, z).box(3, 3, 6, '#a96f5d', x, -11.5, z);
  }
  scene.add(piers.mesh(paint));
  const span = new Kit().box(2.96, .5, 4.6, '#b8402f', 0, -.45, 0);
  for (const z of [-2.2, 2.2]) span.box(3, .22, .22, '#e2412b', 0, 2, z).box(.24, 2.4, .24, '#e2412b', -1.35, .8, z).box(3.5, .18, .16, '#e2412b', 0, .9, z, 0, 0, .7);
  for (const z of [-1.1, 1.1]) span.box(3, .24, .18, '#c4ccd6', 0, .24, z);
  for (const x of [-.75, .75]) span.box(.7, .22, 3.8, '#6a4b45', x, .02, 0);
  const g = span.geo();
  for (let i = 0; i < 10; i++) {
    const m = new THREE.Mesh(g, paint); m.castShadow = m.receiveShadow = true;
    m.userData = { x: GAP[0] + 1.5 + i * 3, from: V(rnd(-9, 9), rnd(5, 15), rnd(-14, 4)), spin: V(rnd(-2, 2), rnd(-2, 2), rnd(-2, 2)) };
    scene.add(m); spans.push(m);
  }
}

/* ---------- Places ---------- */
const crowd = [];
const person = (x, z, y, color, cheer = 0, s = 1) => crowd.push({ x, z, y, color, cheer, s, ph: rnd(0, 6), ry: rnd(-.5, .5) });
const shirts = ['#e2412b', '#ffb98a', '#2f8f86', '#5a3f86', '#ffffff', '#f6b352', '#3a78b8'];
function station(x, name, color, len = 22) {
  const z = railZ(x) - 7.2, k = new Kit();
  k.box(len, 1.2, 6.4, '#d9cfd6', 0, .2, 0).box(len, .16, .5, '#ffffff', 0, .84, 2.9);
  k.box(len * .62, .4, 4.6, color, 0, 6.3, -.8, .1).box(len * .62, .5, .3, '#ffffff', 0, 6.25, 1.5);
  for (const px of [-.27, .27]) k.cyl(.16, .16, 5.6, INK, len * px, 3.5, .6);
  k.box(len * .5, 4.6, 1.6, '#fbe9da', 0, 3.1, -2.2);
  for (const px of [-.17, 0, .17]) k.box(1.9, 2.3, .1, '#ffd98c', len * px, 3.3, -1.36);
  k.box(4, .22, .8, '#8a5a48', len * .38, 1.4, -.6);
  const g = new THREE.Group(); g.add(k.mesh(paint));
  const board = sign(name, 9, 1.7, '#ffffff', INK); board.position.set(0, 7.7, 1.5); g.add(board);
  g.position.set(x, 0, z); g.rotation.y = railYaw(x); scene.add(g);
}
station(124, 'CareCloud', '#2f8f86');
station(206, 'DPL', '#c93a25');
station(392, 'Convo', '#5a3f86', 18);
{ /* grandstand for the students */
  const g = new THREE.Group(), k = new Kit();
  for (let i = 0; i < 5; i++) k.box(40, 2 + i * 1.5, 1.7, i % 2 ? '#d9cfd6' : '#fff1dc', 0, (2 + i * 1.5) / 2 - .4, -5.6 - i * 1.7);
  k.box(41, 14, 1, '#b8402f', 0, 6.4, -14.3).box(42, .5, 7, RED, 0, 13.6, -11.6, .14);
  for (const x of [-20, -7, 7, 20]) k.box(.35, 12, .35, INK, x, 7, -13.6);
  g.add(k.mesh(paint)); const b = sign('SQA ZeroToHero', 17, 2.7, '#ffffff', INK); b.position.set(0, 14.9, -8.6); g.add(b);
  g.position.set(556, 0, railZ(556)); g.rotation.y = railYaw(556); scene.add(g); g.updateWorldMatrix(true, false);
  for (let i = 0; i < 100; i++) { const row = Math.floor(i / 20), v = g.localToWorld(V((i % 20) * 1.92 - 18.3 + rnd(-.3, .3), 0, -5.5 - row * 1.7)); person(v.x, v.z, 1.6 + row * 1.5, shirts[Math.floor(rnd(0, 7))], 6, 1.1); }
}
station(662, 'Client', '#0f5a5e', 46);
for (const [x, n] of [[124, 4], [206, 4]]) for (let i = 0; i < n; i++) person(x + rnd(-9, 9), railZ(x) - rnd(5.4, 7), .8, shirts[Math.floor(rnd(0, 7))]);
{ /* the client and their team */
  for (let i = 0; i < 16; i++) person(642 + i * 2.5 + rnd(-.4, .4), railZ(662) - rnd(4.8, 7), .8, shirts[i % 7], 7);
}
const yard = new THREE.Group(); scene.add(yard);
{
  const x = 13.5, z = railZ(x), k = new Kit();
  /* gantry */
  for (const dx of [-5, 5]) for (const dz of [-4.6, 4.6]) k.box(.6, 14, .6, '#f6b352', x + dx, 6.7, z + dz);
  for (const dz of [-4.6, 4.6]) k.box(11, .8, .8, '#f6b352', x, 13.6, z + dz);
  k.box(1.6, 1, 10.4, '#d98a2b', x, 14.3, z);
  /* workshop */
  k.box(26, 1, 12, '#d9cfd6', -6, .1, z - 13).box(20, 8, 8, '#7b5c8e', -7, 4.5, z - 14).box(21.4, .8, 9.4, '#54406f', -7, 8.8, z - 14);
  for (let i = 0; i < 5; i++) k.box(2.6, 3, .2, '#ffd98c', -14.4 + i * 3.8, 5, z - 9.95);
  for (const [cx, cy, c] of [[8, 1.6, '#f08a5d'], [10.6, 1.4, '#2f8f86'], [9, 3.8, '#fff1dc'], [20, 1.4, '#c93a25'], [22.4, 1.6, '#f6b352']]) k.box(2.2, 2.2, 2.2, c, cx, cy, z - 10);
  /* desk with laptops */
  k.box(7, .2, 2, '#fff1dc', -4, 1.9, z - 7.4).box(.2, 1.4, 1.8, INK, -7, 1.2, z - 7.4).box(.2, 1.4, 1.8, INK, -1, 1.2, z - 7.4);
  for (const lx of [-6, -4, -2]) k.box(.9, .65, .06, '#bfe9ff', lx, 2.4, z - 7.6, -.2);
  yard.add(k.mesh(paint));
  const b = sign('Build yard', 9, 1.7, '#ffffff', INK); b.position.set(-7, 9.9, z - 9.2); yard.add(b);
  for (const lx of [-6, -4, -2]) person(lx, z - 8.7, .5, shirts[Math.floor(rnd(0, 6))]);
  person(4, z - 6, -.2, '#ffffff'); person(6, z - 6.6, -.2, '#2f8f86');
}
const cable = new Kit().cyl(.07, .07, 1, INK, 0, .5, 0, 0, 0, 0, 6).mesh(paint); scene.add(cable);
{ /* the client's city */
  const k = new Kit(), tones = ['#f7d9c4', '#f08a5d', '#8fc1d4', '#ffffff', '#5a7fa8', '#ffcf8f'];
  for (let i = 0; i < 40; i++) {
    const x = 604 + (i % 20) * 8.4 + rnd(-2, 2), z = railZ(x) - (i < 20 ? rnd(24, 30) : rnd(42, 56)), w = rnd(5, 8), h = i < 20 ? rnd(5, 11) : rnd(9, 24), c = tones[i % 6];
    k.box(w, h, 6, c, x, h / 2 - .5, z).box(w + .5, .6, 6.5, '#ffffff', x, h - .4, z);
    for (let y = 3; y < h - 2; y += 2.7) for (let n = -1; n < 2; n++) k.box(w * .19, 1.4, .1, '#3d6d8c', x + n * w * .29, y, z + 3.04);
  }
  scene.add(k.mesh(paint));
}

/* Test gates */
const GATES = [408, 428, 448], curtains = [];
['Playwright', 'TypeScript', 'Cucumber'].forEach((name, i) => {
  const g = new THREE.Group(), k = new Kit();
  for (const z of [-4.8, 4.8]) k.box(1.7, 11.4, 1.3, '#ffffff', 0, 5.4, z).box(1.8, .5, 1.4, '#12b886', 0, 9.2, z).box(2.6, 1, 2.2, INK, 0, .1, z);
  k.box(1.9, 2.4, 11, '#ffffff', 0, 12, 0);
  g.add(k.mesh(paint));
  for (const s of [1, -1]) { const b = sign(name, 9.6, 1.8, '#ffffff', INK, .74); b.position.set(s * .97, 12, 0); b.rotation.y = s * Math.PI / 2; g.add(b); }
  const top = sign(name, 8, 1.7, '#12b886', '#062b20', .7); top.position.set(0, 14.6, 5.6); g.add(top);
  const c = new THREE.Mesh(new THREE.BoxGeometry(.35, 10.6, 8.4), new THREE.MeshBasicMaterial({ color: '#4dffc3', transparent: true, opacity: .4, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  c.position.y = 5.5; g.add(c); curtains.push(c);
  g.position.set(GATES[i], 0, railZ(GATES[i])); g.rotation.y = railYaw(GATES[i]); scene.add(g);
});

/* ---------- Train ---------- */
const wheel = many(new Kit().cyl(1, 1, .3, INK, 0, 0, 0, Math.PI / 2, 0, 0, 16).cyl(.74, .74, .34, '#ffffff', 0, 0, 0, Math.PI / 2, 0, 0, 16).cyl(.22, .22, .4, RED, 0, 0, 0, Math.PI / 2)
  .box(1.5, .2, .37, RED, 0, 0, 0).box(.2, 1.5, .37, RED, 0, 0, 0).geo(), paint, 60);
const cars = [];
function car(off, wheels) { const g = new THREE.Group(); scene.add(g); const c = { g, off, wheels }; cars.push(c); return c; }
const loco = car(5.5, [[-3.4, 1.05], [-.9, 1.05], [1.6, 1.05], [3.9, .62]]);
{
  const k = new Kit(), q = Math.PI / 2;
  k.box(10.6, .6, 2.5, INK, 0, 1.4, 0);
  k.cyl(1.45, 1.45, 6.4, RED, 1.5, 3.25, 0, 0, 0, q, 20).cyl(1.5, 1.5, .8, INK, 4.9, 3.25, 0, 0, 0, q, 20).cyl(1.05, 1.05, .1, '#e8b04a', 5.33, 3.25, 0, 0, 0, q, 20);
  for (const x of [-.8, 1.3, 3.4]) k.cyl(1.49, 1.49, .22, '#e8b04a', x, 3.25, 0, 0, 0, q, 20);
  k.cyl(.52, .36, 1.7, INK, 3.9, 5.3, 0).cyl(.72, .52, .4, '#e8b04a', 3.9, 6.25, 0);
  k.cyl(.5, .5, .8, '#e8b04a', 1.8, 4.9, 0).ball(.5, '#e8b04a', 1.8, 5.3, 0).cyl(.36, .36, .7, INK, .1, 4.85, 0);
  k.box(3, 3.6, 2.9, RED, -3.4, 3.4, 0).box(3.7, .3, 3.4, INK, -3.4, 5.4, 0).box(3.04, .3, 2.96, CREAM, -3.4, 2.7, 0);
  for (const z of [1.47, -1.47]) k.box(1.5, 1.2, .06, '#ffe2a0', -3.4, 4.1, z);
  k.box(1.1, .9, 2.4, INK, 5.6, .9, 0, 0, 0, .5).box(.4, .5, 2.7, RED, 5.5, 1.5, 0);
  k.cyl(.36, .36, .4, CREAM, 5.45, 4.6, 0, 0, 0, q);
  k.box(5.4, .22, .16, STEEL, -.9, 1.05, 1.55);
  loco.g.add(k.mesh(paint));
}
const flat = c => new Kit().box(9, .5, 2.9, INK, 0, 1.3, 0).box(9.1, .3, 3, c, 0, 1.65, 0).box(1.4, .2, .3, STEEL, 5, 1.1, 0);
const W4 = [[-2.9, .62], [2.9, .62]];
const build = car(16.5, W4); build.g.add(flat(CREAM).mesh(paint));
const skills = [['Root cause', '#2f8f86', 2.42], ['DEV, QA, UAT', '#7a55ad', 3.42], ['Selenium', '#e88a3a', 4.72], ['Playwright', '#12936d', 5.72], ['Mentoring', '#3a78b8', 6.4]].map(([name, color, at], i) => {
  const c = car(26.5 + 10 * i, W4); c.at = at;
  const k = flat(CREAM).box(8.4, 3, 2.8, color, 0, 3.3, 0).box(8.8, .3, 3.2, INK, 0, 4.9, 0);
  for (const x of [-4, 4]) k.box(.3, 3, 3, CREAM, x, 3.3, 0);
  c.g.add(k.mesh(paint));
  for (const s of [1, -1]) { const b = sign(name, 7.2, 1.9, color, '#ffffff', .66); b.position.set(0, 3.3, s * 1.43); if (s < 0) b.rotation.y = Math.PI; c.g.add(b); }
  return c;
});

/* The crate, whose sides fold open on delivery */
const crate = new THREE.Group(), sides = []; scene.add(crate);
{
  const panel = () => { const k = new Kit().box(3.9, 3.7, .2, '#f3c27f', 0, 1.9, 0); for (const y of [.25, 3.55]) k.box(4, .45, .3, '#b9763f', 0, y, .02); for (const x of [-1.8, 1.8]) k.box(.45, 3.7, .32, '#b9763f', x, 1.9, .02); return k; };
  for (let i = 0; i < 4; i++) {
    const g = new THREE.Group(), p = new THREE.Group(); g.rotation.y = i * Math.PI / 2; p.position.z = 1.9; p.add(panel().mesh(paint));
    const b = sign('v1.0', 2.8, 1.5, '#f3c27f', '#6b2f14', .8); b.position.set(0, 1.9, .14); p.add(b);
    g.add(p); crate.add(g); sides.push(p);
  }
}
const lid = new Kit().box(4.2, .3, 4.2, '#b9763f').box(4.3, .2, 1, '#f3c27f', 0, .1, 0).mesh(paint); crate.add(lid);
const release = new THREE.Group(); scene.add(release);
{
  const k = new Kit().box(8, 5.4, .4, '#ffffff').box(8, .9, .5, RED, 0, 2.3, .02);
  for (const x of [-3.5, -3, -2.5]) k.ball(.16, '#ffffff', x, 2.3, .3);
  k.box(3, .4, .1, INK, -1.9, 1, .22).box(3, .25, .1, '#c8d0d8', -1.9, .3, .22).box(2.4, .25, .1, '#c8d0d8', -2.2, -.2, .22).box(1.8, .7, .1, PEACH, -2.5, -1.4, .22);
  release.add(k.mesh(paint));
  const t = new THREE.Mesh(new THREE.CircleGeometry(1.5, 32), new THREE.MeshBasicMaterial({ map: tickTexture(), transparent: true })); t.position.set(2, -.4, .3); release.add(t);
}

/* The inspector rides beside the crate */
const inspector = new THREE.Group(); build.g.add(inspector);
inspector.position.set(3.4, 1.8, .7);
inspector.add(new Kit().box(.34, .9, .36, INK, -.2, .45, 0).box(.34, .9, .36, INK, .2, .45, 0).cyl(.42, .5, 1.25, '#ff7a2f', 0, 1.5, 0).box(.98, .14, .98, '#fff3a8', 0, 1.45, 0, 0, .78)
  .ball(.42, '#c98d66', 0, 2.45, 0).cyl(.46, .46, .28, RED, 0, 2.72, 0).box(.5, .08, .6, RED, 0, 2.62, .5).box(.2, .2, .9, '#ff7a2f', .45, 1.85, .4).cyl(.16, .1, .5, INK, .45, 1.85, .95, Math.PI / 2).mesh(paint));
const beamMat = new THREE.MeshBasicMaterial({ color: '#fff0b8', vertexColors: true, transparent: true, opacity: .3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
const beamGeo = new THREE.CylinderGeometry(1, .1, 1, 20, 8, true); beamGeo.translate(0, .5, 0); beamGeo.rotateX(Math.PI / 2);
{ const z = beamGeo.attributes.position, c = []; for (let i = 0; i < z.count; i++) { const v = Math.pow(1 - z.getZ(i), 1.3); c.push(v, v, v); } beamGeo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); }
const beam = new THREE.Mesh(beamGeo, beamMat), head = new THREE.Mesh(beamGeo, beamMat.clone()); scene.add(beam, head);
const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#ffe3a0', blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); scene.add(glow);
const lamp = new THREE.PointLight('#ffd9a0', 0, 46, 1.4); scene.add(lamp);

/* ---------- Bugs ---------- */
const bugGeo = (() => {
  const k = new Kit(), S = '#6d1f5e', D = '#2a1230', E = '#ff4d6d';
  k.ball(.8, S, -.25, .62, 0, [1.25, .75, 1], 2).ball(.5, D, .85, .55, 0, [.9, .8, 1], 1).box(1.7, .05, .07, D, -.25, 1.22, 0);
  for (const [x, z] of [[-.7, .5], [-.1, .6], [-.7, -.5], [-.1, -.6]]) k.ball(.17, E, x, 1.02, z, [1, .5, 1]);
  for (const s of [1, -1]) {
    k.ball(.17, '#fff', 1.14, .74, .24 * s).ball(.1, D, 1.27, .76, .26 * s);
    k.box(.7, .06, .06, D, 1.35, 1.05, .2 * s, 0, 0, .7);
    for (const x of [-.8, -.2, .4]) k.box(.09, .09, .75, D, x, .55, .95 * s, .4 * s).box(.09, .6, .09, D, x, .22, 1.35 * s, -.3 * s);
  }
  return k.geo();
})();
const bugMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: '#5a1038', emissiveIntensity: .6 });
const bugs = [];
/* off: distance behind the engine's nose. at: scroll moment it is caught. gate: x of the gate that catches it. */
const bug = o => bugs.push({ y: 1.8, z: 0, s: 1, ry: rnd(-.7, .7), ph: rnd(0, 9), fly: V(rnd(-30, 26), rnd(10, 26), rnd(-26, 6)), ...o });
bug({ off: 17.1, y: 5.75, z: .6, from: 1.72, at: 2.12, tag: 'Null value' });
bug({ off: 18.6, y: 5.75, z: -.9, from: 1.8, at: 2.26, tag: 'Broken link' });
bug({ off: 5.8, y: 4.7, z: .5, s: .9, from: 1.86, at: 2.4, tag: 'Timeout' });
bug({ off: 26, y: 5.05, z: .4, from: 2.72, at: 3.08, tag: 'Works in DEV' });
bug({ off: 17.5, y: 5.75, z: .5, from: 2.76, at: 3.22, tag: 'Fails in QA' });
bug({ off: 8.6, y: 5.55, z: .2, from: 2.8, at: 3.36, tag: 'Lost in UAT' });
[[1, .4], [4, -.6], [6, .8], [8, 0]].forEach(([i, z], n) => bug({ x: GAP[0] + 1.5 + i * 3, y: .4, z: z * 2, s: 1.35, from: 3.5, at: 3.86 + n * .11, tag: ['Off by one', 'It broke again', 'Race condition', 'Flaky'][n] }));
for (let i = 0; i < 24; i++) {
  const off = 3 + i * 1.95, top = off < 6.6 ? 4.65 : off < 10.5 ? 5.55 : off < 14.4 ? 1.8 : off < 18.6 ? 5.75 : off < 21.6 ? 1.8 : 5.05;
  bug({ off, y: top, z: rnd(-.9, .9), s: rnd(.75, 1.15), from: 4.56 + i * .008, at: 9, gate: GATES[i % 3], big: true });
}
const tickTex = tickTexture(), SH = 9;
const shards = many(new THREE.TetrahedronGeometry(.32), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }), bugs.length * SH, false);
const boxGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(3.3, 2.1, 3.3));
bugs.forEach((b, i) => {
  b.m = new THREE.Mesh(bugGeo, bugMat); b.m.castShadow = true;
  b.box = new THREE.LineSegments(boxGeo, new THREE.LineBasicMaterial({ color: RED, fog: false }));
  b.tick = new THREE.Sprite(new THREE.SpriteMaterial({ map: tickTex, depthTest: false, fog: false }));
  scene.add(b.m, b.box, b.tick);
  if (b.tag) {
    const s = sign(b.tag, 6, 1.25, RED, '#ffffff', .66); signs.push(() => 0);
    b.label = new THREE.Sprite(new THREE.SpriteMaterial({ map: s.material.map, depthTest: false, fog: false })); scene.add(b.label);
  }
  const pal = ['#4dffc3', '#ffffff', '#ff8fa8', '#6d1f5e'];
  b.sh = Array.from({ length: SH }, (_, j) => { shards.setColorAt(i * SH + j, new THREE.Color(pal[j % 4])); return V(rnd(-1, 1), rnd(.1, 1.2), rnd(-1, 1)).normalize().multiplyScalar(rnd(2.5, 5)); });
});

/* ---------- Crowd, smoke, confetti ---------- */
const bodies = many(new Kit().cyl(.3, .42, 1.15, '#ffffff', 0, .95, 0, 0, 0, 0, 9).geo(), paint, crowd.length);
const legs = many(new Kit().cyl(.3, .3, .5, INK, 0, .25, 0, 0, 0, 0, 8).geo(), paint, crowd.length);
const heads = many(new Kit().ball(.34, '#ffffff', 0, 1.85, 0, 1, 1).geo(), paint, crowd.length);
const hair = many(new Kit().ball(.36, INK, 0, 1.96, -.06, [1, .8, 1], 1).geo(), paint, crowd.length);
const arms = many(new Kit().box(.17, .95, .17, '#ffffff', .52, 1.75, 0, 0, 0, -.45).box(.17, .95, .17, '#ffffff', -.52, 1.75, 0, 0, 0, .45).geo(), paint, crowd.length);
const skins = ['#f2c39b', '#c98d66', '#8a5a3d', '#e0a878'];
crowd.forEach((p, i) => { const c = new THREE.Color(p.color); bodies.setColorAt(i, c); arms.setColorAt(i, c); heads.setColorAt(i, new THREE.Color(skins[i % 4])); });

const puffs = many(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#8f8f9a', emissiveIntensity: .35, flatShading: true }), 16, false);
const CONF = 260, conf = many(new THREE.PlaneGeometry(.42, .26), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), CONF, false);
const cf = Array.from({ length: CONF }, (_, i) => { conf.setColorAt(i, new THREE.Color(['#e2412b', '#ffffff', '#f6b352', '#12b886', '#3a78b8'][i % 5])); return [rnd(-24, 24), rnd(0, 1), rnd(-9, 9), rnd(0, 6)]; });

/* ---------- Sky and light ---------- */
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sun: { value: V(0, 0, -1) }, sunC: { value: new THREE.Color() }, disc: { value: .05 }, night: { value: 0 } },
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform vec3 top,low,sun,sunC;uniform float disc,night;
    float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
    void main(){vec3 n=normalize(d);float y=clamp(n.y*2.1+.04,0.,1.);vec3 c=mix(low,top,pow(y,.72));
    float a=distance(n,normalize(sun));c+=sunC*.42*exp(-a*5.);c=mix(c,sunC,1.-smoothstep(disc,disc+.004,a));
    vec3 g=floor(n*130.);float s=step(.9965,h(g))*smoothstep(.45,.1,length(fract(n*130.)-.5));c+=s*night*smoothstep(.05,.3,n.y);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }`
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 20), skyMat); sky.frustumCulled = false; scene.add(sky);
const sun = new THREE.DirectionalLight('#fff', 2), hemi = new THREE.HemisphereLight('#fff', '#567', 1.5); scene.add(sun, sun.target, hemi);
sun.castShadow = true; sun.shadow.mapSize.setScalar(innerWidth <= 700 ? 1024 : 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .06;
Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 40, bottom: -40, near: 1, far: 170 });

/*          t    sky top    horizon    disc       key light  key  fill ground    disc x,y,size  stars */
const day = [
  [0,   '#4a3a7c', '#ffac78', '#fff0c4', '#ffc38f', 2.7, 1.7, '#7a6a8c', [-.1, .17, .085], 0],
  [1.4, '#43347a', '#fb8f74', '#ffe0a8', '#ffad85', 2.4, 1.6, '#6d5f8a', [-.1, .1, .085], 0],
  [2.6, '#2f2a63', '#c56b83', '#ffb08c', '#ff9f98', 1.6, 1.4, '#5a5585', [-.2, -.1, .07], .3],
  [3.8, '#0f2c46', '#3d8094', '#f2f6e0', '#a9d8ee', 1.15, 1.0, '#2c4a60', [.25, .27, .045], .9],
  [4.8, '#150f2c', '#4a3a68', '#cfc2e6', '#a896e6', .85, .95, '#332c55', [.4, .3, .035], .7],
  [5.5, '#2b2a5c', '#a9688f', '#ffd0a0', '#d89cc4', 1.15, 1.15, '#4a4272', [.3, -.1, .06], .4],
  [6,   '#5d7fc0', '#ffc49c', '#fff6d6', '#ffd3a6', 2.7, 1.9, '#8a7f96', [.24, .12, .08], 0],
  [7,   '#3f9ad8', '#d6f0fb', '#ffffff', '#fff3dc', 3, 2.1, '#8fa39a', [.3, .42, .05], 0],
  [8,   '#3f9ad8', '#d6f0fb', '#ffffff', '#fff3dc', 3, 2.1, '#8fa39a', [.3, .42, .05], 0]
].map(r => r.map((v, i) => i && typeof v === 'string' ? new THREE.Color(v) : v));
function light(t) {
  let i = 0; while (i < day.length - 2 && t > day[i + 1][0]) i++;
  const a = day[i], b = day[i + 1], k = clamp((t - a[0]) / (b[0] - a[0])), u = skyMat.uniforms;
  u.top.value.lerpColors(a[1], b[1], k); u.low.value.lerpColors(a[2], b[2], k); u.sunC.value.lerpColors(a[3], b[3], k);
  scene.fog.color.copy(u.low.value); sun.color.lerpColors(a[4], b[4], k);
  sun.intensity = lerp(a[5], b[5], k); hemi.intensity = lerp(a[6], b[6], k);
  hemi.color.copy(u.low.value).lerp(new THREE.Color('#fff'), .45); hemi.groundColor.lerpColors(a[7], b[7], k);
  u.sun.value.set(lerp(a[8][0], b[8][0], k), lerp(a[8][1], b[8][1], k), -1); u.disc.value = lerp(a[8][2], b[8][2], k);
  u.night.value = lerp(a[9], b[9], k);
  return ramp(t, 2.2, 3.4) * (1 - ramp(t, 5.6, 6));
}

/* ---------- Choreography ---------- */
const trainAt = track([[0, 30], [.95, 30], [1.5, 78], [2, 122], [2.45, 144], [3, 203], [3.45, 230], [4, 283], [4.36, 292], [4.75, 352], [5.05, 400], [5.4, 446], [5.8, 512], [6.1, 557], [6.45, 580], [7, 664], [7.4, 675], [8, 684]]);
const cam = [ /* t, look ahead, look height, then camera offset x, y, z. Slow drifts only: no swinging about. */
  [0, -12, 8, 15, 3.4, 40], [1, -12, 5.8, 9, 4.2, 32], [2, -14, 4.8, 8, 5.4, 29], [3, -15, 4.8, 5, 6, 30],
  [3.75, 6, 2.6, 3, 9, 39], [4.25, 13, 2, 6, 10.5, 42], [4.85, -11, 4.4, 14, 7.5, 36], [5.3, -19, 5, 17, 8.5, 41],
  [5.75, -22, 5, 10, 8, 40], [6.25, -18, 5.4, 8, 7, 35], [7, -14, 6, 9, 5.4, 34], [7.4, -16, 7, 4, 6, 37], [8, -26, 9, -6, 12, 54]
];
const [look, lookY, cx, cy, cz] = [1, 2, 3, 4, 5].map(i => track(cam.map(k => [k[0], k[i]])));

let dirty = true, quality = 1, slow = 0, density = 0, W = 1, H = 1, phone = false, tops = [];
const stops = [...document.querySelectorAll('.stop')], rest = document.getElementById('rest');
const links = [...document.querySelectorAll('#line a')], line = document.getElementById('line'), count = document.querySelector('#count b');
function size() {
  dirty = true; phone = innerWidth <= 700;
  const w = canvas.clientWidth, h = canvas.clientHeight, ratio = Math.min(devicePixelRatio, phone ? 1.5 : 1.75) * quality;
  /* phones fire resize whenever the address bar moves: only rebuild the picture when its size really changed */
  if (w !== W || h !== H || ratio !== density) { W = w; H = h; density = ratio; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); }
  camera.aspect = W / H; camera.fov = phone ? 46 : 36;
  tops = [...stops, rest].map(e => e.getBoundingClientRect().top + scrollY);
}
const scrollT = () => { let i = 0; while (i < 7 && scrollY >= tops[i + 1]) i++; return clamp(i + (scrollY - tops[i]) / (tops[i + 1] - tops[i]), 0, 8); };

const tmp = V(), aim = V(), handW = V(), eye = V();
function draw(t, time) {
  const s = trainAt(t), dark = light(t);
  /* cars */
  let w = 0;
  for (const c of cars) {
    let x = s - c.off;
    if (c.at) { const k = ramp(t, c.at - .42, c.at); x -= 46 * (1 - k); c.g.visible = t > c.at - .42; }
    const bump = c.at ? Math.sin(clamp((t - c.at) / .1) * Math.PI) * .12 : 0;
    const jig = Math.sin(x * .8) * .02;
    c.x = x + bump; c.g.position.set(c.x, jig, railZ(x)); c.g.rotation.set(0, railYaw(x), Math.sin(x * .9) * .004);
    for (const [wx, r] of c.wheels) for (const z of [1.2, -1.2]) put(wheel, w++, c.x + wx, c.g.visible ? .36 + r : -50, railZ(c.x + wx) + z, railYaw(x), r, 0, -(c.x / r) % 6.283);
  }
  wheel.count = w; wheel.instanceMatrix.needsUpdate = true;

  /* crate: lowered by the gantry, opened by the client */
  const drop = 1 - ramp(t, .35, .95), open = ramp(t, 7.1, 7.4);
  crate.position.set(build.x - (drop ? 0 : 1), build.g.position.y + 1.8 + drop * 5.2, build.g.position.z);
  crate.position.x = build.x - 1; crate.rotation.y = build.g.rotation.y + drop * .35 * Math.sin(time * .7 + 1);
  sides.forEach(p => p.rotation.x = open * 1.75);
  lid.position.set(open * 5, 3.95 + Math.sin(open * 3.1) * 7 - open * 5, -open * 9); lid.rotation.z = open * 4;
  cable.visible = t < 1.3;
  { const y0 = drop > 0 ? crate.position.y + 4 : lerp(7, 12, ramp(t, .95, 1.2)); cable.position.set(12.5, y0, railZ(12.5)); cable.scale.y = 14 - y0; }
  const out = ramp(t, 7.18, 7.6);
  release.visible = out > 0; release.scale.setScalar(Math.max(.001, back(out)) * 1.05);
  release.position.set(crate.position.x, 3 + out * 6.6 + Math.sin(time * 1.4) * .15, crate.position.z + .4); release.rotation.y = (1 - out) * -4 + Math.sin(time * .8) * .06;

  /* bridge */
  spans.forEach((m, i) => {
    const u = m.userData, k = back(clamp((t - 3.72 - i * .05) / .16)), q = 1 - k;
    m.position.set(u.x + u.from.x * q, u.from.y * q + Math.sin(time + i) * .3 * clamp(q), railZ(u.x) + u.from.z * q);
    m.rotation.set(u.spin.x * q, railYaw(u.x) + u.spin.y * q, u.spin.z * q);
  });

  /* bugs */
  let caught = 0, burst = false, target = null, near = 9;
  bugs.forEach((b, i) => {
    let x = b.x ?? s - b.off, y = b.y, z = railZ(x) + b.z;
    const f = b.gate ? (x - b.gate) / 7 : (t - b.at) / .17, land = clamp((t - b.from) / .3);
    const on = land > 0 && f < 1.4;
    if (f > 0 && (!b.gate || t > 4.5)) caught++;
    b.m.visible = on && f < .12; b.box.visible = b.tick.visible = on; if (b.label) b.label.visible = on;
    if (on) {
      const fly = Math.pow(1 - land, 1.6);
      x += b.fly.x * fly; y += b.fly.y * fly; z += b.fly.z * fly;
      const wig = Math.sin(time * 9 + b.ph), up = fly * 3 * Math.sin(land * 20 + b.ph);
      b.m.position.set(x, y + Math.abs(wig) * .07, z + up); b.m.rotation.set(up * .15, b.ry + wig * .09, fly * .8);
      b.m.scale.setScalar(b.s * (1 - ramp(f, 0, .12)));
      const lock = b.gate ? ramp(f, -.55, -.2) : ramp(f, -1.3, -.5), pop = Math.sin(clamp(f / 1.35) * Math.PI);
      b.box.position.set(x, y + .8, z); b.box.scale.setScalar(b.s * lerp(2.1, 1, lock) * (1 + clamp(f) * .5)); b.box.visible = lock > 0 && f < .6;
      b.box.material.color.set(f > 0 ? '#4dffc3' : RED);
      b.tick.visible = f > 0 && f < 1.35; b.tick.position.set(x, y + 1.4 + clamp(f) * 3, z); b.tick.scale.setScalar(Math.max(.01, pop * 2.1));
      if (b.label) { b.label.visible = lock > .02 && f < .25; b.label.position.set(x, y + 3.2, z); b.label.scale.set(5.6 * lock, 1.17 * lock, 1); }
      if (f < .05 && f > -2.2 && Math.abs(f) < near && (b.off === undefined || Math.abs(b.off - 13) < 13)) { near = Math.abs(f); target = b; aim.set(x, y + .6, z); }
    }
    const live = on && f > 0 && f < 1.2;
    if (live || b.burst !== false) b.sh.forEach((v, j) => {
      const q = clamp(f / 1.2);
      put(shards, i * SH + j, live ? x + v.x * q * 1.6 : 0, live ? y + .7 + v.y * q * 1.5 - q * q * 3 : -60, live ? z + v.z * q * 1.6 : 0, q * 7 + j, live ? 1.3 * (1 - q) + .01 : .001, q * 5);
    });
    if (live || b.burst !== false) burst = true;
    b.burst = live;
  });
  if (burst) shards.instanceMatrix.needsUpdate = true;
  if (count.textContent !== String(caught)) count.textContent = caught;

  /* inspector and lamps */
  inspector.updateWorldMatrix(true, false); handW.set(.45, 1.85, 1.2).applyMatrix4(inspector.matrixWorld);
  if (!target) aim.set(handW.x + 9, .5 + Math.sin(time * .6), handW.z + 5 + Math.sin(time * .4) * 2);
  inspector.rotation.y = Math.atan2(aim.x - build.x - 3.4, aim.z - build.g.position.z - .7) + Math.sin(time * .8) * .03;
  beam.position.copy(handW); beam.lookAt(aim); { const L = handW.distanceTo(aim); beam.scale.set(1.9, 1.9, L * 1.35); }
  beamMat.opacity = target ? clamp(7 / handW.distanceTo(aim), .3, .75) : .4 * dark; beam.visible = beamMat.opacity > .02;
  const nose = loco.g; tmp.set(5.7, 4.6, 0).applyMatrix4(nose.matrixWorld);
  head.position.copy(tmp); head.lookAt(tmp.x + 20, 1.5, tmp.z + (railZ(tmp.x + 20) - railZ(tmp.x))); head.scale.set(4, 4, 30); head.material.opacity = .5 * dark; head.visible = dark > .02;
  glow.position.copy(tmp); glow.scale.setScalar(2 + 5 * dark); glow.material.opacity = .4 + .6 * dark;
  lamp.position.set(tmp.x - 9, 10, tmp.z + 9); lamp.intensity = 55 * dark;
  curtains.forEach((c, i) => { const hit = Math.exp(-(((s - 22 - GATES[i]) / 22) ** 2)); c.material.opacity = .16 + .5 * hit + Math.sin(time * 5 + i) * .03; });

  /* smoke trails the way the train travels */
  const flow = s * .06 + time * .16;
  for (let i = 0; i < 16; i++) { const a = (i / 16 + flow) % 1; put(puffs, i, s - 1.6 - a * 15 * (.35 + .65 * ramp(t, 1.1, 1.3)), 6.9 + a * 7.5, railZ(s - 2) - a * 2.5 + Math.sin(i * 2.4) * a, i, (.35 + a * 1.7) * Math.sin(Math.min(1, a * 1.1) * 2.9 + .1)); }
  puffs.instanceMatrix.needsUpdate = true;

  /* crowd */
  if (t > 5.6 || !crowd.set) { crowd.set = t <= 5.6; crowd.forEach((p, i) => {
    const on = p.cheer ? ramp(t, p.cheer === 7 ? 7.05 : 5.7, p.cheer === 7 ? 7.3 : 5.95) : 0, hop = on * Math.abs(Math.sin(time * 4.2 + p.ph + t * 9)) * .55;
    for (const m of [bodies, legs, heads, hair]) put(m, i, p.x, p.y + hop, p.z, p.ry, p.s);
    put(arms, i, p.x, p.y + hop - (1 - on) * .55, p.z, p.ry, [1, lerp(.7, 1, on), 1]);
  }); }
  if (t > 5.6 || dirty) for (const m of [bodies, legs, heads, hair, arms]) m.instanceMatrix.needsUpdate = true;
  const party = ramp(t, 7.15, 7.35); conf.visible = party > 0;
  if (party) cf.forEach(([x, y, z, r], i) => { const a = (y + time * .07 + t * .9) % 1; put(conf, i, build.x + x + Math.sin(a * 9 + r) * 1.4, 24 * (1 - a), build.g.position.z + z, r + a * 8, party, a * 14 + r); });
  if (party) conf.instanceMatrix.needsUpdate = true;

  /* camera */
  const far = phone ? lerp(1.22, 1.62, ramp(t, .3, 1)) : 1.2 + .4 * clamp((1.25 - W / H) / .5), lx = s + look(t) + (phone ? 0 : 1.5 * ramp(t, .3, 1));
  tmp.set(lx, lookY(t), railZ(lx)); eye.set(cx(t), cy(t), cz(t)).multiplyScalar(far).add(tmp);
  camera.position.copy(eye); camera.position.y = Math.max(1.6, eye.y); camera.lookAt(tmp);
  const hero = 1 - ramp(t, .3, .75), sx = phone ? 0 : -W * lerp(.09, .19, hero), sy = H * (phone ? lerp(.015, -.25, hero) : lerp(.01, -.17, hero));
  camera.setViewOffset(W, H, sx, sy, W, H);
  sky.position.copy(camera.position);
  sun.target.position.set(s + look(t), 0, 0); sun.position.set(s + look(t) - 34, 52, 46);
  renderer.render(scene, camera);
}

const intro = document.querySelector('.intro');
let t = -1, speed = 0, last = 0, clock = 0;
/* Each caption fades in as its scene begins and is gone before the next one. */
const tickets = stops.map(e => e.querySelector('.ticket'));
function captions(t) {
  tickets.forEach((e, i) => {
    if (!e) return;
    const o = i === 7 ? ramp(t, 6.8, 6.95) : ramp(t, i - .22, i - .08) * (1 - ramp(t, i + .56, i + .7));
    if (e.o === o) return; e.o = o;
    e.style.opacity = o; e.style.transform = `translateY(${(1 - o) * 18}px)`;
    const a = e.querySelector('a'); if (a) a.style.visibility = o > .5 ? '' : 'hidden';
  });
}
function mood(t) {
  const past = scrollY >= tops[8] - innerHeight * .6;
  root.classList.toggle('on', t > .3 && !past); root.classList.toggle('done', past);
  intro.style.opacity = 1 - ramp(t, .3, .5); intro.style.visibility = t > .5 ? 'hidden' : '';
  line.style.setProperty('--p', clamp(t / 7)); const here = Math.min(7, Math.floor(t + .4));
  links.forEach((a, i) => { a.classList.toggle('here', i === here); a.classList.toggle('past', i <= here); if (i === here) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.1, (now - last) / 1000 || 0); last = now;
  const goal = scrollT(); if (t < 0) t = goal;
  const before = t;
  if (still.matches || Math.abs(goal - t) > 2.5) { t = goal; speed = 0; }
  else { /* a damped spring: the train gathers and loses speed, and never jerks with the finger */
    for (let i = 0; i < 4; i++) { const h = dt / 4; speed += ((goal - t) * 30 - speed * 11) * h; t += speed * h; }
    if (Math.abs(goal - t) < .0003 && Math.abs(speed) < .002) { t = goal; speed = 0; }
  }
  mood(goal); captions(t);
  if (scrollY > tops[8] + 40) return;
  if (still.matches && before === t && !dirty) return;
  dirty = false;
  /* step the resolution down on slow devices */
  slow = dt > .03 ? slow + 1 : Math.max(0, slow - 1);
  if (slow > 45 && quality > .75) { quality -= .15; slow = 0; size(); }
  clock += still.matches ? .0001 : dt; draw(t, clock);
}
window.journey = { draw: (at, time = 3) => draw(at, time) };
size(); addEventListener('resize', size); new ResizeObserver(size).observe(document.querySelector('main'));
document.fonts?.load('900 40px Overpass').then(() => { signs.forEach(f => f()); dirty = true; }).catch(() => 0);
/* Draw one frame of every scene up front, so nothing has to load in the middle of the ride. */
for (const at of [1, 2.2, 3, 4, 5.2, 6, 7.4, 0]) draw(at, 0);
requestAnimationFrame(frame);
})();
