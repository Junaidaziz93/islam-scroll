/* Runs the story: scroll position in, one drawn frame out. Every pose is worked out from the scroll
   position alone, so scrolling back up breaks everything again. */
const story = (() => {
  const $ = id => document.getElementById(id);
  const main = $('story'), stage = $('stage'), canvas = $('world'), says = [...document.querySelectorAll('.say')], pips = [...document.querySelectorAll('#tests li')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let gl;
  try { gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch { document.body.classList.add('flat'); return; }

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const mix = (a, b, k) => a + (b - a) * k;
  const soft = k => k * k * (3 - 2 * k);
  const seg = (t, a, b) => soft(clamp((t - a) / (b - a)));
  const back = k => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
  const rand = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(77);
  const LAST = CHAPTERS.length - 1;

  /* ---- studio ---- */
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 1, 400);
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.PCFSoftShadowMap;
  {
    const room = new THREE.Scene();
    const wall = (c, i, w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); room.add(m); };
    wall('#cfc8dd', .62, 20, 20, 20, 0, 0, 0);
    wall('#ffffff', 5, 8, .2, 5, 0, 9, 2);
    wall('#fff1dd', 3.2, .2, 6, 5, -9, 3, 3);
    wall('#dfeaff', 2, .2, 7, 3, 9, 2, 2);
    const pm = new THREE.PMREMGenerator(gl);
    scene.environment = pm.fromScene(room, .03).texture;
    pm.dispose();
  }
  const sun = new THREE.DirectionalLight('#fff6e8', 1.75);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(innerWidth > 900 ? 2048 : 1024);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 50 });
  sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 5;
  scene.add(sun, sun.target);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(70, 60), new THREE.ShadowMaterial({ color: '#1d1533', opacity: .26 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  scene.add(floor);

  /* ---- sets, standing in one long row ---- */
  const GAP = 26, SPOT = [0, 0, 1, 2, 3, 4, 4, 5].map(n => n * GAP);
  const sets = Object.fromEntries([['name', 0], ['ward', 1], ['road', 2], ['home', 3], ['board', 4], ['party', 5]].map(([k, n]) => {
    const g = new THREE.Group(); g.position.x = n * GAP; scene.add(g); return [k, g];
  }));

  const name = makeName();
  sets.name.add(name);
  name.plan.position.z = .4;
  sets.name.add(name.plan);
  const P0 = ['red', 'yellow', 'white', 'aqua', 'orange', 'pink', 'yellow', 'red', 'white', 'aqua'].map(c => new THREE.Color(PAINT[c]));
  const P1 = ['blue', 'red', 'ink', 'white', 'pink', 'blue', 'red', 'blue', 'white', 'aqua'].map(c => new THREE.Color(PAINT[c]));
  const BARE = new THREE.Color('#efdfe9');

  const patients = makePatients(), WRONG = [3, 2, 0, 1];
  patients.forEach(p => sets.ward.add(p.body, p.head));
  const monitor = makeMonitor();
  monitor.position.set(0, 5.75, -1.6);
  sets.ward.add(monitor);

  const shelves = ['UAT', 'QA', 'DEV'].map((n, i) => {
    const s = makeShelf(n), t = s.truck = makeTruck();
    s.position.y = .36 + i * 2.95;
    t.position.x = -1.05;
    s.add(t);
    sets.road.add(s);
    return s;
  });
  for (const x of [-3.9, 3.9]) put(sets.road, tube(.12, .12, 6.3), PAINT.ink, x, 3.1, -1);

  const house = makeHouse(), price = makePrice();
  house.position.x = -1.75; price.position.set(2.65, 0, 1);
  sets.home.add(house, price);
  /* Where each part belongs, then where the bad update left it: x, y, z, turn x, y, z. */
  const PARTS = [
    [[0, 0, 0, 0, 0, 0], [-.3, .12, 0, 0, .5, .05]],
    [[0, 1.95, 0, 0, 0, 0], [.75, 2.35, .2, .1, -.55, -.3]],
    [[0, 3.7, 0, 0, 0, 0], [.35, 6.7, -.2, 0, .5, 2.75]],
    [[.95, .1, 1.58, 0, 0, 0], [4.5, .1, 2.6, -1.5, 0, .5]],
    [[1.4, 4.15, -.3, 0, 0, 0], [-1.9, .35, 2.7, 0, .3, 1.57]]
  ];

  const N = 10, tiles = new THREE.InstancedMesh(box(.76, .2, .76, .1), new THREE.MeshStandardMaterial({ roughness: .5 }), N * N);
  const swarm = new THREE.InstancedMesh(BUG, bugPaint, N * N);
  put(sets.board, box(9, .3, 9, .2), '#372a5e', 0, .15, 0);
  for (const m of [tiles, swarm]) { m.frustumCulled = false; m.castShadow = m === swarm; m.receiveShadow = true; sets.board.add(m); }
  const cells = Array.from({ length: N * N }, (_, i) => ({ x: (i % N - 4.5) * .84, z: (Math.floor(i / N) - 4.5) * .84, turn: rand() * 6.3, r: rand(), hit: 0 }));
  [...cells].sort((a, b) => a.r - b.r).forEach((c, i) => { c.first = i < 56; c.go = (i - 56) / 44; });

  const COLOURS = ['red', 'blue', 'aqua', 'yellow', 'pink', 'violet', 'orange', 'white'].map(c => new THREE.Color(PAINT[c]));
  const SKIN = PAINT.skin.map(c => new THREE.Color(c));
  function crowd(parent, homes) {
    const list = homes.map((h, i) => ({ ...h, late: rand(), i }));
    const parts = ['shirt', 'head', 'dark'].map(k => {
      const m = new THREE.InstancedMesh(STUDENT[k], new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }), list.length);
      m.frustumCulled = false; m.castShadow = k !== 'dark';
      list.forEach((s, i) => m.setColorAt(i, k === 'shirt' ? COLOURS[(i * 5 + (i >> 3)) % 8] : k === 'head' ? SKIN[(i * 3 + (i >> 2)) % 4] : new THREE.Color('#fff')));
      parent.add(m);
      return m;
    });
    return pose => { list.forEach(s => { pose(s); parts.forEach(m => m.setMatrixAt(s.i, dummy.matrix)); }); parts.forEach(m => m.instanceMatrix.needsUpdate = true); };
  }
  const dummy = new THREE.Object3D();
  const ring = [];
  for (let r = 0; r < 4; r++) for (let i = 0; i < 13; i++) ring.push({ x: (i - 6) * .76 + (r % 2 ? .3 : 0), z: -5.2 - r * .8, face: 0 });
  for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) ring.push({ x: (i - 5.5) * .78 + (r % 2 ? .3 : 0), z: 5.3 + r * .8, face: Math.PI });
  const class1 = crowd(sets.board, ring);
  const class2 = crowd(sets.party, Array.from({ length: 100 }, (_, i) => ({ x: (i % 20 - 9.5) * .49 + (Math.floor(i / 20) % 2 ? .24 : 0), z: 4 + Math.floor(i / 20) * .75, face: 0 })));

  const confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(.17, .27), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 170);
  const flakes = Array.from({ length: 170 }, (_, i) => { confetti.setColorAt(i, COLOURS[i % 8 === 3 ? 1 : i % 8]); return { x: (rand() - .5) * 14, y: rand() * 11, z: (rand() - .6) * 8, s: .7 + rand(), a: rand() * 6 }; });
  confetti.frustumCulled = false;
  sets.party.add(confetti);

  const robot = makeRobot(), helpers = [-2.94, -1.26, .42].map((z, i) => { const r = makeRobot([PAINT.pink, PAINT.yellow, PAINT.aqua][i]); r.lane = z; sets.board.add(r); return r; });
  scene.add(robot);
  const beam = new THREE.Mesh(new THREE.BoxGeometry(.07, 1, 1), new THREE.MeshBasicMaterial({ color: '#7dffc4', transparent: true, opacity: .4, depthWrite: false }));
  scene.add(beam);

  /* ---- loose bugs that visitors can tap ---- */
  const loose = [
    ['name', 1, -3.1, 4, 1.1, .9], ['name', 1, 2.7, 4.2, .8, 1], ['name', 1, 0, 4.9, 1.3, .75], ['name', 1, -.9, 3.6, .5, .6],
    ['ward', 2, -2.6, 3.1, .9, .8], ['ward', 2, 2.2, 3.5, 1, .9],
    ['road', 3, -3, 3, .7, .8], ['road', 3, 2.6, 2.7, .8, .9],
    ['home', 4, -3.6, 3.7, .8, .9], ['home', 4, 3.4, 3.6, .9, .8], ['home', 4, 0, 4.2, .7, .7]
  ].map(([set, ch, x, z, r, size], i) => { const b = makeBug(size); sets[set].add(b); return { b, ch, x, z, r, i, set, hit: 0 }; });
  let caught = 0;

  /* ---- camera: a box to fit (width, height), its middle, and the angle to look from ---- */
  const SHOTS = [
    { w: 9.7, h: 6.6, y: 1.1, up: .32, side: -.16 }, { w: 9.8, h: 6, y: 2.15, up: .16, side: .1 },
    { w: 9.4, h: 7.6, y: 3.4, up: .1, side: 0 }, { w: 9.7, h: 9.6, y: 4.1, up: .1, side: .16 },
    { w: 9.8, h: 8.2, y: 3.1, up: .16, side: -.14 }, { w: 10.4, h: 8.8, y: .4, up: .86, side: .1 },
    { w: 11.6, h: 12, y: .2, up: .66, side: -.08 }, { w: 10.8, h: 10, y: 1.7, up: .3, side: 0 }
  ];
  const BG = CHAPTERS.map(c => new THREE.Color(c.bg)), bg = new THREE.Color();
  let W = 0, H = 0, view = {}, starts = [], unit = 1, ratio = Math.min(devicePixelRatio || 1, innerWidth > 900 ? 2 : 1.8);

  function measure() {
    const vh = stage.clientHeight || innerHeight;
    unit = vh;
    starts = [0];
    CHAPTERS.forEach((c, i) => starts.push(starts[i] + c.long * unit));
    main.style.height = starts[LAST + 1] + vh + 'px';
    if (stage.clientWidth === W && vh === H) return;
    W = stage.clientWidth; H = vh;
    view = W >= 900 && W / H >= 1.1 ? { x: W * .7, y: H * .5, w: W * .56, h: H * .84 } : { x: W / 2, y: H * .625, w: W, h: H * .57 };
    gl.setPixelRatio(ratio);
    gl.setSize(W, H, false);
    cam.aspect = W / H;
  }
  const fromScroll = y => {
    for (let i = 0; i <= LAST; i++) if (y < starts[i + 1]) return i + Math.max(0, y - starts[i]) / (starts[i + 1] - starts[i]);
    return LAST + 1;
  };
  const toScroll = p => { const i = Math.min(LAST, Math.floor(p)); return starts[i] + (p - i) * (starts[i + 1] - starts[i]); };

  /* ---- robot path: [progress, x, y, z, turn, size] ---- */
  const shelfY = i => .36 + i * 2.95;
  const PATH = [
    [0, -14, 0, 3.6, 1, 1], [1.02, -8, 0, 4, 1.1, .9], [1.24, -3.6, 0, 4, .7, .9], [1.74, 3.5, 0, 4, -.3, .9], [1.95, 3.5, 0, 4, -.2, .9],
    [2.24, 22.2, 0, 2.7, .6, .95], [2.72, 29.3, 0, 2.9, -.3, .95], [2.96, 29.3, 0, 2.9, -.2, .95],
    [3.22, 55.1, shelfY(2), .3, -.5, .86], [3.36, 55.1, shelfY(2), .3, -.7, .86], [3.45, 55.1, shelfY(1), .3, -.7, .86], [3.58, 55.1, shelfY(1), .3, -.7, .86], [3.67, 55.1, shelfY(0), .3, -.7, .86], [3.96, 55.1, shelfY(0), .3, -.2, .86],
    [4.24, 74, 0, 3.4, .8, 1], [4.74, 80.6, 0, 3.8, -.2, 1], [4.96, 80.6, 0, 3.8, 0, 1],
    [5.26, 99, .5, 2.1, 1.4, .66], [5.76, 109, .5, 2.1, 1.4, .66], [5.96, 109.4, .5, 2.1, -.5, .66],
    [6.2, 109, .5, 0, -1, .8], [6.42, 104, .5, 0, 0, .95], [6.97, 104, .5, 0, 0, .95],
    [7.25, 130, 4.13, 0, 0, .8], [9, 130, 4.13, 0, 0, .8]
  ];
  function onPath(p) {
    let i = 0;
    while (i < PATH.length - 2 && PATH[i + 1][0] <= p) i++;
    const a = PATH[i], b = PATH[i + 1], k = clamp((p - a[0]) / (b[0] - a[0])), s = soft(k), r = [1, 2, 3, 4, 5].map(j => mix(a[j], b[j], s));
    if (Math.abs(a[2] - b[2]) > 1) r[1] += Math.sin(k * Math.PI) * 1.1;
    r.speed = (b[1] - a[1]) * Math.sin(k * Math.PI);
    return r;
  }

  /* ---- one frame ---- */
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), look = new THREE.Vector3();
  const near = k => Math.abs(sets[k].position.x - look.x) < 21;
  let intro = 1, shown = -1, payment = 0;

  function pose(p, now) {
    const c = Math.min(LAST, Math.floor(p)), t = clamp(p - c), past = i => p >= i + 1 ? 1 : p < i ? 0 : p - i;

    /* camera */
    const g = c ? seg(t, 0, .24) : 1, a = SHOTS[Math.max(0, c - 1)], b = SHOTS[c], x0 = SPOT[Math.max(0, c - 1)], x1 = SPOT[c];
    const s = k => mix(a[k], b[k], g);
    look.set(mix(x0, x1, g), s('y'), 0);
    const u = Math.min(view.w / s('w'), view.h / s('h')), dist = H / (u * 2 * Math.tan(cam.fov * Math.PI / 360)) * (1 + (x1 - x0 ? Math.sin(g * Math.PI) * .12 : 0));
    const up = s('up'), side = s('side') + (calm ? 0 : Math.sin(now * .35) * .025);
    cam.position.set(look.x + Math.sin(side) * Math.cos(up) * dist, look.y + Math.sin(up) * dist, Math.cos(side) * Math.cos(up) * dist);
    cam.lookAt(look);
    cam.far = dist + 60; cam.near = Math.max(1, dist - 40);
    cam.setViewOffset(W, H, W / 2 - view.x, H / 2 - view.y, W, H);
    sun.target.position.set(look.x, 0, 0);
    sun.position.set(look.x - 7, 17, 11);
    floor.position.set(look.x, 0, 0);
    main.style.backgroundColor = '#' + bg.copy(BG[Math.max(0, c - 1)]).lerp(BG[c], g).getHexString();
    for (const k in sets) sets[k].visible = near(k);

    /* robot and its scan */
    const [rx, ry, rz, rt, rs] = onPath(p), sp = onPath(p).speed;
    const done = c ? t > .8 : false, party = p > 7.4;
    robot.position.set(rx, ry + (done && !calm ? Math.abs(Math.sin(now * 5)) * .16 : 0), rz);
    robot.rotation.y = rt; robot.scale.setScalar(rs);
    robot.wheel.rotation.y = rx * 3.2;
    robot.body.rotation.z = clamp(-sp * .012, -.22, .22);
    robot.arms.forEach((m, i) => { m.rotation.z = (i ? 1 : -1) * (done || party ? 2.5 + Math.sin(now * 9 + i) * .3 : .25); m.rotation.x = done ? 0 : -.5; });
    robot.mood(done ? 'happy' : now % 3.4 > 3.25 ? 'blink' : 'look');
    const scan = c === 1 || c === 2 || c === 4 || c === 5 ? Math.min(seg(t, .24, .3), 1 - seg(t, .72, .78)) : 0;
    beam.visible = scan > .01;
    beam.material.opacity = scan * .42;
    beam.position.set(rx, c === 5 ? 1.4 : 3.2, c === 5 ? 0 : .8);
    beam.scale.set(1, c === 5 ? 1.8 : 6.4, c === 5 ? 8.8 : 5);

    /* the name: a recording of its fall, wound back by the first test */
    const atParty = p > 5;
    const home = atParty ? sets.party : sets.name;
    if (name.parent !== home) home.add(name);
    if (home.visible) {
      const fix = atParty ? 1 : seg(past(1), .26, .72), fall = Math.min(intro, 1 - fix), F = fall * (NAME.fall.length - 1), f0 = Math.floor(F), f1 = Math.min(f0 + 1, NAME.fall.length - 1), A = NAME.fall[f0], B = NAME.fall[f1], k = F - f0;
      name.letters.forEach((m, i) => {
        const o = i * 7;
        m.position.set(mix(A[o], B[o], k), mix(A[o + 1], B[o + 1], k), mix(A[o + 2], B[o + 2], k));
        m.quaternion.copy(q1.fromArray(A, o + 3).normalize()).slerp(q2.fromArray(B, o + 3).normalize(), k);
        m.material.color.copy(BARE).lerp((atParty ? P1 : P0)[i], clamp((1 - fall) * 12 - i) * (fall < 1 ? 1 : 0));
      });
      name.plan.ink.opacity = Math.min(seg(past(1), .08, .24), 1 - seg(past(1), .7, .82)) * .95;
      name.plan.visible = name.plan.ink.opacity > .01;
    }

    /* patients */
    const celebrate = p > 6;
    if (patients[0].body.parent !== (celebrate ? sets.party : sets.ward)) patients.forEach(q => (celebrate ? sets.party : sets.ward).add(q.body, q.head));
    if (celebrate ? sets.party.visible : sets.ward.visible) {
      const w = past(2);
      patients.forEach((q, i) => {
        const X = celebrate ? [-3.5, -1.95, 1.95, 3.5][i] : (i - 1.5) * 2.2, z = celebrate ? .5 : 1, y = celebrate ? 4.13 : 0, ok = celebrate ? 1 : seg(w, .28 + i * .06, .52 + i * .06), glad = celebrate || w > .8;
        const hop = glad && !calm ? Math.abs(Math.sin(now * 4.4 + i * .8)) * .16 : 0;
        q.body.position.set(X, y + hop, 0); q.body.scale.setScalar(z);
        q.body.arms.forEach(m => m.rotation.z = m.side * (glad ? 2.6 + Math.sin(now * 8 + i) * .2 : ok < 1 ? 1.1 + Math.sin(now * 5 + i * 2 + m.side) * .5 * (calm ? 0 : 1) : .3));
        const from = (WRONG.indexOf(i) - 1.5) * 2.2, arc = Math.sin(ok * Math.PI);
        q.head.position.set(mix(from, X, ok), y + (2.6 + arc * (.7 + i * .42)) * z + hop, arc * (1.1 - i * .75));
        q.head.scale.setScalar(z);
        q.head.rotation.set(0, ok < 1 ? arc * Math.PI * 2 + (1 - ok) * Math.sin(now * 2.2 + i) * .5 : 0, (1 - ok) * Math.sin(now * 3 + i * 2) * .16);
      });
      if (sets.ward.visible && !celebrate) monitor.trace.show(1 - seg(w, .5, .74), calm ? 0 : now);
    }

    /* trucks */
    if (sets.road.visible) {
      const w = past(3), fixed = [seg(w, .68, .8), seg(w, .46, .56), 1];
      shelves.forEach((sh, i) => {
        const tr = sh.truck, ok = fixed[i], roll = calm ? 0 : now * 3.4, flip = i ? 0 : 1 - back(ok), bump = i === 1 ? (1 - ok) * Math.abs(Math.sin(roll * 2)) * .2 : 0;
        tr.rotation.x = 0; tr.rotation.z = flip * Math.PI + (i === 1 ? (1 - ok) * Math.sin(roll * 2) * .06 : 0);
        tr.position.y = .04 + flip * 2.02 + bump + (i ? 0 : Math.sin(ok * Math.PI) * .2);
        tr.position.x = -1.05 + (i ? 0 : flip * .1);
        tr.wheels.forEach((m, j) => m.rotation.z = -roll * (i ? 1 : 1 + (1 - ok) * 2) + j);
        if (i === 1) tr.rounded(ok);
        const move = i === 0 ? ok : i === 1 ? mix(.35, 1, ok) : 1;
        sh.go = (sh.go || 0) + move * step * 1.4;
        sh.dashes.forEach((d, j) => d.position.x = 4.02 - ((sh.go + j * 1.34) % 8.04));
        sh.dashes.forEach(d => d.scale.x = clamp((4.02 - Math.abs(d.position.x)) * 3, .01, 1));
      });
    }

    /* house */
    if (sets.home.visible) {
      const w = past(4);
      house.parts.forEach((m, i) => {
        const o = i, k = seg(w, .27 + o * .075, .43 + o * .075), e = back(k), [G, B] = PARTS[i], j = (1 - k) * (calm ? 0 : Math.sin(now * 1.6 + i * 2) * .035);
        m.position.set(mix(B[0], G[0], e), mix(B[1], G[1], e) + Math.sin(k * Math.PI) * .7 + (i === 2 ? j * 5 : 0), mix(B[2], G[2], e) + Math.sin(k * Math.PI) * (i > 2 ? .9 : 0));
        m.rotation.set(mix(B[3], G[3], e), mix(B[4], G[4], e), mix(B[5], G[5], e) + j);
      });
      const ok = w > .74, spin = w > .6 && !ok;
      if (w < .6) price.say('$NaN', false); else if (ok) price.say('$1,896.20', true);
      else if (spin && Math.abs(w - payment) > .008) { payment = w; price.say('$' + (Math.floor(w * 7919 * 13) % 9 + 1) + ',' + String(Math.floor(w * 99991) % 1000).padStart(3, '0') + '.' + String(Math.floor(w * 7717) % 100).padStart(2, '0'), false); }
      price.rotation.z = ok ? 0 : (1 - seg(w, .6, .74)) * .1;
    }

    /* the swarm, then the students */
    if (sets.board.visible) {
      const w = past(5), v = past(6), line = rx - SPOT[5];
      cells.forEach((q, i) => {
        const byTest = q.first ? clamp((line - q.x) / 1.3) * (p >= 6 ? 0 : 1) + (p >= 5.8 ? 1 : 0) : seg(v, .36 + q.go * .34, .42 + q.go * .34);
        const gone = Math.max(clamp(p >= 5.2 ? byTest : 0), clamp((now - q.hit) * 1.8) * (q.hit ? 1 : 0));
        const wig = calm ? 0 : Math.sin(now * (9 + q.r * 6) + i);
        dummy.position.set(q.x + (calm ? 0 : Math.sin(now * 1.3 + i) * .06), .5 + Math.sin(gone * Math.PI) * 1.8 + Math.abs(wig) * .03, q.z);
        dummy.rotation.set(gone * 5, q.turn + wig * .16, gone * 3);
        dummy.scale.setScalar(Math.max(.001, .68 * (1 - gone ** 3)));
        dummy.updateMatrix(); swarm.setMatrixAt(i, dummy.matrix);
        dummy.position.set(q.x, .36 + Math.sin(gone * Math.PI) * .1, q.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1);
        dummy.updateMatrix(); tiles.setMatrixAt(i, dummy.matrix);
        tiles.setColorAt(i, tint.set('#5a4a8f').lerp(GREEN, gone));
      });
      for (const m of [tiles, swarm]) m.instanceMatrix.needsUpdate = true;
      tiles.instanceColor.needsUpdate = true;
      helpers.forEach((r, i) => {
        r.visible = w > .1;
        r.position.set(line - .12 * i, .5, r.lane);
        if (p >= 6) r.position.set([-3.4, 3.4, -3.4][i], .5, [-3, 3, 3][i]);
        r.scale.setScalar(.66); r.rotation.y = p >= 6 ? 0 : 1.4; r.wheel.rotation.y = line * 3.2;
        r.arms.forEach((m, j) => { m.rotation.z = (j ? 1 : -1) * (v > .75 ? 2.5 : .3); m.rotation.x = -.6; });
        r.mood(t > .8 || v > .75 ? 'happy' : 'look');
      });
      class1(o => {
        const come = seg(v, .06 + o.late * .16, .26 + o.late * .16), jump = calm ? 0 : v > .72 ? Math.abs(Math.sin(now * 5 + o.late * 6)) * .45 : come < 1 ? Math.abs(Math.sin(come * 18)) * .16 : Math.max(0, Math.sin(now * 3 + o.late * 40) - .7) * .9;
        dummy.position.set(o.x, jump, o.z + (o.z > 0 ? 7 : -1.5) * (1 - come)); dummy.rotation.set(0, o.face, 0); dummy.scale.setScalar(Math.max(.001, 1.05 * (o.z > 0 ? +(come > 0) : come))); dummy.updateMatrix();
      });
    }

    /* the party */
    if (sets.party.visible) {
      const w = past(7);
      class2(o => { dummy.position.set(o.x, calm ? 0 : Math.abs(Math.sin(now * 4.6 + o.late * 6)) * .34, o.z); dummy.rotation.set(0, Math.PI + Math.sin(now + o.late * 9) * .2, 0); dummy.scale.setScalar(.86); dummy.updateMatrix(); });
      confetti.visible = w > .3 && !calm;
      if (confetti.visible) flakes.forEach((f, i) => {
        dummy.position.set(f.x + Math.sin(now * f.s + f.a) * .4, 8 - ((now * 1.7 * f.s + f.y) % 8.5), f.z); dummy.rotation.set(now * 2 * f.s + f.a, now * f.s, f.a);
        dummy.scale.setScalar(seg(w, .3, .5) || .001); dummy.updateMatrix(); confetti.setMatrixAt(i, dummy.matrix);
      });
      confetti.instanceMatrix.needsUpdate = true;
    }

    /* loose bugs */
    for (const l of loose) {
      if (!sets[l.set].visible) continue;
      const leave = seg(past(l.ch), .62 + (l.i % 4) * .03, .74 + (l.i % 4) * .03), hit = l.hit ? clamp((now - l.hit) / .9) : 0, a = calm ? l.i : now * (.8 / l.r) * (l.i % 2 ? 1 : -1) + l.i * 2;
      l.b.position.set(l.x + Math.cos(a) * l.r, Math.sin(Math.max(leave, hit) * Math.PI) * 1.9 + Math.max(leave, hit) * .4, l.z + Math.sin(a) * l.r * .45);
      if (!l.hit) l.b.rotation.set(leave * 7, -a + (l.i % 2 ? 0 : Math.PI), Math.sin(now * 16) * .05);
      else l.b.rotation.x = hit * 9;
      l.b.scale.setScalar(Math.max(.001, l.b.size * (1 - Math.max(leave, hit) ** 3)));
    }
  }
  const tint = new THREE.Color(), GREEN = new THREE.Color('#1fcf83');
  let step = 0;

  /* ---- words and test marks ---- */
  function words(p) {
    const c = Math.min(LAST, Math.floor(p + .001)), t = p - c, passed = c > 0 && t > (c === LAST ? .42 : .76), key = c * 2 + passed;
    if (key === shown) return;
    shown = key;
    says.forEach((s, i) => { s.classList.toggle('on', i === c); s.classList.toggle('pass', i < c || i === c && passed); });
    pips.forEach((s, i) => { s.classList.toggle('now', i + 1 === c && !passed); s.classList.toggle('pass', i + 1 < c || i + 1 === c && passed); });
    stage.classList.toggle('night', CHAPTERS[c].ink === 'light');
  }

  /* ---- catching bugs by hand ---- */
  const tally = $('caught'), spot = new THREE.Vector3();
  tally.textContent = 'Tap the bugs';
  canvas.addEventListener('click', e => {
    const r = canvas.getBoundingClientRect(), now = clock;
    let best = 46, prey;
    const test = (o, x, y, z, set) => {
      if (o.hit || !sets[set].visible) return;
      spot.set(x + sets[set].position.x, y, z).project(cam);
      const d = Math.hypot((spot.x + 1) / 2 * r.width - e.clientX + r.left, (1 - spot.y) / 2 * r.height - e.clientY + r.top);
      if (d < best) { best = d; prey = o; }
    };
    for (const l of loose) if (pos < l.ch + .66) test(l, l.b.position.x, l.b.position.y + .3, l.b.position.z, l.set);
    if (pos > 4.9 && pos < 6.8) cells.forEach((q, i) => { swarm.getMatrixAt(i, dummy.matrix); if (dummy.matrix.elements[5] ** 2 + dummy.matrix.elements[4] ** 2 + dummy.matrix.elements[6] ** 2 > .1) test(q, q.x, .8, q.z, 'board'); });
    if (!prey) return;
    prey.hit = now;
    caught++;
    tally.textContent = caught === 1 ? 'You caught 1 bug' : `You caught ${caught} bugs`;
    if (calm) draw();
  });
  $('tests').addEventListener('click', e => { const b = e.target.closest('button'); if (b) scrollTo({ top: toScroll(+b.dataset.i + (calm ? .9 : .3)), behavior: calm ? 'auto' : 'smooth' }); });

  /* ---- the loop: the story follows the scroll on a soft spring ---- */
  let clock = 0, last = 0, pos = 0, goal = 0, speed = 0, held = false, slow = 0, ran = 0, awake = false;
  function draw() { measure(); pose(pos, clock); words(pos); gl.render(scene, cam); }
  function tick(ms) {
    if (held || !awake) return;
    requestAnimationFrame(tick);
    const dt = last ? Math.min(.05, (ms - last) / 1000) : 1 / 60;
    if (last && ran++ > 20 && ratio > 1) { slow = mix(slow, ms - last, .06); if (slow > 27) { ratio = Math.max(1, ratio * .8); slow = 0; ran = -30; W = 0; } }
    last = ms; step = dt; clock += dt;
    goal = fromScroll(scrollY);
    if (calm) { const c = Math.min(LAST, Math.floor(goal)); pos = c ? c + .9 : 0; intro = 1; }
    else {
      for (let i = 0; i < 4; i++) { const h = dt / 4; speed += ((goal - pos) * 55 - speed * 14.8) * h; pos = clamp(pos + speed * h, 0, LAST + 1); }
      if (intro < 1) intro = goal > 1 ? 1 : clamp((clock - .9) / (NAME.fall.length / 30));
    }
    draw();
  }
  const wake = on => { if (on && !awake) { awake = true; last = 0; requestAnimationFrame(tick); } awake = on; };

  measure();
  pos = goal = fromScroll(scrollY);
  intro = calm || pos > .1 ? 1 : 0;
  addEventListener('resize', () => { const p = goal, inside = scrollY < starts[LAST + 1], w = W; measure(); if (inside && w !== W) scrollTo(0, toScroll(p)); });
  new IntersectionObserver(([e]) => wake(e.isIntersecting)).observe(stage);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); document.body.classList.add('flat'); awake = false; });
  document.fonts?.load('900 20px Rubik').then(() => { shelves.forEach(s => s.sign.show()); price.is = ''; });
  shelves.forEach(s => s.sign.show());

  return {
    toScroll,
    get state() { return { pos, goal, caught, ratio, calls: gl.info.render.calls, tris: gl.info.render.triangles }; },
    /* Used by the tests: stop the loop and draw one exact moment. */
    hold(p, now = 5) { held = true; pos = p; clock = now; intro = 1; step = 0; draw(); }
  };
})();
