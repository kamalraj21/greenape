# film strips: each row is one move, frames 1/30 s apart, from a side camera that rides along
import sys;sys.path.insert(0,'/home/claude/g3d/tools');from shot import run
import cv2,numpy as np
out,moves=sys.argv[1],sys.argv[2].split(',');N=int(sys.argv[3]) if len(sys.argv)>3 else 10;ST=int(sys.argv[4]) if len(sys.argv)>4 else 2;CAMS=sys.argv[5] if len(sys.argv)>5 else 'front'
cl="F.gang.forEach(e=>{e.on=false;e.rig.g.visible=false});GA.jobs.wait=99;GA.jobs.job=null;F.next=99;F.copT=99;G.inv=0;G.hp=5;G.maxHp=5;GA.beats.t=99;traffic.forEach(c=>{c.s=track.wrap(G.s+500);c.v=0;c.hit=false;c.y=0;c.x=-4});F.raging=0;F.frenzy=0;F.streak=0;GA.dir.on=false;GA.dir.stop();G.heat=0;cops.forEach(c=>{c.on=false;c.g.visible=false});"
F0="play();G.runs=9;run(150);"+cl+"G.s=track.L*.36;G.x=0;G.y=0;run(40);G.s=track.L*.36;"
E=lambda k,hp=9:f"const e=fight.spawn('{k}',.6);e.x=G.x+2.0;e.side=1;e.cd=99;e.hp={hp};e.open=5;e.hits=0;run(14);"
M={'punch':E('rat')+"F.n=0;keys.e=1;run(1);keys.e=0;",'hook':E('boar')+"F.comboT=3;F.n=1;keys.e=1;run(1);keys.e=0;",'slam':E('hyena')+"F.comboT=3;F.n=2;keys.e=1;run(1);keys.e=0;",
'ko':E('rat',1)+"F.comboT=3;F.n=2;keys.e=1;run(1);keys.e=0;",'kick':E('boar')+"keys.k=1;run(1);keys.k=0;",'bat':"fight.arm('bat');"+E('hyena')+"keys.e=1;run(1);keys.e=0;",
'hurt':E('rat')+"GA.hurt('Whipped!',1);",'lash':"fight.arm('chain');"+E('hyena')+"keys.e=1;run(1);keys.e=0;",'ratlash':"const e=fight.spawn('rat',1.3);e.x=G.x+2.3;e.side=1;e.cd=0;e.hp=9;run(10);for(let i=0;i<200&&e.st!=='hit';i++)run(1);",'splash':"for(let i=0;i<900;i++){run(1);if(G.inW&&G.splT>.43)break}",'nitro':"keys.n=1;",'traffic':"const t=traffic[0];t.s=track.wrap(G.s+5.5);t.x=2.2;t.v=8;t.hit=false;t.dir=1;run(1);fight.fling(t);",
'wreck':"const q=cops[0];GA.spawnCop(q);q.s=track.wrap(G.s+3);q.x=G.x+2.6;GA.wreck(q);",'lock':E('boar')+"G.v=20;fight.lock.start(e);run(24);for(let i=0;i<400&&F.lock&&F.lock.ph!=='pull';i++)run(1);",'lockwin':E('rat')+"G.v=20;fight.lock.start(e);run(20);keys.l=1;run(13);keys.l=0;keys.r=1;",'lockend':E('hyena')+"G.v=20;fight.lock.start(e);run(20);F.lock.b=.93;keys.l=1;run(13);keys.l=0;keys.r=1;",
'airslam':E('hyena')+"e.s=track.wrap(G.s+4);keys.j=1;run(16);keys.j=0;keys.e=1;run(1);keys.e=0;",'wheelie':E('boar')+"keys.n=1;run(22);keys.e=1;run(1);keys.e=0;keys.n=0;",'whip':E('rat')+"const e2=fight.spawn('boar',.4);if(e2){e2.x=G.x-2.2;e2.side=-1;e2.cd=99;e2.hp=9}keys.d=1;run(8);keys.k=1;run(1);keys.k=0;keys.d=0;",'copram':"const q=cops[0];GA.spawnCop(q);q.s=track.wrap(G.s-1);q.x=G.x+3.6;q.st='aim';q.tt=.5;"}
J=[]
CAM="""const V=cam.position.constructor;const p=track.at(G.s,G.x,new V()),q=track.at(G.s+2,G.x,new V()).sub(track.at(G.s,G.x,new V())).normalize(),r=new V(-q.z,0,q.x);const c='%s';
const o={front:[4.6,1.0,1.9],side:[.6,6.5,1.7],back:[-5.2,.5,2.3],wide:[-6.0,-1.0,2.6]}[c];cam.position.copy(p).addScaledVector(q,o[0]).addScaledVector(r,o[1]);cam.position.y=o[2];cam.lookAt(p.x+r.x*1.0,1.15,p.z+r.z*1.0);cam.fov=46;cam.updateProjectionMatrix();cam.updateMatrixWorld();document.querySelectorAll('#hud,#tell,#say,.hud').forEach(n=>n.style.opacity=0);return [F.atk.toFixed(2),(F.kick||0).toFixed(2)]"""%CAMS
for m in moves:
    J.append(('',F0+M[m]+"return 0"))
    for i in range(N):J.append((f'f_{m}_{i}',(f"run({ST});" if i else '')+CAM))
run(J,w=300,h=300,q='gfx=low')
cv2.imwrite(out,np.vstack([np.hstack([cv2.imread(f'/tmp/f_{m}_{i}.jpg') for i in range(N)]) for m in moves]))
