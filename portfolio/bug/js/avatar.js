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
  const cloth = (color, roughness, more) => new THREE.MeshPhysicalMaterial({ color, roughness, side: THREE.DoubleSide, ...more });
  const look = {
    cloth: cloth('#173d92', .52, { sheen: .5, sheenColor: new THREE.Color('#6f9bff'), sheenRoughness: .5 }), lining: cloth('#112358', .8), rib: cloth('#122b6c', .8), seam: std({ color: '#0f2358', roughness: .7 }),
    slacks: std({ color: '#2b2d33', roughness: .85, side: THREE.DoubleSide }), band: std({ color: '#101218', roughness: .6 }), zip: std({ color: '#a9adb3', roughness: .3, metalness: .9 }), cord: std({ color: '#111318', roughness: .8 }),
    hand: std({ color: '#d9a27f', roughness: .5 }), head: std({ map: face, roughness: .48 }), hair: std({ color: '#2a2120', roughness: .42 }), brow: std({ color: '#241b19', roughness: .6 }), shoe: std({ color: '#e9e8e4', roughness: .45 }), sole: std({ color: '#2a2c31', roughness: .7 })
  };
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
  /* eyes: the picture of the iris sits a quarter of the way round, which is where the eye looks out */
  const iris = pic(512, 256, (g, w, h) => { g.fillStyle = '#f3eee8'; g.fillRect(0, 0, w, h); const x = w * .25, y = h / 2, e = (r, c, dx = 0, dy = 0) => { g.fillStyle = c; g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill(); }; e(45, '#1d0e07'); e(41, '#54290f'); e(33, '#7a4319'); e(21, '#0b0504'); e(8, '#fff', -13, -14); e(4, '#d9c9bc', 13, 13); });
  root.eyes = meta.eyes.map(([x, y, z, r]) => { const e = onHead(new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), new THREE.MeshPhysicalMaterial({ map: iris, roughness: .12, clearcoat: 1, clearcoatRoughness: .05 }))); e.position.add(new THREE.Vector3(x, y, z)); e.castShadow = false; return e; });
  /* glasses */
  {
    const s = meta.glasses, [ex, ey] = s.eye, V3 = THREE.Vector3, paint = new THREE.MeshPhysicalMaterial({ color: '#0f1d47', roughness: .28, clearcoat: .8 }), glass = new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: .04, transparent: true, opacity: .10, depthWrite: false }), z = Math.max(s.front, s.bridge - .012) + .008;
    const box = (p, w, h, r) => { p.moveTo(-w + r, h); p.lineTo(w - r, h); p.quadraticCurveTo(w, h, w, h - r); p.lineTo(w * .93, -h + r * 1.6); p.quadraticCurveTo(w * .9, -h, w * .9 - r * 1.6, -h); p.lineTo(-w * .9 + r * 1.6, -h); p.quadraticCurveTo(-w * .9, -h, -w * .93, -h + r * 1.6); p.lineTo(-w, h - r); p.quadraticCurveTo(-w, h, -w + r, h); return p; };
    const w = ex * .92, h = w * .70, t = .0072, cx = ex * 1.14, wear = m => { m.castShadow = m.receiveShadow = false; return onHead(m); };
    for (const o of [-1, 1]) {
      const rim = box(new THREE.Shape(), w, h, .012); rim.holes.push(box(new THREE.Path(), w - t, h - t * 1.1, .009));
      const g = new THREE.ExtrudeGeometry(rim, { depth: .004, bevelEnabled: true, bevelThickness: .0016, bevelSize: .0016, bevelSegments: 3, curveSegments: 10 }), at = new V3(o * cx, ey - .007, z - .003);
      const m = wear(new THREE.Mesh(g, paint)); m.position.add(at); m.rotation.y = o * .13;
      const l = wear(new THREE.Mesh(new THREE.ShapeGeometry(box(new THREE.Shape(), w - t, h - t, .009), 10), glass)); l.position.add(at).add(new V3(0, 0, .002)); l.rotation.y = o * .13;
      const side = new V3(o * (cx + w * .985), ey + h * .52, z - .012), ear = new V3(o * (s.ear[0] + .004), s.ear[1] + .004, s.ear[2]);
      const arm = new THREE.CatmullRomCurve3([side, new V3(ear.x * 1.0, side.y, z - .034), ear, ear.clone().add(new V3(-o * .002, -.014, -.016))]);
      wear(new THREE.Mesh(new THREE.TubeGeometry(arm, 24, .0036, 8), paint));
    }
    const gap = cx - w; wear(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new V3(-gap - .004, ey + h * .30, z + .002), new V3(0, ey + h * .62, z + .012), new V3(gap + .004, ey + h * .30, z + .002)), 12, .0042, 8), paint));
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
  root.blink = k => { root.parts.head.morphTargetInfluences[0] = k; };
  root.bones = bones; root.meta = meta;
  return root;
}
