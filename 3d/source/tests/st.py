import sys;sys.path.insert(0,'/home/claude/g3d/tools');from shot import run
import cv2,numpy as np
C="traffic.forEach((c,i)=>{c.s=(G.s+90+i*30)%track.L});F.gang.forEach(e=>{e.on=false;e.rig.g.visible=false});F.next=99;F.copT=99;GA.jobs.wait=99;GA.jobs.job=null;G.inv=0;GA.dir.stop();GA.dir.cool=0;F.rage=40;G.hp=5;"
J=[('a0',"run(60);return 1"),('a1',"localStorage.setItem('x',1);G.runs=9;play();G.runs=9;GA.dir.on=false;run(150);"+C+"run(20);return 1"),
('a2',C+"const e=fight.spawn('rat',.5);e.x=G.x+2.2;e.side=1;e.cd=99;const t=traffic[0];t.dir=1;t.v=12;t.x=4.4;t.s=(G.s+9)%track.L;run(8);return F.hot"),
('a3',C+"GA.dir.on=true;const e=fight.spawn('rat',.5);e.x=G.x+2.2;e.hp=1;e.cd=99;run(3);keys.e=1;run(1);keys.e=0;run(30);return 1"),
('a4',C+"GA.dir.on=false;run(60);"+C+"G.bag=900;G.heat=2;const e=fight.spawn('cop',.9);e.x=G.x+2.3;e.side=1;run(50);return 1"),
('a5',C+"G.nitro=80;keys.n=1;run(70);keys.n=0;return G.v"),
('a6',C+"startSpray(W.walls.find(w=>!w.done));run(80);return 1"),
('a7',"G.mode='ride';document.body.dataset.spray=0;GA.pause(true);return 1"),
('a8',"GA.pause(false);G.bag=2400;GA.end(true);run(30);await new Promise(r=>setTimeout(r,1500));return 1")]
w,h=int(sys.argv[1]),int(sys.argv[2]);m=len(sys.argv)<4;run(J,w=w,h=h,q='gfx=low',mobile=m)
I=[cv2.imread(f'/tmp/a{i}.jpg') for i in range(9)]
cv2.imwrite(sys.argv[3] if not m else '/tmp/s%d.jpg'%w,np.hstack(I) if h>w else np.vstack([np.hstack(I[i:i+3]) for i in(0,3,6)]))
