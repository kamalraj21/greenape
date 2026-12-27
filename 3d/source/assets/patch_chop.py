W='/home/claude/g3d/web/js/'
def ed(f,L):
    s=open(W+f).read()
    for a,b in L:
        assert s.count(a)==1,(f,s.count(a),a[:70]);s=s.replace(a,b)
    open(W+f,'w').write(s)
ed('core.js',[("rimAmt = .55, key, tint,","rimAmt = .55, key, tint, chop,"),
("      ${tint ? 'diffuse","      ${chop ? `{ float q = texture2D(roughnessMap, vRoughnessMapUv).r, kp = smoothstep(.30, .45, q) * (1. - smoothstep(.58, .75, q)), l = dot(diffuseColor.rgb, vec3(.33)); diffuseColor.rgb = mix(diffuseColor.rgb, uTint * clamp(l / .013, .55, 1.6), kp); gPatch += diffuseColor.rgb * smoothstep(.80, .97, q) * 5.; }` : ''}\n      ${tint && !chop ? 'diffuse")])
ed('hero.js',[("const src = {}; (gang ? A.lite","const src = {}, chop = gang && gang !== 'cop' ? A.chop : null; (gang ? A.lite"),
("if (o.isMesh && !/^ape_/.test(o.name) &&","if (!chop && o.isMesh && !/^ape_/.test(o.name) &&"),
("  // ---- spray can, held in either hand","""  if (chop) { const cm = surface(new THREE.MeshStandardMaterial({ map: A.chop_c, normalMap: A.chop_n, roughnessMap: A.chop_m, metalnessMap: A.chop_m, roughness: 1, metalness: 1, envMapIntensity: 1.5 }), { key: 'chop', chop: true, tint: new THREE.Color(CULT[gang].bike), rimAmt: .5, lift: .15 }); const at = { fork: front, bars: front, wheelF: wF, wheelR: wR, body: tilt }; chop.traverse(o => { if (o.isMesh) at[o.name].add(cast(new THREE.Mesh(o.geometry, cm))); }); }
  // ---- spray can, held in either hand"""),
("  if (gang) { const l = new THREE.Mesh(new THREE.SphereGeometry(.075","  if (gang && !chop) { const l = new THREE.Mesh(new THREE.SphereGeometry(.075")])
ed('game.js',[("gang: 'gang.glb', ","gang: 'gang.glb', chop: Q.low ? 'chop_lo.glb' : 'chop_hi.glb', "),("ART.length + 4;","ART.length + 7;"),
("...['c', 'n', 'm'].map(async k => { const t = A['ape_'","...['c', 'n', 'm'].map(async k => { const t = A['chop_' + k] = await T(`tex/chop_${Q.low ? 'lo' : 'hi'}_${k}.webp`, k === 'c', false); t.flipY = false; t.needsUpdate = true; }), ...['c', 'n', 'm'].map(async k => { const t = A['ape_'")])
