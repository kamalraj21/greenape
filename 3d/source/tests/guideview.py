import sys;sys.path.insert(0,'/home/claude/g3d/tools');from shot import run
K="const S=(k=1)=>{for(let i=0;i<k;i++)advance(1/60)};const clr=()=>{for(const e of F.gang){e.on=false;e.rig.g.visible=false}};const to=(w,d,x)=>{GA.dir.stop();G.s=track.wrap(w.s-d-.3);G.x=x;G.y=0;S(1);GA.dir.stop();for(let i=0;i<24;i++){G.s=track.wrap(w.s-d);G.x=x;S()}};"
for n,w,h in (('p',390,800),('l',740,360)):
    run([('g0'+n,K+"localStorage.clear();GA.mission(0);G.tips=0;S(170);clr();const w=W.walls.filter(w=>!w.done)[0];to(w,46,0);return [G.guide,G.truce,G.nd,w.side,document.getElementById('tip').textContent]"),
    ('g1'+n,K+"clr();const w=G.next;to(w,20,1.5*w.side);return [G.nd,document.getElementById('tip').textContent]"),
    ('g2'+n,K+"clr();const c=GA.fight.crates.find(c=>c.k==='gun');G.guide=false;GA.play();G.tips=9;GA.beats.t=99;S(200);clr();const s=W.ramps[0]?0:0;GA.fight.setCrate(c,track.wrap(G.s+9),G.x-1.6);S(1);return c.on"),
    ('g3'+n,K+"GA.fight.arm('gun');S(20);return document.getElementById('tip').textContent"),
    ('g4'+n,K+"GA.fight.F.item=null;S(200);GA.jobs.begin('van');for(let i=0;i<240;i++){clr();S()}return [document.getElementById('tip').textContent,track.delta(GA.jobs.van.s,G.s)]")],w,h,'gfx=low',True)
