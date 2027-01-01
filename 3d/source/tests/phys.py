import sys;sys.path.insert(0,'/home/claude/g3d/tools');src=open('/home/claude/g3d/tools/brain.py').read();P=src.split('P="""')[1].split('"""')[0]
from shot import run
C="""const cop=(x,d,o={})=>{const c=cops.find(c=>!c.on);GA.spawnCop(c,d);Object.assign(c,{x,cd:99,v:G.v,st:'hold'},o);return c};"""
T=[
('through','start',"""start();G.x=-2;const c=cop(1.5,0);let deep=0,thru=0;for(let i=0;i<150;i++){c.s=track.wrap(G.s);c.st='hold';In.x=.55;adv();const o=1.33-Math.abs(c.x-G.x);deep=Math.max(deep,o);if(G.x>c.x)thru=1}In.x=0;return {deep:+deep.toFixed(2),thru,ape:+G.x.toFixed(1),cop:+c.x.toFixed(1),n:GA.phys.n}"""),
('takedown','',"""start();G.x=-3;const c=cop(1.2,0,{dent:2});for(let i=0;i<90&&c.st!=='wreck';i++){c.s=track.wrap(G.s);In.x=1;In.nitro=1;G.nitro=90;adv()}adv(9);In.x=0;In.nitro=0;return {st:c.st,n:GA.phys.n,pop:pop()}"""),
('roof','',"""start();G.x=1.9;const t=traffic[0];let b=0;const a2=()=>{for(const e of F.gang)e.on=false;G.next=null;ST(1/60);GA.view(1/60)};Object.assign(t,{s:track.wrap(G.s+14),x:1.9,dir:1,v:9,hit:false,up:0,y:0});for(let i=0;i<160&&!b;i++){In.jump=track.delta(t.s,G.s)<6.3&&G.y<=0?1:0;a2();b=GA.phys.n.roof||0}for(let i=0;i<(window.RF||5);i++)a2();GA.view(1/60);return {y:+G.y.toFixed(2),hp:G.hp,n:GA.phys.n,pop:pop()}"""),
('barge','',"""start();G.x=-1.5;const e=put('rat',1.9,0);for(let i=0;i<60&&!GA.phys.n.barge;i++){e.s=track.wrap(G.s);In.x=1;adv()}adv(5);In.x=0;return {st:e.st,n:GA.phys.n,pop:pop()}"""),
('rear','',"""start();G.x=0;const c=cop(0,16,{v:6});for(let i=0;i<120&&!GA.phys.n.crash;i++){c.v=6;c.st='hold';adv()}adv(4);return {hp:G.hp,n:GA.phys.n,gap:+track.delta(c.s,G.s).toFixed(2),pop:pop()}"""),
]
w,h=(740,360) if 'land' in sys.argv else (360,740)
run([(n+('_l' if w==740 else '_p'),P+C+b) for n,_,b in T],w,h,'gfx=low',True)
