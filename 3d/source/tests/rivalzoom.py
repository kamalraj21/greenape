import sys;sys.path.insert(0,'/home/claude/g3d/tools');from shot import run
P="play();G.runs=2;GA.dir.on=false;run(60);GA.jobs.wait=99;"
S=lambda k,lv,x=-1.6,d=2.6:"F.gang.forEach(e=>{e.on=false;e.rig.g.visible=false});GA.traffic.forEach((c,i)=>c.s=GA.track.wrap(G.s+300+i*40));G.s=GA.track.L*.36;G.x=.8;const e=fight.spawn('%s',%s);e.cd=99;e.tough=false;e.lks=9;e.x=G.x+(%s);e.side=Math.sign(%s);e.shots=2;e.v=G.v;fight.rival.look(e,%d);G.inv=0;G.hp=5;run(1);for(let i=0;i<30;i++){e.s=GA.track.wrap(G.s+%s);e.x=G.x+(%s);e.st='ride';run(1)}F.ch=%d;run(6);return [e.rig.bones.length,F.ch]"%(k,d,x,x,lv,d,x,lv)

C="const T=e.rig.bones[2].getWorldPosition(new cam.position.constructor());const h=track.heading(e.s);const V=(a,r,y)=>{cam.position.set(T.x+Math.sin(h+a)*r,T.y+y,T.z+Math.cos(h+a)*r);cam.fov=36;cam.updateProjectionMatrix();cam.lookAt(T.x,T.y-.15,T.z);cam.updateMatrixWorld()};V(%s,2.1,.25);document.getElementById('hud').style.display='none';return 1"
J=[]
for i,k in enumerate(['rat','hyena','boar']):
    for j,a in enumerate(['.5','2.7']):J.append((f'rz{i}{j}',(P if i==j==0 else '')+S(k,3).replace("return [e.rig.bones.length,F.ch]",C%a)))
run(J,w=480,h=480,q='gfx=low')
