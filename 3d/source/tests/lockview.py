import sys;sys.path.insert(0,'/home/claude/g3d/tools');from shot import run
P="play();G.runs=2;GA.dir.on=false;run(200);GA.jobs.wait=99;F.gang.forEach(e=>{e.on=false;e.rig.g.visible=false});G.s=GA.track.L*.36;run(30);F.kos=4;G.x=-.5;const e=fight.spawn('boar',.5);e.tough=true;e.x=G.x+1.6;e.side=1;G.inv=0;G.mode='ride';fight.lock.start(e);run(50);"
A="for(let i=0;i<400&&F.lock&&!(F.lock.ph==='%s'&&F.lock.e.w>.5);i++)run(1);run(1);return [F.lock?.ph,F.lock?.b,document.getElementById('tip').textContent,document.getElementById('jt').textContent]"
W="if(!F.lock)return 0;keys.l=1;run(14);keys.l=0;keys.r=1;run(13);keys.r=0;return [F.lock?.b]"
for n,w,h in(('p',360,740),('l',740,360)):
    run([('lv_%s0'%n,P+A%'pull'),('lv_%s1'%n,W),('lv_%s2'%n,A%'punch'),('lv_%s3'%n,"GA.pause(true);await new Promise(r=>setTimeout(r,300));const q=document.getElementById('pause');return [q.scrollHeight,q.clientHeight]")],w=w,h=h,q='gfx=low',mobile=True)
