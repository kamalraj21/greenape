p='/home/claude/g3d/web/js/hero.js';s=open('/tmp/web_v7/js/hero.js').read()
def r(a,b,c=1):
    global s
    assert s.count(a)>=1,a[:80];s=s.replace(a,b,c)
r("// Weapons, modelled so","""// Greenape's own skeleton. Rest joints come from the A-pose model; ride joints put him on the saddle.
const NEW = (() => {
  const K = 1.20, m = (x, y, z) => v(x * K, y * K, z * K), X = new V(1, 0, 0), rx = a => new Qn().setFromAxisAngle(X, a);
  const rest = { hipc: m(0, -.28, -.03), waist: m(0, -.12, -.04), neck: m(0, .47, -.06), sh: m(.34, .33, -.10), el: m(.53, .02, -.12), wr: m(.585, -.185, .02), ha: m(.540, -.425, .055), fi: m(.625, -.405, .055), hip: m(.15, -.28, -.02), kn: m(.23, -.54, 0), an: m(.25, -.80, -.05), mouth: m(0, .475, .24) };
  const RQ = rx(-.12), CL = rx(.20), HL = rx(-.04), ROOT = v(0, .845, -.42), WA = rest.waist.clone().sub(rest.hipc).applyQuaternion(RQ).add(ROOT), up = p => p.clone().sub(rest.waist).applyQuaternion(CL).add(WA);
  return { K, rest, RQ, CL, HL, ROOT, WA, SH: up(rest.sh), NE: up(rest.neck), HIP: rest.hip.clone().sub(rest.hipc).applyQuaternion(RQ).add(ROOT), AN: v(.30, .50, .10), FOOT: rx(-.10) };
})();

// Weapons, modelled so""")
r("  const gang = opts.gang, flash","  const gang = opts.gang, neo = gang ? null : NEW, flash")
r("!(gang && /^ape_|skull|headlight|mirror|plate/.test(o.name))","!/^ape_/.test(o.name) && !(gang && /skull|headlight|mirror|plate/.test(o.name))")
a=s.index("  } : {\n    skin: std({ roughness: .52 }");b=s.index("  };\n  // ---- bones: 0 root")
s=s[:a]+"""  } : {
    leather: std({ roughness: .42 }, { key: 'leather', tex: A.leather_n, scale: 8, amount: .8 }),
    ape: surface(new THREE.MeshStandardMaterial({ map: A.ape_c, normalMap: A.ape_n, roughnessMap: A.ape_m, metalnessMap: A.ape_m, roughness: 1, metalness: 1, envMapIntensity: 1.1 }), { key: 'neo', rimAmt: .55, rimPow: 3, lift: .22 })
"""+s[b:]
# bones
r("const mir = (p, s) => v(p.x * s, p.y, p.z), rest = [","const mir = (p, s) => v(p.x * s, p.y, p.z), N = neo?.rest, rest = neo ? [N.hipc, N.waist, N.neck, N.sh, N.el, N.ha, mir(N.sh, -1), mir(N.el, -1), mir(N.ha, -1), N.neck, N.hip, N.kn, mir(N.hip, -1), mir(N.kn, -1), N.fi, mir(N.fi, -1), N.an, mir(N.an, -1)] : [")
r("  for (const k in M) { let g0 = src['ape_' + k];","  if (neo) { const g0 = A.ape.children[0].geometry; if (!g0.userData.k) { g0.userData.k = 1; g0.scale(neo.K, neo.K, neo.K); g0.computeBoundingSphere(); } const m = new THREE.SkinnedMesh(g0, M.ape); m.bind(skel, new THREE.Matrix4()); body.add(cast(m)); }\n  const plugs = neo ? [3, 6].map(i => { const sd = i < 5 ? 1 : -1, ax = mir(N.el, sd).sub(mir(N.sh, sd)), gg = new THREE.CapsuleGeometry(.119, .20, 10, 26), pp = gg.attributes.position, uu = gg.attributes.uv; for (let q = 0; q < pp.count; q++) { const a = Math.atan2(pp.getZ(q), pp.getX(q)), y = pp.getY(q), w = 1 + .05 * Math.sin(a * 7 + y * 40) + .035 * Math.sin(a * 13 - y * 70); pp.setX(q, pp.getX(q) * w); pp.setZ(q, pp.getZ(q) * w); uu.setXY(q, a / Math.PI * 1.5, y * 4.5); } gg.computeVertexNormals(); A.ape_fur.wrapS = A.ape_fur.wrapT = THREE.MirroredRepeatWrapping; const m = new THREE.Mesh(gg, surface(new THREE.MeshStandardMaterial({ color: new THREE.Color(1.35, 1.35, 1.35), map: A.ape_fur, bumpMap: A.ape_fur, bumpScale: 3, roughness: .85 }), { key: 'neofur', rimAmt: .5, lift: .22 })); m.userData.b = i; m.userData.o = ax.clone().multiplyScalar(.20); m.userData.o.z += .012; m.userData.q = new Qn().setFromUnitVectors(v(0, -1, 0), ax.normalize()); body.add(m); return m; }) : [];\n  if (gang) for (const k in M) { let g0 = src['ape_' + k];")
# constants
r("  const arms = [1, -1].map(s => { const sh = mir(SH, s)","""  const WAI = neo ? neo.WA : WAIST, NEK = neo ? neo.NE : NECK, HG = [1, -1].map(s => new Qn().setFromRotationMatrix(new THREE.Matrix4().makeBasis(v(0, s, 0), v(0, 0, -1), v(-s, 0, 0))));
  const arms = neo ? [1, -1].map((s, k) => { const sh = mir(N.sh, s), el = mir(N.el, s), wr = mir(N.wr, s), ha = mir(N.ha, s), u = el.clone().sub(sh), f = wr.clone().sub(el), n = new V().crossVectors(u, f).normalize(); return { s, sh: mir(neo.SH, s), ha: mir(HA, s), lu: u.length(), lf: f.length(), qu: basis(u, n).invert(), qf: basis(f, n).invert(), wo: wr.clone().sub(ha).applyQuaternion(HG[k]), hg: HG[k], fr: f.clone().normalize(), fo: mir(N.fi, s).sub(ha), i: s > 0 ? 3 : 6, fb: s > 0 ? 14 : 15 }; }) : [1, -1].map(s => { const sh = mir(SH, s)""")
