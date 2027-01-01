import sys;sys.path.insert(0,'/home/claude/g3d/tools');from shot import run
land=len(sys.argv)>1 and sys.argv[1]=='l';w,h=(740,360) if land else (360,740);n='l' if land else 'p'
K="const clr=()=>{for(const e of F.gang){e.on=false;e.rig.g.visible=false}};const S=(k=1)=>{for(let i=0;i<k;i++)advance(1/60)};const at=(w,d,x=0)=>{G.s=track.wrap(w.s+d);G.x=x;G.y=0;GA.dir.stop();for(let i=0;i<14;i++){clr();S()}};"
FIN="w.hit=w.done=true;w.g.clearRect(0,0,1024,512);w.g.drawImage(w.img,0,0);w.t.needsUpdate=true;"
run([('a'+n,K+"play();GA.dir.stop();GA.beats.t=99;S(150);const w=W.walls[1];at(w,-26,1);return [W.walls.map(w=>Math.round(w.s)),track.L,GA.turf.amount]"),
('b'+n,K+"const w=W.walls[1];"+FIN+"S(28);return 'wave'"),
('c'+n,K+"S(150);at(W.walls[1],-26,1);return 'full'"),
('d'+n,K+"at(W.walls[1],45,1);S(20);return 'edge'"),
('e'+n,K+"at(W.walls[2],-24,1);const e=F.gang[0];fight.spawn&&fight.spawn(F.pool());return 'grey2'"),
('f'+n,K+"const w=W.walls[2];G.s=track.wrap(w.s-4);startSpray(w);GA.dir.stop();S(40);w.cov=w.cells*.5;S(30);return 'leak'"),
('g'+n,K+"const w=W.walls[3];G.mode='ride';G.s=track.wrap(w.s-4);startSpray(w);GA.dir.stop();S(70);return [w.gh.material.uniforms.k.value,w.gh.visible,w.art]"),
('h'+n,K+"G.mode='ride';document.body.dataset.spray=0;G.t=99;fight.clear();"+"for(const w of W.walls){"+FIN+"}S(20);at(W.walls[3],-60,2);S(150);at(W.walls[3],-60,2);for(const j of[GA.jobs])j.job=null;S(20);return GA.turf.party"),
('i'+n,K+"GA.roam();GA.dir.stop();GA.beats.t=99;S(120);const w=W.walls[1];at(w,-24,1);return [GA.mis.turf(),GA.turf.lit]"),
('j'+n,K+"GA.mission(0);GA.dir.stop();GA.beats.t=99;S(40);at(W.walls[1],-24,1);S(30);return GA.turf.lit"),
('k'+n,K+"S(200);at(W.walls[1],-24,1);return [GA.turf.lit,GA.mis.hud()]"),
],w,h,'gfx=low',True)
