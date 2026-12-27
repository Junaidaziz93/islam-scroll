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
const steel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .34, metalness: .4 });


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
/* Half the width of the road at a distance. It closes in before the last corridor. */
const HALF = [[-14, 7.2], [60, 6.8], [150, 6.8], [156, 6.3], [165, 3], [185, 3], [193, 6.9], [206, 6.9]];
const half = s => { let i = 0; while (i < HALF.length - 2 && s > HALF[i + 1][0]) i++; const [a, x] = HALF[i], [b, y] = HALF[i + 1], k = Math.min(1, Math.max(0, (s - a) / (b - a))); return x + (y - x) * k * k * (3 - 2 * k); };

function makeRoad() {
  const g = new THREE.Group(), from = -14, to = 206, n = 260, tone = '#adaca9';
  const strip = (cut, mat) => {
    const pos = [], idx = [], w = cut(0).length;
    for (let i = 0; i <= n; i++) { const s = from + (to - from) * i / n; for (const [x, y] of cut(half(s))) pos.push(x, y, -s); if (i < n) for (let k = 0; k < w - 1; k++) { const a = i * w + k; idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); } }
    let geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
    geo = geo.toNonIndexed(); geo.computeVertexNormals();
    return put(g, geo, mat);
  };
  strip(h => [[-h, .02], [h, .02]], paint(tone, .75)).castShadow = false;
  const kerb = paint('#a3a29f', .55); kerb.side = THREE.DoubleSide;
  for (const s of [-1, 1]) strip(h => [[s * h, 0], [s * h, .55], [s * (h + .35), .55], [s * (h + .35), 0]], kerb);
  /* The road is made of code: rows of it, seen from too close to read. */
  const odd = (i, k) => { const x = Math.sin(i * 91.7 + k * 47.3) * 4375.85; return x - Math.floor(x); }, bars = [], box = new THREE.BoxGeometry(1, .03, .3);
  for (let i = 0, s = 9.5; s < 192; s += 1.35, i++) {
    if (s > 117.5 && s < 141) continue;
    const h = half(s) - .9; let x = -h + Math.floor(odd(i >> 2, 1) * 3) * .9;
    for (let k = 0; k < 3; k++) { const l = .7 + odd(i, k + 2) * 2.6; if (x + l > h || odd(i, k + 7) < .18) break; bars.push([x + l / 2, s, l, odd(i, k + 11)]); x += l + .4; }
  }
  const m = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ roughness: .8 }), bars.length), o = new THREE.Object3D(), c = new THREE.Color();
  bars.forEach(([x, s, l, k], i) => { o.position.set(x, .03, -s); o.scale.set(l, 1, 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(k > .8 ? '#74736f' : '#92918d')); });
  m.receiveShadow = true; m.frustumCulled = false; g.add(m);
  return g;
}

