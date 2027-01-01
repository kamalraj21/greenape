import sys;sys.path.insert(0,'/home/claude/g3d/tools');from shot import run
land=len(sys.argv)>1 and sys.argv[1]=='l';w,h=(740,360) if land else (int(sys.argv[1]),int(sys.argv[2])) if len(sys.argv)>2 else (360,740);n='l' if land else 'p'
K="const clr=()=>{for(const e of F.gang){e.on=false;e.rig.g.visible=false}};const S=(k=1)=>{for(let i=0;i<k;i++)advance(1/60)};const Wt=t=>new Promise(r=>setTimeout(r,t));"
run([('v0'+n,"return 1"),('v1'+n,K+"GA.mis.save.st=[2,3,1,1,1,1,1,1,1];GA.missions(true);document.getElementById('mlist').scrollTop=0;return 1"),
('v2'+n,K+"GA.mission(2);GA.dir.stop();S(70);const C=GA.mis.cur;C.wait=.01;F.van.on=false;F.van.g.visible=false;GA.jobs.job=null;S(2);GA.dir.stop();clr();S(6);return GA.mis.hud()"),
('v3'+n,K+"GA.mission(4);S(70);GA.dir.stop();const C=GA.mis.cur;C.n=1;C.wait=.01;S(2);for(let i=0;i<400;i++){S();const e=GA.jobs.job&&GA.jobs.job.e;if(e&&Math.abs(track.delta(e.s,G.s))<3)break}GA.dir.stop();S(3);return GA.mis.hud()"),
('v4'+n,K+"G.hp=1;G.inv=0;GA.hurt('Crunch!');await Wt(1500);S(2);return document.getElementById('over').innerText"),
('v5'+n,K+"GA.roam();S(60);GA.dir.stop();GA.mis.bags;for(let i=0;i<2500;i++){clr();G.x=0;S();const p=GA.mis.place();if(p&&p[0]==='Mission'&&p[1]<22)break}GA.dir.stop();S(4);return GA.mis.place()"),
('v6'+n,K+"const w=W.walls.find(w=>!w.done)||W.walls[1];GA.mis.mural(w,'hyena');w.done=false;G.s=track.wrap(w.s-11.5);G.x=w.side*.5;GA.dir.stop();for(let i=0;i<9;i++){clr();S()}return 1")],w,h,'gfx=low',True)
