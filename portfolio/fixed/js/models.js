/* Everything in the story, modelled from simple rounded shapes. Each function returns a three.js group. */
const PAINT = { ink: '#1d1533', white: '#ffffff', red: '#ff4a3d', blue: '#2b5cf0', aqua: '#19b3b8', pink: '#ff5c93', yellow: '#ffc928', orange: '#ff8a2b', violet: '#7a5cf0', green: '#16b36f', steel: '#c9cfdb', skin: ['#f6c79f', '#a8693f', '#e2a273', '#74462b'] };

const paint = (() => {
  const kept = {};
  return (c, rough = .5) => kept[c + rough] ||= new THREE.MeshStandardMaterial({ color: c, roughness: rough });
})();

function put(parent, geo, colour, x = 0, y = 0, z = 0, set) {
  const m = new THREE.Mesh(geo, colour.isMaterial ? colour : paint(colour));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  if (set) set(m);
  parent.add(m);
  return m;
}

/* A box with soft edges, centred on its middle. */
const box = (() => {
  const kept = {};
  return (w, h, d, r = .1) => {
    const key = [w, h, d, r].join();
    if (kept[key]) return kept[key];
    r = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
    const b = r * .6, x = w / 2 - b, y = h / 2 - b, q = r * .9, s = new THREE.Shape();
    s.moveTo(-x + q, -y); s.lineTo(x - q, -y); s.quadraticCurveTo(x, -y, x, -y + q);
    s.lineTo(x, y - q); s.quadraticCurveTo(x, y, x - q, y); s.lineTo(-x + q, y);
    s.quadraticCurveTo(-x, y, -x, y - q); s.lineTo(-x, -y + q); s.quadraticCurveTo(-x, -y, -x + q, -y);
    const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 4 });
    g.translate(0, 0, -d / 2 + b);
    return kept[key] = g;
  };
})();
const ball = (r, w = 28, h = 20) => new THREE.SphereGeometry(r, w, h);
const tube = (a, b, h, n = 28) => new THREE.CylinderGeometry(a, b, h, n);
const pill = (r, h, n = 8) => new THREE.CapsuleGeometry(r, h, n, n * 2.5 | 0);

/* A flat sign whose face is drawn on a small canvas. */
function screen(w, h, px, draw) {
  const c = document.createElement('canvas');
  c.width = px; c.height = Math.round(px * h / w);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  mesh.show = (...a) => { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); draw(g, c.width, c.height, ...a); tex.needsUpdate = true; };
  return mesh;
}

/* Several shapes joined into one, so a whole crowd can be drawn at once. */
function join(parts) {
  const pos = [], nor = [], col = [], c = new THREE.Color();
  for (const [geo, colour, m] of parts) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(m || new THREE.Matrix4());
    c.set(colour);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) col.push(c.r, c.g, c.b);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}
const at = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

/* ---- the name ---- */
function makeName() {
  const g = new THREE.Group();
  g.plan = new THREE.Group();
  const line = g.plan.ink = new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true });
  g.letters = NAME.letters.map(l => {
    const path = new THREE.ShapePath();
    for (const [t, ...a] of l.d) {
      if (t === 'M') path.moveTo(...a); else if (t === 'L') path.lineTo(...a);
      else if (t === 'Q') path.quadraticCurveTo(...a); else if (t === 'C') path.bezierCurveTo(...a);
    }
    const shapes = path.toShapes(false);
    for (const ring of shapes.flatMap(s => [s, ...s.holes])) {
      const o = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(ring.getPoints(7)), line);
      o.position.set(l.x, l.y, 0);
      g.plan.add(o);
    }
    const geo = new THREE.ExtrudeGeometry(shapes, { depth: .74, bevelThickness: .08, bevelSize: .07, bevelOffset: -.07, bevelSegments: 3, curveSegments: 7 });
    geo.translate(0, 0, -.37);
    return put(g, geo, new THREE.MeshStandardMaterial({ roughness: .42 }));
  });
  return g;
}