i=s.index("  const arms = neo");h,t=s[:i],s[i:]
t=t.replace(".sub(WAIST)",".sub(WAI)").replace(".add(WAIST)",".add(WAI)").replace("copy(NECK).sub(WAI)","copy(NEK).sub(WAI)")
s=h+t
r("B2.position.copy(hand); B2.quaternion.copy(handQ); return hand;","""B2.position.copy(hand); B2.quaternion.copy(handQ);
    if (neo) { B2.quaternion.multiply(A_.hg); tw.copy(B1.quaternion).invert().multiply(B2.quaternion); const k = tw.x * A_.fr.x + tw.y * A_.fr.y + tw.z * A_.fr.z; tw.set(A_.fr.x * k, A_.fr.y * k, A_.fr.z * k, tw.w).normalize(); B1.quaternion.multiply(tw.slerp(ID, .45));
      const FB = bones[A_.fb]; FB.position.copy(A_.fo).applyQuaternion(B2.quaternion).add(hand); FB.quaternion.copy(B2.quaternion).multiply(tw.setFromAxisAngle(ZAX, -A_.s * S.fist)); }
    return hand;""")
r("  function arm(A_, hand","  const tw = new Qn(), ID = new Qn(), ZAX = v(0, 0, 1);\n  function arm(A_, hand")
r("both: false, jaw: 0","both: false, fist: .95, jaw: 0")
r("MOUTH = v(0, 1.575, .245)","MOUTH = neo ? N.mouth : v(0, 1.575, .245), NK0 = neo ? N.neck : NECK, JW = neo ? N.neck : JAW")
r("copy(MOUTH).sub(NECK)","copy(MOUTH).sub(NK0)");r("bones[9].position.copy(JAW).sub(NECK)","bones[9].position.copy(JW).sub(NK0)")
r("bones[1].quaternion.copy(chestQ);","bones[1].quaternion.copy(chestQ); if (neo) { bones[0].position.copy(neo.ROOT); bones[0].quaternion.copy(neo.RQ); bones[1].position.copy(WAI); bones[1].quaternion.multiply(neo.CL); }")
r("e.set(-S.pitch * .7, S.look, -S.roll * .5, 'YXZ');","e.set(-S.pitch * .7 - (neo ? S.open * .10 : 0), S.look, -S.roll * .5, 'YXZ');")
r("multiply(headQ.setFromEuler(e));","multiply(headQ.setFromEuler(e)); if (neo) bones[2].quaternion.multiply(neo.HL);")
r("  const legs = [1, -1].map(s => {","  const legs = neo ? [1, -1].map(s => { const u = mir(N.kn, s).sub(mir(N.hip, s)), f = mir(N.an, s).sub(mir(N.kn, s)), x = v(1, 0, 0); return { s, hp: mir(neo.HIP, s), an: mir(neo.AN, s), pole: v(s * .55, .55, .6).normalize(), lu: u.length(), lf: f.length(), qu: basis(u, x).invert(), qf: basis(f, x).invert(), i: s > 0 ? 10 : 12, ft: s > 0 ? 16 : 17 }; }) : [1, -1].map(s => {")
r("B1.quaternion.copy(basis(f, n)).multiply(L.qf); }","B1.quaternion.copy(basis(f, n)).multiply(L.qf); if (neo) { const FT = bones[L.ft]; FT.position.copy(kn).add(f); FT.quaternion.copy(neo.FOOT).slerp(B1.quaternion, S.rag ? 1 : L.s === S.kickSide ? S.kick : 0); } }")
# mid pegs under the new boots
r("  for (const n in src) { if (n.startsWith('ape_')) continue;","  if (neo) for (const s of [1, -1]) { const pg = cast(new THREE.Mesh(new THREE.CylinderGeometry(.020, .020, .30, 12).rotateZ(Math.PI / 2).translate(s * .25, .295, .16), B.rubber)); tilt.add(pg); }\n  for (const n in src) { if (n.startsWith('ape_')) continue;")
r("wF.rotation.x = S.spin; wR","for (const m of plugs) { const B0 = bones[m.userData.b]; m.quaternion.copy(B0.quaternion).multiply(m.userData.q); m.position.copy(m.userData.o).applyQuaternion(B0.quaternion).add(B0.position); m.visible = !S.fp; } wF.rotation.x = S.spin; wR")
open(p,'w').write(s)
p='/home/claude/g3d/web/js/game.js';s=open('/tmp/web_v7/js/game.js').read()
r("hero: Q.low ? 'hero_lite.glb' : 'hero.glb'","hero: Q.low ? 'bike_lite.glb' : 'bike.glb', ape: Q.low ? 'ape_lo.glb' : 'ape_hi.glb'");r("lite: 'hero_lite.glb'","lite: 'bike_lite.glb'")
r("'denim_n', 'face_c', 'face_n']","'denim_n']")
r("(async () => { A.patch = await T('art/patch.webp', true, false); A.front = await T('art/front.webp', true, false); })()","...['c', 'n', 'm'].map(async k => { const t = A['ape_' + k] = await T(`tex/ape_${Q.low ? 'lo' : 'hi'}_${k}.webp`, k === 'c', false); t.flipY = false; t.needsUpdate = true; }), (async () => { A.ape_fur = await T('tex/ape_fur.webp', true); })()")
r("tex.length + ART.length + 2","tex.length + ART.length + 4")
open(p,'w').write(s)
