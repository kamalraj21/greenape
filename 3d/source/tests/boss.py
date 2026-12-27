import sys;sys.path.insert(0,'/home/claude/g3d/tools');from shot import run
import cv2,numpy as np
J=[('',"play();run(60);return 1")]
for i,k in enumerate(['rat','boar','hyena']):
    J.append((f'b{i}',f"play();G.inv=9999;G.hp=5;run(120);F.gang.forEach(e=>{{e.on=false;e.rig.g.visible=false}});F.next=99;F.copT=99;traffic.forEach(c=>c.s=track.wrap(G.s+300));const j=GA.jobs;const n=(['rat','boar','hyena'].indexOf('{k}')-G.runs%3+6)%3;j.wait=99;const e=fight.spawn('{k}',-10,true);e.boss=true;e.hp=9;e.rig.g.scale.multiplyScalar(1.2);let t=0;for(let q=0;q<400;q++){{advance(1/60);const d=track.delta(e.s,G.s);if(q>150&&d>1.2&&d<6)break;}}return [e.b,e.k,e.st,track.delta(e.s,G.s).toFixed(1),F.gang.filter(e=>e.on).length]"))
J.append(('',"let o=[];for(let i=0;i<40;i++){F.gang.forEach(e=>{e.on=false});const e=fight.spawn();o.push(e&&e.b?1:0);e&&(e.on=false)}return 'random spawns that were bosses: '+o.reduce((a,b)=>a+b)"))
run(J,w=430,h=860,q='gfx=low',mobile=True);cv2.imwrite('/tmp/boss.jpg',np.hstack([cv2.imread(f'/tmp/b{i}.jpg') for i in range(3)]))
