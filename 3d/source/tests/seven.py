import sys;sys.path.insert(0,'/home/claude/g3d/tools');from shot import run
import cv2,numpy as np
q=sys.argv[1]
cl="F.gang.forEach(e=>{e.on=false;e.rig.g.visible=false});F.next=99;F.copT=99;GA.jobs.wait=99;G.hp=5;"
def look(s,x,h,ts,tx,th):return f"cam.position.copy(track.at({s},{x},cam.position.clone(),{h}));cam.up.set(0,1,0);cam.lookAt(track.at({ts},{tx},cam.position.clone(),{th}));cam.fov=45;cam.updateProjectionMatrix();cam.updateMatrixWorld();"
hr=lambda ds,dx,h,th=.8:look(f'G.s+({ds})',f'G.x+({dx})',h,'G.s','G.x',th)
J=[('v0',"play();run(60);"+cl+"traffic.forEach(c=>c.s=track.wrap(G.s+300));run(60);"+hr(-2.2,1.6,1.3)+"return 1"),('v1',hr(2.6,-1.4,1.0)),
('v2',"const e=fight.spawn('cop',6);run(20);e.s=track.wrap(G.s+4);fight.view(0.016);"+look('e.s+2.6','e.x+1.5',1.4,'e.s','e.x',1)+"return e.k"),
('v3',"const e=F.gang.find(e=>e.k==='cop');"+look('e.s-2.6','e.x+1.7',1.5,'e.s','e.x',1)),
('v4',"spawnCop(cops[0]);run(40);const c=cops.find(c=>c.on);return c?[c.s-G.s,c.x]:0"),
('v5',"const c=cops.find(c=>c.on);"+look('c.s+5','c.x-3',1.8,'c.s','c.x',.8)),
('v6',"Object.assign(GA.jobs.van,{on:true,s:track.wrap(G.s+12),x:-1,v:20,hp:4,tt:0,open:.6,spin:0,sv:0,y:0,vy:0,roll:0,st:'run'});cops.forEach(c=>c.on=false);run(30);const v=GA.jobs.van;"+look('v.s-6','v.x+2.5',2.2,'v.s','v.x',1.2)),
('v7',"const v=GA.jobs.van;"+look('v.s+6.5','v.x+3.5',2,'v.s','v.x',1.2)),
('v8',"GA.jobs.van.on=false;GA.jobs.van.g.visible=false;const r=W.ramps[1];G.s=r.s-14;G.x=r.x;run(3);"+look('r.s-8','r.x+2.5',2.2,'r.s','r.x',.6)),
]
for i,k in enumerate(['bat','bomb','cart','block']): J.append((f'v{9+i}',f"const o=fight.crates.filter(o=>o.k==='{k}')[1];G.s=track.wrap(o.s-12);G.x=0;run(3);const sg=Math.sign(o.x||1);"+look('o.s-3.6','o.x-sg*1.2',1.6,'o.s','o.x',.6)+"return o.x"))
for i,k in enumerate(['maskpole','altar','totem','sign','bin']): J.append((f'v{13+i}',f"const o=W.props['{k}'][3];const M=new o.m.constructor(),p=cam.position.clone().setFromMatrixPosition(o.m),z=cam.position.clone().setFromMatrixColumn(o.m,2).normalize();let b=1e9,bs=0;for(let s=0;s<track.L;s+=1){{const d=track.at(s,0,cam.position.clone()).distanceTo(p);if(d<b){{b=d;bs=s}}}}G.s=track.wrap(bs-8);G.x=0;run(3);cam.position.copy(p).addScaledVector(z,{9 if k=='sign' else 4.5});cam.position.y+={-1 if k=='sign' else .9};p.y+={.0 if k=='sign' else 1.2};cam.up.set(0,1,0);cam.lookAt(p);cam.fov=45;cam.updateProjectionMatrix();cam.updateMatrixWorld();return W.props['{k}'].length"))
run(J,w=640,h=480,q=q,mobile=False)
I=[cv2.imread(f'/tmp/v{i}.jpg') for i in range(18)];
for a in(0,1):cv2.imwrite(f'/tmp/seven{a}.jpg',np.vstack([np.hstack(I[a*9+r*3:a*9+r*3+3]) for r in range(3)]))
