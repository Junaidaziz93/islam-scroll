/* The person in the last scene: a figure with bones, read from one small file. The body, clothes, face and hair come from Microsoft Rocketbox (MIT licence, see avatar/LICENSE). */
async function loadAvatar(url) {
  const buf = await (await fetch(url)).arrayBuffer(), len = new DataView(buf).getUint32(0, true), meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len))), base = 4 + len;
  const root = new THREE.Group(), bones = {}, list = [];
  meta.bones.forEach(([name, up, p]) => { const b = new THREE.Bone(); b.name = name; b.home = new THREE.Vector3(...p); if (up < 0) { b.position.copy(b.home); root.add(b); } else { b.position.copy(b.home).sub(list[up].home); list[up].add(b); } list.push(b); bones[name] = b; });
  root.updateMatrixWorld(true);
  const sk = new THREE.Skeleton(list), get = (T, at, n) => new T(buf, base + at, n);
  const std = o => new THREE.MeshStandardMaterial(o), dir = url.slice(0, url.lastIndexOf('/') + 1), loader = new THREE.TextureLoader();
  const load = async (name, colour) => { const t = await loader.loadAsync(dir + name); if (colour) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const [body, bodyN, face, faceN, locks] = await Promise.all([load('body.webp', 1), load('body-n.webp'), load('head.webp', 1), load('head-n.webp'), load('hair.webp', 1)]);
  const look = {
    body: std({ map: body, normalMap: bodyN, roughness: .82 }), head: std({ map: face, normalMap: faceN, roughness: .56 }),
    eye: new THREE.MeshPhysicalMaterial({ map: face, roughness: .5, envMapIntensity: .5, clearcoat: .5, clearcoatRoughness: .06 }),
    hair: std({ map: locks, transparent: true, alphaTest: .2, side: THREE.DoubleSide, roughness: .6 })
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
  root.eyes = [bones['eye.L'], bones['eye.R']];
  /* glasses */
  {
    const s = meta.glasses, [ex, ey] = s.eye, V3 = THREE.Vector3, paint = new THREE.MeshPhysicalMaterial({ color: '#0b1430', roughness: .3, clearcoat: .7 }), glass = new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: .04, transparent: true, opacity: .05, depthWrite: false }), z = Math.max(s.front, s.bridge - .012) + .008;
    const box = (p, w, h, r) => { p.moveTo(-w + r, h); p.lineTo(w - r, h); p.quadraticCurveTo(w, h, w, h - r); p.lineTo(w * .93, -h + r * 1.6); p.quadraticCurveTo(w * .9, -h, w * .9 - r * 1.6, -h); p.lineTo(-w * .9 + r * 1.6, -h); p.quadraticCurveTo(-w * .9, -h, -w * .93, -h + r * 1.6); p.lineTo(-w, h - r); p.quadraticCurveTo(-w, h, -w + r, h); return p; };
    const w = .0285, h = .0200, t = .0030, cx = ex * 1.14, wear = m => { m.castShadow = m.receiveShadow = false; return onHead(m); };
    for (const o of [-1, 1]) {
      const rim = box(new THREE.Shape(), w, h, .009); rim.holes.push(box(new THREE.Path(), w - t, h - t, .007));
      const g = new THREE.ExtrudeGeometry(rim, { depth: .0022, bevelEnabled: true, bevelThickness: .0008, bevelSize: .0008, bevelSegments: 3, curveSegments: 10 }), at = new V3(o * cx, ey - .004, z - .004);
      const m = wear(new THREE.Mesh(g, paint)); m.position.add(at); m.rotation.y = o * .13;
      const l = wear(new THREE.Mesh(new THREE.ShapeGeometry(box(new THREE.Shape(), w - t, h - t, .007), 10), glass)); l.position.add(at).add(new V3(0, 0, .002)); l.rotation.y = o * .13;
      const side = new V3(o * (cx + w * .985), ey + h * .52, z - .012), ear = new V3(o * (s.ear[0] + .004), s.ear[1] + .004, s.ear[2]);
      const arm = new THREE.CatmullRomCurve3([side, new V3((side.x + ear.x) / 2, side.y, z - .06), ear, ear.clone().add(new V3(-o * .002, -.012, -.022))]);
      wear(new THREE.Mesh(new THREE.TubeGeometry(arm, 24, .0018, 8), paint));
    }
    const gap = cx - w; wear(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new V3(-gap - .004, ey + h * .30, z + .002), new V3(0, ey + h * .62, z + .003), new V3(gap + .004, ey + h * .30, z + .002)), 12, .0017, 8), paint));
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
