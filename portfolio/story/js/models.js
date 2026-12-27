/* The props: a phone that opens into layers, a bug, a magnifying lens and a glass dome. */
const TONE = { ink: '#17191b', body: '#2b2e31', metal: '#b9b7b2', paper: '#f7f6f3', line: '#c9c6c0', bug: '#d8321c', pass: '#1c7f55' };
const PHONE = { w: 3, h: 6.2, d: .34 };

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

/* ---- pictures on the phone: 480 by 1000 ---- */
const type = (g, size, weight = 500) => g.font = `${weight} ${size}px "Hanken Grotesk",sans-serif`;
const FACE = [480, 1000];
const ITEMS = [['Notebook', '$18.00'], ['Desk lamp', '$42.00'], ['Headphones', '$60.00']];
function tick(g, x, y, r, colour = TONE.pass) {
  g.fillStyle = colour; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = r * .24; g.lineCap = g.lineJoin = 'round';
  g.beginPath(); g.moveTo(x - r * .42, y + r * .04); g.lineTo(x - r * .1, y + r * .36); g.lineTo(x + r * .46, y - r * .32); g.stroke();
}
/* The checkout screen. "built" wipes from outline to finished, "ticks" marks the rows that passed. */
function drawApp({ g, w, h, t }, { built = 1, wrong = false, ticks = 0, paid = false } = {}) {
  const rows = [250, 390, 530], line = (x, y, a, b, r = 10) => { g.beginPath(); g.roundRect(x, y, a, b, r); g.stroke(); };
  g.fillStyle = '#e8e6e1'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#7d7f80'; g.lineWidth = 2.5; g.setLineDash([9, 7]);
  line(44, 112, 270, 54); rows.forEach(y => { line(44, y - 42, 84, 84, 14); line(152, y - 26, 170, 22); line(152, y + 8, 100, 16); line(352, y - 14, 84, 26); });
  line(44, 672, 120, 36); line(236, 662, 200, 56); line(44, 818, 392, 92, 20);
  g.setLineDash([]);
  if (built <= 0) { t.needsUpdate = true; return; }
  g.save(); g.beginPath(); g.rect(0, 0, w, h * built); g.clip();
  g.fillStyle = TONE.paper; g.fillRect(0, 0, w, h);
  g.fillStyle = TONE.ink; g.textBaseline = 'middle'; g.textAlign = 'left';
  type(g, 25, 600); g.fillText('9:41', 46, 50); g.beginPath(); g.roundRect(392, 40, 42, 20, 6); g.fill();
  type(g, 50); g.fillText('Your order', 44, 142);
  ITEMS.forEach(([name, cost], i) => {
    const y = rows[i];
    g.fillStyle = '#dcd9d3'; g.beginPath(); g.roundRect(44, y - 42, 84, 84, 14); g.fill();
    g.strokeStyle = TONE.ink; g.fillStyle = TONE.ink; g.lineWidth = 4; g.lineCap = g.lineJoin = 'round'; g.beginPath();
    if (i === 0) { g.roundRect(66, y - 24, 40, 48, 4); g.moveTo(76, y - 24); g.lineTo(76, y + 24); }
    if (i === 1) { g.moveTo(68, y + 24); g.lineTo(104, y + 24); g.moveTo(86, y + 24); g.lineTo(86, y - 4); g.moveTo(66, y - 4); g.lineTo(106, y - 4); g.lineTo(97, y - 26); g.lineTo(75, y - 26); g.closePath(); }
    if (i === 2) { g.arc(86, y + 4, 24, Math.PI, 0); g.roundRect(58, y + 2, 12, 22, 5); g.roundRect(102, y + 2, 12, 22, 5); }
    g.stroke();
    type(g, 28); g.fillText(name, 152, y - 14);
    g.fillStyle = '#5d6062'; type(g, 23, 400); g.fillText('Quantity 1', 152, y + 20);
    g.textAlign = 'right'; g.fillStyle = TONE.ink; type(g, 28);
    if (ticks > i) tick(g, 414, y, 21); else g.fillText(cost, 436, y);
    g.textAlign = 'left';
    g.fillStyle = '#d5d2cc'; g.fillRect(44, y + 68, 392, 2);
  });
  g.fillStyle = TONE.ink; type(g, 32); g.fillText('Total', 44, 692);
  g.textAlign = 'right'; g.fillStyle = wrong ? TONE.bug : TONE.ink; type(g, 50, 600); g.fillText(wrong ? '$12,000.00' : '$120.00', 436, 692); g.textAlign = 'left';
  g.fillStyle = paid ? TONE.pass : TONE.ink; g.beginPath(); g.roundRect(44, 818, 392, 92, 20); g.fill();
  g.fillStyle = '#fff'; type(g, 34); g.textAlign = 'center'; g.fillText(paid ? 'Paid' : 'Pay now', 240, 866); g.textAlign = 'left';
  g.restore();
  if (built < 1) { g.fillStyle = TONE.ink; g.fillRect(0, h * built - 3, w, 4); }
  t.needsUpdate = true;
}
/* What lies under the screen: the code, the API and the data. */
const LAYERS = [
  ['Code', '#e9e7e2', g => {
    [[0, 150], [1, 250], [1, 190], [2, 210], [2, 130], [1, 90], [0, 60], [0, 200], [1, 270], [2, 160], [1, 80], [0, 50]].forEach(([d, l], i) => {
      g.fillStyle = i % 4 === 1 ? '#8c8a85' : '#55585a'; g.beginPath(); g.roundRect(44 + d * 38, 210 + i * 58, l, 18, 9); g.fill();
    });
  }],
  ['API', '#dedbd5', g => {
    g.strokeStyle = '#55585a'; g.lineWidth = 5;
    [[250, 'GET /cart'], [440, 'GET /prices'], [630, 'POST /total'], [820, 'POST /pay']].forEach(([y, s], i) => {
      if (i < 3) { g.beginPath(); g.moveTo(240, y + 52); g.lineTo(240, y + 138); g.stroke(); }
      g.fillStyle = '#f3f1ed'; g.beginPath(); g.roundRect(44, y - 52, 392, 104, 18); g.fill();
      g.fillStyle = TONE.ink; type(g, 34); g.fillText(s, 74, y + 2);
    });
  }],
  ['Data', '#d3d0c9', g => {
    for (let r = 0; r < 9; r++) {
      const y = 210 + r * 82;
      g.fillStyle = r ? r === 8 ? '#f0b9ae' : '#e9e7e2' : '#55585a'; g.fillRect(44, y, 392, 74);
      g.fillStyle = r ? '#55585a' : '#f3f1ed'; type(g, 27);
      [['item', 'price', 'qty'], ['18', '18.00', '1'], ['42', '42.00', '1'], ['60', '60.00', '1'], ['total', '', ''], ['date', 'today', ''], ['paid', 'no', ''], ['tax', '0.00', ''], ['sum', '12000', '3']][r].forEach((s, c) => g.fillText(s, [62, 210, 368][c], y + 40));
    }
  }]
];

