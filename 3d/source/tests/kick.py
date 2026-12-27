import sys;sys.path.insert(0,'/home/claude/g3d/tools');from shot import run
import cv2,numpy as np
q=sys.argv[1]
def look(ds,dx,h,th=1.5,f=50):return f"cam.position.copy(track.at(e.s+({ds}),e.x+({dx}),cam.position.clone(),{h}));cam.up.set(0,1,0);cam.lookAt(track.at(e.s,e.x,cam.position.clone(),{th}));cam.fov={f};cam.updateProjectionMatrix();cam.updateMatrixWorld();"
E="const e=F.gang.find(e=>e.k==='cop');e.on=true;e.rig.g.visible=true;const S=e.rig.S;"
st="S.act=null;S.kick=0;S.item=null;S.talk=0;S.jaw=0;S.open=0;S.pitch=0;"
P="for(let i=0;i<12;i++)e.rig.pose(1/60);"
J=[('q0',"play();run(60);F.next=99;F.copT=99;GA.jobs.wait=99;fight.spawn('cop',9);run(15);G.x=-4.5;run(2);F.gang.find(e=>e.k==='cop').x=2.5;F.gang.find(e=>e.k==='cop').s=track.wrap(G.s+16);fight.view(.001);traffic.forEach(c=>c.s=track.wrap(G.s+300));"+E+st+P+look(2.6,-1.5,1.5)),
('q1',E+st+P+look(0,-3.2,1.3)),('q2',E+st+P+look(-2.8,1.0,1.7)),('q3',E+st+P+look(1.5,-.45,2.05,2.0,38)),
('q4',E+st+"S.item='baton';S.act='bat';S.actSide=-1;S.actK=.34;S.actW=1;"+P+look(2.4,1.8,1.6)),('q5',E+st+"S.item='baton';S.act='bat';S.actSide=-1;S.actK=.55;S.actW=1;S.jaw=1;"+P+look(2.4,1.8,1.6)),
('q6',E+st+"S.act='roar';S.both=true;S.actK=.5;S.actW=1;S.jaw=1;"+P+look(2.8,-1,1.6)),('q7',E+st+"S.both=false;S.act='bat';S.item='baton';S.actSide=1;S.actK=.55;S.actW=1;"+P+look(-2.6,-1.5,1.7))]
run(J,w=600,h=600,q=q)
I=[cv2.imread(f'/tmp/q{i}.jpg') for i in range(8)];cv2.imwrite('/tmp/kk.jpg',np.vstack([np.hstack(I[:4]),np.hstack(I[4:])]))
