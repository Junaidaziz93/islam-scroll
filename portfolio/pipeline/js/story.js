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
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 1, 600);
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
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(innerWidth > 900 ? 2048 : 1024);
  Object.assign(sun.shadow.camera, { near: 1, far: 90 });
  sun.shadow.bias = -.0005; sun.shadow.normalBias = .03; sun.shadow.radius = 7;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(260, 160), new THREE.ShadowMaterial({ color: '#2a2620', opacity: .24 }));
  floor.rotation.x = FLAT; floor.receiveShadow = true;
  scene.add(sun, sun.target, floor);
  scene.fog = new THREE.Fog('#d9d6d0', 40, 120);

  /* ---- the cast ---- */
  const S = TRACK.s, END = TRACK.total, STOP = S.gate - .95;
  const track = makeTrack(), ball = makeBall(), key = makeKey(), board = makeBoard(), code = makeCode(), socket = makeSocket();
  const gates = [['Build', S.build], ['API tests', S.gate, true], ['DEV', S.dev], ['QA', S.qa], ['UAT', S.uat]].map(a => makeGate(...a));
  const laneGates = LANES.map((name, i) => { const g = makeGate(name, S.lanes); g.position.z += lane(i, 86); g.scale.setScalar(.78); return g; });
  key.rotation.y = Math.PI / 2; key.position.copy(TRACK.get(0).p);
  scene.add(track, ball, key, board, code, socket, ...gates, ...laneGates);

  const many = (geo, mat, n, shadow = true) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = m.receiveShadow = shadow; scene.add(m); return m; };
  const blocks = many(slab(BLOCK * .95, BLOCK * .95, BLOCK * .95, .07, .05, 2), paint('#cbc7c0', .55, .05), BLOCKS.length);
  const twins = many(BALL, ballPaint, 4), crowd = many(BALL, ballPaint, FIELD.rows * FIELD.each);
  const HOOPS = 44, hoops = many(join([[new THREE.TorusGeometry(1, .05, 8, 24, Math.PI), '#fff'], ...[-1, 1].map(s => [new THREE.CylinderGeometry(.05, .05, .74, 8), '#fff', at(s, -.37, 0)]), [new THREE.BoxGeometry(2.1, .07, .1), '#fff', at(0, -.75, 0)]]), new THREE.MeshStandardMaterial({ roughness: .4, metalness: .1 }), HOOPS);

  /* The line under the ball: green for what has passed, red when it stops. */
  const passed = new THREE.MeshStandardMaterial({ color: TONE.pass, emissive: TONE.pass, emissiveIntensity: .35, roughness: .5 });
  const strip = (from, to, across = 0) => { const m = new THREE.Mesh(pipe(from, to, across, -.68, .075), passed); m.frustumCulled = false; scene.add(m); return { m, from, to }; };
  const strips = [strip(.75, END), ...[0, 1, 3, 4].map(i => strip(S.split, S.join, x => lane(i, x)))];
  const fieldStrips = many(new THREE.BoxGeometry(1, .13, .13), passed, FIELD.rows, false);

  /* ---- where the commit is at each point of the story ---- */
  const GO = [[0, 0], [1.64, 0], [2, S.build - 8.5], [2.5, S.build + .5], [3, S.gate - 6], [3.34, STOP], [5.09, STOP], [5.36, S.dev], [5.62, S.qa], [5.88, S.uat], [6.12, S.coil], [6.9, S.coilEnd],
    [7.14, S.split], [7.9, S.join], [8.1, S.field], [9, S.fieldEnd], [9.42, END], [12, END]];
  /* The camera: how far it leaves the ball for a fixed point (x, y, z), the width and height of the picture,
     then the angle down and round.
     Width and height are blended as proportions, so that a zoom keeps an even pace. */
  const gate = TRACK.get(S.gate).p, build = TRACK.get(S.build).p, coil = TRACK.coil;
  const SHOTS = [
    [0, 0, .9, 9.3, -.2, 5.4, 6, .3, -.62], [.75, 1, .9, 9.4, -.4, 5.6, 6.2, .3, -.56], [1.25, 1, -.5, 10.9, -2, 6.6, 8, .12, -.42], [1.55, 1, -.4, 10.7, -1.8, 6.8, 8.2, .14, -.46],
    [2.02, .8, build.x - 1.6, build.y + .5, build.z, 8.6, 8, .28, -.78], [2.5, .8, build.x + .6, build.y + .5, build.z, 8, 7.6, .26, -.86], [3, .8, gate.x - 2, gate.y + .5, gate.z, 7.8, 7.6, .22, -.82],
    [3.5, 1, gate.x - .9, gate.y + .65, gate.z, 5.6, 6, .16, -.74], [4.3, 1, gate.x - 1.8, gate.y + 1.45, gate.z + 1, 5.3, 6.3, .1, -.6], [4.9, 1, gate.x - 1.8, gate.y + 1.45, gate.z + 1, 5.2, 6.2, .1, -.52],
    [5.16, .8, gate.x + .5, gate.y + .6, gate.z, 8, 7.6, .24, -.72], [5.62, .75, 43.5, 7.8, -.8, 10.5, 8.4, .3, -.8], [5.95, .7, 50, 7, -.8, 10, 8.4, .3, -.62],
    [6.25, 1, coil.x, 4.2, coil.z, 10.6, 10.4, .36, -.35], [6.8, 1, coil.x, 3.7, coil.z, 10.2, 10, .32, .12],
    [7.2, .85, 80, 1.6, 0, 12.5, 10, .5, -.7], [7.6, .8, 86, 1.4, 0, 14, 11, .56, -.98], [7.9, .8, 94, 1.4, 0, 14.5, 11.5, .58, -1.02],
    [8.3, .75, 118, 1, 0, 19, 15, .62, -.95], [8.8, .75, 126, 1, 0, 21, 16, .62, -.72], [9.42, 1, 150.2, 3.3, -1.3, 6.8, 7.9, .16, -.5], [10, 1, 150.2, 3.3, -1.3, 6.5, 7.7, .14, -.4],
    [10.5, 1, 110, 3, 0, 44, 32, .55, -.75], [11, 1, 72, 3.5, 0, 72, 50, .5, -.55], [12, 1, 72, 3.5, 0, 72, 50, .5, -.55]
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
  const where = flow(GO), shot = flow(SHOTS.map(r => r.map((x, i) => i === 5 || i === 6 ? Math.log(x) : x)));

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
  const o = new THREE.Object3D(), child = new THREE.Object3D(), f = TRACK.get(0), v = new THREE.Vector3(), tint = new THREE.Color();
  const INK = new THREE.Color(TONE.ink), RED = new THREE.Color(TONE.bug), GREEN = new THREE.Color(TONE.pass), IDLE = new THREE.Color(TONE.idle);
  const SPIN = Math.round(STOP / R / (Math.PI * 2)) * Math.PI * 2 / STOP, L = new THREE.Vector3(-8, 18, 10).normalize(), LX = new THREE.Vector3(0, 1, 0).cross(L).normalize(), LY = L.clone().cross(LX);
  /* The same scatter every time, without a random number. */
  const odd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
  let boardSaid = '', codeSaid = '', shown = -1;
  const roll = (t, d) => { t.rotation.set((d - STOP) * SPIN, Math.atan2(f.t.x, f.t.z), 0, 'YXZ'); };
  const light = (m, k, red = 0) => { m.color.copy(IDLE).lerp(GREEN, k).lerp(RED, red); m.emissive.copy(m.color).multiplyScalar(.45 * Math.max(k, red)); };

  function pose(p, now) {
    const idle = calm ? 0 : 1, d = where(p)[0], red = Math.min(seg(p, 3.3, 3.4), 1 - seg(p, 4.8, 4.88));

    /* the commit */
    const press = seg(p, 1.5, 1.62), open = Math.min(seg(p, 4.04, 4.26), 1 - seg(p, 4.96, 5.06));
    TRACK.get(d, f);
    ball.position.copy(f.p);
    ball.position.y += .3 * (1 - press);
    roll(ball, d);
    ball.skin.color.copy(INK).lerp(RED, red); ball.skin.emissive.copy(RED).multiplyScalar(red * .3);
    ball.halves[0].position.y = open * .5; ball.halves[1].position.y = 0;
    ball.halves[0].rotation.z = open * .22;
    key.cap.position.y = .3 * (1 - press);

    /* camera */
    const s = shot(p), wide = Math.exp(s[4]), u = Math.min(view.w / wide, view.h / Math.exp(s[5])), dist = H / (u * 2 * Math.tan(cam.fov * Math.PI / 360));
    const side = s[7] + Math.sin(now * .3) * .012 * idle, down = s[6];
    v.set(mix(f.p.x, s[1], s[0]), mix(f.p.y + .3, s[2], s[0]), mix(f.p.z, s[3], s[0]));
    cam.position.set(v.x + Math.sin(side) * Math.cos(down) * dist, v.y + Math.sin(down) * dist, v.z + Math.cos(side) * Math.cos(down) * dist);
    cam.lookAt(v);
    cam.near = Math.max(1, dist - 40); cam.far = dist + 160;
    scene.fog.near = dist + 8 + wide * .4; scene.fog.far = dist + 60 + wide * 1.6;
    cam.setViewOffset(W, H, W / 2 - view.x, H / 2 - view.y, W, H);

    /* the light travels along, in whole shadow pixels so that edges never shimmer */
    const reach = Math.max(15, wide * .85), sc = sun.shadow.camera, px = 2 * reach / sun.shadow.mapSize.x;
    if (sc.right !== reach) { sc.left = sc.bottom = -reach; sc.right = sc.top = reach; sc.updateProjectionMatrix(); }
    const a = Math.round(v.dot(LX) / px) * px, b = Math.round(v.dot(LY) / px) * px, c = v.dot(L);
    sun.target.position.set(0, 0, 0).addScaledVector(LX, a).addScaledVector(LY, b).addScaledVector(L, c);
    sun.position.copy(sun.target.position).addScaledVector(L, 45);
    sun.target.updateMatrixWorld();
    floor.position.x = 75;

    /* the green line */
    passed.color.copy(GREEN).lerp(RED, red); passed.emissive.copy(passed.color);
    const early = i => Math.sin(clamp((d - S.split) / (S.join - S.split)) * Math.PI) * [2.2, -1.6, 0, 1.2, -2.4][i];
    strips.forEach((x, i) => {
      const e = i ? d + early(i > 2 ? i : i - 1) : d, k = clamp((e - x.from) / (x.to - x.from)), n = Math.floor(k * x.m.geometry.steps);
      x.m.visible = n > 0; x.m.geometry.setDrawRange(0, n * x.m.geometry.sides * 6);
    });

    /* gates */
    gates.forEach((g, i) => light(g.light, seg(d, [S.build, S.gate, S.dev, S.qa, S.uat][i] - .2, [S.build, S.gate, S.dev, S.qa, S.uat][i] + 1), i === 1 ? red : 0));
    const shut = Math.min(seg(p, 3.08, 3.26), 1 - seg(p, 4.98, 5.1));
    gates[1].doors.forEach(x => x.scale.x = Math.max(.04, shut));
    laneGates.forEach((g, i) => light(g.light, seg(d + early(i), S.lanes - .1, S.lanes + .9)));

    /* the build: blocks fly in and lock together just ahead of the ball */
    blocks.visible = p > 1.55 && (p < 4 || p > 10);
    if (blocks.visible) {
      const g = gates[0];
      BLOCKS.forEach((q, i) => {
        const wait = (-q[2] / BLOCK - .9) * .024 + (q[1] / BLOCK + 1) * .02 + (odd(i, 5) + 1) * .015, k = seg(p, 1.9 + wait, 2.16 + wait), away = 1 - k;
        child.position.set(q[0] + odd(i, 1) * 5 * away, q[1] + (2.5 + odd(i, 2) * 3) * away, q[2] + odd(i, 3) * 4 * away);
        child.rotation.set(odd(i, 4) * 3 * away, odd(i, 6) * 3 * away, 0); child.scale.setScalar(Math.max(.0001, seg(p, 1.62 + wait * .5, 1.8 + wait * .5)));
        child.updateMatrix();
        g.updateMatrix(); blocks.setMatrixAt(i, child.matrix.premultiply(g.matrix));
      });
      blocks.instanceMatrix.needsUpdate = true;
    }

    /* the coil: every old test lights up as the ball goes through it */
    const cf = pose.cf ||= TRACK.get(0);
    for (let i = 0; i < HOOPS; i++) {
      const e = coil.from + (coil.to - coil.from) * (i + .5) / HOOPS, k = seg(d, e - .3, e + .5);
      if (!pose.set) {
        TRACK.get(e, cf);
        o.position.copy(cf.p); o.rotation.set(0, Math.atan2(cf.t.x, cf.t.z), 0); o.scale.setScalar(1); o.updateMatrix(); hoops.setMatrixAt(i, o.matrix);
      }
      hoops.setColorAt(i, tint.set('#cfccc5').lerp(GREEN, k));
    }
    hoops.instanceColor.needsUpdate = true;
    if (!pose.set) { hoops.instanceMatrix.needsUpdate = true; pose.set = true; }

    /* the same commit in five browsers at once */
    twins.visible = d > S.split && d < S.join;
    if (twins.visible) {
      [0, 1, 3, 4].forEach((i, n) => {
        const e = d + early(i); TRACK.get(e, f);
        o.position.copy(f.p); o.position.z += lane(i, f.p.x); roll(o, e); o.scale.setScalar(1); o.updateMatrix(); twins.setMatrixAt(n, o.matrix);
      });
      twins.instanceMatrix.needsUpdate = true;
    }

    /* a hundred other commits */
    crowd.visible = p > 7.3;
    fieldStrips.visible = p > 7.9;
    if (crowd.visible) {
      const len = FIELD.to - FIELD.from, moved = p * 7 + now * .9 * idle;
      for (let i = 0; i < crowd.count; i++) {
        const row = i % FIELD.rows, x = ((Math.floor(i / FIELD.rows) + odd(row, 9) * .5) * len / FIELD.each + moved * (1 + odd(row, 8) * .25)) % len, e = (x + len) % len;
        const k = Math.max(.0001, Math.min(1, e / .9, (len - e) / .9));
        o.position.set(FIELD.from + e, .6 + .6 * k, FIELD.z(row)); o.rotation.set(e / R, Math.PI / 2, 0, 'YXZ');
        o.scale.setScalar(k); o.updateMatrix(); crowd.setMatrixAt(i, o.matrix);
      }
      crowd.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < FIELD.rows; i++) {
        const k = seg(p, 8.12 + (i % 10) * .03, 8.5 + (i % 10) * .03) * len;
        o.position.set(FIELD.from + k / 2, .52, FIELD.z(i)); o.rotation.set(0, 0, 0); o.scale.set(Math.max(k, .0001), 1, 1); o.updateMatrix(); fieldStrips.setMatrixAt(i, o.matrix);
      }
      fieldStrips.instanceMatrix.needsUpdate = true;
    }

    /* the requirement, at the start and again at the end */
    const last = p > 5, up = last ? seg(p, 8.95, 9.3) : seg(p, .72, 1.1);
    board.visible = up > .001 && (p < 3 || last);
    if (last) board.position.set(151.4, 3.75 - (1 - up) * 1.5, -3.4); else board.position.set(.3, 11.3 - (1 - up) * 1.5, -3.6);
    board.rotation.y = -.45 + (1 - up) * .9; board.scale.setScalar(Math.max(.001, up));
    const say = last ? { ticks: Math.floor(clamp((p - 9.38) / .24) * 3.001), live: p > 9.68 } : { wrote: Math.round(clamp((p - 1.02) / .42) * 48) / 48 };
    if (board.visible && JSON.stringify(say) !== boardSaid) { boardSaid = JSON.stringify(say); drawBoard(board.app, say); }
    light(socket.light, seg(p, 9.36, 9.46));

    /* the code inside the commit */
    const out = Math.min(seg(p, 4.1, 4.36), 1 - seg(p, 4.93, 5.05));
    code.visible = out > .001;
    if (code.visible) {
      const n = { look: p < 4.38 ? -1 : Math.min(3, Math.floor((p - 4.38) / .05)), found: p > 4.6, fixed: p > 4.8 };
      if (JSON.stringify(n) !== codeSaid) { codeSaid = JSON.stringify(n); drawCode(code.app, n); }
      code.position.set(ball.position.x + Math.sin(side) * 2.2 * out - .2 * out, ball.position.y + .25 + 2.35 * out, ball.position.z + Math.cos(side) * 2.2 * out);
      code.rotation.set(-down * out, side, 0, 'YXZ'); code.scale.setScalar(Math.max(.001, out));
    }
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
    boardSaid = codeSaid = ''; [key, ball, ...gates, ...laneGates].forEach(x => x.write()); if (held) draw();
  });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); held = true; document.body.classList.add('flat'); });
  requestAnimationFrame(tickOver);

  return {
    toScroll,
    get state() { return { pos, ratio, calls: gl.info.render.calls, tris: gl.info.render.triangles }; },
    /* Used by the tests: where the ball is on the screen, and how large. */
    probe(p) { held = true; pose(p, 5); cam.updateMatrixWorld(); const a = ball.position.clone().project(cam); return { x: (a.x + 1) / 2 * W, y: (1 - a.y) / 2 * H, zoom: 1 / cam.position.distanceTo(ball.position) }; },
    /* Used by the tests: stop the loop and draw one exact moment. */
    hold(p, now = 5) { held = true; pos = p; clock = now; draw(); }
  };
})();