/* ---- the test robot ---- */
function makeRobot(accent = PAINT.green) {
  const g = new THREE.Group(), b = g.body = new THREE.Group();
  g.add(b);
  g.wheel = put(g, tube(.27, .27, .3), PAINT.ink, 0, .27, 0, m => m.rotation.x = Math.PI / 2);
  for (const s of [-1, 1]) put(g.wheel, box(.1, .34, .1, .04), PAINT.steel, 0, s * .13, 0, m => m.rotation.x = Math.PI / 2);
  put(b, box(.95, .5, .8, .2), accent, 0, .66, 0);
  put(b, box(1.24, .94, .94, .3), PAINT.white, 0, 1.36, 0);
  put(b, box(1.0, .68, .08, .16), PAINT.ink, 0, 1.36, .46);
  put(b, tube(.03, .03, .32, 8), PAINT.ink, 0, 1.96, 0);
  g.lamp = put(b, ball(.11), new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: .5 }), 0, 2.16, 0);
  for (const s of [-1, 1]) put(b, tube(.13, .13, .12), accent, s * .67, 1.36, 0, m => m.rotation.z = Math.PI / 2);
  g.arms = [-1, 1].map(s => {
    const a = new THREE.Group();
    a.position.set(s * .5, .74, 0);
    put(a, pill(.08, .3), PAINT.ink, 0, -.2, 0);
    put(a, ball(.12), PAINT.white, 0, -.42, 0);
    b.add(a);
    return a;
  });
  g.face = screen(.86, .54, 172, (c, w, h, mood) => {
    c.strokeStyle = c.fillStyle = '#7dffc4'; c.lineWidth = 13; c.lineCap = c.lineJoin = 'round';
    if (mood === 'happy') for (const x of [.27, .73]) { c.beginPath(); c.arc(w * x, h * .58, 20, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
    else if (mood === 'blink') for (const x of [.27, .73]) c.fillRect(w * x - 17, h * .5 - 4, 34, 9);
    else for (const x of [.27, .73]) { c.beginPath(); c.roundRect(w * x - 13, h * .24, 26, 54, 13); c.fill(); }
  });
  g.face.position.set(0, 1.36, .506);
  b.add(g.face);
  g.mood = m => { if (g.is !== m) g.face.show(g.is = m); };
  g.mood('look');
  return g;
}

/* ---- the bugs ---- */
const BUG = (() => {
  const leg = pill(.035, .34, 2), parts = [
    [ball(.42, 16, 10), '#d3203a', at(0, .3, -.06, 0, 0, 0, 1, .72, 1.18)],
    [box(.035, .5, .9, .015), '#1d1533', at(0, .36, -.08, 0, 0, 0, 1, 1, 1)],
    [ball(.25, 12, 8), '#1d1533', at(0, .27, .46)]
  ];
  for (const s of [-1, 1]) {
    parts.push([ball(.11, 9, 7), '#ffffff', at(s * .12, .42, .62)], [ball(.055, 6, 5), '#1d1533', at(s * .125, .44, .715)]);
    parts.push([pill(.02, .22, 2), '#1d1533', at(s * .14, .6, .5, .5, 0, -s * .5)], [ball(.045, 5, 4), '#1d1533', at(s * .21, .7, .56)]);
    for (const z of [-.34, 0, .3]) parts.push([leg, '#1d1533', at(s * .47, .16, z, 0, s * -z * .8, s * .95)]);
    for (const z of [-.28, .12]) parts.push([ball(.1, 7, 5), '#1d1533', at(s * .24, .5 - Math.abs(z) * .12, z, 0, 0, 0, 1, .5, 1)]);
  }
  return join(parts);
})();
const bugPaint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35 });
function makeBug(size = 1) {
  const g = new THREE.Group();
  g.shell = put(g, BUG, bugPaint);
  g.scale.setScalar(size);
  g.size = size;
  return g;
}

