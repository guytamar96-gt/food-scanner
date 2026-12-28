// 3D exercise demos: one rigged body, posed by the recipes in moves.js.
// Demo.mount(element, moveId) starts a demo, Demo.unmount() stops it. Needs three.js r128, body.js and moves.js.
(() => {
const T = window.THREE, B = window.BODY;
const V3 = (x, y, z) => new T.Vector3(x, y, z), vec = a => V3(a[0], a[1], a[2]);
const lin = h => new T.Color(h).convertSRGBToLinear(), rad = d => d * Math.PI / 180, Q = () => new T.Quaternion();
const euler = (x, y, z) => Q().setFromEuler(new T.Euler(rad(x), rad(y), rad(z), 'YXZ'));

// ---------- scene ----------
const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping;
const cv = renderer.domElement; cv.style.cssText = 'display:block;width:100%;height:100%;touch-action:none';
const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, 0.1, 50);
scene.add(new T.HemisphereLight(0xe8ecff, 0x2a2624, 0.5));
const sun = new T.DirectionalLight(0xfff4e8, 1.45), rim = new T.DirectionalLight(0x9fb6ff, 0.9);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.012; sun.shadow.radius = 5;
Object.assign(sun.shadow.camera, { left: -1.7, right: 1.7, top: 1.9, bottom: -1.6, near: 0.5, far: 12 });
scene.add(sun, sun.target, rim, rim.target); sun.target.position.y = rim.target.position.y = 0.9;
const floor = new T.Mesh(new T.CircleGeometry(1.9, 72), new T.MeshStandardMaterial({ color: lin(0x1c1c20), roughness: 0.95 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

// ---------- body ----------
const raw = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
const geo = new T.BufferGeometry();
{
  const q = new Uint16Array(raw(B.pos).buffer), p = new Float32Array(q.length);
  for (let i = 0; i < q.length; i++) p[i] = B.lo[i % 3] + q[i] / 65535 * (B.hi[i % 3] - B.lo[i % 3]);
  geo.setAttribute('position', new T.BufferAttribute(p, 3));
  geo.setAttribute('skinIndex', new T.BufferAttribute(raw(B.si), 4));
  geo.setAttribute('skinWeight', new T.BufferAttribute(raw(B.sw), 4, true));
  geo.setIndex(new T.BufferAttribute(new Uint16Array(raw(B.idx).buffer), 1));
  geo.computeVertexNormals();
}
const J = {}, rest = {};
const bones = B.rig.map(([name, parent, at]) => {
  const b = new T.Bone(); J[name] = b; rest[name] = vec(at);
  b.position.copy(rest[name]); if (parent) { b.position.sub(rest[parent]); J[parent].add(b); }
  return b;
});

// ---------- working muscles: drawn on a front and a back map of the resting body, then tinted into the skin ----------
const MX = 0.6, MY = 1.7, PX = 640; // the maps cover x -0.6..0.6 m, y 0..1.7 m
const maps = ['front', 'back'].map(() => { const c = document.createElement('canvas'); c.width = 2 * MX * PX; c.height = MY * PX; const t = new T.CanvasTexture(c); t.minFilter = T.LinearFilter; t.generateMipmaps = false; return { c, t }; });
function drawMuscles(move) {
  maps.forEach(({ c, t }, back) => {
    const g = c.getContext('2d');
    g.globalCompositeOperation = 'source-over'; g.shadowBlur = 0; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'lighter';
    // The soft edge is a blurred shadow, cast by a shape drawn off the canvas: Safari has no canvas blur filter.
    const OFF = 4000; g.shadowOffsetX = OFF; g.shadowBlur = 7;
    for (const [list, col] of [[move.main, '#f00'], [move.help || [], '#0f0']]) for (const id of list) {
      const shape = window.MUSCLES[id];
      for (const pts of shape[back ? 'back' : 'front'] || []) for (const m of (move.side && shape.limb ? [move.side] : [1, -1])) {
        const P = pts.map(([x, y]) => [(x * m + MX) * PX - OFF, (MY - y) * PX]), n = P.length;
        g.fillStyle = g.shadowColor = col; g.beginPath(); g.moveTo(...P[0]);
        for (let i = 0; i < n; i++) { // closed smooth curve through the points
          const a = P[(i + n - 1) % n], b = P[i], d = P[(i + 1) % n], f = P[(i + 2) % n];
          g.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (f[0] - b[0]) / 6, d[1] - (f[1] - b[1]) / 6, d[0], d[1]);
        }
        g.fill();
      }
    }
    t.needsUpdate = true;
  });
}
const U = { uFront: { value: maps[0].t }, uBack: { value: maps[1].t }, uShorts: { value: lin(0x17181c) }, uHot: { value: lin(0xf23c0a) }, uWarm: { value: lin(0xf2a01f) }, uGlow: { value: 0 } };
const bodyMat = new T.MeshStandardMaterial({ skinning: true, color: lin(0x4b4f5a), roughness: 0.5 });
const SHORTS = 'float shortsAt(vec3 p){ float leg = p.y - (0.745 + 0.10 * abs(p.x)); float waist = 0.985 - 0.02 * smoothstep(0.0, 0.12, p.z) - p.y; return abs(p.x) > 0.30 ? -1.0 : min(leg, waist); }\n';
bodyMat.onBeforeCompile = sh => {
  Object.assign(sh.uniforms, U);
  sh.vertexShader = 'varying vec3 vRest; varying vec3 vRestN;\n' + SHORTS + sh.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nvRest = position; vRestN = normal;\ntransformed += normal * 0.006 * smoothstep(-0.004, 0.012, shortsAt(position));');
  sh.fragmentShader = 'uniform sampler2D uFront, uBack; uniform vec3 uShorts, uHot, uWarm; uniform float uGlow; varying vec3 vRest; varying vec3 vRestN;\n' + SHORTS + sh.fragmentShader
    .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 mUv = vec2((vRest.x + ${MX}) / ${MX * 2}, vRest.y / ${MY});
      float facing = smoothstep(-0.25, 0.25, normalize(vRestN).z);
      vec2 work = mix(texture2D(uBack, mUv).rg, texture2D(uFront, mUv).rg, facing);
      work.g *= 1.0 - work.r;
      float cloth = smoothstep(-0.0015, 0.0015, shortsAt(vRest));
      diffuseColor.rgb = mix(diffuseColor.rgb, uShorts, cloth);
      diffuseColor.rgb = mix(diffuseColor.rgb, uWarm, work.g * 0.88);
      diffuseColor.rgb = mix(diffuseColor.rgb, uHot, work.r * 0.92);`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.9, cloth);')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += (uHot * work.r + uWarm * work.g * 0.35) * uGlow;');
};
const fig = new T.SkinnedMesh(geo, bodyMat);
fig.add(J.pelvis); fig.castShadow = fig.receiveShadow = true; fig.frustumCulled = false;
fig.updateMatrixWorld(true); fig.bind(new T.Skeleton(bones)); scene.add(fig);
for (const S of ['L', 'R']) { const m = new T.Mesh(new T.SphereGeometry(0.0145, 24, 16), bodyEye()); m.position.set(...B.eyes[S]).sub(rest.head); J.head.add(m); }
function bodyEye() { return new T.MeshStandardMaterial({ color: lin(0x4b4f5a), roughness: 0.5 }); }

// ---------- posing: hands and feet are placed, elbows and knees follow ----------
const setWorldQ = (b, q) => { b.quaternion.copy(b.parent.getWorldQuaternion(Q()).invert().multiply(q)); b.updateMatrixWorld(true); };
function frameQ(dir, normal) { const x = dir.clone().normalize(), z = normal.clone().addScaledVector(x, -normal.dot(x)).normalize(), y = z.clone().cross(x); return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); }
function limb(u, l, e, target, pole, restPole) {
  const A = J[u].getWorldPosition(V3()), ru = rest[l].clone().sub(rest[u]), rl = rest[e].clone().sub(rest[l]), a = ru.length(), b = rl.length();
  const to = target.clone().sub(A), d = Math.max(Math.abs(a - b) + 0.02, Math.min(to.length(), (a + b) * 0.998)), dir = to.normalize();
  const side = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
  const ca = Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d)));
  const joint = A.clone().addScaledVector(dir, a * ca).addScaledVector(side, a * Math.sqrt(1 - ca * ca)), end = A.clone().addScaledVector(dir, d);
  const restDir = rest[e].clone().sub(rest[u]), restN = restDir.cross(restPole), N = dir.clone().cross(side);
  setWorldQ(J[u], frameQ(joint.clone().sub(A), N).multiply(frameQ(ru, restN).invert()));
  const ql = frameQ(end.clone().sub(joint), N).multiply(frameQ(rl, restN).invert());
  setWorldQ(J[l], ql); return ql;
}
const elbowRest = S => { const d = rest['hand' + S].clone().sub(rest['arm' + S]).normalize(), v = rest['fore' + S].clone().sub(rest['arm' + S]); return v.addScaledVector(d, -v.dot(d)); };
const AX = { L: vec(B.axis.L), R: vec(B.axis.R) }, GRIP = { L: vec(B.grip.L).sub(rest.handL), R: vec(B.grip.R).sub(rest.handR) };
const FORE = { L: rest.handL.clone().sub(rest.foreL).normalize(), R: rest.handR.clone().sub(rest.foreR).normalize() };
// h = where the fist goes, e = which way the elbow points, ax = direction from index finger to little finger (how the handle runs)
function hand(S, h, e, ax) {
  let qh = J['fore' + S].getWorldQuaternion(Q()), qf = qh;
  for (let i = 0; i < 6; i++) {
    qf = limb('arm' + S, 'fore' + S, 'hand' + S, h.clone().sub(GRIP[S].clone().applyQuaternion(qh)), e, elbowRest(S));
    qh = qf.clone();
    if (ax) {
      const d = FORE[S].clone().applyQuaternion(qf), now = AX[S].clone().applyQuaternion(qf), flat = v => v.clone().addScaledVector(d, -v.dot(d)).normalize();
      const x = flat(now), y = flat(ax), ang = Math.atan2(x.clone().cross(y).dot(d), Math.max(-1, Math.min(1, x.dot(y))));
      qh = Q().setFromAxisAngle(d, ang).multiply(qf);
      const bend = Q().setFromUnitVectors(AX[S].clone().applyQuaternion(qh).normalize(), ax.clone().normalize()), a = 2 * Math.acos(Math.min(1, Math.abs(bend.w)));
      qh = Q().slerp(bend, a > 0.6 ? 0.6 / a : 1).multiply(qh); // the wrist bends at most ~35 degrees
      var twist = ang;
    }
  }
  if (ax) { const d = FORE[S].clone().applyQuaternion(qf); setWorldQ(J['fore' + S], Q().setFromAxisAngle(d, twist * 0.55).multiply(qf)); }
  setWorldQ(J['hand' + S], qh);
}
const grip = S => GRIP[S].clone().applyMatrix4(J['hand' + S].matrixWorld);
const gripAxis = S => AX[S].clone().applyQuaternion(J['hand' + S].getWorldQuaternion(Q())).normalize();
const D3 = [0, 0, 0];
function apply(s) {
  J.pelvis.position.copy(vec(s.p)); J.pelvis.quaternion.copy(euler(...(s.r || D3)));
  J.spine.quaternion.copy(euler(...(s.sp || D3))); J.chest.quaternion.copy(euler(...(s.ch || D3)));
  J.neck.quaternion.copy(euler(...(s.nk || D3))); J.head.quaternion.copy(euler(...(s.hd || D3)));
  J.clavL.quaternion.copy(euler(0, -(s.cf || 0), s.cl || 0)); J.clavR.quaternion.copy(euler(0, s.cf || 0, -(s.cl || 0)));
  scene.updateMatrixWorld(true);
  // c: 1 means "relative to the chest" (hands) or "relative to the pelvis" (feet), in resting-body coordinates
  const from = (bone, v) => vec(v).sub(rest[bone]).applyMatrix4(J[bone].matrixWorld), turn = (bone, v) => vec(v).applyQuaternion(J[bone].getWorldQuaternion(Q()));
  for (const S of ['L', 'R']) {
    const h = s['h' + S], f = s['f' + S];
    hand(S, h.c ? from('chest', h.h) : vec(h.h), h.c ? turn('chest', h.e) : vec(h.e), h.ax && (h.c ? turn('chest', h.ax) : vec(h.ax)));
    limb('thigh' + S, 'shin' + S, 'foot' + S, f.c ? from('pelvis', f.a) : vec(f.a), f.c ? turn('pelvis', f.k) : vec(f.k), V3(0, 0, 1));
    const q = euler(...(f.r || D3)); setWorldQ(J['foot' + S], f.c ? J.pelvis.getWorldQuaternion(Q()).multiply(q) : q);
  }
}

// ---------- equipment ----------
const mats = {
  steel: new T.MeshStandardMaterial({ color: lin(0x5b5d67), roughness: 0.45, metalness: 0.5 }), dark: new T.MeshStandardMaterial({ color: lin(0x33343b), roughness: 0.6 }),
  pad: new T.MeshStandardMaterial({ color: lin(0x3d3f49), roughness: 0.85 }), lime: new T.MeshStandardMaterial({ color: lin(0xc8f135), roughness: 0.45 }),
  cable: new T.MeshStandardMaterial({ color: lin(0xd8d8de), roughness: 0.5 }), rope: new T.MeshStandardMaterial({ color: lin(0xb9b3a4), roughness: 0.95 }), mat: new T.MeshStandardMaterial({ color: lin(0x26272d), roughness: 1 })
};
let props = null, updates = [];
const add = (o, shadow = true) => { o.castShadow = shadow; o.receiveShadow = true; props.add(o); return o; };
const span = (o, a, b) => { o.position.copy(a).add(b).multiplyScalar(0.5); o.scale.y = Math.max(0.001, a.distanceTo(b)); o.quaternion.setFromUnitVectors(V3(0, 1, 0), b.clone().sub(a).normalize()); };
const K = {
  V3, vec, rad, J, grip, gripAxis, mats, add,
  each: f => updates.push(f),
  box: (w, h, d, x, y, z, m = 'steel', rx = 0, shadow = true) => { const o = add(new T.Mesh(new T.BoxGeometry(w, h, d), mats[m]), shadow); o.position.set(x, y, z); o.rotation.x = rad(rx); return o; },
  rod: (r, m = 'steel', a, b) => { const o = add(new T.Mesh(new T.CylinderGeometry(r, r, 1, 20), mats[m])); if (a) span(o, vec(a), vec(b)); return o; },
  span,
  cable(from, to) { const o = K.rod(0.004, 'cable'), f = vec(from); K.each(() => span(o, f, to())); return o; },
  pulley(p, ry = 0) { const o = add(new T.Mesh(new T.TorusGeometry(0.035, 0.012, 12, 32), mats.lime), false); o.position.set(...p); o.rotation.y = ry; return o; },
  // a cable column: the pulley sits at p, ry is the direction it faces (0 = towards the viewer)
  tower(p, ry = 180) {
    const g = new T.Group(), put = (w, h, d, x, y, z, m) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), mats[m]); o.position.set(x, y, z); o.receiveShadow = true; g.add(o); return o; };
    for (const x of [-0.17, 0.17]) put(0.045, 2.05, 0.045, x, 1.025, -0.2, 'steel');
    put(0.39, 0.05, 0.05, 0, 2.05, -0.2, 'steel'); put(0.46, 0.035, 0.36, 0, 0.018, -0.17, 'steel'); put(0.045, 2.0, 0.035, 0, 1.0, -0.05, 'steel');
    for (let i = 0; i < 10; i++) put(0.27, 0.042, 0.09, 0, 0.07 + i * 0.047, -0.2, 'dark');
    g.position.set(p[0], 0, p[2]); g.rotation.y = rad(ry); props.add(g); K.pulley(p, rad(ry + 90)); return p;
  },
  handle(S) { const o = K.rod(0.013, 'dark'); K.each(() => { const g = grip(S), a = gripAxis(S).multiplyScalar(0.06); span(o, g.clone().sub(a), g.clone().add(a)); }); },
  dumbbell(S, r = 0.052) {
    const g = new T.Group(); const bar = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, 0.16, 16), mats.steel); g.add(bar);
    for (const y of [-0.105, 0.105]) { const h = new T.Mesh(new T.CylinderGeometry(r, r, 0.085, 6), mats.dark); h.position.y = y; h.castShadow = true; g.add(h); }
    props.add(g); K.each(() => { g.position.copy(grip(S)); g.quaternion.setFromUnitVectors(V3(0, 1, 0), gripAxis(S)); });
  },
  // a bar held in both hands; plates = radius of the discs, half = half its length
  bar(half, r = 0.014, plate = 0, at = 0) {
    const o = K.rod(r), ds = plate ? [-1, 1].map(() => add(new T.Mesh(new T.CylinderGeometry(plate, plate, 0.05, 40), mats.dark))) : [];
    K.each(() => { const l = grip('L'), rr = grip('R'), m = l.clone().add(rr).multiplyScalar(0.5), d = l.clone().sub(rr).normalize(); span(o, m.clone().addScaledVector(d, -half), m.clone().addScaledVector(d, half));
      ds.forEach((c, i) => { c.position.copy(m).addScaledVector(d, (i ? 1 : -1) * (at || half - 0.06)); c.quaternion.setFromUnitVectors(V3(0, 1, 0), d); }); });
  },
  mid: () => grip('L').add(grip('R')).multiplyScalar(0.5),
  // rope: two tails from a knot on the cable to the fists
  rope(from, len = 0.26) {
    const a = K.rod(0.013, 'rope'), b = K.rod(0.013, 'rope'), c = K.rod(0.004, 'cable'), f = vec(from);
    K.each(() => { const l = grip('L'), r = grip('R'), m = K.mid(), half = l.distanceTo(r) / 2, d = f.clone().sub(m).normalize(), knot = m.addScaledVector(d, Math.sqrt(Math.max(0.004, len * len - half * half)));
      for (const [o, g] of [[a, l], [b, r]]) span(o, knot, g.clone().add(g.clone().sub(knot).normalize().multiplyScalar(0.07))); span(c, f, knot); });
  },
  strap(S) {
    const o = new T.Mesh(new T.CylinderGeometry(0.047, 0.043, 0.045, 28, 1, true), new T.MeshStandardMaterial({ color: lin(0x0f1013), roughness: 0.8, side: T.DoubleSide })), d = rest['foot' + S].clone().sub(rest['shin' + S]);
    props.add(o); K.each(() => { const a = J['shin' + S].getWorldPosition(V3()), b = J['foot' + S].getWorldPosition(V3()); o.position.copy(a.clone().lerp(b, 0.88)); o.quaternion.setFromUnitVectors(V3(0, -1, 0), b.sub(a).normalize()); });
    return to => { const a = J['shin' + S].getWorldPosition(V3()).lerp(J['foot' + S].getWorldPosition(V3()), 0.88); return a.addScaledVector(to.clone().sub(a).normalize(), 0.045); };
  },
  // bench: seat top at height y, back pad leaning `lean` degrees from upright
  bench(y, z, lean, len = 0.8, seat = 0.36) {
    K.box(0.3, 0.07, seat, 0, y - 0.035, z + seat / 2 - 0.12, 'pad'); const a = rad(lean), g = K.box(0.3, len, 0.07, 0, 0, 0, 'pad');
    g.position.set(0, y + Math.cos(a) * len / 2, z - 0.135 - Math.sin(a) * len / 2); g.rotation.x = -a;
    K.box(0.07, y - 0.07, 0.07, 0, (y - 0.07) / 2, z, 'steel'); K.box(0.4, 0.035, 0.06, 0, 0.018, z + 0.1, 'steel'); K.box(0.4, 0.035, 0.06, 0, 0.018, z - 0.35, 'steel'); K.box(0.06, 0.035, 0.5, 0, 0.018, z - 0.12, 'steel');
  },
  mat: () => K.box(0.75, 0.012, 1.95, 0, 0.006, 0, 'mat', 0, false)
};

// ---------- playing a move ----------
let cur = null, api = null, clock = 0, last = 0, playing = true, raf = 0, stage = null, fixedK = null;
const ease = t => t * t * (3 - 2 * t);
const lerp = (a, b, k) => typeof a === 'number' ? a + (b - a) * k : Array.isArray(a) ? a.map((x, i) => lerp(x, b[i], k)) : Object.fromEntries(Object.keys(a).map(i => [i, lerp(a[i], b[i], k)]));
K.lerp = lerp;
function phase(t) { // 0 = start, 1 = squeezed; times = [work, hold, return, pause]
  const [d, h1, u, h2] = cur.times || [1.1, 0.5, 1.9, 0.35]; t %= d + h1 + u + h2;
  if (t < d) return ease(t / d); if (t < d + h1) return 1; if (t < d + h1 + u) return 1 - ease((t - d - h1) / u); return 0;
}
function pose(t) {
  let k, s;
  if (cur.cycle) { k = fixedK != null ? fixedK : (t / cur.cycle) % 1; s = cur.pose(k, K); }
  else { k = fixedK != null ? fixedK : phase(t); s = cur.pose ? cur.pose(k, K) : lerp(cur.a, cur.b, k); }
  apply(s); updates.forEach(f => f(k));
  U.uGlow.value = 0.04 + 0.2 * (cur.cycle || cur.hold ? 0.6 : k); // the muscle lights up as it squeezes
}
const target = V3(0, 1, 0); let az = 0, el = 0, dist = 1, goal = null, onDrag = () => {};
function placeCam() {
  const d = dist * (cur.dist || 4.6) * Math.max(1, 0.8 / camera.aspect);
  target.set(...(cur.at || [0, 1, 0.05]));
  camera.position.set(target.x + d * Math.cos(el) * Math.sin(az), target.y + d * Math.sin(el), target.z + d * Math.cos(el) * Math.cos(az));
  if (camera.position.y < 0.08) camera.position.y = 0.08;
  camera.lookAt(target);
  const L = (o, da, h, r) => o.position.set(Math.sin(az + da) * r, h, Math.cos(az + da) * r);
  L(sun, -0.65, 3.6, 3.2); L(rim, 2.5, 2.6, 3); // lights follow the viewer, so the side you look at is always lit
}
const pts = new Map(); let pinch0 = 0, dist0 = 1;
const gap = () => { const [a, b] = [...pts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); goal = null; onDrag(); if (pts.size === 2) { pinch0 = gap(); dist0 = dist; } });
cv.addEventListener('pointermove', e => {
  const p = pts.get(e.pointerId); if (!p) return;
  if (pts.size === 1) { az -= (e.clientX - p[0]) * 0.01; el = Math.max(-0.1, Math.min(1.45, el + (e.clientY - p[1]) * 0.008)); }
  pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pts.size === 2 && pinch0) dist = Math.max(0.4, Math.min(1.5, dist0 * pinch0 / gap()));
});
const lift = e => { pts.delete(e.pointerId); pinch0 = 0; };
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
cv.addEventListener('wheel', e => { e.preventDefault(); dist = Math.max(0.4, Math.min(1.5, dist * (1 + e.deltaY * 0.001))); }, { passive: false });
function resize() { if (!stage) return; const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
const ro = new ResizeObserver(resize);
function frame(now) {
  raf = 0; if (!stage) return;
  if (!stage.isConnected) { Demo.unmount(); return; }
  const dt = Math.min(0.05, (now - last) / 1000); last = now; if (playing) clock += dt;
  pose(clock);
  if (goal) { az += (goal[0] - az) * 0.14; el += (goal[1] - el) * 0.14; dist += (1 - dist) * 0.14; if (Math.abs(goal[0] - az) + Math.abs(goal[1] - el) < 0.004) goal = null; }
  placeCam(); renderer.render(scene, camera); raf = requestAnimationFrame(frame);
}
function load(id) {
  cur = window.MOVES[id]; if (!cur) throw new Error('No demo: ' + id);
  if (props) { scene.remove(props); props.traverse(o => o.geometry && o.geometry.dispose()); }
  props = new T.Group(); scene.add(props); updates = [];
  if (cur.build) cur.build(K);
  drawMuscles(cur); [az, el] = (cur.view || [30, 6]).map(rad); dist = 1; goal = null; clock = 0;
}
const VIEWS = { front: [0, 5], side: [90, 5], back: [180, 5], top: [0, 76] };
window.Demo = {
  mount(elm, id, opts = {}) {
    Demo.unmount(); stage = elm; stage.prepend(cv); onDrag = opts.onDrag || (() => {}); load(id); resize(); ro.observe(stage);
    playing = !matchMedia('(prefers-reduced-motion: reduce)').matches; last = performance.now(); raf = requestAnimationFrame(frame); return playing;
  },
  unmount() { if (raf) cancelAnimationFrame(raf); raf = 0; ro.disconnect(); if (stage) cv.remove(); stage = null; pts.clear(); },
  toggle() { return playing = !playing; },
  view(v) { let [a, e] = VIEWS[v].map(rad); while (a - az > Math.PI) a -= 2 * Math.PI; while (az - a > Math.PI) a += 2 * Math.PI; goal = [a, e]; },
  // one still frame, for checking poses
  still(id, k, a, e, w, h, d = 1) { load(id); fixedK = k; if (a != null) { az = rad(a); el = rad(e); } dist = d; renderer.setPixelRatio(1); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); pose(0); placeCam(); renderer.render(scene, camera); fixedK = null; return cv.toDataURL('image/jpeg', 0.9); }
};
})();
