/* Runs the story. The scroll position goes in and one drawn frame comes out: every pose is worked out
   from the scroll alone, so the story plays the same forwards and backwards. */
const story = (() => {
  const $ = id => document.getElementById(id);
  const main = $('story'), stage = $('stage'), canvas = $('world'), bar = document.querySelector('#line i'), says = [...document.querySelectorAll('.say')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, LAST = CHAPTERS.length - 1;

  let gl;
  try { gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch { document.body.classList.add('flat'); return; }

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
  const soft = k => k * k * k * (k * (k * 6 - 15) + 10), seg = (t, a, b) => soft(clamp((t - a) / (b - a)));
  const FLAT = -Math.PI / 2;

  /* ---- studio ---- */
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(22, 1, 1, 400);
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.PCFSoftShadowMap;
  {
    const room = new THREE.Scene();
    const wall = (i, w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fffaf2').multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); room.add(m); };
    wall(.6, 20, 20, 20, 0, 0, 0); wall(5, 9, .2, 4, 0, 9, 2); wall(4, .2, 9, 2, -9, 2, 3); wall(1.6, .2, 9, 3, 9, 2, 4);
    const pm = new THREE.PMREMGenerator(gl);
    scene.environment = pm.fromScene(room, .02).texture;
    pm.dispose();
  }
  const sun = new THREE.DirectionalLight('#fff4e4', 1.35);
  sun.position.set(-8, 18, 10); sun.castShadow = true;
  sun.shadow.mapSize.setScalar(innerWidth > 900 ? 2048 : 1024);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 50 });
  sun.shadow.bias = -.0005; sun.shadow.normalBias = .03; sun.shadow.radius = 7;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.ShadowMaterial({ color: '#2a2620', opacity: .24 }));
  floor.rotation.x = FLAT; floor.receiveShadow = true;
  scene.add(sun, floor);

  /* ---- the cast ---- */
  const phone = makePhone(), bug = makeBug(), lens = makeLens(), dome = makeDome();
  bug.castShadow = true;
  phone.add(bug);
  scene.add(phone, lens, dome);

  const face = picture(...FACE);
  const COLS = 14, ROWS = 7, N = COLS * ROWS - 1, HOME = 3 * COLS + 6;
  const many = (geo, mat, n, shadow) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = shadow; scene.add(m); return m; };
  const bodies = many(slab(PHONE.w, PHONE.h, PHONE.d, .46, .06, 5), paint(TONE.body, .38, .35), N, true);
  const faces = many(sheet(PHONE.w - .2, PHONE.h - .2, .36, 6), lit(face.t), N, false);
  const badge = picture(128, 128);
  tick(badge.g, 64, 64, 60);
  const ticks = many(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ map: badge.t }), N + 1, false);
  const lenses = many(LENS, lensPaint, N + 1, true);

  const labels = ['QA', 'DEV', 'UAT'].map(makeLabel);
  labels.forEach(l => scene.add(l));
  const scan = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .34, side: THREE.DoubleSide, depthWrite: false }));
  const scanEdge = new THREE.LineSegments(new THREE.EdgesGeometry(scan.geometry), new THREE.LineBasicMaterial({ color: TONE.pass }));
  scan.add(scanEdge); scene.add(scan);
  /* The measured outline drawn around the phone while the requirement is written. */
  const notes = (() => {
    const v = [], l = (...a) => v.push(...a), x = PHONE.w / 2, y = PHONE.h / 2;
    for (const s of [-1, 1]) { l(-x, s * y, 0, -x - .75, s * y, 0); l(s * x, y, 0, s * x, y + .6, 0); }
    l(-x - .5, -y, 0, -x - .5, y, 0); l(-x, y + .38, 0, x, y + .38, 0);
    for (const h of [2.2, 1.55, .68, -.18, -1.17, -2.25]) l(x + .08, h, 0, x + .9, h, 0);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: TONE.ink, transparent: true }));
    m.position.z = .2; phone.add(m);
    return m;
  })();

  /* ---- where the phone stands in each chapter: x, y, z, turn x, y, z, size, how far it is opened ---- */
  const STAND = [
    [0, 3.7, 0, -.2, -.52, .07, 1, 0], [0, 3.7, 0, 0, .12, 0, 1, 0], [0, 3.4, 0, -.62, .3, .16, 1, 0], [0, .95, 0, -1.22, 0, .62, 1, 1], [0, 3.5, 0, 0, 0, 0, 1, 0],
    [0, 3.5, 2.4, 0, .5, 0, 1, 0], [0, .16, 0, FLAT, 0, 0, .3, 0], [0, .16, 0, FLAT, 0, 0, .3, 0], [-.75, 3.6, 0, -.06, .34, 0, 1, 0]
  ];
  /* The same for the other phones. */
  function copy(i, c) {
    if (c === 4) return i < 2 ? [i ? 3.7 : -3.7, 3.5, 0, 0, 0, 0, 1] : [0, 3.5, -.5, 0, 0, 0, 0];
    if (c === 5) return i < 5 ? [(i + 1) * 1.6, 3.5, 2.4 - (i + 1) * 2.5, 0, .5, 0, 1] : [6, 3.5, -10, 0, .5, 0, 0];
    if (c === 6 || c === 7) { const n = i < HOME ? i : i + 1, x = n % COLS - 6, z = Math.floor(n / COLS) - 3; return [x * 1.12, .16, z * 2.14, FLAT, 0, 0, .3]; }
    return [...STAND[c].slice(0, 6), 0];
  }
  /* The camera: middle of the picture, its width and height, then the angle down and round. */
  const SHOTS = [
    [0, 3.6, 0, 6.2, 7.6, .1, .12], [0, 3.8, 0, 6.6, 7.8, .05, .1], [0, 3, 0, 5.4, 6.1, .12, -.12], [0, 3, 0, 7.6, 7.6, .32, 0], [0, 3.75, 0, 11.8, 7.6, .05, 0],
    [2.3, 3.2, 0, 11, 7.6, .2, -.14], [.4, 0, 0, 16.6, 13, .86, .34], [.4, 0, 0, 17, 13, .72, -.3], [.2, 3.3, 0, 6.4, 7.7, .14, -.1]
  ];
  const REST = [.2, 3.3, 0, 7, 8, .3, -.7];

  let W = 0, H = 0, view = {}, starts = [], ratio = Math.min(devicePixelRatio || 1, 2);
  function measure() {
    const vh = stage.clientHeight || innerHeight, w = document.documentElement.clientWidth, h = canvas.clientHeight || innerHeight;
    if (w === W && h === H && starts.vh === vh) return;
    starts = [0]; starts.vh = vh;
    CHAPTERS.forEach((c, i) => starts.push(starts[i] + c.long * vh));
    main.style.height = starts[LAST + 1] + vh + 'px';
    W = w; H = h;
    view = W >= 900 && W / vh >= 1.1 ? { x: W * .69, y: vh * .5, w: W * .5, h: vh * .8 } : { x: W / 2, y: vh * .345, w: W * .96, h: vh * .53 };
    gl.setPixelRatio(ratio);
    gl.setSize(W, H, false);
    cam.aspect = W / H;
  }
  const fromScroll = y => {
    for (let i = 0; i <= LAST; i++) if (y < starts[i + 1]) return i + Math.max(0, y - starts[i]) / (starts[i + 1] - starts[i]);
    return LAST + 1 + clamp((y - starts[LAST + 1]) / Math.max(1, document.documentElement.scrollHeight - innerHeight - starts[LAST + 1]));
  };
  const toScroll = p => { const i = Math.min(LAST, Math.floor(p)); return starts[i] + (p - i) * (starts[i + 1] - starts[i]); };

  /* ---- one frame ---- */
  const o = new THREE.Object3D(), child = new THREE.Object3D(), v = new THREE.Vector3(), q = new THREE.Quaternion();
  const poseTo = (t, a) => { t.position.set(a[0], a[1], a[2]); t.rotation.set(a[3], a[4], a[5]); t.scale.setScalar(Math.max(a[6], .0001)); };
  const between = (a, b, k) => a.map((x, i) => mix(x, b[i], k));
  let drawn = '', shown = -1;

  function pose(p, now) {
    const c = Math.min(LAST, Math.floor(p)), t = clamp(p - c), was = Math.max(0, c - 1), go = c ? seg(t, 0, .34) : 1, end = clamp(p - LAST - 1);
    const during = i => clamp(p - i), idle = calm ? 0 : 1;

    /* camera */
    let s = between(SHOTS[was], SHOTS[c], go);
    if (end) s = between(s, REST, soft(clamp(end * 1.05)));
    const u = Math.min(view.w / s[3], view.h / s[4]), dist = H / (u * 2 * Math.tan(cam.fov * Math.PI / 360)), side = s[6] + (c === LAST ? 0 : t * .1 - .05) + Math.sin(now * .3) * .012 * idle;
    cam.position.set(s[0] + Math.sin(side) * Math.cos(s[5]) * dist, s[1] + Math.sin(s[5]) * dist, s[2] + Math.cos(side) * Math.cos(s[5]) * dist);
    cam.lookAt(s[0], s[1], s[2]);
    cam.near = Math.max(1, dist - 30); cam.far = dist + 45;
    cam.setViewOffset(W, H, W / 2 - view.x, H / 2 - view.y, W, H);

    /* the phone */
    const m = between(STAND[was], STAND[c], go), float = Math.sin(now * .9) * .05 * idle * (c > 5 && c < 8 ? 0 : 1);
    m[1] += float;
    poseTo(phone, m);
    const open = m[7];
    phone.plates.forEach((l, i) => { l.position.z = mix([.15, .05, 0, -.05][i], .2 + (3 - i) * 1.62, open); l.visible = i === 0 || open > .002; });
    const wrong = p > 2.5 && p < 3.84, built = p < 1 ? 1 : p < 1.34 ? 1 - seg(t, .02, .3) : seg(during(1), .42, .8), rows = p >= 5 && p < 6 ? Math.floor(clamp((t - .42) / .12, 0, 3)) : 0, paid = p > 8.45;
    const key = [Math.round(built * 160), wrong, rows, paid].join();
    if (key !== drawn) { drawn = key; drawApp(phone.app, { built, wrong, ticks: rows, paid }); }
    notes.material.opacity = Math.min(seg(during(1), .22, .4), 1 - seg(during(1), .84, .98)) * .75;
    notes.visible = notes.material.opacity > .01;

    /* the bug walks on the glass, then hides under it */
    let bx = 0, by = 0, bz = .2, turn = 0, size = .5, walk = 0;
    if (p < 1) { const a = now * .35 * idle; bx = .55 + Math.sin(a) * .35; by = -1.0 + Math.cos(a * .8) * .3; turn = -a * .6 + .6; walk = idle; size = .5 * (1 - seg(t, .7, .95)); }
    else if (p < 2) size = 0;
    else if (p < 3) { const k = seg(t, .16, .52); bx = mix(-.2, .62, k) + Math.sin(k * 9) * .22; by = mix(-2.9, -1.62, k); turn = -.3 - Math.cos(k * 9) * .5; size = .62 * seg(t, .1, .2); walk = k < 1 ? 1 : 0; }
    else if (p < 4) { bx = mix(.62, .75, go); by = mix(-1.62, -2.3, go); bz = mix(.2, phone.plates[3].position.z + .07, seg(t, 0, .12)); turn = .4; size = .62 * (1 - seg(t, .78, .86)); }
    else size = 0;
    bug.visible = size > .01;
    if (bug.visible) {
      const see = p < 3 ? seg(during(2), .66, .8) : seg(during(3), .5, .66);
      bug.position.set(bx, by, bz);
      bug.rotation.set(Math.PI / 2, turn + Math.sin(now * 14) * .05 * walk, 0, 'XYZ');
      bug.scale.setScalar(size * (1 + see * .45));
    }

    /* the lens follows the search */
    lens.visible = p < 1.3 || p > 2.4 && p < 5.2;
    if (lens.visible) {
      let lx = bx, ly = by, lz = bz + .75, out = 0;
      if (p < 1.3) out = seg(p, .72, 1.1);
      else if (p < 3) { out = 1 - seg(t, .5, .74); }
      else if (p < 4) { const search = seg(t, .4, .58); lx = mix(.62, bx, search); ly = mix(-1.62, by, search); lz = mix(phone.plates[0].position.z + .7, bz + .7, search); }
      if (p < 4) { v.set(lx, ly, lz); phone.localToWorld(v); q.copy(phone.quaternion); }
      if (p >= 4) {
        const w = during(4), stop = seg(w, .3, .42) * -3.7 + seg(w, .5, .6) * 3.7 + seg(w, .68, .78) * 3.7;
        phone.localToWorld(v.set(.75, -2.3, .7)); q.identity();
        v.lerp(o.position.set(stop, 3.1, 1.3), seg(w, 0, .32)); out = seg(w, .86, 1);
        q.copy(phone.quaternion);
      }
      v.y += out * 5.5; v.x += out * 6;
      lens.position.copy(v); lens.quaternion.copy(q);
      lens.visible = out < .995;
    }

    /* the other phones, and a tick for each one that passes */
    const crowd = p > 4 && p < 8.4;
    bodies.visible = faces.visible = crowd;
    ticks.visible = p > 4.2 && p < 8.4;
    lenses.visible = p > 6.9 && p < 8.3;
    if (crowd) for (let i = 0; i <= N; i++) {
      const mainOne = i === N, n = mainOne ? HOME : i < HOME ? i : i + 1, col = n % COLS, row = Math.floor(n / COLS);
      if (mainOne) { o.position.copy(phone.position); o.quaternion.copy(phone.quaternion); o.scale.copy(phone.scale); }
      else {
        const late = c === 6 ? seg(t, Math.hypot(col - 6, row - 3) * .016, .3 + Math.hypot(col - 6, row - 3) * .016) : go;
        const a = between(copy(i, was), copy(i, c), late);
        if (c === 6) a[1] += Math.sin(late * Math.PI) * .8;
        a[1] += c < 6 ? float : 0;
        poseTo(o, a);
      }
      o.updateMatrix();
      if (!mainOne) {
        bodies.setMatrixAt(i, o.matrix);
        child.position.set(0, 0, PHONE.d / 2 + .012); child.rotation.set(0, 0, 0); child.scale.setScalar(1); child.updateMatrix();
        faces.setMatrixAt(i, child.matrix.premultiply(o.matrix));
      }
      let pass = 0;
      if (p < 5) pass = seg(t, ...(mainOne ? [.58, .66] : i === 0 ? [.4, .48] : [.76, .84])) * (mainOne || i < 2 ? 1 : 0);
      else if (p < 6) pass = mainOne ? 0 : i < 5 ? (i < 2 ? 1 - seg(t, 0, .1) : 0) + seg(t, .5 + i * .07, .57 + i * .07) : 0;
      else if (p < 7) pass = (i < 5 && t < .1 ? 1 - t * 10 : 0) + seg(t, .42 + (col + row) * .018, .5 + (col + row) * .018);
      else pass = p < 8 ? 1 : 1 - seg(t, 0, .12);
      child.position.set(0, c > 5 ? 0 : -.4, PHONE.d / 2 + .06); child.rotation.set(0, 0, 0); child.scale.setScalar(Math.max(.0001, pass * (c > 5 ? 1.05 : .72))); child.updateMatrix();
      ticks.setMatrixAt(i, child.matrix.premultiply(o.matrix));
      if (lenses.visible) {
        const d = Math.hypot(col - 6, row - 3) * .035, k = p < 8 ? seg(t, .1 + d, .34 + d) : 1 - seg(t, 0, .25), a = now * .8 + n * 1.7;
        child.position.set(o.position.x + Math.cos(a) * .07 * idle, .95 + (1 - k) * 4, o.position.z + Math.sin(a) * .1 * idle);
        child.rotation.set(FLAT, 0, 0); child.scale.setScalar(Math.max(.0001, k * .3)); child.updateMatrix();
        lenses.setMatrixAt(i, child.matrix);
      }
    }
    for (const x of [bodies, faces, ticks, lenses]) if (x.visible) x.instanceMatrix.needsUpdate = true;

    labels.forEach((l, i) => {
      const a = p >= 4 && p < 5.2 ? Math.min(seg(during(4), .22, .36), 1 - seg(during(5), 0, .12)) : 0;
      l.visible = a > .01; l.material.opacity = a; l.position.set([0, -3.7, 3.7][i], 7.25, 0);
    });
    const sw = p >= 5 && p < 6 ? seg(t, .36, .92) : 0;
    scan.visible = sw > .005 && sw < .995;
    scan.position.set(mix(-.8, 8.6, sw), 3.6, mix(4.2, -11.6, sw)); scan.rotation.y = .5; scan.scale.set(4.6, 7.4, 1);

    /* the bug under glass */
    const kept = seg(p - 8, .3, .6);
    dome.visible = p > 8.25;
    dome.position.set(1.55, 0, 2.1); dome.scale.setScalar(Math.max(.001, kept) * 1.05); dome.rotation.y = (1 - kept) * 2;
    if (dome.visible) dome.bug.rotation.y = .7 + Math.sin(now * 1.3) * .12 * idle;
  }

  function words(p) {
    const c = p >= LAST + 1 ? -1 : Math.min(LAST, Math.floor(p + (p % 1 > .97 ? .03 : 0)));
    const left = clamp((scrollY - starts[LAST + 1]) / (starts.vh * .45));
    stage.style.opacity = 1 - left;
    document.body.classList.toggle('reading', left > .5);
    bar.style.transform = `scaleX(${clamp(p / (LAST + 1))})`;
    if (c === shown) return;
    shown = c;
    says.forEach((s, i) => s.classList.toggle('on', i === c || c === -1 && i === LAST));
  }

  /* ---- the loop: the scene follows the scroll on a soft spring ---- */
  let clock = 0, last = 0, pos = 0, speed = 0, held = false, slow = 0, seen = 0;
  function draw() { measure(); pose(pos, clock); words(pos); gl.render(scene, cam); }
  function tickOver(ms) {
    if (held) return;
    requestAnimationFrame(tickOver);
    const gap = last ? ms - last : 16;
    if (++seen > 20 && ratio > 1 && gap < 200) { slow = mix(slow, gap, .06); if (slow > 26) { ratio = Math.max(1, ratio * .8); slow = 0; seen = -30; W = 0; } }
    last = ms;
    const dt = Math.min(.05, gap / 1000);
    clock += dt;
    measure();
    const goal = fromScroll(scrollY);
    if (calm) { const c = Math.floor(goal); pos = c > LAST ? LAST + 1 : c ? c + .9 : 0; }
    else {
      if (Math.abs(goal - pos) > 2.5) { pos = goal + Math.sign(pos - goal) * 1.2; speed = 0; }
      for (let i = 0; i < 4; i++) { const h = dt / 4; speed += ((goal - pos) * 60 - speed * 15.5) * h; pos = clamp(pos + speed * h, 0, LAST + 2); }
    }
    draw();
  }

  const paper = () => { drawn = ''; drawApp(face); labels.forEach(l => l.write()); };
  measure(); paper();
  pos = fromScroll(scrollY);
  document.fonts?.load('500 20px "Hanken Grotesk"').then(() => document.fonts.load('600 20px "Hanken Grotesk"')).then(() => { paper(); phone.redraw(); if (held) draw(); });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); held = true; document.body.classList.add('flat'); });
  requestAnimationFrame(tickOver);

  return {
    toScroll,
    get state() { return { pos, ratio, calls: gl.info.render.calls, tris: gl.info.render.triangles }; },
    /* Used by the tests: stop the loop and draw one exact moment. */
    hold(p, now = 5) { held = true; pos = p; clock = now; draw(); }
  };
})();
