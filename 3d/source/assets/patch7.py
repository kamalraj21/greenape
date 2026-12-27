import re
J='/home/claude/g3d/web/js/'
def sub(f,prs):
    s=open(J+f).read()
    for a,b in prs:
        assert s.count(a)==1,(f,s.count(a),a[:90]);s=s.replace(a,b)
    open(J+f,'w').write(s)
sub('core.js',[
 ("1. - smoothstep(.58, .75, q)), l = dot","1. - smoothstep(.58, .75, q)) * ${chop.keep ? '0.' : '1.'}, l = dot"),
])
s=open(J+'core.js').read()
s+='''
// Astra's models share one layout: <name>.glb with named parts, and tex/<name>_{c,n,m}.webp. Red channel of m: 255 = lamps, 128 = paint that may be recoloured.
export function part(A, f, n) { const k = A[f].userData.parts ??= (() => { const o = {}; A[f].updateMatrixWorld(true); A[f].traverse(q => { if (q.isMesh) o[q.name] = { g: q.geometry, p: q.getWorldPosition(new THREE.Vector3()) }; }); return o; })(); return n ? k[n] : k; }
export function skinned(A, f, o = {}, std = {}) { return surface(new THREE.MeshStandardMaterial({ map: A[f + '_c'], normalMap: A[f + '_n'], roughnessMap: A[f + '_m'], metalnessMap: A[f + '_m'], roughness: 1, metalness: 1, envMapIntensity: 1.3, ...std }), { key: f + (o.key || ''), chop: { keep: !o.tint, glow: o.glow ?? 5 }, tint: o.tint || new THREE.Color(1, 1, 1), rimAmt: o.rim ?? .4, lift: o.lift ?? .15 }); }
'''
open(J+'core.js','w').write(s)
sub('hero.js',[
 ("import { THREE, clamp, lerp, damp, smooth, surface, fur, life } from","import { THREE, clamp, lerp, damp, smooth, surface, fur, life, part, skinned } from"),
 ("const src = {}, chop = gang && gang !== 'cop' ? A.chop : null; (gang ? A.lite : A.hero).traverse(o => { if (!chop && o.isMesh && !/^ape_/.test(o.name) && !(gang && /skull|headlight|mirror|plate/.test(o.name))) src[o.name] = o.geometry; });","const src = {}, bikeF = gang === 'cop' ? 'gilt' : gang ? 'chop' : 'inferno', chop = A[bikeF];"),
 ("if (chop) { const cm = surface(","if (bikeF !== 'chop') { const cm = skinned(A, bikeF, { glow: gang ? 1.6 : 6, rim: .5, lift: gang ? .15 : .2 }, { envMapIntensity: 1.5 }), at = { fork: front, bars: front, wheelF: wF, wheelR: wR, body: tilt }, P7 = part(A, bikeF); for (const n in P7) at[n].add(cast(new THREE.Mesh(P7[n].g, cm))); } else { const cm = surface("),
 ("beacons = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.SphereGeometry(.055, 14, 10).scale(1, 1.2, 1).translate(s * .17, 1.02, -1.02), new THREE.MeshBasicMaterial({ color: '#111' })); tilt.add(m); return m.material.color; }); tilt.add(new THREE.Mesh(new THREE.BoxGeometry(.40, .03, .07).translate(0, .95, -1.02), B.black)); }",
  "beacons = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.SphereGeometry(.058, 16, 10).scale(1, 1, .4).translate(s * .195, .008, .312), new THREE.MeshBasicMaterial({ color: '#111' })); front.add(m); if (s < 0) tilt.add(new THREE.Mesh(new THREE.CapsuleGeometry(.062, .035, 5, 14).translate(-.216, 1.328, -1.084), m.material)); return m.material.color; }); }"),
])
# police cars
sub('hero.js',[
 ("  function car(paint, hi) {\n","""  function patrol() {   // Astra's Pursuit: four separate wheels and a red and a blue lamp
    const g = new THREE.Group(), body = new THREE.Group(), P7 = part(A, 'pursuit'), m7 = car.m7 ??= skinned(A, 'pursuit', { glow: 4 }), w = []; g.add(body); const L7 = {};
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
"""),
])
# drop the old light bar code
s=open(J+'hero.js').read();a=s.index("    if (paint === 'police') {\n");b=s.index("    return g;\n  }\n  function parked");s=s[:a]+s[b:];s=s.replace("P = paint === 'police' ? pol : { paintA","P = { paintA");s=re.sub(r"  const pol = \{.*?\n","",s,count=1);open(J+'hero.js','w').write(s)
sub('game.js',[
 ("const files = { hero: Q.low ? 'bike_lite.glb' : 'bike.glb', ape:","const ASTRA = ['inferno', 'gilt', 'vault', 'pursuit', 'street', 'marks', 'ritual'], LH = Q.low ? 'lo' : 'hi';\nconst files = { ...Object.fromEntries(ASTRA.map(f => [f, `${f}_${LH}.glb`])), ape:"),
 (" ...(Q.low ? {} : { lite: 'bike_lite.glb' }),",""),
 ("ART.length + 11;","ART.length + 12 + ASTRA.length * 3;"),
 ("  A.lite ||= A.hero; return A;","  return A;"),
 ("...['c', 'n', 'm'].map(async k => { const t = A['arms_'","...[...ASTRA.flatMap(f => ['c', 'n', 'm'].map(k => [f + '_' + k, `${f}_${LH}_${k}`, k === 'c'])), ['marks_e', 'marks_e', true]].map(async ([k, u, c]) => { const t = A[k] = await T(`tex/${u}.webp`, c, false); t.flipY = false; t.needsUpdate = true; }), ...['c', 'n', 'm'].map(async k => { const t = A['arms_'"),
])
# van
s=open(J+'jobs.js').read();a=s.index("export function makeVan() {");b=s.index("export function makeJobs(")
s=s[:a]+'''export function makeVan(A) {   // Astra's Vault
  const g = new THREE.Group(), body = new THREE.Group(), P7 = part(A, 'vault'), m7 = skinned(A, 'vault', { glow: 5, lift: .2 }), wheels = [], doors = []; g.add(body);
  for (const n in P7) { const m = new THREE.Mesh(P7[n].g, m7); m.position.copy(P7[n].p); m.castShadow = true; if (/^wheel/.test(n)) { g.add(m); wheels.push(m); } else { body.add(m); if (/^door/.test(n)) doors[P7[n].p.x > 0 ? 1 : 0] = m; } }
  for (const s of [-1, 1]) { const e = emblem('boar'), m = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), new THREE.MeshStandardMaterial({ map: e, transparent: true, emissiveMap: e, emissive: '#fff', emissiveIntensity: .5, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(s * 1.03, 1.5, .1); m.rotation.y = s * Math.PI / 2; body.add(m); }
  const beacon = new THREE.MeshBasicMaterial({ color: '#222' });
  g.visible = false; return { g, body, doors, wheels, beacon };
}
'''+s[b:]
s=s.replace("const van = makeVan();","const van = makeVan(A);").replace("sparks, buzz, dir, W })","sparks, buzz, dir, W, A })").replace("import { THREE, clamp, damp, LANE } from","import { THREE, clamp, damp, LANE, part, skinned } from");open(J+'jobs.js','w').write(s)
# world
sub('world.js',[
 ("import { THREE, clamp, lerp, smooth, rng, ROAD, WALK, KERB, baked } from","import { THREE, clamp, lerp, smooth, rng, ROAD, WALK, KERB, baked, part, skinned } from"),
 ("  function frame(at, x, y, w, h, ch)","""  function turfProps(lot, at, pt, wid, H0, ch) {   // each gang marks its own stretch: masks for the rats, altars for the boars, totems for the hyenas
    const g = Math.floor(lot.s / L * 6) % 3, k = ['maskpole', 'altar', 'totem'][g], x = wid * (.2 + r7() * .6), z = 1.9 + r7() * .5, a = (r7() - .5) * .7;
    if (r7() < .42) { const m = at(x, 0, z, 1, 1, 1, a).clone(); put(k, m, { ch }); if (k === 'altar') { for (const [i, f] of WICKS.entries()) if (!Q.low || i % 2) put('flame', new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().makeTranslation(...f)), { ch, col: new C(9, 4.2, 1.1).multiplyScalar(.7 + r7() * .5) }); addLight(pt(x, 1.9, z + .8), new C('#ff9a3a'), 16, 9); } else addLight(pt(x, 1.8, z + 1), new C(g ? '#a34dff' : '#7dff3a'), 7, 7); }
    else if (r7() < .22) put('cart', at(x, 0, 1.7, 1, 1, 1, a), { ch });
    if (r7() < .20) { put('sign', at(wid / 2, H0 + 1.5, .22, 1, 1, 1), { ch }); addLight(pt(wid / 2, H0 + 1.2, 1.6), new C('#7dff3a'), 12, 13); }
  }
  function frame(at, x, y, w, h, ch)"""),
 ("  const inst = {}; const put = ","  const r7 = rng(77), WICKS = [[-.401, 1.682, -.003], [-.289, 1.534, -.244], [-.289, 1.83, .238], [-.174, 1.654, -.003], [-.021, 1.584, .338], [-.021, 1.78, -.343], [-.021, 1.802, .135], [-.021, 1.9, -.14], [.133, 1.555, -.003], [.248, 1.633, -.244], [.248, 1.731, .238], [.36, 1.485, -.003]];\n  const inst = {}; const put = "),
 ("    else if (lot.hide) { hide.c = pt(wid / 2, 0, 0);","    else if (lot.hide) { put('sign', at(wid / 2, 7.3, .3, 1.15, 1.15, 1.15), { ch }); hide.c = pt(wid / 2, 0, 0);"),
 ("    else {\n      if (r() < .52) { const c = pick(atlas.cells)","    else {\n      turfProps(lot, at, pt, wid, H0, ch);\n      if (r() < .52) { const c = pick(atlas.cells)"),
 ("bin: [[binG, plain({ color: '#fff', roughness: .55, metalness: .4 })]]","bin: one('street', 'dumpster'), totem: one('marks', 'totem'), sign: one('marks', 'sign'), altar: one('ritual', 'altar'), maskpole: one('ritual', 'maskpole'), cart: one('ritual', 'cart'), flame: [[new THREE.SphereGeometry(1, 6, 5).scale(.013, .034, .013).translate(0, .03, 0), glow]]"),
 ("  const defs = { ...turfM,","  const oneM = {}, one = (f, n) => [[part(A, f, n).g, oneM[f] ??= baked(new THREE.MeshStandardMaterial({ map: A[f + '_c'], normalMap: A[f + '_n'], roughnessMap: A[f + '_m'], metalnessMap: A[f + '_m'], roughness: 1, metalness: 1, envMapIntensity: .8, ...(f === 'marks' ? { emissive: '#fff', emissiveMap: A.marks_e, emissiveIntensity: 5 } : {}) }), 'a7' + f)]];\n  const defs = { ...turfM,"),
 (", { ch, col: new C().setHSL(.36 + r() * .3, .5, .12) });",", { ch, col: (r(), new C(1, 1, 1)) });"),
 ("|ac|bin|","|ac|bin|flame|altar|maskpole|totem|cart|"),
])
s=open(J+'world.js').read();a=s.index("  // ---- ramps: a flatbed");b=s.index("  return W;\n}",a)
s=s[:a]+"""  // ---- ramps
  { const m = W.streetM = skinned(A, 'street', { glow: 3, lift: .35 }), G7 = part(A, 'street', 'ramp').g; for (const o of W.ramps) { const g = new THREE.Mesh(G7, m); g.castShadow = true; g.position.copy(track.at(o.s, o.x)); g.rotation.y = track.heading(o.s); world.add(g); o.g = g; o.len = 5.5; o.h = 1.25; o.w = 1.5; } }
"""+s[b:];s=re.sub(r"  const binG = mergeGeometries.*?\n","",s,count=1);open(J+'world.js','w').write(s)
# crates
s=open(J+'fight.js').read();a=s.index("  const crateTex = k =>");b=s.index("\n",s.index("  const crates = [];"))+1
s=s[:a]+"""  const label = (t, col) => { const n = document.createElement('canvas'); n.width = 256; n.height = 128; const x = n.getContext('2d'); x.fillStyle = col; x.font = '92px "Permanent Marker"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 128, 70, 236); const q = new THREE.CanvasTexture(n); q.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: q, transparent: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2 }); };
  const crates = []; { const S7 = part(A, 'street'), cm = skinned(A, 'street', { glow: 3, lift: .9, key: 'cr' }), rm = skinned(A, 'ritual', { glow: 3, lift: .5 }), LB = { bat: label('BAT', '#17120c'), bomb: label('PAINT', '#c4127a') }, lg = new THREE.PlaneGeometry(.62, .31);
    const put = (k, f, x, i) => { const g7 = k === 'cart' ? part(A, 'ritual', 'cart').g : k === 'block' ? S7.roadblock.g : S7.crate.g, o = { k, s: f * track.L, x, on: true, m: new THREE.Mesh(g7, k === 'cart' ? rm : cm), w: k === 'cart' ? 1.7 : k === 'block' ? 1.75 : 1.35 }; if (LB[k]) for (let q = 0; q < 4; q++) { const p = new THREE.Mesh(lg, LB[k]); p.rotation.y = q * Math.PI / 2; p.position.set(Math.sin(p.rotation.y) * .503, .525, Math.cos(p.rotation.y) * .503); o.m.add(p); } o.m.castShadow = true; at(o.s, o.x, 0, o.m.position); o.m.rotation.y = track.heading(o.s) + (k === 'block' ? Math.PI : k === 'cart' ? Math.PI + .5 : Math.PI + .3); scene.add(o.m); crates.push(o); };
    [.028, .085, .17, .265, .34, .425, .515, .60, .69, .775, .86, .925].forEach((f, i) => put(i % 2 ? 'bomb' : 'bat', f, [-2.2, 2.6, 0, -3, 1.6][i % 5])); [.052, .225, .405, .575, .715, .905].forEach((f, i) => put('cart', f, i % 2 ? 5 : -5)); [.112, .285, .445, .625, .80].forEach((f, i) => put('block', f, i % 2 ? -4.2 : 4.2)); }
"""+s[b:]
def r(a,b):
    global s;assert s.count(a)==1,(s.count(a),a);s=s.replace(a,b)
r("Math.abs(o.x - G.x) < 1.35 && G.y < 1.1)","Math.abs(o.x - G.x) < o.w && G.y < 1.1)")
r("snd.thump(.6); arm(o.k); }","snd.thump(.6); if (o.k === 'cart') { for (let i = 0; i < 30; i++) mix.emit(T1, new V(rnd(-5, 5), rnd(3, 8), rnd(-5, 5)).add(cv), { life: rnd(.8, 1.4), size: rnd(.10, .2), grav: 13, floor: 1, r: 1, g: .72, b: .04, k: 1.5, spin: 8 }); score(90, 'Banana split', '#ffd21a'); G.nitro = Math.min(100, G.nitro + 25); snd.coin(4); } else if (o.k === 'block') { if (G.boost < .3 && F.raging <= 0) G.v *= .72; score(40, 'Roadblock smashed', '#ffc21a'); snd.crash(.4); } else arm(o.k); }")
r("import { THREE, clamp, lerp, damp, smooth, LANE } from","import { THREE, clamp, lerp, damp, smooth, LANE, part, skinned } from")
open(J+'fight.js','w').write(s)
