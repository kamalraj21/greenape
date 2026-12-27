p='/home/claude/g3d/web/js/hero.js';s=open(p).read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:70]);s=s.replace(a,b)
r("can.userData.paint = cm; can.visible = false;","""can.userData.paint = cm; can.visible = false;
    if (neo) { can.scale.setScalar(1.75); const c = document.createElement('canvas'); c.width = 512; c.height = 160; const x = c.getContext('2d'); x.fillStyle = '#14161c'; x.fillRect(0, 0, 512, 160); x.fillStyle = '#ff2fae'; x.fillRect(0, 0, 512, 10); x.fillRect(0, 150, 512, 10); x.fillStyle = '#f4f1e6'; x.font = '92px "Permanent Marker"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('OOK', 128, 84); x.fillText('OOK', 384, 84); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; can.add(new THREE.Mesh(new THREE.CylinderGeometry(.0349, .0349, .062, 28, 1, true).translate(0, .022, 0), new THREE.MeshStandardMaterial({ map: t, roughness: .4, metalness: .2 }))); }""")
r("tgt.y += .04;","tgt.y += .04; if (neo && S.fp && S.fpHand) tgt.copy(S.fpHand);")
r("can.quaternion.copy(hq).multiply(tq.setFromAxisAngle(v(0, 0, 1), A_.s > 0 ? Math.PI / 2 : -Math.PI / 2));","can.quaternion.copy(hq).multiply(tq.setFromAxisAngle(v(0, 0, 1), A_.s > 0 ? Math.PI / 2 : -Math.PI / 2)); if (neo) can.position.add(a.set(0, .085, .012).applyQuaternion(can.quaternion));")
r("tw.setFromAxisAngle(ZAX, -A_.s * S.fist)","tw.setFromAxisAngle(ZAX, -A_.s * (A_.s === S.aimSide ? lerp(S.fist, S.grip, S.aim) : S.fist))")
r("fist: .95,","fist: .95, grip: .72, fpHand: null,")
open(p,'w').write(s)
p='/home/claude/g3d/web/js/game.js';s=open(p).read()
r("normalize(); }\n    let roarOn = false;","""normalize();
      // first person: hold the can where the camera can see it, on any screen shape
      { const f = T1.copy(camL).sub(camP).normalize(), rt = T2.crossVectors(f, UP).normalize(), up = T3.crossVectors(rt, f), h = (fpH ??= new V()).copy(camP).addScaledVector(f, .74).addScaledVector(rt, (port ? .11 : .27) + (G.aim.x - .5) * (port ? .10 : .22)).addScaledVector(up, (port ? -.30 : -.235) + (G.aim.y - .5) * .10); S.fpHand = h.applyMatrix4(M.copy(hero.tilt.matrixWorld).invert()); } } else S.fpHand = null;
    let roarOn = false;""")
open(p,'w').write(s)