/* ---- the line of code it was born in ---- */
function makeSource() {
  const g = new THREE.Group(), p = picture(1024, 1024), m = put(g, new THREE.PlaneGeometry(12, 12), new THREE.MeshStandardMaterial({ map: p.t, roughness: .8, color: '#c0bfbc' }), .9, .035, 1.35);
  m.rotation.x = -Math.PI / 2; m.castShadow = false;
  g.write = () => {
    const c = p.g; c.fillStyle = '#e8e7e4'; c.fillRect(0, 0, 1024, 1024); c.textBaseline = 'middle'; c.textAlign = 'left';
    ['let sum =', '', '', 'price + qty'].forEach((s, i) => { const y = 112 + i * 134; c.fillStyle = TONE.ink; mono(c, 88); c.fillText(s, 256, y); });
    c.fillStyle = TONE.bug; mono(c, 88); const w = c.measureText('x').width, y = 112 + 3 * 134;
    c.fillStyle = '#e8e7e4'; c.fillRect(256 + 5.9 * w, y - 50, w * 1.2, 100); c.fillStyle = TONE.bug; c.fillText('+', 256 + 6 * w, y);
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
const LEG = join([[limb([0, 0, 0], [.29, .11, 0], .042), TONE.ink], [limb([.29, .11, 0], [.45, -.27, 0], .032), TONE.ink]]);
const FEELER = join([[limb([0, 0, 0], [.06, .2, .16], .018), TONE.ink], [limb([.06, .2, .16], [.12, .27, .38], .015), TONE.ink], [new THREE.SphereGeometry(.035, 8, 6), TONE.ink, at(.12, .27, .39)]]);
function makeBug() {
  const g = new THREE.Group(), body = new THREE.Group(), ball = (a = 28, b = 18) => new THREE.SphereGeometry(1, a, b), ink = TONE.ink;
  const shine = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .24 }), dark = paint(ink, .3);
  put(body, join([[ball(36, 24), TONE.bug, at(0, .1, -.16, 0, 0, 0, .43, .34, .62)], [ball(), ink, at(0, .104, -.16, 0, 0, 0, .014, .344, .625)], [ball(), ink, at(0, 0, -.12, 0, 0, 0, .37, .2, .6)], ...[-1, 1].flatMap(s => [[ball(14, 10), ink, at(s * .2, .33, .02, 0, 0, s * -.5, .085, .04, .1)], [ball(14, 10), ink, at(s * .22, .31, -.36, 0, 0, s * -.5, .1, .045, .12)]]), [ball(), ink, at(0, .06, .32, 0, 0, 0, .3, .21, .2)]]), shine);
  const head = new THREE.Group(); head.position.set(0, .08, .48);
  put(head, ball(), dark).scale.set(.25, .2, .2);
  g.eyes = [-1, 1].map(s => {
    const e = new THREE.Group(); e.position.set(s * .125, .115, .115);
    put(e, ball(20, 14), paint('#f6f4ef', .15)).scale.setScalar(.115);
    e.dot = put(e, ball(14, 10), paint('#0b0c0d', .1), 0, 0, .07); e.dot.scale.setScalar(.06);
    e.lid = put(e, new THREE.SphereGeometry(.123, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), dark);
    e.children.forEach(x => x.castShadow = false);
    head.add(e); return e;
  });
  g.feelers = [-1, 1].map(s => { const f = new THREE.Group(); put(f, FEELER, shine).scale.x = s; f.position.set(s * .09, .15, .06); head.add(f); return f; });
  body.add(head); g.add(body);
  g.legs = [[.24, .5], [-.06, 0], [-.36, -.5]].flatMap(([z, a], i) => [-1, 1].map(s => {
    const l = new THREE.Group(), m = put(l, LEG, shine); m.scale.x = s;
    l.position.set(s * .27, .29, z); l.side = s; l.rest = -s * a; l.beat = (i + (s > 0)) % 2; g.add(l); return l;
  }));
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
  const g = new THREE.Group(), side = (wide - w) / 2, grey = paint('#cbc7bf', .5, .05), head = 1.5;
  const box = (a, b, c) => new THREE.BoxGeometry(a, b, c);
  put(g, join([[box(side, tall + head, thick), '#fff', at(-(w + side) / 2, (tall + head) / 2, 0)], [box(side, tall + head, thick), '#fff', at((w + side) / 2, (tall + head) / 2, 0)], [box(w, head, thick), '#fff', at(0, tall + head / 2, 0)]]), grey);
  g.blind = put(g, box(w, 1, .16).translate(0, -.5, 0), paint('#8f8c86', .45, .25), 0, tall, 0);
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
  const g = new THREE.Group(), ink = paint(TONE.body, .4, .3), pole = put(g, new THREE.CylinderGeometry(.16, .26, 11, 16), ink, 0, 5.5, 0), head = new THREE.Group();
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
const lensPaint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .45 });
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
const DOOR = { s: 203, w: 13, h: 20 };
function makeDoor() {
  const g = new THREE.Group(), { w, h } = DOOR, ink = paint(TONE.ink, .5, .1), box = (a, b, c) => new THREE.BoxGeometry(a, b, c);
  ink.fog = false;
  put(g, join([[box(1.6, h + 4, 1.8), '#fff', at(-w / 2 - .8, h / 2 + 2, 0)], [box(1.6, h + 4, 1.8), '#fff', at(w / 2 + .8, h / 2 + 2, 0)], [box(w, 4, 1.8), '#fff', at(0, h + 2, 0)]]), ink);
  const light = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: '#fffefa', fog: false, toneMapped: false })); light.position.set(0, h / 2, -.4); g.add(light);
  g.edge = new THREE.MeshBasicMaterial({ color: '#fffefa', fog: false }); g.edge.toneMapped = false;
  put(g, join([[box(.14, h, .1), '#fff', at(-w / 2 + .07, h / 2, .92)], [box(.14, h, .1), '#fff', at(w / 2 - .07, h / 2, .92)], [box(w, .14, .1), '#fff', at(0, h - .07, .92)]]), g.edge).castShadow = false;
  g.name = label('Production', 11, 2.75, 84, '#fffefa'); g.name.material.fog = false; g.name.position.set(0, h + 2, .93); g.add(g.name);
  const p = picture(128, 256), c = p.g;
  const f = c.createLinearGradient(0, 0, 0, 256); f.addColorStop(0, 'rgba(255,254,250,.95)'); f.addColorStop(1, 'rgba(255,254,250,0)'); c.fillStyle = f; c.fillRect(0, 0, 128, 256);
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(w, 26), new THREE.MeshBasicMaterial({ map: p.t, transparent: true, depthWrite: false, fog: false })); spill.rotation.x = -Math.PI / 2; spill.position.set(0, .06, 13); g.add(spill);
  g.position.z = -DOOR.s;
  return g;
}

