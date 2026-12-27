/* Small helpers: maths, merged low-poly shapes and painted labels. */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ramp = (v, a, b) => { const x = clamp((v - a) / (b - a)); return x * x * (3 - 2 * x); };
const lerp = (a, b, t) => a + (b - a) * t;
const back = x => { const y = clamp(x) - 1; return 1 + 2.4 * y * y * y + 1.4 * y * y; };
let seed = 7;
const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };

/* Monotone interpolation through [t, value] keys, so nothing overshoots. */
function track(keys) {
  const n = keys.length, m = [], d = [];
  for (let i = 0; i < n - 1; i++) d.push((keys[i + 1][1] - keys[i][1]) / (keys[i + 1][0] - keys[i][0]));
  for (let i = 0; i < n; i++) {
    const a = d[i - 1], b = d[i];
    m.push(a === undefined || b === undefined ? 0 : a * b <= 0 ? 0 : 2 * a * b / (a + b));
  }
  return t => {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 0; i < n - 1; i++) if (t < keys[i + 1][0]) {
      const h = keys[i + 1][0] - keys[i][0], x = (t - keys[i][0]) / h, x2 = x * x, x3 = x2 * x;
      return (2 * x3 - 3 * x2 + 1) * keys[i][1] + (x3 - 2 * x2 + x) * h * m[i] + (3 * x2 - 2 * x3) * keys[i + 1][1] + (x3 - x2) * h * m[i + 1];
    }
    return keys[n - 1][1];
  };
}

/* Shape builder: add coloured primitives, get one mesh back. */
class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
      Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
    g.applyMatrix4(m);
    const c = new THREE.Color(color);
    for (const v of g.attributes.position.array) this.p.push(v);
    for (const v of g.attributes.normal.array) this.n.push(v);
    for (let i = 0; i < g.attributes.position.count; i++) this.c.push(c.r, c.g, c.b);
    return this;
  }
  box(w, h, d, color, x, y, z, rx, ry, rz) { return this.add(new THREE.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz); }
  cyl(r1, r2, h, color, x, y, z, rx, ry, rz, seg = 14) { return this.add(new THREE.CylinderGeometry(r1, r2, h, seg), color, x, y, z, rx, ry, rz); }
  ball(r, color, x, y, z, s = 1, d = 1) { return this.add(new THREE.IcosahedronGeometry(r, d), color, x, y, z, 0, 0, 0, s); }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    return g;
  }
  mesh(mat, cast = true) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = cast; m.receiveShadow = true; return m; }
}

/* Painted sign. Returned textures repaint once the web font is ready. */
const signs = [];
function sign(text, w, h, bg, fg, size = .62) {
  const cv = document.createElement('canvas'), k = 512 / w;
  cv.width = 512; cv.height = Math.round(h * k);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const paint = () => {
    const x = cv.getContext('2d');
    x.clearRect(0, 0, cv.width, cv.height);
    if (bg) { x.fillStyle = bg; x.fillRect(0, 0, cv.width, cv.height); }
    let px = cv.height * size;
    x.font = `900 ${px}px Overpass, sans-serif`;
    px *= Math.min(1, cv.width * .9 / x.measureText(text).width);
    x.font = `900 ${px}px Overpass, sans-serif`;
    x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(text, cv.width / 2, cv.height / 2 + px * .07);
    tex.needsUpdate = true;
  };
  paint(); signs.push(paint);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tex, transparent: !bg }));
}
function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
function tickTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#12b886'; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill();
  x.strokeStyle = '#fff'; x.lineWidth = 15; x.lineCap = x.lineJoin = 'round';
  x.beginPath(); x.moveTo(36, 66); x.lineTo(56, 86); x.lineTo(92, 44); x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
