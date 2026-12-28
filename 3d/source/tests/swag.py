import sys;sys.path.insert(0,'/home/claude/g3d/tools');from shot import run
import cv2,numpy as np
cl="F.gang.forEach(e=>{e.on=false;e.rig.g.visible=false});GA.jobs.wait=99;F.next=99;F.copT=99;G.inv=99;G.hp=5;GA.beats.t=99;traffic.forEach(c=>{c.s=track.wrap(G.s+400);c.v=0});F.raging=0;GA.dir.on=false;"
st="const clear=()=>{G.s=track.L*.36;G.x=0;G.y=0};"
J=[('q0',"play();run(200);"+cl+st+"clear();run(200);return [hero.S.act,hero.S.actW,GA.swag.calm]"),
('q1',cl+"keys.n=1;run(26);keys.n=0;return [G.wh,GA.swag.pop]"),
('q2',cl+"run(120);const e=fight.spawn('rat',.5);e.x=G.x+2.2;e.hp=1;e.cd=99;run(3);keys.e=1;run(1);keys.e=0;for(let i=0;i<60&&e.st!=='ko';i++)advance(1/60);run(1);return [e.st,GA.pipe.grade.uniforms.uImp.value]"),
('q3',"run(9);return [G.wh]"),('q4',"run(20);return [hero.S.act,hero.S.actW,F.item]"),
('q5',cl+"run(60);GA.swag.ko({s:G.s+3,x:G.x+2},'',false);run(26);return [hero.S.act,hero.S.actK]"),
('q6',cl+"run(80);F.frenzy=6;GA.swag.frenzy();run(36);return [hero.S.act,hero.S.actK]"),
('q7',cl+"['Counter','Stunt','Quick tag','Kick','Crate','Smash','Parked'].forEach(w=>GA.swag.add(150,w));run(8);return [GA.swag.v,GA.swag.r,document.getElementById('cb').innerText]")]
w,h=(430,860) if sys.argv[1]=='p' else (844,390)
run(J,w=w,h=h,q='gfx=low',mobile=True);I=[cv2.imread(f'/tmp/q{i}.jpg') for i in range(8)]
cv2.imwrite('/tmp/swag.jpg',np.vstack([np.hstack(I[:4]),np.hstack(I[4:])]) if h>w else np.vstack([np.hstack(I[i:i+2]) for i in(0,2,4,6)]))
