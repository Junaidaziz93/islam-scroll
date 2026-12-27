/* The person in the last scene: a figure with bones, read from one small file. */
async function loadAvatar(url) {
  const buf = await (await fetch(url)).arrayBuffer(), len = new DataView(buf).getUint32(0, true), meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len))), base = 4 + len;
  const root = new THREE.Group(), bones = {}, list = [];
  meta.bones.forEach(([name, up, p]) => { const b = new THREE.Bone(); b.name = name; b.home = new THREE.Vector3(...p); if (up < 0) { b.position.copy(b.home); root.add(b); } else { b.position.copy(b.home).sub(list[up].home); list[up].add(b); } list.push(b); bones[name] = b; });
  root.updateMatrixWorld(true);
  const sk = new THREE.Skeleton(list), get = (T, at, n) => new T(buf, base + at, n);
  const std = o => new THREE.MeshStandardMaterial(o);
  const pic = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const face = await new THREE.TextureLoader().loadAsync(url.replace('avatar.bin', 'skin.jpg')); face.colorSpace = THREE.SRGBColorSpace; face.anisotropy = 4;
  const knit = std({ color: '#3c4148', roughness: .95, side: THREE.DoubleSide }), rib = std({ color: '#363b41', roughness: .95, side: THREE.DoubleSide });
  const look = { cloth: knit, rib, slacks: std({ color: '#6b6965', roughness: .9, side: THREE.DoubleSide }), strap: std({ color: '#d8d6d1', roughness: .6, side: THREE.DoubleSide }), lash: std({ color: '#1a100b', roughness: .6, side: THREE.DoubleSide, transparent: true, opacity: .75 }), hand: std({ color: '#c99578', roughness: .55 }), head: std({ map: face, roughness: .52 }), shoe: std({ color: '#26262a', roughness: .55 }), sole: std({ color: '#f3f2ee', roughness: .7 }) };
  root.parts = {};
  for (const p of meta.parts) {
    const g = new THREE.BufferGeometry(), q = get(Uint16Array, p.pos, p.n * 4), v = new Float32Array(p.n * 3);
    for (let i = 0; i < p.n; i++) for (let k = 0; k < 3; k++) v[i * 3 + k] = p.min[k] + q[i * 4 + k] / 65535 * p.size[k];
    const n = get(Int8Array, p.nor, p.n * 4), m = new Float32Array(p.n * 3);
    for (let i = 0; i < p.n; i++) for (let k = 0; k < 3; k++) m[i * 3 + k] = n[i * 4 + k] / 127;
    g.setAttribute('position', new THREE.BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m, 3));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(get(Uint8Array, p.ji, p.n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(get(Uint8Array, p.jw, p.n * 4), 4, true));
    if (p.uv) g.setAttribute('uv', new THREE.BufferAttribute(get(Uint16Array, p.uv, p.n * 2), 2, true));
    if (p.col) { g.setAttribute('color', new THREE.BufferAttribute(get(Uint8Array, p.col, p.n * 4), 4, true)); }
    if (p.shut) { const s = get(Int8Array, p.shut[1], p.n * 4), d = new Float32Array(p.n * 3); for (let i = 0; i < p.n; i++) for (let k = 0; k < 3; k++) d[i * 3 + k] = s[i * 4 + k] / 127 * p.shut[0]; g.morphAttributes.position = [new THREE.BufferAttribute(d, 3)]; g.morphTargetsRelative = true; }
    g.setIndex(new THREE.BufferAttribute(get(p.n < 65536 ? Uint16Array : Uint32Array, p.idx, p.t), 1));
    const x = new THREE.SkinnedMesh(g, look[p.name]); x.bind(sk, new THREE.Matrix4()); x.castShadow = x.receiveShadow = true; x.frustumCulled = false; root.add(x); root.parts[p.name] = x;
  }
  const head = bones.head, home = head.home, onHead = m => { m.position.copy(home).negate(); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; head.add(m); return m; };
  /* eyes */
  const iris = pic(256, 128, (g, w, h) => { g.fillStyle = '#e9e2da'; g.fillRect(0, 0, w, h); const x = w * .25, y = h / 2, e = (rx, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, rx, 0, 0, 7); g.fill(); }; e(17, '#1d2418'); e(15, '#4b5a3c'); e(11, '#66734d'); e(7.5, '#050302'); });
  root.eyes = meta.eyes.map(([x, y, z, r]) => { const e = onHead(new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), new THREE.MeshStandardMaterial({ map: iris, roughness: .08 }))); e.position.add(new THREE.Vector3(x, y, z)); e.castShadow = false; return e; });
  /* brows: one thin blade a hair */
  const hairs = meta.hair, V3 = THREE.Vector3, a = new V3(), b = new V3(), n = new V3(), s = new V3();
  {
    const h = hairs.short, q = get(Uint16Array, h.p, h.n * 4), d = get(Int8Array, h.d, h.n * 8), pos = new Float32Array(h.n * 9), nor = new Float32Array(h.n * 9);
    for (let i = 0; i < h.n; i++) {
      a.set(...[0, 1, 2].map(k => h.lo[k] + q[i * 4 + k] / 65535 * h.size[k])); b.set(d[i * 8], d[i * 8 + 1], d[i * 8 + 2]).normalize(); n.set(d[i * 8 + 4], d[i * 8 + 5], d[i * 8 + 6]).normalize();
      s.crossVectors(b, n).normalize().multiplyScalar(.00042); const l = q[i * 4 + 3] / 1e6;
      [a.x - s.x, a.y - s.y, a.z - s.z, a.x + s.x, a.y + s.y, a.z + s.z, a.x + b.x * l, a.y + b.y * l, a.z + b.z * l].forEach((x, k) => { pos[i * 9 + k] = x; nor[i * 9 + k] = [n.x, n.y, n.z][k % 3]; });
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    const m = onHead(new THREE.Mesh(g, std({ color: '#2e1d13', roughness: .7, side: THREE.DoubleSide }))); m.castShadow = false;
  }
  /* the badge on the lanyard */
  {
    const card = pic(256, 340, (g, w, h) => { g.fillStyle = '#f7f6f2'; g.fillRect(0, 0, w, h); g.fillStyle = '#17181a'; g.fillRect(0, 0, w, 62); g.textAlign = 'center'; g.font = '600 118px "Hanken Grotesk", sans-serif'; g.fillText('QA', w / 2, 224); g.fillStyle = '#b9b6af'; g.fillRect(58, 268, 140, 10); g.fillRect(84, 292, 88, 10); }), chest = bones.spine03;
    const m = new THREE.Mesh(new THREE.BoxGeometry(.066, .088, .003), [1, 2, 3, 4, 5, 6].map(i => i === 5 ? std({ map: card, roughness: .4 }) : std({ color: '#d8d6d1' }))); m.position.set(...meta.badge).sub(chest.home); m.rotation.x = -.1; m.castShadow = true; m.frustumCulled = false; chest.add(m);
  }
  /* the hair: flat locks, each a painted bundle of strands */
  {
    const h = hairs.locks, M = h.m, q = get(Uint16Array, h.p, h.n * M * 4), d = get(Int8Array, h.d, h.n * M * 4), pos = [], nor = [], uv = [], idx = [];
    const at = (i, k, o) => o.set(h.lo[0] + q[(i * M + k) * 4] / 65535 * h.size[0], h.lo[1] + q[(i * M + k) * 4 + 1] / 65535 * h.size[1], h.lo[2] + q[(i * M + k) * 4 + 2] / 65535 * h.size[2]);
    for (let i = 0; i < h.n; i++) for (let k = 0; k < M; k++) {
      at(i, Math.max(0, k - 1), a); at(i, Math.min(M - 1, k + 1), b); b.sub(a); at(i, k, a); const j = (i * M + k) * 4; n.set(d[j], d[j + 1], d[j + 2]).normalize(); s.crossVectors(b, n).normalize();
      const t = k / (M - 1), w = .0135 * (.12 + .88 * Math.sin(Math.min(1, t * 2.4) * Math.PI / 2)) * (1 - .55 * Math.max(0, t - .65) / .35), v = pos.length / 3, u0 = (i % 4) / 4;
      for (const e of [-1, 1]) { pos.push(a.x + s.x * w * e, a.y + s.y * w * e, a.z + s.z * w * e); const nx = n.clone().addScaledVector(s, e * .45).normalize(); nor.push(nx.x, nx.y, nx.z); uv.push(u0 + (e > 0 ? .245 : .005), 1 - t); }
      if (k) idx.push(v - 2, v - 1, v, v - 1, v + 1, v);
    }
    const strands = pic(256, 256, (g, W, H) => { g.clearRect(0, 0, W, H); let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; for (let c = 0; c < 4; c++) for (let i = 0; i < 46; i++) { const x = c * 64 + 5 + rnd() * 54, edge = Math.abs(x - c * 64 - 32) / 27, l = 34 + rnd() * 60, end = H * (1 - .30 * rnd() - .22 * edge * rnd()); g.strokeStyle = `rgb(${l},${l * .9},${l * .85})`; g.lineWidth = 1.2 + rnd() * 2.2; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + rnd() * 6 - 3, end / 2, c * 64 + 32 + (x - c * 64 - 32) * .7, end); g.stroke(); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const m = std({ map: strands, color: '#7a5a45', alphaTest: .35, roughness: .58, envMapIntensity: .6, side: THREE.DoubleSide }); m.onBeforeCompile = x => { x.fragmentShader = x.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n if (!gl_FrontFacing) normal = -normal;'); };
    root.hair = onHead(new THREE.Mesh(g, m));
  }
  /* ---- posing: every bone starts unturned, so a bone's turn is simply "from its first direction to the wanted one" ---- */
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), m4 = new THREE.Matrix4(), world = {};
  const frame = (dir, bend) => { const x = dir.clone().normalize(), z = V().crossVectors(x, bend).normalize(), y = V().crossVectors(z, x); return Q().setFromRotationMatrix(m4.makeBasis(x, y, z)); };
  const turn = (name, q) => { const b = bones[name], up = b.parent.isBone ? world[b.parent.name] : null; b.quaternion.copy(q); if (up) b.quaternion.premultiply(up.q.clone().invert()); const p = up ? b.position.clone().applyQuaternion(up.q).add(up.p) : b.position.clone(); world[name] = { q: q.clone(), p }; };
  const euler = (x, y, z) => Q().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
  /* Bend a limb so that its end lands on a target; "bend" is the side the joint points to. */
  const limb = (a, b, c, target, bend) => {
    const A = bones[a], B = bones[b], C = bones[c], up = world[A.parent.name], from = A.position.clone().applyQuaternion(up.q).add(up.p), l1 = A.home.distanceTo(B.home), l2 = B.home.distanceTo(C.home);
    const to = target.clone().sub(from), d = Math.min(to.length(), (l1 + l2) * .999); to.normalize();
    const k = (l1 * l1 + d * d - l2 * l2) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), side = bend.clone().addScaledVector(to, -bend.dot(to)).normalize(), mid = from.clone().addScaledVector(to, k).addScaledVector(side, h);
    const r1 = B.home.clone().sub(A.home), r2 = C.home.clone().sub(B.home), rest = V().crossVectors(r1, r2).cross(r1).negate(), end = from.clone().addScaledVector(to, d), d1 = mid.clone().sub(from), d2 = end.sub(mid);
    turn(a, frame(d1, side).multiply(frame(r1, rest).invert())); turn(b, frame(d2, side).multiply(frame(r2, rest).invert()));
  };
  const grip = { L: meta['hold.L'].map(a => V(...a)), R: meta['hold.R'].map(a => V(...a)) };
  /* hand: the point it holds, the way its fingers point and the way its palm faces */
  const arm = (s, at, along, palm, bend) => {
    const [g, , al, pa] = grip[s], w = 'wrist.' + s, q = frame(along, palm).multiply(frame(al, pa).invert());
    const wrist = at.clone().sub(g.clone().sub(bones[w].home).applyQuaternion(q));
    limb('upperarm01.' + s, 'lowerarm01.' + s, w, wrist, bend); turn(w, q);
  };
  /* p: hip [x, y, z] moved from standing, lean, twist, look [down, left], R and L: {at, along, palm, bend} */
  root.pose = p => {
    const r = bones.root; r.position.copy(r.home).add(V(...p.hip));
    const lean = p.lean, tw = p.twist || 0;
    turn('root', euler(lean * .25, tw * .2, 0)); turn('spine05', euler(lean * .5, tw * .4, 0)); turn('spine03', euler(lean * .8, tw * .7, 0)); turn('spine01', euler(lean, tw, 0));
    turn('neck01', euler(lean * .55 + p.look[0] * .4, tw * .5 + p.look[1] * .4, 0)); turn('head', euler(p.look[0], p.look[1], p.look[2] || 0));
    for (const s of ['L', 'R']) {
      const o = s === 'L' ? 1 : -1, h = p[s]; turn('clavicle.' + s, world.spine01.q.clone()); arm(s, V(...h.at), V(...h.along), V(...h.palm), V(...h.bend));
      const foot = bones['foot.' + s].home.clone().add(V(...(p['foot' + s] || [0, 0, 0]))); limb('upperleg01.' + s, 'lowerleg01.' + s, 'foot.' + s, foot, V(o * .22, 0, 1)); turn('foot.' + s, euler(p['heel' + s] || 0, 0, 0));
    }
    return world;
  };
  root.blink = k => { for (const x of ['head', 'lash']) root.parts[x].morphTargetInfluences[0] = k; };
  root.bones = bones; root.meta = meta;
  return root;
}