/* Screens give off some light of their own, so they stay readable at any angle. */
const lit = map => new THREE.MeshStandardMaterial({ map, color: '#8a8a8a', emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .52, roughness: .55, envMapIntensity: .5 });

function makePhone() {
  const g = new THREE.Group(), { w, h, d } = PHONE;
  const flat = p => lit(p.t);
  const back = put(g, slab(w, h, d, .46, .07, 12), paint(TONE.body, .38, .35));
  put(g, slab(.05, .7, .13, .025, .01, 4), paint(TONE.body, .38, .35), w / 2 + .015, 1.1, 0);
  g.back = back;
  g.plates = [];
  const fills = [];
  g.redraw = () => fills.forEach(f => f());
  g.app = picture(...FACE);
  const top = new THREE.Group();
  put(top, slab(w - .04, h - .04, .07, .44, .02, 10), paint('#111315', .25));
  put(top, sheet(w - .2, h - .2, .36), flat(g.app), 0, 0, .046).castShadow = false;
  g.add(top); g.plates.push(top);
  LAYERS.forEach(([name, tone, draw]) => {
    const p = picture(...FACE), one = new THREE.Group();
    const fill = () => {
      p.g.fillStyle = tone; p.g.fillRect(0, 0, p.w, p.h);
      p.g.fillStyle = TONE.ink; p.g.textBaseline = 'middle'; type(p.g, 60); p.g.fillText(name, 44, 120);
      draw(p.g); p.t.needsUpdate = true;
    };
    fill(); fills.push(fill);
    put(one, slab(w - .16, h - .16, .07, .4, .02, 10), paint(tone, .6));
    put(one, sheet(w - .2, h - .2, .38), flat(p), 0, 0, .046).castShadow = false;
    g.add(one); g.plates.push(one);
  });
  return g;
}

