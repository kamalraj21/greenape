// Greenape and his chopper: materials, a flat bone rig, two-bone arm IK and riding poses.
import { THREE, clamp, lerp, damp, smooth, surface, fur, life, part, skinned } from './core.js';
import { CULT, emblem, banner } from './cult.js';
const V = THREE.Vector3, Qn = THREE.Quaternion;
const v = (x, y, z) => new V(x, y, z);
const SH = v(.335, 1.45, -.17), EL = v(.575, 1.135, -.055), WR = v(.455, 1.17, .375), HA = v(.43, 1.155, .475), WAIST = v(0, .92, -.38), NECK = v(0, 1.52, -.09);
const JAW = v(0, 1.645, .10), HIP = v(.14, .83, -.40), KNEE = v(.30, .80, .18), ANK = v(.29, .40, .32);
// legs ship welded to the seat; split them into thigh and shin once per geometry so riders can kick and fall
function rigLegs(g) { if (g.userData.legs) return; g.userData.legs = 1; const P = g.attributes.position, J = g.attributes.skinIndex, W = g.attributes.skinWeight, n = P.count, j2 = new Uint16Array(n * 4), w2 = new Float32Array(n * 4), th = KNEE.clone().sub(HIP).normalize(), sh = ANK.clone().sub(KNEE).normalize(), q = new V(), hip = KNEE.distanceTo(HIP); for (let i = 0; i < n; i++) { let root = 0; for (let k = 0; k < 4; k++) { j2[i * 4 + k] = J.getComponent(i, k); w2[i * 4 + k] = W.getComponent(i, k); if (j2[i * 4 + k] === 0) root += w2[i * 4 + k]; } if (root < .9 || Math.abs(P.getX(i)) < .02) continue; const s = Math.sign(P.getX(i)); q.set(Math.abs(P.getX(i)), P.getY(i), P.getZ(i)); const a = q.clone().sub(HIP).dot(th) / hip, b = q.clone().sub(KNEE).dot(sh), T = smooth(.02, .36, a), S = Math.max(smooth(-.03, .10, b) * smooth(.75, .95, a), q.y < .6 ? 1 : 0), o = s > 0 ? 10 : 12; j2.set([0, o, o + 1, 0], i * 4); const t = Math.max(T, S); w2.set([1 - t, t * (1 - S), t * S, 0], i * 4); } g.setAttribute('skinIndex', new THREE.BufferAttribute(j2, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w2, 4)); }
const PIV = v(0, 1.02, .585), AXIS = v(0, .67, -.52).normalize(), FW = v(0, .36, 1.10), RW = v(0, .36, -.86);

// Puts an A-pose skeleton on the saddle. Every full-body character uses the same 18 joints.
function ride(file, K, rest, o = {}) {
  const X = new V(1, 0, 0), rx = a => new Qn().setFromAxisAngle(X, a), RQ = rx(-.12), CL = rx(o.lean ?? .20), HL = rx(o.nod ?? -.04), ROOT = v(0, .845, -.42), WA = rest.waist.clone().sub(rest.hipc).applyQuaternion(RQ).add(ROOT), up = p => p.clone().sub(rest.waist).applyQuaternion(CL).add(WA);
  return { file, K, rest, RQ, CL, HL, ROOT, WA, SH: up(rest.sh), NE: up(rest.neck), HIP: rest.hip.clone().sub(rest.hipc).applyQuaternion(RQ).add(ROOT), AN: v(.30, .50, .10), FOOT: rx(-.10), ...o };
}
// Greenape's own skeleton. Rest joints come from the A-pose model; ride joints put him on the saddle.
const NEW = (() => {
  const K = 1.20, m = (x, y, z) => v(x * K, y * K, z * K);
  const rest = { hipc: m(0, -.28, -.03), waist: m(0, -.12, -.04), neck: m(0, .47, -.06), sh: m(.34, .33, -.10), el: m(.53, .02, -.12), wr: m(.585, -.185, .02), ha: m(.540, -.425, .055), fi: m(.625, -.405, .055), hip: m(.15, -.28, -.02), kn: m(.23, -.54, 0), an: m(.25, -.80, -.05), mouth: m(0, .475, .24) };
  return ride('ape', K, rest);
})();

// Astra's characters arrive with these joints already in place.
const astra = (file, x, o) => ride(file, 1, { hipc: v(0, .80, -.04), waist: v(0, 1.0, -.05), neck: v(0, 1.70, -.07), jaw: v(0, 1.72, .06), sh: v(x, 1.54, -.12), el: v(x + .23, 1.16, -.14), wr: v(x + .29, .92, .02), ha: v(x + .28, .635, .085), fi: v(x + .34, .66, .07), hip: v(.18, .80, -.02), kn: v(.28, .49, 0), an: v(.30, .18, -.06), mouth: v(0, 1.8, .35) }, { fist: .55, HL: new Qn().setFromAxisAngle(v(1, 0, 0), .06), back: [1.35, .44], ...o });
const CAST = {
  cop: astra('kick', .42), rat: astra('rat', .33, { back: [1.27, .40] }), hyena: astra('hyena', .36, { back: [1.17, .34] }),
  boar: astra('boar', .44, { back: [1.27, .50], wicks: [[.49, 1.84, -.016], [.49, 1.877, -.204], [.643, 1.919, -.11]] }),
  rat_boss: astra('gnash', .38, { back: [1.27, .42] }), hyena_boss: astra('mama', .38, { back: [1.27, .44] }),
  boar_boss: astra('wick', .48, { back: [1.27, .56], wicks: [[.683, 1.993, -.11], [.613, 1.912, -.006], [.613, 1.92, -.214], [.498, 1.844, -.046], [.498, 1.869, -.174]].flatMap(([x, y, z]) => [[x, y, z], [-x, y, z]]) })
};