/* ---- four patients, each with a head that belongs to one body ---- */
function face(h, skin, r = .62) {
  put(h, ball(r), skin);
  for (const s of [-1, 1]) {
    put(h, ball(.075, 12, 10), PAINT.ink, s * .21, .06, r * .93);
    put(h, ball(.11, 12, 10), skin, s * r * .98, 0, 0);
  }
  put(h, ball(.09, 12, 10), skin, 0, -.08, r * 1.0);
}
const PATIENTS = [
  { // chef
    body(b) {
      put(b, pill(.62, .6), PAINT.white, 0, 1.25, 0);
      put(b, new THREE.TorusGeometry(.4, .13, 10, 24), PAINT.red, 0, 2.02, 0, m => m.rotation.x = Math.PI / 2);
      for (const x of [-.17, .17]) for (const y of [1.0, 1.32, 1.64]) put(b, ball(.06, 10, 8), PAINT.ink, x, y, .61);
      limbs(b, PAINT.white, PAINT.skin[0], PAINT.ink);
    },
    head(h) {
      face(h, PAINT.skin[0]);
      put(h, tube(.5, .5, .3), PAINT.white, 0, .56, 0);
      for (const [x, z] of [[-.3, .1], [.3, .1], [0, -.25], [0, .25]]) put(h, ball(.36), PAINT.white, x, .92, z);
      for (const s of [-1, 1]) put(h, pill(.075, .2), PAINT.ink, s * .15, -.24, .57, m => m.rotation.z = s * 1.2);
    } },
  { // builder
    body(b) {
      put(b, pill(.62, .6), PAINT.orange, 0, 1.25, 0);
      for (const x of [-.32, .32]) put(b, box(.16, 1.2, .1, .04), PAINT.yellow, x, 1.4, .55, m => m.rotation.x = -.04);
      put(b, tube(.645, .645, .16), PAINT.yellow, 0, 1.05, 0);
      limbs(b, PAINT.blue, PAINT.skin[1], '#24408f');
    },
    head(h) {
      face(h, PAINT.skin[1]);
      put(h, new THREE.SphereGeometry(.68, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), PAINT.yellow, 0, .18, 0);
      put(h, tube(.8, .8, .08), PAINT.yellow, 0, .2, .1);
      put(h, box(.18, .16, 1.2, .07), PAINT.yellow, 0, .84, 0);
      put(h, box(.3, .06, .05, .02), PAINT.ink, 0, -.3, .55);
    } },
  { // king
    body(b) {
      put(b, tube(.5, .82, 1.75), PAINT.violet, 0, .95, 0);
      put(b, new THREE.TorusGeometry(.76, .16, 12, 28), PAINT.white, 0, .2, 0, m => m.rotation.x = Math.PI / 2);
      put(b, new THREE.TorusGeometry(.46, .2, 12, 28), PAINT.white, 0, 1.8, 0, m => m.rotation.x = Math.PI / 2);
      put(b, box(.22, 1.5, .1, .04), PAINT.white, 0, .95, .68, m => m.rotation.x = -.18);
      limbs(b, PAINT.violet, PAINT.skin[2]);
    },
    head(h) {
      face(h, PAINT.skin[2]);
      put(h, tube(.5, .46, .26), PAINT.yellow, 0, .58, 0);
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2 + .5;
        put(h, new THREE.ConeGeometry(.15, .34, 10), PAINT.yellow, Math.sin(a) * .42, .84, Math.cos(a) * .42);
        put(h, ball(.06, 10, 8), PAINT.red, Math.sin(a) * .42, 1.03, Math.cos(a) * .42);
      }
      put(h, ball(.44), PAINT.white, 0, -.42, .26, m => m.scale.set(1, .85, .8));
    } },
  { // cat
    body(b) {
      put(b, pill(.6, .55), '#8b8fa3', 0, 1.2, 0);
      put(b, ball(.44), PAINT.white, 0, 1.2, .26, m => m.scale.set(.9, 1.2, .9));
      const tail = new THREE.CatmullRomCurve3([[.2, .6, -.5], [.8, .6, -.8], [1.02, 1.1, -.7], [.86, 1.6, -.6]].map(p => new THREE.Vector3(...p)));
      put(b, new THREE.TubeGeometry(tail, 20, .11, 10), '#8b8fa3');
      put(b, ball(.12), PAINT.white, .86, 1.62, -.6);
      limbs(b, '#8b8fa3', PAINT.white, '#8b8fa3');
    },
    head(h) {
      const fur = '#8b8fa3';
      put(h, ball(.66), fur, 0, 0, 0, m => m.scale.y = .9);
      for (const s of [-1, 1]) {
        put(h, new THREE.ConeGeometry(.25, .46, 16), fur, s * .4, .62, 0, m => m.rotation.z = -s * .35);
        put(h, new THREE.ConeGeometry(.14, .28, 12), PAINT.pink, s * .4, .6, .12, m => m.rotation.z = -s * .35);
        put(h, ball(.11, 14, 10), PAINT.yellow, s * .24, .08, .58);
        put(h, ball(.06, 10, 8), PAINT.ink, s * .24, .08, .665);
        for (const y of [-.12, -.24]) put(h, tube(.014, .014, .5, 6), PAINT.ink, s * .56, y, .5, m => m.rotation.z = Math.PI / 2 + s * (y + .18) * 2);
      }
      put(h, ball(.18), PAINT.white, 0, -.18, .54, m => m.scale.set(1.3, .8, .8));
      put(h, ball(.07, 10, 8), PAINT.pink, 0, -.08, .68);
    } }
];
function limbs(b, sleeve, hand, legs) {
  b.arms = [-1, 1].map(s => {
    const a = new THREE.Group();
    a.position.set(s * .58, 1.68, 0);
    a.side = s;
    put(a, pill(.15, .5), sleeve, 0, -.34, 0);
    put(a, ball(.17), hand, 0, -.72, 0);
    b.add(a);
    return a;
  });
  if (legs) for (const s of [-1, 1]) {
    put(b, tube(.2, .2, .5), legs, s * .28, .4, 0);
    put(b, box(.36, .22, .56, .1), PAINT.ink, s * .28, .11, .08);
  }
}
function makePatients() {
  return PATIENTS.map(p => {
    const body = new THREE.Group(), head = new THREE.Group();
    p.body(body); p.head(head);
    return { body, head };
  });
}
const makeMonitor = () => {
  const g = new THREE.Group();
  put(g, box(7.6, 2.3, .4, .3), PAINT.white);
  g.trace = screen(7.1, 1.85, 640, (c, w, h, mess, now) => {
    c.fillStyle = PAINT.ink; c.beginPath(); c.roundRect(0, 0, w, h, 22); c.fill();
    const beat = x => { const t = (x % 160) / 160; return t < .1 ? -Math.sin(t * 31) * .12 : t > .2 && t < .26 ? .16 : t >= .26 && t < .32 ? -.75 : t >= .32 && t < .38 ? .34 : t > .5 && t < .66 ? -Math.sin((t - .5) * 19.6) * .18 : 0; };
    c.strokeStyle = mess > .5 ? '#ff5c93' : '#7dffc4'; c.lineWidth = 7; c.lineJoin = 'round'; c.beginPath();
    for (let x = 14; x < w - 14; x += 5) {
      const n = Math.sin(x * .9 + now * 11) * Math.sin(x * .37 - now * 7) * .8;
      c.lineTo(x, h * (.56 + .46 * (beat(x + now * 90) * (1 - mess) + n * mess)));
    }
    c.stroke();
  });
  g.trace.position.z = .215;
  g.add(g.trace);
  return g;
};

