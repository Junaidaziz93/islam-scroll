/* Runs the story. The scroll position goes in and one drawn frame comes out: every pose is worked out
   from the scroll alone, so the story plays the same forwards and backwards. */
const story = (() => {
  const $ = id => document.getElementById(id);
  const main = $('story'), canvas = $('world'), bar = document.querySelector('#line i'), stops = [...document.querySelectorAll('.stop')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, LAST = STOPS.length - 1;

  let gl;
  try { gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch { document.body.classList.add('flat'); return; }

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
  const soft = k => k * k * k * (k * (k * 6 - 15) + 10), seg = (t, a, b) => soft(clamp((t - a) / (b - a)));
  const FLAT = -Math.PI / 2;

  /* ---- studio ---- */
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 1, 600);
  gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.02;
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.PCFSoftShadowMap;
  {
    const room = new THREE.Scene();
    const wall = (i, w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fffdf9').multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); room.add(m); };
    wall(.5, 20, 20, 20, 0, 0, 0); wall(9, 7, .2, 3, 1, 9, 3); wall(7, .2, 7, 1.4, -9, 3, 3); wall(3, .2, 8, 3, 9, 2, 4); wall(.12, 18, .2, 18, 0, -8, 0); for (let i = 0; i < 4; i++) wall(5, 1, .2, 5, -6 + i * 3.4, 9.2, -4); wall(5, 5, 4, .2, 0, 3, -9);
    const pm = new THREE.PMREMGenerator(gl);
    scene.environment = pm.fromScene(room, .02).texture;
    pm.dispose();
  }
  const sun = new THREE.DirectionalLight('#fff1df', 2.7);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(innerWidth > 900 ? 2048 : 1024);
  Object.assign(sun.shadow.camera, { near: 1, far: 220 });
  sun.shadow.bias = -.0005; sun.shadow.normalBias = .03; sun.shadow.radius = 4.5;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 420), new THREE.ShadowMaterial({ color: '#2a2620', opacity: .34 }));
  floor.rotation.x = FLAT; floor.receiveShadow = true;
  scene.add(sun, sun.target, floor);
  scene.fog = new THREE.Fog('#d9d6d0', 40, 120);
  /* The searching light. It never leaves the scene, only its strength changes, so nothing is rebuilt while scrolling. */
  const beam = new THREE.SpotLight('#fff6e6', 0, 0, .2, .35, 0);
  beam.castShadow = true; beam.shadow.mapSize.setScalar(1024); beam.shadow.bias = -.002; beam.shadow.autoUpdate = false; beam.shadow.needsUpdate = true;
  scene.add(beam, beam.target);

  /* ---- the cast ---- */
  const S = WAY.s, END = WAY.total, reachOf = WAY.at;
  const road = makeRoad(), source = makeSource(), bug = makeBug(), page = makePage(), lamp = makeLamp(), lens = makeLens(), door = makeDoor(), person = new THREE.Group(), jar = makeJar(), parcel = makeParcel();
  const gates = ['DEV', 'QA', 'UAT'].map((n, i) => { const g = makeGate(n, 12.2, 4.6, 13.8, .5); g.position.z = -[94, 102, 110][i]; return g; });
  const DOORS = ['Chrome', 'Firefox', 'Safari', 'Android', 'iPhone'].map((n, i) => { const g = makeGate(n, 2, 3.2, 2.4); g.name.scale.setScalar(1.12); g.position.set((i - 2) * 2.4, 0, -151.6); return g; });
  const wings = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.BoxGeometry(.85, 4.7, .7), new THREE.MeshStandardMaterial({ color: '#a9a8a5', roughness: .42, metalness: .75 })); m.position.set(s * 6.42, 2.35, -151.6); m.castShadow = m.receiveShadow = true; return m; });
  const cover = new THREE.Mesh(slab(3.8, 3.2, 1.5, .22, .06, 5), paint('#232528', .5)); { const n = label('RELAY 5V', 3, .75, 84, '#c9c8c4'); n.position.set(0, .5, .76); cover.add(n); } cover.position.set(-2.9, 1.6, -51.6); cover.castShadow = cover.receiveShadow = true;
  lamp.position.set(9.6, 0, -71); lens.scale.setScalar(2.1);
  scene.add(road, source, bug, page, lamp, lens, door, person, jar, parcel, cover, ...gates, ...DOORS, ...wings);
  person.scale.setScalar(17);

  const many = (geo, mat, n, shadow = true) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = m.receiveShadow = shadow; scene.add(m); return m; };
  const o = new THREE.Object3D(), f = WAY.get(0), v = new THREE.Vector3(), tint = new THREE.Color();

  /* red footprints, all the way from the line where it was born */
  const STEP = .3, STEPS = Math.floor(END / STEP), prints = many(new THREE.SphereGeometry(.075, 8, 5), new THREE.MeshStandardMaterial({ color: '#b81d0d', roughness: .35 }), STEPS, false);
  const printAt = [];
  for (let i = 0; i < STEPS; i++) {
    const g = WAY.get(i * STEP), s = i % 2 ? 1 : -1, w = i % 3 ? .5 : .36;
    printAt.push([g.p.x + Math.cos(g.turn) * s * w, g.p.z - Math.sin(g.turn) * s * w]);
  }
  const setPrint = (i, k) => { o.position.set(printAt[i][0], .055, printAt[i][1]); o.rotation.set(0, 0, 0); o.scale.set(k, .22, k * 1.3); o.updateMatrix(); prints.setMatrixAt(i, o.matrix); };
  for (let i = 0; i < STEPS; i++) setPrint(i, 1);
  let near = [0, 0];

  /* the stamps, and the tick that each one leaves */
  const ROWS = [120.5, 124.5, 128.5, 132.5, 136.5], stamps = many(STAMP, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .4, clearcoat: 1, clearcoatRoughness: .1 }), 15);
  const mark = picture(128, 128); tick(mark.g, 64, 64, 52); mark.t.needsUpdate = true;
  const marks = many(new THREE.PlaneGeometry(1.9, 1.9).rotateX(FLAT), new THREE.MeshBasicMaterial({ map: mark.t, transparent: true, depthWrite: false }), 15, false);
  const tiles = many(slab(3.3, 3.3, .1, .2, .03, 4).rotateX(FLAT), paint('#d8d5cd', .75), 15, false); tiles.receiveShadow = true;
  for (let i = 0; i < 15; i++) { o.position.set((i % 3 - 1) * 3.75, .03, -ROWS[Math.floor(i / 3)]); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix(); tiles.setMatrixAt(i, o.matrix); }

  /* a hundred lenses, one for each tester */
  const eyes = many(LOOK, lensPaint, 100), glass = many(LOOKGLASS, new THREE.MeshStandardMaterial({ color: '#fff', transparent: true, opacity: .3, roughness: .05, metalness: .2, depthWrite: false, side: THREE.DoubleSide }), 100, false);
  const SEAT = []; for (let i = 0; i < 100; i++) { const t = i % 3, r = Math.floor(i / 6); SEAT.push([(i % 6 < 3 ? -1 : 1) * (4.4 + t * 1.9), 2.35 + t * 1.7, 160.5 + r * 1.05 + t * .3]); }
  const poles = many(new THREE.CylinderGeometry(.045, .06, 1, 8).translate(0, .5, 0), paint('#aaa69e', .4, .3), 100);
  SEAT.forEach(([x, y, s], i) => { o.position.set(x, 0, -s); o.rotation.set(0, 0, 0); o.scale.set(1, y - 1.6, 1); o.updateMatrix(); poles.setMatrixAt(i, o.matrix); });

  /* ---- whoever stands in the last door. The three poses are blended; positions are in metres, from between the feet. ---- */
  const POSES = {
    stand: { hip: [0, -.012, 0], lean: 0, twist: 0, look: [.30, -.02, 0], footL: [-.10, 0, 0], footR: [.10, 0, .03], heelR: 0, L: { at: [.27, 1.24, .34], along: [-.4, .8, .45], palm: [-.8, -.2, -.5], bend: [.6, -.8, -.4] }, R: { at: [-.34, .86, .22], along: [0, -.6, .8], palm: [1, 0, 0], bend: [-.25, 0, -1] } },
    reach: { hip: [-.02, -.60, -.04], lean: 1.20, twist: .26, look: [.62, -.1, 0], footL: [-.06, 0, .20], footR: [.07, .05, -.20], heelR: .75, L: { at: [.27, .52, .50], along: [-.3, .3, .9], palm: [-.6, -.6, -.2], bend: [.9, 0, -.4] }, R: { at: [-.13, .098, .50], along: [.5, -.45, .72], palm: [.72, -.05, -.6], bend: [-.8, .4, -.3] } },
    show: { hip: [0, -.012, 0], lean: .02, twist: .05, look: [.05, -.05, .03], footL: [-.10, 0, 0], footR: [.10, 0, .03], heelR: 0, L: { at: [.25, 1.24, .34], along: [-.5, .75, .45], palm: [-.8, -.2, -.5], bend: [.6, -.8, -.4] }, R: { at: [-.15, 1.33, .38], along: [.55, .3, .78], palm: [.72, 0, -.6], bend: [-.7, -.8, -.2] } }
  };
  const between = (a, b, k) => typeof a === 'number' ? mix(a, b, k) : Array.isArray(a) ? a.map((x, i) => mix(x, b[i], k)) : Object.fromEntries(Object.keys(a).map(n => [n, between(a[n], b[n], k)]));
  const SIZE = 17, HELD = -.035;
  let figure = null;
  const magnifier = makeLens(); magnifier.scale.setScalar(.052);
  loadAvatar('avatar/avatar.bin').then(a => { figure = a; person.add(a, magnifier); warm(); if (held) draw(); }).catch(() => {});

  /* ---- where the bug is at each point of the story ---- */
  const GO = [[0, 0], [1.1, 0], [2, reachOf(13)], [2.62, S.page], [3, reachOf(38)], [3.3, S.hide], [3.84, S.hide], [4.12, reachOf(58)], [5, reachOf(83)], [5.3, S.dev], [5.56, S.qa], [5.82, S.uat], [6.08, reachOf(117)], [6.94, S.stamped],
    [7.16, S.t0], [7.32, S.t1], [7.47, S.t2], [7.61, S.t3], [7.76, S.t4], [7.88, S.through], [8.1, S.hall], [8.98, reachOf(185)], [9.3, END], [13, END]];
  /* The camera: how far it leaves the bug for a fixed point (x, y, distance), the width and height of the picture, the angle down and round
     (0 is behind the bug, 3.14 in front of it) and the width of the lens. Sizes are blended as proportions, so that a zoom keeps an even pace. */
  const SHOTS = [
    [0, 0, 0, .55, 0, 3.7, 3.7, .46, .3, 26], [.7, 0, 0, .7, 0, 4.4, 4.5, .36, .24, 28], [1.2, .6, 0, 3.4, 4, 8, 7.8, .13, .06, 42], [1.8, .6, 0, 3.2, 14, 8.8, 8.4, .14, .02, 42],
    [2.3, .85, .8, 3.9, 26, 13, 11, .13, .16, 40], [2.64, .8, 1.4, 3.4, 27, 12, 10.4, .2, .3, 38], [3.02, .7, -1, 3, 44, 12, 10.5, .24, .1, 38],
    [3.34, 1, -.6, 3.3, 51, 11, 9.8, .22, -.1, 38], [3.84, 1, -.8, 3.2, 51, 10.4, 9.4, .22, .1, 38], [4.14, .45, 0, 2.4, 56, 9.5, 9, .22, 1.3, 34],
    [4.4, .1, 0, 1.9, 64, 7.6, 7.4, .2, 2.5, 34], [4.85, .1, 0, 1.9, 76, 7.4, 7.2, .2, 2.72, 34], [5.08, .4, 0, 2, 88, 10, 8.6, .16, 1.7, 32],
    [5.3, .6, 0, 2.3, 97, 11.5, 8.6, .12, 1.1, 32], [5.56, .6, 0, 2, 104, 10.5, 8, .1, 1.05, 32], [5.8, .6, 0, 1.7, 111, 9.2, 7.2, .08, 1.12, 32],
    [6.12, .5, 0, 2.6, 118, 10.5, 9, .09, 1.95, 34], [6.55, .4, 0, 2.6, 128, 10.5, 9, .09, 2.2, 34], [6.9, .5, 0, 2.4, 141, 11, 9.4, .14, 1.7, 34],
    [7.18, .85, 0, 2, 150.5, 13.4, 9.4, .26, .22, 34], [7.62, .85, 0, 2, 150.5, 13, 9.2, .28, -.12, 34], [7.84, .7, 2.6, 1.6, 153, 10, 8.8, .45, -.16, 36], [7.98, .5, 0, 2, 162, 10, 9, .6, -.05, 40],
    [8.16, .5, 0, 2.6, 170, 10.6, 9.6, .32, 0, 44], [8.34, .3, 0, 2.8, 174, 10, 9.4, .2, .04, 44], [8.56, .2, 0, 2.2, 178, 10, 9.4, .8, 1.5, 44], [8.76, .2, 0, 2.1, 181, 8, 8, .16, 2.85, 44], [8.93, .2, 0, 2.1, 184, 7.8, 8, .12, 2.9, 44],
    [9.14, .5, 2, 5, 200, 15, 13, .10, 1.2, 44], [9.28, .8, 1.4, 9, 201, 18, 22, .02, .5, 48], [9.46, 1, 1.2, 15.6, 201, 22, 38, -.20, .06, 52], [9.62, 1, 1.0, 15.0, 201, 21, 37, -.15, .02, 52],
    [9.86, 1, .8, 9.6, 197, 15.5, 23, .02, .10, 46], [10.08, 1, .1, 1.5, 193.5, 6.4, 5.8, .20, .16, 38], [10.34, 1, .1, 1.5, 193.5, 6.2, 5.6, .20, .30, 38], [10.6, 1, .8, 12, 195, 16, 21, .08, .26, 40], [10.95, 1, 1.4, 25.4, 199, 17, 19.6, .02, .20, 34],
    [11.3, 1, 1.5, 26.2, 199.5, 17, 17.8, .01, .06, 32], [11.7, 1, 1.5, 26.2, 199.5, 16.9, 17.5, .01, -.06, 32], [13, 1, 1.5, 26.2, 199.5, 16.9, 17.5, .01, -.06, 32]
  ];
  /* A smooth curve through a table of values. It never overshoots, and never jolts at a row. */
  function flow(rows) {
    const n = rows.length, wide = rows[0].length - 1, slope = rows.map(() => new Float64Array(wide)), out = new Float64Array(wide);
    for (let c = 0; c < wide; c++) for (let i = 1; i < n - 1; i++) {
      const h0 = rows[i][0] - rows[i - 1][0], h1 = rows[i + 1][0] - rows[i][0], a = (rows[i][c + 1] - rows[i - 1][c + 1]) / h0, b = (rows[i + 1][c + 1] - rows[i][c + 1]) / h1;
      if (a * b > 0) { const w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; slope[i][c] = (w1 + w2) / (w1 / a + w2 / b); }
    }
    return p => {
      let i = 0;
      while (i < n - 2 && p >= rows[i + 1][0]) i++;
      const h = rows[i + 1][0] - rows[i][0], t = clamp((p - rows[i][0]) / h), t2 = t * t, t3 = t2 * t;
      for (let c = 0; c < wide; c++) out[c] = (2 * t3 - 3 * t2 + 1) * rows[i][c + 1] + (t3 - 2 * t2 + t) * h * slope[i][c] + (3 * t2 - 2 * t3) * rows[i + 1][c + 1] + (t3 - t2) * h * slope[i + 1][c];
      return out;
    };
  }
  const where = flow(GO), shot = flow(SHOTS.map(r => r.map((x, i) => i === 5 || i === 6 || i === 9 ? Math.log(x) : x)));
  /* How far the shutters let it squeeze, and where the light looks. */
  const flat = flow([[0, 0], [5.45, 0], [5.56, .25], [5.68, .1], [5.8, 1], [5.88, 1], [6.02, 0], [7.68, 0], [7.8, .95], [7.88, .95], [7.98, 0], [13, 0]]);
  const aim = flow([[0, 9, 60], [3.1, 9, 60], [3.32, 5.5, 47], [3.52, -1.5, 45], [3.62, -4.5, 46], [3.74, -8, 52], [4, -14, 66], [13, -14, 66]]);

  /* How loud the alarm is: it grows as the bug nears production and stops when the glass comes down. */
  const alarm = flow([[0, .10], [1.5, .16], [3, .28], [4.5, .42], [5.6, .58], [7, .72], [8.2, .86], [9.3, 1], [9.94, 1], [10.12, 0], [13, 0]]);
  const redsky = $('alarm').style, siren = $('siren').style;

  let W = 0, H = 0, tallest = 0, view = {}, marks_ = [], ratio = Math.min(devicePixelRatio || 1, 2);
  /* The page sets the pace: a stop of the story begins when its panel is in the middle of the screen, and plays on while the panel leaves. */
  function measure() {
    const vh = innerHeight, w = document.documentElement.clientWidth, h = canvas.clientHeight || vh, full = document.documentElement.scrollHeight;
    if (w === W && h === H && full === tallest && marks_.vh === vh) return;
    const end = Math.max(1, full - vh);
    marks_ = [[0, 0]]; marks_.vh = vh; tallest = full;
    stops.forEach((s, i) => { if (!i) return; const b = s.firstElementChild.getBoundingClientRect(); marks_.push([clamp(b.top + scrollY + b.height / 2 - vh * .5, marks_[i - 1][0] + 1, end - LAST + i), i + .1]); });
    marks_.push([Math.max(end, marks_[LAST][0] + 1), LAST + .7]);
    if (w !== W || h !== H) {
      W = w; H = h;
      gl.setPixelRatio(ratio); gl.setSize(W, H, false); cam.aspect = W / H;
    }
    view = W >= 900 && W / vh >= 1.1 ? { x: W * .69, y: vh * .5, w: W * .5, h: vh * .8 } : { x: W / 2, y: vh * .36, w: W * .96, h: vh * .56 };
  }
  const walk = (x, a, b) => { let i = 0; while (i < marks_.length - 2 && x >= marks_[i + 1][a]) i++; const p = marks_[i], q = marks_[i + 1]; return mix(p[b], q[b], clamp((x - p[a]) / (q[a] - p[a]))); };
  const fromScroll = y => walk(y, 0, 1), toScroll = p => walk(p, 1, 0);

  /* ---- warning lights along both edges of the board ---- */
  const led = new THREE.MeshStandardMaterial({ color: '#5a130c', emissive: '#d8321c', roughness: .25 }), lights = many(new THREE.SphereGeometry(.2, 14, 8, 0, 7, 0, Math.PI / 2), led, 66, false), cups = many(new THREE.CylinderGeometry(.27, .3, .1, 16), paint('#1b1c1f', .5), 66, false);
  for (let i = 0; i < 66; i++) { o.position.set((i % 2 ? 1 : -1) * 6.9, .1, -8 - Math.floor(i / 2) * 6); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix(); lights.setMatrixAt(i, o.matrix); cups.setMatrixAt(i, o.matrix); }
  const turning = new THREE.DirectionalLight('#ff2d14', 0); scene.add(turning);
  const now_ = {};

  /* ---- one frame ---- */
  const ALARM = new THREE.Color('#a5463c'), CALM = new THREE.Color('#dde3df'), SUNNY = new THREE.Color('#fff1df'), REDDER = new THREE.Color('#ffb5a2'), haze = new THREE.Color(), DAY = new THREE.Color('#d9d6d0'), DUSK = new THREE.Color('#84817b'), RED = new THREE.Color(TONE.bug), GREEN = new THREE.Color(TONE.pass), IDLE = new THREE.Color(TONE.idle), ROAD = new THREE.Color('#adaca9'), SHADE = new THREE.Color('#4d4b47'), LIGHT = new THREE.Color('#fffefa');
  const L = new THREE.Vector3(-8, 18, 10).normalize(), LX = new THREE.Vector3(0, 1, 0).cross(L).normalize(), LY = L.clone().cross(LX), dusk = $('dusk').style;
  const bump = (p, a, b, c, d) => Math.min(seg(p, a, b), 1 - seg(p, c, d));
  const light = (m, k, c = RED) => { m.color.copy(IDLE).lerp(c, k); m.emissive.copy(m.color).multiplyScalar(.5 * k); };

  function pose(p, now) {
    const idle = calm ? 0 : 1, d = where(p)[0], s = shot(p), wide = Math.exp(s[4]), down = s[6], side = s[7] + Math.sin(now * .3) * .012 * idle, fov = Math.exp(s[8]);
    const fixed = [s[0], s[1], s[2], -s[3]], tall = Math.exp(s[5]);
    WAY.get(d, f);
    const bx = f.p.x, bz = f.p.z, run = -bz;

    /* ---- the bug ---- */
    const low = flat(p)[0], pace = clamp((where(Math.min(13, p + .01))[0] - where(Math.max(0, p - .01))[0]) / .5), still = 1 - pace;
    /* At the start it looks at the reader, behind the block it peeks at the light, at the end it is turned round in its jar. */
    const turn = (1 - seg(p, .35, 1)) * -2.75 + bump(p, 3.36, 3.44, 3.76, 3.84) * -.35 + seg(p, 9.95, 10.2) * -2.72;
    const fear = Math.max(bump(p, 3.3, 3.4, 3.8, 3.9), bump(p, 8.2, 8.5, 9, 9.2) * .6, bump(p, 9.2, 9.36, 10.0, 10.2), bump(p, 4.3, 4.5, 4.8, 5) * .6);
    bug.position.set(bx, 0, bz);
    bug.rotation.y = f.turn + turn;
    const breathe = Math.sin(now * 2.2) * .008 * idle, stride = d / 1.05 * Math.PI * 2 + (turn * 1.6);
    bug.body.position.y = mix(.3 + breathe + Math.abs(Math.sin(stride)) * .022 * pace, .2, low) - fear * .05 * still;
    bug.body.scale.set(1 + low * .2, 1 - low * .42, 1 + low * .08);
    bug.body.rotation.z = Math.sin(stride) * .035 * pace;
    bug.legs.forEach(l => {
      const a = stride + l.beat * Math.PI, step = Math.max(pace, clamp(Math.abs(turn) * 3) * clamp(3 - Math.abs(turn)));
      l.rotation.set(0, l.rest + Math.cos(a) * .42 * step * l.side, 0);
      l.rotation.z = l.side * (Math.max(0, Math.sin(a) * .34 * step) - low * .1);
      l.scale.set(1 + low * .22, 1 - low * .4, 1); l.position.y = mix(.29, .18, low);
    });
    const glance = bump(p, 1, 1.15, 1.6, 1.8) * -.25 + bump(p, 9.25, 9.42, 9.9, 10) * -.6;
    bug.head.rotation.set(glance + Math.sin(now * .9) * .03 * idle, Math.sin(now * .55) * .12 * still * idle, 0);
    bug.feelers.forEach((x, i) => { x.rotation.x = -fear * .75 - low * .9 + Math.sin(now * 2.6 + i * 1.7) * .09 * idle + Math.sin(stride + i * 2) * .1 * pace; x.rotation.z = (i ? -1 : 1) * fear * .25; });
    const blink = idle * Math.max(0, 1 - Math.abs((now + 1.2) % 4.3 - .1) / .1), sleepy = seg(p, 10.1, 10.4) * .3;
    bug.eyes.forEach((e, i) => {
      e.scale.setScalar(1 + fear * .28); e.dot.scale.setScalar(.054 * (1 - fear * .35));
      e.dot.position.set(Math.sin(now * .7) * .008 * idle, .004, .058);
      e.lid.rotation.x = mix(-.75, .95, Math.max(blink, sleepy, (1 - fear) * .22));
      e.lid.rotation.z = (i ? 1 : -1) * -.18 * (1 - fear);
    });

    /* ---- its footprints ---- */
    const n = Math.max(0, Math.min(STEPS, Math.floor((d - .25) / STEP)));
    prints.count = Math.max(1, n); prints.visible = n > 0;
    const seek = bump(p, 4.12, 4.36, 4.9, 5.1), far = 5.8 - 1.5 * seg(p, 4.3, 4.9), hunt = WAY.get(d - far, pose.h ||= WAY.get(0)).p;
    lens.visible = seek > .001;
    for (let i = near[0]; i < near[1]; i++) setPrint(i, 1);
    const m0 = near[0], m1 = near[1];
    near = [0, 0];
    if (lens.visible) {
      const y = 2.1 + (1 - seek) * 9;
      lens.position.set(hunt.x + Math.sin(now * .8) * .12 * idle, y, hunt.z);
      lens.rotation.set(-1.02, .18, -.5);
      const c = Math.round((d - far) / STEP); near = [Math.max(0, c - 14), Math.min(STEPS, c + 15)];
      for (let i = near[0]; i < near[1]; i++) { const r = Math.hypot(printAt[i][0] - hunt.x, printAt[i][1] - hunt.z); setPrint(i, 1 + 1.25 * seek * soft(clamp((2.2 - r) / .9))); }
    }
    if (near[1] || m1) prints.instanceMatrix.needsUpdate = true;

    /* ---- camera ---- */
    const u = Math.min(view.w / wide, view.h / tall), dist = H / (u * 2 * Math.tan(fov * Math.PI / 360));
    v.set(mix(bx, fixed[1], fixed[0]), mix(.5, fixed[2], fixed[0]), mix(bz, fixed[3], fixed[0]));
    cam.fov = fov;
    cam.position.set(v.x + Math.sin(side) * Math.cos(down) * dist, Math.max(.5, v.y + Math.sin(down) * dist), v.z + Math.cos(side) * Math.cos(down) * dist);
    cam.lookAt(v);
    cam.near = Math.max(.4, dist * .08); cam.far = dist + 420;
    cam.setViewOffset(W, H, W / 2 - view.x, H / 2 - view.y, W, H);

    /* ---- daylight, and the dusk that the lamp needs ---- */
    const dim = bump(p, 2.86, 3.24, 3.86, 4.25);
    scene.fog.color.copy(DAY).lerp(DUSK, dim);
    scene.fog.near = dist + 12 + wide * .5; scene.fog.far = dist + 74 + wide * 2;
    sun.intensity = 2.7 * (1 - dim * .86); dusk.opacity = dim; document.body.style.setProperty('--dim', dim.toFixed(3));
    if (pose.dim !== dim) { pose.dim = dim; scene.traverse(x => { if (x.material && 'envMapIntensity' in x.material) { x.userData.env ??= x.material.envMapIntensity; x.material.envMapIntensity = x.userData.env * (1 - dim * .62); } }); }

    /* ---- the alarm: red light that turns slowly, and stronger the closer the bug gets ---- */
    const level = clamp(alarm(p)[0]), beat = calm ? .5 : .5 - .5 * Math.cos(now * 4.4), awake = seg(level, .3, .62), glow = level * (.70 + .30 * mix(.5, beat, awake)), safe = seg(p, 10.02, 10.5);
    scene.fog.color.lerp(ALARM, glow * .8).lerp(CALM, safe * .8); redsky.opacity = glow * .9;
    siren.opacity = awake * level * (.22 + .60 * beat);
    sun.color.copy(SUNNY).lerp(REDDER, glow * .8);
    turning.intensity = awake * level * (.5 + 2.6 * beat); turning.position.set(Math.sin(now * 2.2 * idle) * 9, 5, Math.cos(now * 2.2 * idle) * 9);
    led.emissiveIntensity = .12 + level * (.5 + 3.4 * mix(1, beat, awake)); led.emissive.copy(RED).lerp(GREEN, safe); if (safe) led.emissiveIntensity = mix(led.emissiveIntensity, 1.1, safe);
    door.glow.color.copy(LIGHT).lerp(REDDER, glow * .75);
    if (Math.abs((pose.haze ?? -1) - glow) > .012 || pose.safe !== safe) { pose.haze = glow; pose.safe = safe; document.body.style.setProperty('--haze', '#' + haze.copy(scene.fog.color).lerp(LIGHT, .22).getHexString()); }
    now_.level = level; now_.beat = beat; now_.d = d; now_.run = run; now_.fear = fear;

    /* the sun travels along, in whole shadow pixels so that edges never shimmer */
    const reach = Math.max(17, wide * .9), sc = sun.shadow.camera, px = 2 * reach / sun.shadow.mapSize.x;
    if (sc.right !== reach) { sc.left = sc.bottom = -reach; sc.right = sc.top = reach; sc.updateProjectionMatrix(); }
    const a = Math.round(v.dot(LX) / px) * px, b = Math.round(v.dot(LY) / px) * px, c = v.dot(L);
    sun.target.position.set(0, 0, 0).addScaledVector(LX, a).addScaledVector(LY, b).addScaledVector(L, c);
    sun.position.copy(sun.target.position).addScaledVector(L, 70);
    sun.target.updateMatrixWorld();
    floor.position.set(0, -.9, -100);

    /* ---- the page slides in, and falls just behind it ---- */
    const fall = clamp((p - 2.67) / .15);
    page.position.set(-15 + seg(p, 1.75, 2.3) * 12.4, .1 - 1.4 * seg(p, 2.92, 3.2), -27); page.rotation.x = -Math.PI / 2 * .985 * fall * fall;
    page.visible = p > 1.7 && p < 3.2;

    /* ---- the lamp ---- */
    const q = aim(p), on = bump(p, 3.06, 3.26, 3.88, 4.08);
    v.set(q[0], .2, -q[1]);
    lamp.head.position.y = 11; lamp.head.lookAt(v);
    const throwd = Math.hypot(v.x - lamp.position.x, 10.8, v.z - lamp.position.z), rad = Math.tan(.13) * throwd;
    lamp.beam.scale.set(rad, rad, throwd); lamp.beam.material.opacity = on * .3; lamp.beam.visible = on > .001;
    lamp.glass.color.setScalar(.35 + .65 * on);
    beam.position.set(lamp.position.x, 11, lamp.position.z); beam.target.position.copy(v); beam.target.updateMatrixWorld();
    beam.angle = .135; beam.intensity = on * 11; beam.shadow.needsUpdate = on > .001;

    /* ---- DEV, QA, UAT ---- */
    gates.forEach((g, i) => {
      const e = run - [94, 102, 110][i], open = [2.5, 1.55, .72][i];
      g.gap(mix(4.5, open, seg(e, -9, -1.2)) * (1 - seg(e, 1.3, 2.6)));
      light(g.light, seg(e, .8, 1.8));
    });

    /* ---- the stamps come down just behind it, and leave a tick ---- */
    if (p > 5.4 && p < 7.6 || pose.stamps !== 1) {
      pose.stamps = 1;
      for (let i = 0; i < 15; i++) {
        const r = Math.floor(i / 3), e = run - ROWS[r] - (i % 3 - 1) * .35, hit = Math.min(Math.pow(clamp((e - 1.3) / 1.1), 2), 1 - seg(e, 3.4, 6.5)), hang = Math.sin(e * .9 + i) * .16 * (1 - hit);
        o.position.set((i % 3 - 1) * 3.75, .12 + (4 + hang) * (1 - hit) + 16 * seg(p, 6.96, 7.14), -ROWS[r]); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix(); stamps.setMatrixAt(i, o.matrix);
        o.position.y = .12; o.scale.setScalar(e > 2.4 ? 1 : .0001); o.updateMatrix(); marks.setMatrixAt(i, o.matrix);
      }
      stamps.instanceMatrix.needsUpdate = marks.instanceMatrix.needsUpdate = true;
    }

    stamps.visible = p < 7.2;

    /* ---- five browsers: each shutter is down before it gets there ---- */
    const T = [S.t0, S.t1, S.t2, S.t3, S.t4];
    /* once it is through, the wall sinks out of the way of the camera */
    const sunk = -6 * seg(p, 7.9, 8.06);
    wings.forEach(m => m.position.y = 2.35 + sunk);
    DOORS.forEach((g, i) => {
      g.position.y = sunk; g.visible = sunk > -5.9; if (i < 2) wings[i].visible = g.visible;
      const e = d - T[i], shut = seg(e, -3.1, -.9);
      g.gap(i < 4 ? mix(3.1, .08, shut) : mix(3.1, .66, seg(e, -4.5, -.6)) * (1 - seg(e, 2.9, 3.9)));
      light(g.light, i < 4 ? shut : seg(e, 2.9, 3.6));
    });

    /* ---- a hundred lenses turn to look ---- */
    /* and sink out of the way before the glass comes down */
    const away = seg(p, 9.42, 9.8); eyes.position.y = glass.position.y = poles.position.y = -16 * away;
    eyes.visible = glass.visible = poles.visible = p > 6.6 && away < 1;
    if (eyes.visible) {
      SEAT.forEach(([x, y, z], i) => {
        const k = seg(run - z, -20 + i % 7, -9 + i % 5), sgn = Math.sign(x);
        o.position.set(x, y + Math.sin(now * 1.1 + i) * .03 * idle, -z);
        const yaw = Math.atan2(bx - x, bz + z), pitch = Math.atan2(y - .4, Math.hypot(bx - x, bz + z)), base = -sgn * 1.2 + (i % 5 - 2) * .22;
        let dy = yaw - base; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        o.rotation.set(pitch * k, base + dy * k, 0, 'YXZ'); o.scale.setScalar(1); o.updateMatrix(); eyes.setMatrixAt(i, o.matrix); glass.setMatrixAt(i, o.matrix);
      });
      eyes.instanceMatrix.needsUpdate = glass.instanceMatrix.needsUpdate = true;
    }

    /* ---- the last door ---- */
    person.position.set(2.2, .02, -202); person.visible = !!figure && p > 8.6;
    const down_ = seg(p, 9.48, 9.92), rise = seg(p, 10.42, 10.95);
    const pose_ = rise > 0 ? between(POSES.reach, POSES.show, rise) : between(POSES.stand, POSES.reach, down_);
    const hand = pose_.R.at; let jx = hand[0], jy = hand[1], jz = hand[2];
    if (person.visible) {
      const br = Math.sin(now * 1.3) * idle; pose_.hip[1] += br * .0022; pose_.lean += br * .004; pose_.look[1] += Math.sin(now * .43) * .035 * idle; pose_.look[0] += Math.sin(now * .61) * .015 * idle;
      figure.pose(pose_);
      figure.blink(idle * Math.max(0, 1 - Math.abs(now % 4.7 - .12) / .12));
      const wake = seg(p, 10.95, 11.2), aimed = clamp(-.14 * (1 - wake), -.3, .3);
      figure.eyes.forEach(e => e.rotation.set(-aimed + .02 * Math.sin(now * .7) * idle, 0, 0));
      magnifier.position.set(...pose_.L.at); v.set(...pose_.L.along).normalize();
      magnifier.quaternion.setFromUnitVectors(o.position.set(0, -1, 0), v.set(-.16, 1, .10).normalize()); magnifier.position.addScaledVector(v, .115);
    }
    door.edge.color.copy(LIGHT).lerp(GREEN, seg(p, 10.0, 10.3));

    /* ---- the glass, the card and the release ---- */
    jar.visible = p > 8.6 && (!!figure || p > 9.6);
    jar.position.set(2.2 + jx * SIZE, .02 + (jy + HELD) * SIZE + .13, -202 + jz * SIZE);
    jar.card.position.x = -7 * (1 - seg(p, 10.08, 10.34)); jar.card.visible = p > 10.06;
    if (rise > 0) { bug.position.set(jar.position.x, jar.position.y - 1.12, jar.position.z); bug.rotation.y += rise * .35; }
    const sent = seg(p, 9.98, 10.5);
    parcel.visible = p > 9.9 && p < 11; parcel.scale.setScalar(1.5); parcel.position.set(-5.4, .02 + Math.abs(Math.sin(sent * Math.PI * 5)) * .05, -mix(176, 222, sent));
  }

  function words(p) { bar.style.transform = `scaleX(${clamp(scrollY / Math.max(1, tallest - innerHeight))})`; }

  /* ---- sound: what the bug passes on its way makes a noise ---- */
  const sound = makeSound(), CUES = [['p', 2.72, 'page'], ['p', 3.1, 'lamp'], ...[96.2, 104.2, 112.2].map(s => ['run', s, 'gate']), ...ROWS.map(s => ['run', s + 2.35, 'stamp']), ...[S.t0, S.t1, S.t2, S.t3].map(s => ['d', s - 1.5, 'shut']), ['p', 9.93, 'glass'], ['p', 10.12, 'card'], ['p', 10.2, 'calm']];
  const before = { p: 0, d: 0, run: 0 };
  function hear() {
    now_.p = pos; const near = Math.abs(pos - before.p) < .4;
    now_.events = CUES.filter(([k, at]) => near && before[k] < at && now_[k] >= at).map(c => c[2]);
    before.p = pos; before.d = now_.d; before.run = now_.run;
    now_.x = clamp(bug.position.clone().project(cam).x, -1, 1);
    sound.play({ d: now_.d, x: now_.x, alarm: now_.level, pulse: now_.beat, fear: now_.fear, hidden: pos > 3.3 && pos < 3.86, caught: pos > 9.94, events: now_.events });
  }
  const knobs = document.querySelectorAll('[data-sound]');
  knobs.forEach(b => b.addEventListener('click', async () => {
    const want = !sound.on; try { await sound.turn(want); } catch { return; }
    knobs.forEach(x => { x.dataset.sound = want ? 'on' : 'off'; const t = x.querySelector('.say'); t.textContent = want ? 'Turn sound off' : 'Turn sound on'; });
  }));
  addEventListener('visibilitychange', () => sound.rest(document.hidden));

  /* ---- the loop: the scene follows the scroll on a soft spring ---- */
  let clock = 0, last = 0, pos = 0, speed = 0, held = false, slow = 0, seen = 0;
  function draw() { measure(); pose(pos, clock); words(pos); gl.render(scene, cam); }
  function tickOver(ms) {
    if (held) return;
    requestAnimationFrame(tickOver);
    const gap = last ? ms - last : 16;
    /* A slow phone gets fewer pixels first, then shadows on every third frame. */
    if (++seen > 20 && gap < 200 && gl.shadowMap.autoUpdate) { slow = mix(slow, gap, .06); if (slow > 26) { if (ratio > 1) { ratio = Math.max(1, ratio * .8); W = 0; } else gl.shadowMap.autoUpdate = false; slow = 0; seen = -30; } }
    if (seen % 3 === 0) gl.shadowMap.needsUpdate = true;
    last = ms;
    const dt = Math.min(.05, gap / 1000);
    clock += dt;
    measure();
    const goal = fromScroll(scrollY);
    if (calm) { const c = Math.floor(goal); pos = c ? c + (c === LAST ? .5 : .7) : 0; }
    else {
      if (Math.abs(goal - pos) > 3) { pos = goal + Math.sign(pos - goal) * 1.2; speed = 0; }
      for (let i = 0; i < 4; i++) { const h = dt / 4; speed += ((goal - pos) * 60 - speed * 15.5) * h; pos = clamp(pos + speed * h, 0, LAST + 1); }
    }
    draw(); hear();
  }

  /* Every material and picture goes to the graphics card before the first scroll, so nothing hitches later. */
  function warm() {
    const hidden = [];
    scene.traverse(x => { if (!x.visible) { hidden.push(x); x.visible = true; } for (const m of [].concat(x.material || [])) if (m.map) gl.initTexture(m.map); });
    gl.compile(scene, cam);
    hidden.forEach(x => x.visible = false);
  }
  measure(); warm();
  pos = fromScroll(scrollY);
  document.fonts && Promise.all(['500 20px "Hanken Grotesk"', '600 20px "Hanken Grotesk"', '500 20px "JetBrains Mono"'].map(f => document.fonts.load(f))).then(() => {
    [source, page, door.name, ...gates.map(g => g.name), ...DOORS.map(g => g.name)].forEach(x => x.write()); if (held) draw();
  });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); held = true; document.body.classList.add('flat'); });
  requestAnimationFrame(tickOver);

  return {
    toScroll, fromScroll, sound,
    get state() { return { pos, ratio, calls: gl.info.render.calls, tris: gl.info.render.triangles }; },
    /* Used by the tests: where the bug is on the screen, and how large. */
    probe(p) { held = true; pose(p, 5); cam.updateMatrixWorld(); const a = bug.position.clone().project(cam); return { x: (a.x + 1) / 2 * W, y: (1 - a.y) / 2 * H, zoom: 1 / cam.position.distanceTo(bug.position) }; },
    /* Used by the tests: stop the loop and draw one exact moment. */
    hold(p, now = 5) { held = true; pos = p; clock = now; draw(); }
  };
})();