// Weapons, modelled so +y runs up through the fist and +z points where the forearm points.
function weapons(A) {
  if (!A.armGeo) { A.armGeo = {}; A.arms.traverse(o => { if (o.isMesh) A.armGeo[o.name] = o.geometry; }); A.armMat = (key, chop, tint = new THREE.Color('#ff2fae')) => surface(new THREE.MeshStandardMaterial({ map: A.arms_c, normalMap: A.arms_n, roughnessMap: A.arms_m, metalnessMap: A.arms_m, roughness: 1, metalness: 1, envMapIntensity: 1.4 }), { key, u: { uFlash: { value: 0 } }, chop, tint, rimAmt: .4, lift: .22 }); A.armPlain = A.armMat('arms', { glow: 5 }); A.armJar = A.armMat('jar', { glow: .55 }); }
  const one = n => { const g = new THREE.Group(), m = new THREE.Mesh(A.armGeo[n], n === 'bomb' ? A.armJar : A.armPlain); m.castShadow = true; g.add(m); g.visible = false; return g; };
  const bat = one('bat'), bomb = one('bomb'), gun = one('gun'), flare = one('flare'), baton = one('baton'), chain = new THREE.Group(); flare.add(new THREE.Mesh(new THREE.SphereGeometry(.036, 12, 8).scale(1, 1.5, 1).translate(0, .185, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 4.5, 1.2) })));
  chain.add(new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .14, 10), new THREE.MeshStandardMaterial({ color: '#17181c', roughness: .35, metalness: .8 }))); chain.visible = false;
  return { bat, bomb, gun, flare, chain, baton };
}
// opts.gang: 'rat' | 'boar' | 'hyena' | 'cop' puts a gang rider on the same rig and a repainted bike.
export function makeHero(A, Q, opts = {}) {
  const gang = opts.gang, neo = gang ? CAST[gang + (opts.boss ? '_boss' : '')] : NEW,  flash = { uFlash: { value: 0 } };
  const g = new THREE.Group(), tilt = new THREE.Group(); g.add(tilt); const src = {}, bikeF = gang === 'cop' ? 'gilt' : gang ? 'chop' : 'inferno', chop = A[bikeF];
  const std = (o, s) => surface(new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), { key: s.key, ...(gang ? { u: flash, lift: (o.metalness || 0) > .4 ? 0 : .5 } : 0), ...s, key: s.key + (gang ? '_g' : '') });
  const M = gang && neo ? { ape: skinned(A, neo.file, { glow: 4, rim: .5, lift: .32, u: flash, back: [emblem(gang), ...neo.back] }, { envMapIntensity: 1.1 }), leather: std({ roughness: .5 }, { key: 'leather', tex: A.leather_n, scale: 8, amount: .8 }) } : gang ? {
    skin: std({ roughness: .62 }, { key: 'g_skin', tex: A.leather_n, scale: 10, amount: .3, rimAmt: .5 }), hair: std({ roughness: .8, side: THREE.DoubleSide }, { key: 'g_hair', rimAmt: .8, rimPow: 2 }), cloth: std({ roughness: gang === 'hyena' ? .85 : .42 }, { key: 'g_cloth' + gang, tex: gang === 'hyena' ? A.denim_n : A.leather_n, scale: 6, amount: .6, rimAmt: .8, emb: emblem(gang) }),
    shell: fur(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, alphaToCoverage: !Q.low, envMapIntensity: .6 }), { shells: 1, soft: !Q.low, rimAmt: .30, lift: .5, lo: .72, hi: 1.25 }), ...(src.ape_glow ? { glow: new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(4.5, 4.5, 4.5) }) } : 0),
    leather: std({ roughness: .5 }, { key: 'leather', tex: A.leather_n, scale: 8, amount: .8 }), denim: std({ roughness: .9, color: '#6a6a70' }, { key: 'denim', tex: A.denim_n, scale: 9, amount: .8, rimAmt: .3 }), gloss: std({ roughness: .15 }, { key: 'g_gloss', rimAmt: .2 }), ...(src.ape_metal ? { metal: std({ roughness: .2, metalness: 1 }, { key: 'metal', rimAmt: .2 }) } : 0)
  } : {
    leather: std({ roughness: .42 }, { key: 'leather', tex: A.leather_n, scale: 8, amount: .8 }),
    ape: surface(new THREE.MeshStandardMaterial({ map: A.ape_c, normalMap: A.ape_n, roughnessMap: A.ape_m, metalnessMap: A.ape_m, roughness: 1, metalness: 1, envMapIntensity: 1.1 }), { key: 'neo', rimAmt: .55, rimPow: 3, lift: .22 })
  };
  // ---- bones: 0 root, 1 chest, 2 head, 3-5 left arm, 6-8 right arm. Flat, posed directly in bike space.
  const mir = (p, s) => v(p.x * s, p.y, p.z), N = neo?.rest, rest = neo ? [N.hipc, N.waist, N.neck, N.sh, N.el, N.ha, mir(N.sh, -1), mir(N.el, -1), mir(N.ha, -1), N.jaw || N.neck, N.hip, N.kn, mir(N.hip, -1), mir(N.kn, -1), N.fi, mir(N.fi, -1), N.an, mir(N.an, -1)] : [v(0, 0, 0), WAIST, NECK, SH, EL, HA, mir(SH, -1), mir(EL, -1), mir(HA, -1), JAW, HIP, KNEE, mir(HIP, -1), mir(KNEE, -1)];
  const bones = rest.map(p => { const b = new THREE.Bone(); b.position.copy(p); return b; }); const body = new THREE.Group(); tilt.add(body); const holder = new THREE.Group(); bones.forEach(b => holder.add(b)); body.add(holder); holder.updateMatrixWorld(true);
  const skel = new THREE.Skeleton(bones, rest.map(p => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z)));
  const cast = m => { m.castShadow = true; m.frustumCulled = false; return m; };
  if (neo) { let g0; A[neo.file].traverse(o => { if (o.isMesh) g0 = o.geometry; }); if (!g0.userData.k) { g0.userData.k = 1; g0.scale(neo.K, neo.K, neo.K); g0.computeBoundingSphere(); } const m = new THREE.SkinnedMesh(g0, M.ape); m.bind(skel, new THREE.Matrix4()); body.add(cast(m)); }
  const plugs = neo === NEW ? [3, 6].map(i => { const sd = i < 5 ? 1 : -1, ax = mir(N.el, sd).sub(mir(N.sh, sd)), gg = new THREE.CapsuleGeometry(.119, .20, 10, 26), pp = gg.attributes.position, uu = gg.attributes.uv; for (let q = 0; q < pp.count; q++) { const a = Math.atan2(pp.getZ(q), pp.getX(q)), y = pp.getY(q), w = 1 + .05 * Math.sin(a * 7 + y * 40) + .035 * Math.sin(a * 13 - y * 70); pp.setX(q, pp.getX(q) * w); pp.setZ(q, pp.getZ(q) * w); uu.setXY(q, a / Math.PI * 1.5, y * 4.5); } gg.computeVertexNormals(); A.ape_fur.wrapS = A.ape_fur.wrapT = THREE.MirroredRepeatWrapping; const m = new THREE.Mesh(gg, surface(new THREE.MeshStandardMaterial({ color: new THREE.Color(1.35, 1.35, 1.35), map: A.ape_fur, bumpMap: A.ape_fur, bumpScale: 3, roughness: .85 }), { key: 'neofur', rimAmt: .5, lift: .22 })); m.userData.b = i; m.userData.o = ax.clone().multiplyScalar(.20); m.userData.o.z += .012; m.userData.q = new Qn().setFromUnitVectors(v(0, -1, 0), ax.normalize()); body.add(m); return m; }) : [];
  if (gang && !neo) for (const k in M) { let g0 = src['ape_' + k]; if (k === 'denim' || k === 'leather') rigLegs(g0); if (k === 'shell') { const n = gang ? (Q.low ? 5 : 10) : Q.low ? 8 : 18, ig = new THREE.InstancedBufferGeometry(); ig.index = g0.index; for (const a in g0.attributes) ig.setAttribute(a, g0.attributes[a]); ig.setAttribute('aSh', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => (i + (gang ? .9 : 0)) / n), 1)); ig.instanceCount = n; g0 = ig; }
    const m = new THREE.SkinnedMesh(g0, M[k]); m.bind(skel, new THREE.Matrix4()); cast(m); if (k === 'shell' || k === 'hair') m.castShadow = false; if (k === 'shell' || k === 'hair') m.layers.set(1); body.add(m); }
  // ---- bike
  const B = {
    paint: std({ roughness: .16, metalness: .25, envMapIntensity: 1.6 }, { key: gang ? 'g_paint' : 'paint', rimAmt: .5, ...(gang ? { tint: new THREE.Color(CULT[gang].bike) } : 0) }), chrome: std({ roughness: .10, metalness: 1, envMapIntensity: 2.0 }, { key: 'chrome', rimAmt: .25, rimPow: 4 }), black: std({ roughness: .34, metalness: .5 }, { key: 'black', rimAmt: .4 }),
    rubber: std({ roughness: .8 }, { key: 'rubber', rimAmt: .25 }), skull: std({ roughness: .22, metalness: .75, envMapIntensity: 1.6 }, { key: 'skull', rimAmt: .4 }), mirror: new THREE.MeshStandardMaterial({ color: '#fff', roughness: .03, metalness: 1 }),
    headlight: new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 6, 3), toneMapped: false }), taillight: new THREE.MeshBasicMaterial({ color: new THREE.Color(5, .12, .08), toneMapped: false })
  }; B.leather = M.leather; if (gang) B.headlight.color.setRGB(2.6, 2.0, 1.3);
  { const c = document.createElement('canvas'); c.width = 256; c.height = 156; const x = c.getContext('2d'); x.fillStyle = '#f4d21f'; x.fillRect(0, 0, 256, 156); x.fillStyle = '#111'; x.font = '78px "Permanent Marker"'; x.textAlign = 'center'; x.fillText('OOK 1', 128, 112); x.font = '800 24px "Barlow Condensed"'; x.fillText('PUERTO PLÁTANO', 128, 32); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; B.plate = new THREE.MeshStandardMaterial({ map: t, roughness: .5, emissive: '#fff', emissiveMap: t, emissiveIntensity: .25 }); const pg = src.body_plate; pg?.setAttribute('uv', new THREE.Float32BufferAttribute([1, 0, 0, 0, 0, 1, 1, 1], 2)); }
  const front = new THREE.Group(); front.position.copy(PIV); tilt.add(front); const wF = new THREE.Group(), wR = new THREE.Group(); wF.position.copy(FW).sub(PIV); front.add(wF); wR.position.copy(RW); tilt.add(wR);
  if (neo) for (const s of [1, -1]) { const pg = cast(new THREE.Mesh(new THREE.CylinderGeometry(.020, .020, .30, 12).rotateZ(Math.PI / 2).translate(s * .25, .295, .16), B.rubber)); tilt.add(pg); }
  for (const n in src) { if (n.startsWith('ape_')) continue; const [node, mat] = n.split('_'), geo = src[n], mesh = cast(new THREE.Mesh(geo, B[mat])); if (node === 'fork' || node === 'bars') { mesh.position.copy(PIV).negate(); front.add(mesh); } else if (node === 'wheelF') { mesh.position.copy(FW).negate(); wF.add(mesh); } else if (node === 'wheelR') { mesh.position.copy(RW).negate(); wR.add(mesh); } else tilt.add(mesh); }
  if (bikeF !== 'chop') { const cm = skinned(A, bikeF, { u: gang ? flash : life, glow: gang ? .8 : 6, rim: .5, lift: gang ? .15 : .2 }, { envMapIntensity: 1.5 }), at = { fork: front, bars: front, wheelF: wF, wheelR: wR, body: tilt }, P7 = part(A, bikeF); for (const n in P7) at[n].add(cast(new THREE.Mesh(P7[n].g, cm))); } else { const cm = surface(new THREE.MeshStandardMaterial({ map: A.chop_c, normalMap: A.chop_n, roughnessMap: A.chop_m, metalnessMap: A.chop_m, roughness: 1.5, metalness: .92, envMapIntensity: 1.3 }), { key: 'chop', u: flash, chop: true, tint: new THREE.Color(CULT[gang].bike), rimAmt: .5, lift: .15 }); const at = { fork: front, bars: front, wheelF: wF, wheelR: wR, body: tilt }; chop.traverse(o => { if (o.isMesh) at[o.name].add(cast(new THREE.Mesh(o.geometry, cm))); }); }
  // ---- spray can, held in either hand
  const can = new THREE.Group(); weapons(A); { const paint = new THREE.Color('#ff2fae'); can.add(new THREE.Mesh(A.armGeo.can, A.armMat('can', { glow: 0, ref: .26 }, paint))); can.userData.paint = { color: paint }; can.visible = false;
    const c = document.createElement('canvas'); c.width = 512; c.height = 112; const x = c.getContext('2d'); x.fillStyle = '#17181d'; x.font = '58px "Permanent Marker"'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (const p of [85, 256, 427]) x.fillText('OOK', p, 60); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; can.add(new THREE.Mesh(new THREE.CylinderGeometry(.0608, .0608, .068, 28, 1, true).rotateY(Math.PI / 2).translate(0, .066, 0), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 }))); body.add(can); }

  const held = weapons(A), HS = neo ? { bat: 1.22, bomb: 1.6, flare: 1.55, gun: 1.25, baton: 1.2 } : {}, HO = neo ? { bomb: .10, flare: .13, bat: .03 } : {}; for (const k in held) { body.add(held[k]); held[k].scale.setScalar(HS[k] || 1); }
  if (gang && !chop) { const l = new THREE.Mesh(new THREE.SphereGeometry(.075, 14, 10).translate(0, -.03, .23), B.headlight); front.add(l); l.scale.setScalar(.7); }
  // ---- chain links hang and whirl from the fist
  let links = null; if (gang === 'rat' || !gang) { links = new THREE.InstancedMesh(new THREE.TorusGeometry(.034, .010, 6, 12).scale(1, 1.45, 1), new THREE.MeshStandardMaterial({ color: '#b9bec8', roughness: .28, metalness: 1 }), 22); links.frustumCulled = false; links.castShadow = true; body.add(links); links.visible = !!gang; }

  // ---- candle flames ride on the chest bone
  if (neo.wicks) { const f = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6).scale(.017, .045, .017).translate(0, .035, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 3.4, .9) }), neo.wicks.length); neo.wicks.forEach((p, i) => f.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p[0], p[1] - N.waist.y, p[2] - N.waist.z))); f.frustumCulled = false; bones[1].add(f); }
  // ---- flags for the gangs, blue lights for the badge, bubble gum for the ape
  let beacons = null, gum = null; if (gang === 'cop') { beacons = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.SphereGeometry(.058, 16, 10).scale(1, 1, .4).translate(s * .195, .008, .312), new THREE.MeshBasicMaterial({ color: '#111' })); front.add(m); if (s < 0) tilt.add(new THREE.Mesh(new THREE.CapsuleGeometry(.067, .035, 5, 14).translate(-.216, 1.328, -1.084), m.material)); return m.material.color; }); } else if (gang) tilt.add(banner(gang, life.uTm));
  if (!gang) { gum = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshPhysicalMaterial({ color: '#ff5fb4', roughness: .08, transparent: true, opacity: .82, emissive: '#ff2f9a', emissiveIntensity: .18 })); gum.visible = false; body.add(gum); }

  // ---- IK
  const basis = (x, y) => { x = x.clone().normalize(); const z = new V().crossVectors(x, y).normalize(), y2 = new V().crossVectors(z, x); return new Qn().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y2, z)); };
  const WAI = neo ? neo.WA : WAIST, NEK = neo ? neo.NE : NECK, HG = [1, -1].map(s => new Qn().setFromRotationMatrix(new THREE.Matrix4().makeBasis(v(0, s, 0), v(0, 0, -1), v(-s, 0, 0))));
  const arms = neo ? [1, -1].map((s, k) => { const sh = mir(N.sh, s), el = mir(N.el, s), wr = mir(N.wr, s), ha = mir(N.ha, s), u = el.clone().sub(sh), f = wr.clone().sub(el), n = new V().crossVectors(u, f).normalize(); return { s, sh: mir(neo.SH, s), ha: mir(HA, s), lu: u.length(), lf: f.length(), qu: basis(u, n).invert(), qf: basis(f, n).invert(), wo: wr.clone().sub(ha).applyQuaternion(HG[k]), hg: HG[k], fr: f.clone().normalize(), fo: mir(N.fi, s).sub(ha), i: s > 0 ? 3 : 6, fb: s > 0 ? 14 : 15 }; }) : [1, -1].map(s => { const sh = mir(SH, s), el = mir(EL, s), wr = mir(WR, s), ha = mir(HA, s), u = el.clone().sub(sh), f = wr.clone().sub(el), n = new V().crossVectors(u, f).normalize(); return { s, sh, el, wr, ha, lu: u.length(), lf: f.length(), qu: basis(u, n).invert(), qf: basis(f, n).invert(), wo: wr.clone().sub(ha), i: s > 0 ? 3 : 6 }; });
  const chestQ = new Qn(), steerQ = new Qn(), headQ = new Qn(), tq = new Qn(), e = new THREE.Euler(), a = new V(), b = new V(), c = new V(), d = new V(), n = new V(), hq = new Qn();
  const tw = new Qn(), ID = new Qn(), ZAX = v(0, 0, 1);
  function arm(A_, hand, handQ, poleY, poleOut) {
    const sh = a.copy(A_.sh).sub(WAI).applyQuaternion(chestQ).add(WAI).clone(), wr = b.copy(A_.wo).applyQuaternion(handQ).add(hand).clone(); d.copy(wr).sub(sh); let L = d.length(); const mx = (A_.lu + A_.lf) * .995; if (L > mx) { wr.copy(sh).addScaledVector(d, mx / L); hand = wr.clone().sub(c.copy(A_.wo).applyQuaternion(handQ)); L = mx; } d.normalize();
    const k = clamp((A_.lu * A_.lu + L * L - A_.lf * A_.lf) / (2 * A_.lu * L), -1, 1), pole = c.set(A_.s * poleOut, poleY, -.25); pole.addScaledVector(d, -pole.dot(d)).normalize(); const el = sh.clone().addScaledVector(d, A_.lu * k).addScaledVector(pole, A_.lu * Math.sqrt(1 - k * k));
    const u = el.clone().sub(sh), f = wr.clone().sub(el); n.crossVectors(u, f); if (n.lengthSq() < 1e-8) n.set(0, 0, 1); n.normalize();
    const B0 = bones[A_.i], B1 = bones[A_.i + 1], B2 = bones[A_.i + 2]; B0.position.copy(sh); B0.quaternion.copy(basis(u, n)).multiply(A_.qu); B1.position.copy(el); B1.quaternion.copy(basis(f, n)).multiply(A_.qf); B2.position.copy(hand); B2.quaternion.copy(handQ);
    if (neo) { B2.quaternion.multiply(A_.hg); tw.copy(B1.quaternion).invert().multiply(B2.quaternion); const k = tw.x * A_.fr.x + tw.y * A_.fr.y + tw.z * A_.fr.z; tw.set(A_.fr.x * k, A_.fr.y * k, A_.fr.z * k, tw.w).normalize(); B1.quaternion.multiply(tw.slerp(ID, .45));
      const FB = bones[A_.fb]; FB.position.copy(A_.fo).applyQuaternion(B2.quaternion).add(hand); FB.quaternion.copy(B2.quaternion).multiply(tw.setFromAxisAngle(ZAX, -A_.s * (A_.s === S.aimSide ? lerp(S.fist, S.grip, S.aim) : S.fist) * (neo.fist || 1))); }
    return hand;
  }
  const XAX = v(1, 0, 0), MOUTH = neo ? N.mouth : v(0, 1.575, .245), NK0 = neo ? N.neck : NECK, JW = neo ? N.jaw || N.neck : JAW;
  const S = { steer: 0, pitch: 0, yaw: 0, roll: 0, look: 0, aim: 0, aimDir: v(-1, 0, 0), aimSide: -1, act: null, actK: 0, actSide: -1, actDir: v(0, 0, 1), item: null, reach: 0, spin: 0, t: 0, fp: false, kick: 0, kickSide: 1, rag: false, both: false, fist: .95, grip: .72, fpHand: null, jaw: 0, talk: 0, open: 0, gum: 0 }, nozzle = new V(), gm = new THREE.Matrix4();
  // Strikes as keyframes relative to the shoulder: [time, hand position, forearm direction, direction the held item points]. x is outward.
  const ACT = {
    punch: [[0, .10, -.20, .40, 0, 0, 1, -.2, 1, 0], [.30, .18, .02, -.30, .1, .1, 1, -.2, 1, 0], [.48, 'T'], [.62, 'T'], [1, .10, -.25, .45, 0, 0, 1, -.2, 1, 0]],
    bat: [[0, .25, .05, .10, .3, .5, .6, .1, .9, -.4], [.34, .22, .38, -.28, .2, .8, .1, .2, .5, -.9], [.50, .60, .02, .22, 1, 0, .4, 1, -.10, .1], [.64, .30, -.12, .62, .3, -.1, 1, .3, -.25, 1], [1, .15, -.10, .45, 0, .1, 1, 0, 1, .1]],
    throw: [[0, .15, .10, .2, 0, .5, .8, 0, 1, 0], [.35, .20, .42, -.35, 0, .9, -.2, 0, .5, -1], [.55, 'T'], [.7, 'T'], [1, .10, -.2, .45, 0, 0, 1, 0, 1, 0]],
    whirl: [[0, .22, .50, .05, .1, 1, .1, 0, 1, .1], [1, .22, .50, .05, .1, 1, .1, 0, 1, .1]],
    lash: [[0, .22, .52, -.10, .1, 1, 0, 0, 1, 0], [.35, 'T'], [.7, 'T'], [1, .15, -.1, .4, 0, 0, 1, 0, 1, 0]],
    roar: [[0, .34, .42, .10, .75, .9, .1, .3, 1, .2], [1, .34, .42, .10, .75, .9, .1, .3, 1, .2]],
    aim: [[0, 'T'], [1, 'T']], raise: [[0, .25, .50, .02, .15, 1, .1, .1, 1, 0], [1, .25, .50, .02, .15, 1, .1, .1, 1, 0]]
  };
  const aP = new V(), aZ = new V(), aB = new V(), bP = new V(), bZ = new V(), bB = new V();
  function keyAt(kf, s, P, Z, Bv) { if (kf[1] === 'T') { P.copy(S.actDir).multiplyScalar(.80); Z.copy(S.actDir); Bv.set(0, 1, 0); } else { P.set(kf[1] * s, kf[2], kf[3]); Z.set(kf[4] * s, kf[5], kf[6]); Bv.set(kf[7] * s, kf[8], kf[9]); } }
  function actPose(s) { const K = ACT[S.act], k = clamp(S.actK); let i = 0; while (i < K.length - 2 && k > K[i + 1][0]) i++; const t = clamp((k - K[i][0]) / (K[i + 1][0] - K[i][0])), e2 = t * t * (3 - 2 * t); keyAt(K[i], s, aP, aZ, aB); keyAt(K[i + 1], s, bP, bZ, bB); aP.lerp(bP, e2); aZ.lerp(bZ, e2).normalize(); aB.lerp(bB, e2); aB.addScaledVector(aZ, -aB.dot(aZ)).normalize(); }
  const legs = neo ? [1, -1].map(s => { const u = mir(N.kn, s).sub(mir(N.hip, s)), f = mir(N.an, s).sub(mir(N.kn, s)), x = v(1, 0, 0); return { s, hp: mir(neo.HIP, s), an: mir(neo.AN, s), pole: v(s * .55, .55, .6).normalize(), lu: u.length(), lf: f.length(), qu: basis(u, x).invert(), qf: basis(f, x).invert(), i: s > 0 ? 10 : 12, ft: s > 0 ? 16 : 17 }; }) : [1, -1].map(s => { const hp = mir(HIP, s), kn = mir(KNEE, s), an = mir(ANK, s), u = kn.clone().sub(hp), f = an.clone().sub(kn), n = new V().crossVectors(u, f).normalize(), dd = an.clone().sub(hp).normalize(), pole = u.clone().addScaledVector(dd, -u.dot(dd)).normalize(); return { s, hp, an, pole, lu: u.length(), lf: f.length(), qu: basis(u, n).invert(), qf: basis(f, n).invert(), i: s > 0 ? 10 : 12 }; });
  const LT = new V(), LP = new V(), LK = new V();
  function leg(L) { d.copy(LT).sub(L.hp); const l = Math.min(d.length(), (L.lu + L.lf) * .995); d.normalize(); const k = clamp((L.lu * L.lu + l * l - L.lf * L.lf) / (2 * L.lu * l), -1, 1), pole = LP.addScaledVector(d, -LP.dot(d)).normalize(), kn = L.hp.clone().addScaledVector(d, L.lu * k).addScaledVector(pole, L.lu * Math.sqrt(1 - k * k)), an = L.hp.clone().addScaledVector(d, l), u = kn.clone().sub(L.hp), f = an.sub(kn); n.crossVectors(u, f); if (n.lengthSq() < 1e-8) n.set(1, 0, 0); n.normalize(); const B0 = bones[L.i], B1 = bones[L.i + 1]; B0.position.copy(L.hp); B0.quaternion.copy(basis(u, n)).multiply(L.qu); B1.position.copy(kn); B1.quaternion.copy(basis(f, n)).multiply(L.qf); if (neo) { const FT = bones[L.ft]; FT.position.copy(kn).add(f); FT.quaternion.copy(neo.FOOT).slerp(B1.quaternion, S.rag ? 1 : L.s === S.kickSide ? S.kick : 0); } }
  // thrown riders: the body leaves the bike and follows its own path in the street
  const RC = v(0, 1.05, -.15), rm = new THREE.Matrix4(), rm2 = new THREE.Matrix4(), rq = new Qn(), re = new THREE.Euler(), rs = new V();
  function ragPose(pos, yaw, rx, rz) { body.matrixAutoUpdate = false; tilt.updateWorldMatrix(true, false); rq.setFromEuler(re.set(rx, yaw, rz, 'YXZ')); rm.compose(pos, rq, rs.copy(g.scale)).multiply(rm2.makeTranslation(-RC.x, -RC.y, -RC.z)); body.matrix.copy(tilt.matrixWorld).invert().multiply(rm); body.matrixWorldNeedsUpdate = true; S.rag = S.both = true; S.act = 'roar'; S.actK = .5; S.actW = .75 + .25 * Math.sin(S.t * 13); S.item = null; }
  function seat() { body.matrixAutoUpdate = true; body.position.set(0, 0, 0); body.quaternion.identity(); body.scale.setScalar(1); S.rag = S.both = false; S.act = null; S.kick = 0; }
  function pose(dt) {
    S.t += dt; const br = Math.sin(S.t * 2.1) * .012;
    e.set(S.pitch + br, S.yaw, S.roll, 'YXZ'); chestQ.setFromEuler(e); steerQ.setFromAxisAngle(AXIS, S.steer); front.quaternion.copy(steerQ);
    bones[1].quaternion.copy(chestQ); if (neo) { bones[0].position.copy(neo.ROOT); bones[0].quaternion.copy(neo.RQ); bones[1].position.copy(WAI); bones[1].quaternion.multiply(neo.CL); } bones[2].position.copy(NEK).sub(WAI).applyQuaternion(chestQ).add(WAI); e.set(-S.pitch * .7 - (neo ? S.open * .10 : 0), S.look, -S.roll * .5, 'YXZ'); bones[2].quaternion.copy(chestQ).multiply(headQ.setFromEuler(e)); if (neo) bones[2].quaternion.multiply(neo.HL);
    { S.talk = Math.max(0, S.talk - dt); const want = S.talk > 0 ? .25 + .6 * Math.abs(Math.sin(S.t * 13) * Math.sin(S.t * 7.3 + 1)) : S.jaw; S.open = damp(S.open, want, 22, dt); const hd = bones[2]; bones[9].position.copy(JW).sub(NK0).applyQuaternion(hd.quaternion).add(hd.position); bones[9].quaternion.copy(hd.quaternion).multiply(tq.setFromAxisAngle(XAX, S.open * (gang ? .42 : .30))); bones[9].scale.setScalar(S.fp ? .001 : 1);
      if (gum) { gum.visible = S.gum > .02 && !S.fp; if (gum.visible) { const r = .012 + .072 * S.gum; gum.position.copy(MOUTH).sub(NK0); gum.position.z += r * .8; gum.position.applyQuaternion(hd.quaternion).add(hd.position); gum.scale.set(r, r * (1 + Math.sin(S.t * 9) * .03), r); } } }
    bones[2].scale.setScalar(S.fp ? .001 : 1); if (!gang) life.uHead.value.setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(bones[2].quaternion));
    for (const A_ of arms) {
      const grip = A_.ha.clone().sub(PIV).applyQuaternion(steerQ).add(PIV); hq.copy(steerQ); let py = -1, po = 1;
      if (S.aim > .001 && A_.s === S.aimSide) {
        const sh = a.copy(A_.sh).sub(WAI).applyQuaternion(chestQ).add(WAI).clone(), tgt = sh.addScaledVector(S.aimDir, .80); tgt.y += .04; if (neo && S.fp && S.fpHand) tgt.copy(S.fpHand); const z = S.aimDir.clone(), up = v(0, 1, 0), x = up.clone().multiplyScalar(A_.s > 0 ? -1 : 1); x.addScaledVector(z, -x.dot(z)).normalize(); const y = new V().crossVectors(z, x);
        tq.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); const k = S.aim * S.aim * (3 - 2 * S.aim); grip.lerp(tgt, k); grip.y += Math.sin(k * Math.PI) * .12; hq.slerp(tq, k); po = lerp(1, .35, k);
      }
      const acting = S.act && (A_.s === S.actSide || S.both); if (acting) {
        const sh = a.copy(A_.sh).sub(WAI).applyQuaternion(chestQ).add(WAI).clone(); actPose(A_.s); const w = S.actW ?? 1, x = aB.clone().multiplyScalar(A_.s > 0 ? -1 : 1), y = new V().crossVectors(aZ, x); tq.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, aZ.clone())); grip.lerp(sh.add(aP), w); hq.slerp(tq, w); po = lerp(1, .6, w);
      }
      const h = arm(A_, grip, hq, py, po);
      if (A_.s === S.actSide) for (const k in held) { const o = held[k]; o.visible = S.item === k && !(S.aim > .2); if (o.visible) { o.position.copy(h); o.quaternion.copy(hq).multiply(tq.setFromAxisAngle(v(0, 0, 1), A_.s > 0 ? Math.PI / 2 : -Math.PI / 2)); if (HO[k]) o.position.add(a.set(0, HO[k], 0).applyQuaternion(o.quaternion)); if (k === 'gun') { const z = v(0, 0, 1).applyQuaternion(hq), x = v(0, 1, 0).cross(z).normalize(); o.quaternion.setFromRotationMatrix(gm.makeBasis(x, z.clone().cross(x), z)); } } }
      if (links && !gang) links.visible = S.item === 'chain' && !(S.aim > .2); if (links && links.visible && A_.s === S.actSide) { const p = h.clone(), q = new V(), up = v(0, 1, 0), sd = A_.s; for (let i = 0; i < 22; i++) { const u = (i + 1) / 22, L = 1.35; if (S.act === 'whirl') { const an = S.t * 15 - u * 1.5; q.set(Math.cos(an) * u * L, .16 * u + Math.sin(an * 2) * .03, Math.sin(an) * u * L); } else if (S.act === 'lash') { const r = S.reach * Math.sin(clamp(S.actK * 1.25) * Math.PI) ** .6; q.copy(S.actDir).multiplyScalar(u * (L * .5 + r)); q.y += Math.sin(u * 9 - S.t * 26) * .10 * u - u * u * .15; } else q.set(sd * u * .16 + Math.sin(S.t * 6 + u * 3) * .03, -u * .95, -u * u * .35 - .02); const w = q.clone().add(h); d.copy(w).sub(p); if (d.lengthSq() < 1e-6) d.set(0, -1, 0); d.normalize(); const Qq = new Qn().setFromUnitVectors(up, d); if (i % 2) Qq.multiply(new Qn().setFromAxisAngle(up, Math.PI / 2)); links.setMatrixAt(i, new THREE.Matrix4().compose(w, Qq, v(1, 1, 1))); p.copy(w); } links.instanceMatrix.needsUpdate = true; }
      if (A_.s === S.aimSide) { can.visible = S.aim > .25; can.position.copy(h); can.quaternion.copy(hq).multiply(tq.setFromAxisAngle(v(0, 0, 1), A_.s > 0 ? Math.PI / 2 : -Math.PI / 2)); if (neo) can.position.add(a.set(0, .085, .012).applyQuaternion(can.quaternion)); can.updateMatrix(); nozzle.set(0, .165, .03).applyMatrix4(can.matrix); }
    }
    for (const L of legs) { const kk = !S.rag && L.s === S.kickSide ? S.kick : 0; if (S.rag) { const w = S.t * 9 + L.s * 1.6; LT.set(L.s * (.34 + .12 * Math.sin(w * .7)), .12 + .16 * Math.sin(w), -.25 + .45 * Math.sin(w + 1)); LP.set(L.s * .3, .2, 1); } else { LT.copy(L.an).lerp(LK.set(L.s * 1.08, .86, .16), kk); LP.copy(L.pole).lerp(LK.set(L.s * .2, .8, .6), kk); } leg(L); }
    for (const m of plugs) { const B0 = bones[m.userData.b]; m.quaternion.copy(B0.quaternion).multiply(m.userData.q); m.position.copy(m.userData.o).applyQuaternion(B0.quaternion).add(B0.position); m.visible = !S.fp; } wF.rotation.x = S.spin; wR.rotation.x = S.spin;
  }
  pose(0);
  return { g, tilt, body, ragPose, seat, S, pose, beacons, gum, bones, flash: flash.uFlash, held, can, nozzle, thrown: { bomb: [A.armGeo.bomb, A.armJar], flare: [A.armGeo.flare, A.armPlain] }, holder, mats: M, tail: B.taillight, exhaust: [v(-.21, .37, -1.22), v(-.21, .475, -1.22)], rearContact: v(0, .02, -.9) };
}