/* ---- the delivery truck ---- */
function makeTruck() {
  const g = new THREE.Group(), t = g.top = new THREE.Group();
  g.add(t);
  put(t, box(4.1, .2, 1.3, .06), PAINT.ink, 0, .52, 0);
  put(t, box(2.6, 1.35, 1.4, .12), PAINT.white, -.7, 1.3, 0);
  put(t, box(2.62, .26, 1.42, .06), PAINT.red, -.7, .95, 0);
  put(t, box(1.15, 1.15, 1.34, .24), PAINT.red, 1.4, 1.14, 0);
  put(t, box(.06, .46, 1.08, .02), '#bfe9ff', 1.97, 1.36, 0);
  for (const s of [-1, 1]) {
    put(t, box(.5, .42, .06, .02), '#bfe9ff', 1.48, 1.36, s * .66);
    put(t, box(.08, .18, .24, .03), PAINT.yellow, 1.99, .84, s * .42);
  }
  g.wheels = [];
  for (const x of [-1.45, -.55, 1.4]) for (const z of [-.6, .6]) {
    const w = new THREE.Group();
    w.position.set(x, .38, z);
    w.round = put(w, tube(.38, .38, .3), PAINT.ink, 0, 0, 0, m => m.rotation.x = Math.PI / 2);
    w.square = put(w, box(.7, .7, .3, .05), PAINT.ink);
    put(w, box(.3, .3, .34, .06), PAINT.steel);
    g.add(w);
    g.wheels.push(w);
  }
  g.rounded = r => g.wheels.forEach(w => { w.round.scale.setScalar(Math.max(r, .01)); w.square.scale.setScalar(Math.max(1 - r, .01)); w.square.visible = r < .98; });
  g.rounded(1);
  return g;
}
function makeShelf(name) {
  const g = new THREE.Group();
  put(g, box(8.6, .36, 2.5, .14), PAINT.white, 0, -.18, 0);
  put(g, box(8.2, .05, 1.8, .02), '#3b3357', 0, .01, 0);
  g.dashes = Array.from({ length: 6 }, () => put(g, box(.6, .02, .1, .008), PAINT.white, 0, .045, 0));
  const s = screen(1.5, .34, 260, (c, w, h) => {
    c.fillStyle = PAINT.ink; c.font = `900 ${h * .95}px Rubik,sans-serif`; c.textBaseline = 'middle'; c.fillText(name, 0, h * .56);
  });
  s.position.set(-3.3, -.18, 1.262);
  g.add(s);
  g.sign = s;
  return g;
}

