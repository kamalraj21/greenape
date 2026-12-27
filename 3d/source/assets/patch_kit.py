W='/home/claude/g3d/web/js/'
def ed(f,L):
    s=open(W+f).read()
    for a,b in L:
        assert s.count(a)==1,(f,s.count(a),a[:80]);s=s.replace(a,b)
    open(W+f,'w').write(s)
ed('core.js',[("uTint * clamp(l / .013, .55, 1.6), kp); gPatch += diffuseColor.rgb * smoothstep(.80, .97, q) * 5.; }","uTint * clamp(l / float(${(chop.ref || .013).toFixed(3)}), .55, 1.6), kp); gPatch += diffuseColor.rgb * smoothstep(.80, .97, q) * float(${(chop.glow ?? 5).toFixed(2)}); }")])
s=open(W+'hero.js').read()
i=s.index("function weapons() {");j=s.index("\n}\n",i)+3
s=s[:i]+"""function weapons(A) {
  if (!A.armGeo) { A.armGeo = {}; A.arms.traverse(o => { if (o.isMesh) A.armGeo[o.name] = o.geometry; }); A.armMat = (key, chop, tint = new THREE.Color('#ff2fae')) => surface(new THREE.MeshStandardMaterial({ map: A.arms_c, normalMap: A.arms_n, roughnessMap: A.arms_m, metalnessMap: A.arms_m, roughness: 1, metalness: 1, envMapIntensity: 1.4 }), { key, chop, tint, rimAmt: .4, lift: .22 }); A.armPlain = A.armMat('arms', { glow: 5 }); A.armJar = A.armMat('jar', { glow: .55 }); }
  const one = n => { const g = new THREE.Group(), m = new THREE.Mesh(A.armGeo[n], n === 'bomb' ? A.armJar : A.armPlain); m.castShadow = true; g.add(m); g.visible = false; return g; };
  const bat = one('bat'), bomb = one('bomb'), gun = one('gun'), flare = one('flare'), baton = one('baton'), chain = new THREE.Group(); flare.add(new THREE.Mesh(new THREE.SphereGeometry(.036, 12, 8).scale(1, 1.5, 1).translate(0, .185, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 4.5, 1.2) })));
  chain.add(new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .14, 10), new THREE.MeshStandardMaterial({ color: '#17181c', roughness: .35, metalness: .8 }))); chain.visible = false;
  return { bat, bomb, gun, flare, chain, baton };
}
"""+s[j:]
assert s.count("const held = weapons();")==1;s=s.replace("const held = weapons();","const held = weapons(A);")
i=s.index("  const can = new THREE.Group(); {");j=s.index("body.add(can); }",i)+len("body.add(can); }")
s=s[:i]+"""  const can = new THREE.Group(); weapons(A); { const paint = new THREE.Color('#ff2fae'); can.add(new THREE.Mesh(A.armGeo.can, A.armMat('can', { glow: 0, ref: .26 }, paint))); can.userData.paint = { color: paint }; can.visible = false;
    const c = document.createElement('canvas'); c.width = 512; c.height = 112; const x = c.getContext('2d'); x.fillStyle = '#17181d'; x.font = '92px "Permanent Marker"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('OOK', 128, 60); x.fillText('OOK', 384, 60); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; can.add(new THREE.Mesh(new THREE.CylinderGeometry(.0612, .0612, .080, 28, 1, true).rotateY(Math.PI / 2).translate(0, -.022, 0), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 }))); body.add(can); }"""+s[j:]
a="nozzle.set(0, .105, .02)";assert s.count(a)==1;s=s.replace(a,"nozzle.set(0, .165, .03)")
a="held, can, nozzle,";assert s.count(a)==1;s=s.replace(a,"held, can, nozzle, thrown: { bomb: [A.armGeo.bomb, A.armJar], flare: [A.armGeo.flare, A.armPlain] },")
open(W+'hero.js','w').write(s)
ed('fight.js',[("q.m.material = fl ? flareM : ballM; q.m.visible = true;","[q.m.geometry, q.m.material] = hero.thrown[fl ? 'flare' : 'bomb']; q.m.scale.setScalar(fl ? 1.35 : 1.5); q.m.visible = true;"),
("q.m.material = flareM; q.m.visible = true;","[q.m.geometry, q.m.material] = hero.thrown.flare; q.m.scale.setScalar(1.7); q.m.visible = true;"),
("if (q.on) { q.t += dt; const k = clamp(q.t / q.T);","if (q.on) { q.t += dt; q.m.rotation.set(q.t * 11, q.t * 3, 0); const k = clamp(q.t / q.T);")])
ed('game.js',[("gang: 'gang.glb', ","gang: 'gang.glb', arms: 'arms.glb', "),("ART.length + 7;","ART.length + 11;"),
("...['c', 'n', 'm'].map(async k => { const t = A['chop_'","...['c', 'n', 'm'].map(async k => { const t = A['arms_' + k] = await T(`tex/arms_${Q.low ? 'lo' : 'hi'}_${k}.webp`, k === 'c', false); t.flipY = false; t.needsUpdate = true; }), ...['c', 'n', 'm'].map(async k => { const t = A['chop_'")])