/* ---- the bug ---- */
const BUG = (() => {
  const ball = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b), limb = (r, h) => new THREE.CapsuleGeometry(r, h, 2, 6), ink = TONE.ink;
  const parts = [
    [ball(.4, 24, 16), TONE.bug, at(0, .24, -.12, 0, 0, 0, .86, .62, 1.25)],
    [ball(.4, 24, 16), ink, at(0, .245, -.12, 0, 0, 0, .035, .635, 1.26)],
    [ball(.27, 18, 12), ink, at(0, .22, .36, 0, 0, 0, 1.05, .7, .72)], [ball(.17), ink, at(0, .2, .58, 0, 0, 0, 1, .8, 1)]
  ];
  for (const s of [-1, 1]) {
    parts.push([limb(.014, .3), ink, at(s * .13, .3, .8, 1.15, 0, -s * .5)]);
    for (const [z, a] of [[-.42, -.7], [-.06, 0], [.28, .6]]) {
      parts.push([limb(.03, .28), ink, at(s * .42, .24, z + a * .1, 0, -s * a, s * 1.25)]);
      parts.push([limb(.022, .26), ink, at(s * .62, .12, z + a * .24, 0, -s * a, s * .45)]);
    }
  }
  return join(parts);
})();
const makeBug = () => new THREE.Mesh(BUG, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .28 }));

/* ---- the lens, facing up its own z axis ---- */
const LENS = join([
  [new THREE.TorusGeometry(1, .085, 12, 48), '#8f8d88'],
  [new THREE.CylinderGeometry(.06, .06, .34, 12), '#8f8d88', at(.86, -.86, 0, 0, 0, Math.PI / 4)],
  [new THREE.CapsuleGeometry(.125, 1.3, 6, 16), TONE.ink, at(1.5, -1.5, 0, 0, 0, Math.PI / 4)]
]);
const lensPaint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .45 });
function makeLens() {
  const g = new THREE.Group();
  put(g, LENS, lensPaint);
  const glass = put(g, new THREE.CircleGeometry(.96, 48), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: .16, roughness: .05, metalness: .2, depthWrite: false }));
  glass.castShadow = glass.receiveShadow = false;
  return g;
}

function makeDome() {
  const g = new THREE.Group(), glass = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: .2, roughness: .04, metalness: .15, depthWrite: false, side: THREE.DoubleSide });
  put(g, new THREE.CylinderGeometry(1.05, 1.12, .2, 48), paint(TONE.ink, .4), 0, .1, 0);
  const pts = [[.92, 0], [.92, .75]];
  for (let i = 1; i <= 14; i++) { const a = i / 14 * Math.PI / 2; pts.push([.92 * Math.cos(a), .75 + .92 * Math.sin(a)]); }
  const shell = put(g, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 48), glass, 0, .2, 0);
  shell.castShadow = shell.receiveShadow = false;
  put(g, new THREE.SphereGeometry(.09, 16, 12), paint(TONE.ink, .4), 0, 1.93, 0);
  g.bug = makeBug(); g.bug.position.y = .2; g.bug.rotation.y = .5; g.bug.scale.setScalar(.9); g.bug.castShadow = true;
  g.add(g.bug);
  return g;
}

function makeLabel(text) {
  const p = picture(256, 72), m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, .534), new THREE.MeshBasicMaterial({ map: p.t, transparent: true, depthWrite: false }));
  m.write = () => { p.g.clearRect(0, 0, p.w, p.h); p.g.fillStyle = TONE.ink; p.g.textAlign = 'center'; p.g.textBaseline = 'middle'; type(p.g, 56); p.g.fillText(text, 128, 38); p.t.needsUpdate = true; };
  m.write();
  return m;
}