/* ---- whoever stands in it: 1.8 units tall, scaled up to the size a bug would see ---- */
function makePerson() {
  const g = new THREE.Group(), cloth = '#26292c', trouser = '#1b1d1f', skin = '#3b3836', shoe = '#0e0f10', ball = new THREE.SphereGeometry(1, 28, 20), parts = [];
  const tube = (a, b, r, q, c) => { const u = new THREE.Vector3(...a), v = new THREE.Vector3(...b), d = v.clone().sub(u), l = d.length(); parts.push([new THREE.CylinderGeometry(q, r, l, 20).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(...u.add(v).multiplyScalar(.5).toArray()), c]); };
  for (const s of [-1, 1]) {
    parts.push([ball, shoe, at(s * .125, .05, .06, 0, s * .16, 0, .056, .055, .145)], [new THREE.BoxGeometry(.1, .025, .27), '#d9d6cf', at(s * .125, .0125, .06, 0, s * .16, 0)]);
    tube([s * .12, .07, 0], [s * .105, .5, .015], .062, .068, trouser); tube([s * .105, .5, .015], [s * .085, .92, 0], .068, .092, trouser);
    parts.push([ball, trouser, at(s * .105, .5, .015, 0, 0, 0, .068)], [ball, cloth, at(s * .185, 1.42, 0, 0, 0, 0, .066, .07, .07)]);
  }
  parts.push([new THREE.LatheGeometry([[0, .84], [.15, .86], [.172, .94], [.16, 1.08], [.178, 1.26], [.196, 1.38], [.17, 1.46], [.09, 1.5], [.055, 1.52], [.052, 1.6]].map(p => new THREE.Vector2(...p)), 36), cloth, at(0, 0, 0, 0, 0, 0, 1, 1, .62)]);
  tube([0, 1.48, 0], [0, 1.6, .01], .05, .05, skin);
  parts.push([ball, skin, at(0, 1.68, .015, 0, 0, 0, .082, .112, .095)], [ball, '#111213', at(0, 1.715, -.008, 0, 0, 0, .09, .095, .1)]);
  for (const s of [-1, 1]) parts.push([ball, skin, at(s * .083, 1.67, .005, 0, 0, 0, .014, .028, .02)]);
  /* one arm hangs, the other holds a lens up */
  tube([-.195, 1.42, 0], [-.25, 1.16, 0], .056, .046, cloth); parts.push([ball, cloth, at(-.25, 1.16, 0, 0, 0, 0, .046)]); tube([-.25, 1.16, 0], [-.255, .93, .05], .046, .034, cloth); parts.push([ball, skin, at(-.255, .88, .06, 0, 0, 0, .034, .055, .04)]);
  tube([.195, 1.42, 0], [.31, 1.2, .02], .056, .048, cloth); parts.push([ball, cloth, at(.31, 1.2, .02, 0, 0, 0, .048)]); tube([.31, 1.2, .02], [.34, 1.42, .14], .046, .034, cloth); parts.push([ball, skin, at(.343, 1.46, .155, 0, 0, 0, .04, .046, .04)]);
  parts.push([new THREE.CapsuleGeometry(.017, .16, 4, 10), '#0e0f10', at(.345, 1.5, .175)], [new THREE.TorusGeometry(.1, .012, 10, 40), '#77746e', at(.345, 1.7, .175)]);
  const m = put(g, join(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, fog: false }));
  m.receiveShadow = false;
  const glass = new THREE.Mesh(new THREE.CircleGeometry(.095, 32), new THREE.MeshBasicMaterial({ color: '#cfccc5', transparent: true, opacity: .35, depthWrite: false })); glass.position.set(.345, 1.7, .175); g.add(glass);
  return g;
}

/* ---- where the bug ends up ---- */
function makeJar() {
  const g = new THREE.Group(), pts = [[1.42, 0], [1.42, 1.7], [1.36, 1.95], [1.12, 2.15], [1.08, 2.4]];
  /* Glass shows at its edges, where the eye looks along it. */
  const clear = new THREE.MeshStandardMaterial({ color: '#8d9190', transparent: true, roughness: .05, metalness: .3, depthWrite: false, side: THREE.DoubleSide });
  clear.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a = mix(.07, .8, pow(1. - abs(dot(normalize(vViewPosition), normal)), 2.2));'); };
  const shell = put(g, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 64), clear);
  shell.castShadow = shell.receiveShadow = false;
  put(g, new THREE.TorusGeometry(1.42, .05, 10, 64).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#fff', transparent: true, opacity: .6, roughness: .1 }), 0, .05, 0);
  put(g, new THREE.CylinderGeometry(1.2, 1.2, .42, 48), paint(TONE.ink, .4, .2), 0, 2.5, 0);
  return g;
}
function makeParcel() {
  const g = new THREE.Group(), p = picture(256, 256), c = p.g;
  put(g, slab(2.6, 2.6, 2.6, .18, .08, 5), paint('#f1efea', .6), 0, 1.4, 0);
  tick(c, 128, 128, 92); p.t.needsUpdate = true;
  for (const [x, z, a] of [[0, 1.306, 0], [-1.306, 0, -Math.PI / 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), new THREE.MeshBasicMaterial({ map: p.t, transparent: true, depthWrite: false })); m.position.set(x, 1.4, z); m.rotation.y = a; g.add(m); }
  return g;
}
