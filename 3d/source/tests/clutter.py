# rides with a simple timing bot and samples what is on the road ahead; saves phone pictures at even intervals
import sys,json;sys.path.insert(0,'/home/claude/g3d/tools');import shot
import re
src=open('/home/claude/g3d/tools/fun.py').read();J=src.split('J="""')[1].split('return o.join')[0]
tag=sys.argv[1]
if len(sys.argv)>2:
    s=open('/home/claude/g3d/tools/shot.py').read().replace('8790',sys.argv[2]);ns={};exec(s,ns);run=ns['run']
else:run=shot.run
S="""window.SM=window.SM||[];if(Math.floor(t)!==Math.floor(t-1/60)&&G.mode==='ride'){const A=(s)=>{const d=track.delta(s,G.s);return d>0&&d<55};const c={ramp:W.ramps.filter(o=>A(o.s)&&o.g.visible!==false).length,wall:W.walls.filter(o=>A(o.s)).length,quick:W.quick.filter(o=>A(o.s)).length,crate:GA.fight.crates.filter(o=>o.on&&A(o.s)).length,traffic:traffic.filter(o=>A(o.s)).length,foe:F.foes().filter(e=>Math.abs(track.delta(e.s,G.s))<30).length,parked:W.parked.filter(o=>A(o.s)).length};SM.push(c)}"""
J=J.replace(" step(1/60);"," step(1/60);"+S,1).replace('MODES',"['ok']").replace('N;n++','1;n++').replace('IMM','1').replace('SECS=300','SECS=90')
J+="const m={};for(const k in SM[0]){const a=SM.map(x=>x[k]);m[k]=+(a.reduce((p,q)=>p+q,0)/a.length).toFixed(1)}const tot=SM.map(x=>x.ramp+x.wall+x.quick+x.crate+x.traffic+x.foe).sort((a,b)=>a-b);return JSON.stringify({n:SM.length,avg:m,interactive_avg:+(tot.reduce((p,q)=>p+q,0)/tot.length).toFixed(1),p90:tot[Math.floor(tot.length*.9)],max:tot.at(-1),bot:o[0]})"
P=[('',"play();G.runs=9;run(60);return 0")]
for i in range(6):P.append((f'{tag}{i}',f"const T={i};if(T){{G.hp=5;G.inv=9;let k=Math.round(5.5*60);while(k--){{In.x=Math.max(-1,Math.min(1,(1.2-G.x)*.8));if(G.mode!=='ride')play();advance(1/60)}}}}else run(120);return [Math.round(G.s),G.mode]"))
run([('',J)]+P,w=390,h=780,q='gfx=low',mobile=True)
import cv2,numpy as np
cv2.imwrite(f'/tmp/{tag}.jpg',np.hstack([cv2.imread(f'/tmp/{tag}{i}.jpg') for i in range(6)]))