/* ---- the house and its payment sign ---- */
function makeHouse() {
  const g = new THREE.Group(), part = make => { const p = new THREE.Group(); make(p); g.add(p); return p; };
  const pane = (p, x, y, w = .8, h = .9) => { put(p, box(w + .18, h + .18, .1, .04), PAINT.white, x, y, 1.5); put(p, box(w, h, .1, .03), '#8fd6f7', x, y, 1.54); put(p, box(.06, h, .1, .02), PAINT.white, x, y, 1.57); };
  g.parts = [
    part(p => { put(p, box(4.6, 1.9, 3, .12), PAINT.yellow, 0, .95, 0); pane(p, -1.2, 1.05); put(p, box(2.2, .16, .5, .06), PAINT.white, .9, .08, 1.7); }),
    part(p => { put(p, box(4.2, 1.7, 2.9, .12), PAINT.orange, 0, .85, 0); pane(p, -1.1, .9); pane(p, 1.1, .9); put(p, box(4.7, .16, 3.1, .06), PAINT.white, 0, 0, 0); }),
    part(p => {
      const s = new THREE.Shape(); s.moveTo(-2.6, 0); s.lineTo(2.6, 0); s.lineTo(0, 1.8); s.closePath();
      put(p, new THREE.ExtrudeGeometry(s, { depth: 3, bevelThickness: .1, bevelSize: .1, bevelSegments: 3 }), PAINT.red, 0, .1, -1.5);
      put(p, tube(.42, .42, .12), PAINT.white, 0, .82, 1.6, m => m.rotation.x = Math.PI / 2);
      put(p, tube(.32, .32, .14), '#8fd6f7', 0, .82, 1.62, m => m.rotation.x = Math.PI / 2);
    }),
    part(p => { put(p, box(.98, 1.5, .14, .06), PAINT.blue, 0, .75, 0); put(p, ball(.07), PAINT.yellow, .32, .72, .1); }),
    part(p => { put(p, box(.6, 1.3, .6, .06), PAINT.white, 0, .65, 0); put(p, box(.76, .2, .76, .06), PAINT.ink, 0, 1.3, 0); })
  ];
  return g;
}
function makePrice() {
  const g = new THREE.Group();
  for (const x of [-1.1, 1.1]) put(g, tube(.08, .08, 3), PAINT.ink, x, 1.5, 0);
  put(g, box(3.5, 1.9, .24, .2), PAINT.white, 0, 3.5, 0);
  g.face = screen(3.2, 1.6, 512, (c, w, h, text, ok) => {
    c.textAlign = 'center'; c.fillStyle = PAINT.ink; c.font = '700 38px Rubik,sans-serif'; c.fillText('Monthly payment', w / 2, 52);
    c.fillStyle = ok ? '#0c8f5c' : '#d3203a'; c.font = '900 98px Rubik,sans-serif'; c.fillText(text, w / 2, 156);
    c.fillStyle = PAINT.ink; c.font = '400 32px Rubik,sans-serif'; c.fillText('$300,000, 30 years at 6.5%', w / 2, 222);
  });
  g.face.position.set(0, 3.5, .13);
  g.add(g.face);
  g.say = (t, ok) => { if (g.is !== t + ok) { g.is = t + ok; g.face.show(t, ok); } };
  return g;
}

/* ---- a student, drawn a hundred times ---- */
const STUDENT = {
  shirt: join([[pill(.21, .3, 4), '#ffffff', at(0, .5, 0)], [pill(.06, .3, 2), '#ffffff', at(-.27, .72, .02, 0, 0, .5)], [pill(.06, .3, 2), '#ffffff', at(.27, .72, .02, 0, 0, -.5)]]),
  head: join([[ball(.23, 12, 9), '#ffffff', at(0, 1.05, 0)], [ball(.07, 6, 5), '#ffffff', at(-.37, .92, .02)], [ball(.07, 6, 5), '#ffffff', at(.37, .92, .02)]]),
  dark: join([[new THREE.SphereGeometry(.25, 12, 6, 0, Math.PI * 2, 0, 1.55), '#1d1533', at(0, 1.08, -.025, -.35)], [ball(.03, 6, 6), '#1d1533', at(-.08, 1.05, .22)], [ball(.03, 6, 6), '#1d1533', at(.08, 1.05, .22)], [tube(.1, .1, .3, 7), '#1d1533', at(-.1, .15, 0)], [tube(.1, .1, .3, 7), '#1d1533', at(.1, .15, 0)]])
};