// ---------- cars ----------
const carPaint = (col, key, text) => {
  const m = new THREE.MeshStandardMaterial({ color: col, roughness: .18, metalness: .35, envMapIntensity: 1.5 }); if (!text) return m;
  m.onBeforeCompile = s => { s.uniforms.uTx = { value: text }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRP,vRN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRP=position; vRN=normal;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRP,vRN; uniform sampler2D uTx;').replace('#include <color_fragment>', '#include <color_fragment>\n{ vec2 u=vec2((vRP.x>0.?-1.:1.)*(vRP.z-.1)/2.0+.5,(vRP.y-.42)/.36); if(abs(vRN.x)>.35&&u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){ vec4 t=texture2D(uTx,u); diffuseColor.rgb=mix(diffuseColor.rgb,t.rgb,t.a); } }'); };
  m.customProgramCacheKey = () => 'car' + key; return m;
};
export function makeCars(A) {
  const src = {}, lite = {}; A.car.traverse(o => { if (o.isMesh) src[o.name] = o.geometry; }); A.carLite.traverse(o => { if (o.isMesh) lite[o.name] = o.geometry; }); const low = {}; A.carLow.traverse(o => { if (o.isMesh) low[o.name] = o.geometry; });
  const c = document.createElement('canvas'); c.width = 512; c.height = 96; const x = c.getContext('2d'); x.font = '800 92px "Barlow Condensed"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#0b1430'; x.fillText('P O L I C E', 256, 52); const pt = new THREE.CanvasTexture(c); pt.colorSpace = THREE.SRGBColorSpace;
  const base = { glass: new THREE.MeshStandardMaterial({ color: '#05070b', roughness: .04, metalness: .3, envMapIntensity: 2 }), rim: new THREE.MeshStandardMaterial({ color: '#8d929c', roughness: .22, metalness: 1 }), tire: new THREE.MeshStandardMaterial({ color: '#0b0b0d', roughness: .8 }), dark: new THREE.MeshStandardMaterial({ color: '#101115', roughness: .45, metalness: .4 }), headlight: new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 7, 8) }), brakelight: new THREE.MeshBasicMaterial({ color: new THREE.Color(5, .1, .06) }), signal: new THREE.MeshBasicMaterial({ color: new THREE.Color(3, .1, .06) }) };
  const beam = (() => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u; void main(){float x=abs(u.x-.5)*2.; float y=1.-u.y; float a=smoothstep(1.,.0,x/(.35+.65*y))*exp(-y*3.2)*smoothstep(0.,.06,y); gl_FragColor=vec4(vec3(.85,.92,1.)*a*.20,1.);}' }); return { g: new THREE.PlaneGeometry(4.6, 15).rotateX(-Math.PI / 2).translate(0, .04, 9.6), m }; })();
  function patrol() {   // Astra's Pursuit: four separate wheels and a red and a blue lamp
    const g = new THREE.Group(), body = new THREE.Group(), P7 = part(A, 'pursuit'), m7 = car.m7 ??= skinned(A, 'pursuit', { glow: 2.4 }), w = []; g.add(body); const L7 = {};
    for (const n in P7) { const m = new THREE.Mesh(P7[n].g, m7); m.position.copy(P7[n].p); m.castShadow = true; if (/^wheel/.test(n)) { g.add(m); w.push(m); } else { body.add(m); if (/^lamp/.test(n)) L7[n] = m.material = new THREE.MeshBasicMaterial(); } }
    for (const s of [-1, 1]) { const d = new THREE.Mesh(new THREE.PlaneGeometry(1.15, .215), new THREE.MeshStandardMaterial({ map: pt, transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 })); d.position.set(s * 1.006, .74, -.1); d.rotation.y = s * Math.PI / 2; body.add(d); }
    const b = new THREE.Mesh(beam.g, beam.m); b.userData.noReflect = true; b.layers.set(2); g.add(b); g.userData = { body, wheels: w };
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); const gt = new THREE.CanvasTexture(c);
    const spr = (col, p) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: col, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.scale.setScalar(1.7); s.position.copy(p); body.add(s); return s; }, sR = spr('#ff1020', P7.lampRed.p), sB = spr('#1040ff', P7.lampBlue.p);
    g.userData.flash = (t, hot) => { const k = (t * (hot ? 5 : 2.6)) % 1, r = k < .5 ? (Math.sin(k * 25) > -.3 ? 1 : 0) : 0, b2 = k >= .5 ? (Math.sin(k * 25) > -.3 ? 1 : 0) : 0; L7.lampRed.color.setRGB(.15 + 9 * r, .02, .04); L7.lampBlue.color.setRGB(.02, .06 + .6 * b2, .2 + 10 * b2); sR.material.opacity = r * .55; sB.material.opacity = b2 * .55; g.userData.fl = r ? 1 : b2 ? 2 : 0; };
    return g;
  }
  function car(paint, hi) {
    if (paint === 'police') return patrol();
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const S = hi ? src : lite, P = { paintA: carPaint(paint), paintB: carPaint(new THREE.Color(paint).multiplyScalar(.25)) }; const w = [];
    for (const n in S) { const [node, mat] = n.split('_'), m = new THREE.Mesh(S[n], P[mat] || base[mat]); m.castShadow = mat !== 'headlight'; if (node === 'body') body.add(m); else { const h = new THREE.Group(), cz = node === 'wf' ? 1.485 : -1.315; h.position.set(0, .385, cz); m.position.set(0, -.385, -cz); h.add(m); g.add(h); w.push(h); } }
    const b = new THREE.Mesh(beam.g, beam.m); b.userData.noReflect = true; b.layers.set(2); g.add(b); g.userData = { body, wheels: w };
    return g;
  }
  function parked(list, track, W, chunks) {   // instanced kerbside cars
    const by = {}; for (const p of list) (by[Math.floor(track.wrap(p.s) / track.L * chunks)] ??= []).push(p); const M = new THREE.Matrix4(), q = new Qn(), P = new V(), o = new V(1, 1, 1), E = new THREE.Euler();
    const pm = carPaint('#fff'), pb = carPaint('#fff'); const off = { ...base, headlight: new THREE.MeshStandardMaterial({ color: '#cfd6e0', roughness: .1, metalness: .4 }), brakelight: new THREE.MeshStandardMaterial({ color: '#5a0508', roughness: .2 }), signal: base.dark };
    for (const ch in by) for (const n in low) { const mat = n.split('_')[1], L = by[ch], m = new THREE.InstancedMesh(low[n], mat === 'paintA' ? pm : mat === 'paintB' ? pb : off[mat], L.length); L.forEach((p, i) => { track.at(p.s, p.x, P); q.setFromEuler(E.set(0, track.heading(p.s) + p.rot, 0)); M.compose(P, q, o); m.setMatrixAt(i, M); if (/paint/.test(mat)) m.setColorAt(i, new THREE.Color(...p.col).multiplyScalar(mat === 'paintB' ? .3 : 1)); }); m.computeBoundingSphere(); W.chunks.push({ m, s: (+ch + .5) / chunks * track.L, small: /rim|dark|signal|brake|head/.test(mat) }); W.group.add(m); }
  }
  return { car, parked };
}
