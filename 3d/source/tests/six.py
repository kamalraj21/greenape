import sys;sys.path.insert(0,'/home/claude/g3d/tools');from shot import run
import cv2,numpy as np
q=sys.argv[1];J=[('',"play();run(60);F.next=99;F.copT=99;GA.jobs.wait=99;traffic.forEach(c=>c.s=track.wrap(G.s+300));G.x=-4.5;run(2);return 1")]
for n,(k,b) in enumerate([('rat',0),('boar',0),('hyena',0),('rat',1),('boar',1),('hyena',1)]):
    E=f"F.gang.forEach(e=>{{e.on=false;e.rig.g.visible=false}});const e=F.gang.find(e=>e.k==='{k}'&&!!e.b==={'true' if b else 'false'});Object.assign(e,{{on:true,s:track.wrap(G.s+16),x:1.5,y:0,roll:0,yaw:0,flash:0,rag:null,st:'ride',v:20}});const S=e.rig.S;Object.assign(S,{{act:null,item:null,actW:1,jaw:0,open:0,look:0,yaw:0,both:false}});"
    P="fight.view(.001);for(let i=0;i<12;i++)e.rig.pose(1/60);"
    def look(ds,dx,h,th=1.45,f=52):return f"cam.position.copy(track.at(e.s+({ds}),e.x+({dx}),cam.position.clone(),{h}));cam.up.set(0,1,0);cam.lookAt(track.at(e.s,e.x,cam.position.clone(),{th}));cam.fov={f};cam.updateProjectionMatrix();cam.updateMatrixWorld();"
    act={'rat':"S.item='chain';S.act='whirl';S.actSide=-1;S.actK=0;S.jaw=1;",'boar':"S.item='gun';S.act='aim';S.actSide=-1;S.actDir.set(-.5,0,.8).normalize();S.actK=0;S.jaw=.8;",'hyena':"S.item='flare';S.act='raise';S.actSide=-1;S.actK=0;S.jaw=1;"}[k]
    J+=[(f'x{n}0',E+P+look(2.7,-1.3,1.7)),(f'x{n}1',E+act+P+look(2.5,1.6,1.7)),(f'x{n}2',E+P+look(-2.8,1.0,1.9))]
run(J,w=520,h=520,q=q)
I=[np.hstack([cv2.imread(f'/tmp/x{n}{i}.jpg') for i in range(3)]) for n in range(6)]
cv2.imwrite('/tmp/six0.jpg',np.vstack(I[:3]));cv2.imwrite('/tmp/six1.jpg',np.vstack(I[3:]))
