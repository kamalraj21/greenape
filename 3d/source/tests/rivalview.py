import sys;sys.path.insert(0,'/home/claude/g3d/tools');from shot import run
P="play();G.runs=2;GA.dir.on=false;run(60);GA.jobs.wait=99;"
S=lambda k,lv,x=-1.6,d=2.6:"F.gang.forEach(e=>{e.on=false;e.rig.g.visible=false});GA.traffic.forEach((c,i)=>c.s=GA.track.wrap(G.s+300+i*40));G.s=GA.track.L*.36;G.x=.8;const e=fight.spawn('%s',%s);e.cd=99;e.tough=false;e.lks=9;e.x=G.x+(%s);e.side=Math.sign(%s);e.shots=2;e.v=G.v;fight.rival.look(e,%d);G.inv=0;G.hp=5;run(1);for(let i=0;i<30;i++){e.s=GA.track.wrap(G.s+%s);e.x=G.x+(%s);e.st='ride';run(1)}F.ch=%d;run(6);return [e.rig.bones.length,F.ch]"%(k,d,x,x,lv,d,x,lv)
run([('rv0',P+S('rat',3)),('rv1',S('hyena',3)),('rv2',S('boar',3))],w=600,h=700,q='gfx=low')
