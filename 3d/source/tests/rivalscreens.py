import sys;sys.path.insert(0,'/home/claude/g3d/tools');import shot;from shot import run;shot.INIT="localStorage.setItem('ga3d_rival',JSON.stringify({k:'boar',n:'Hamhock',lv:1,w:1,last:'kick'}))"
P="localStorage.setItem('ga3d_rival',JSON.stringify({k:'boar',n:'Hamhock',lv:1,w:1,last:'kick'}));fight.rival.info()||0;"
J=[('',"localStorage.setItem('ga3d_rival',JSON.stringify({k:'boar',n:'Hamhock',lv:1,w:1,last:'kick'}));return 1")]
A="play();G.runs=2;GA.dir.on=false;run(60);GA.jobs.wait=99;GA.beats.t=99;F.gang.forEach(e=>{e.on=false;e.rig.g.visible=false});G.s=GA.track.L*.36;F.kos=4;fight.rival.due=0;G.nd=90;run(2);let i=0;while(!F.rv&&i++<600){GA.beats.t=99;run(1)};run(80);fight.charge(3);run(8);return [!!F.rv,F.rv?.hp,document.getElementById('jt').textContent,F.ch]"
B="const e=F.rv;if(!e)return 'none';if(F.lock)fight.lock.end();G.inv=0;e.hp=1;e.x=G.x+1.6;e.s=G.s;e.st='ride';e.lks=9;F.ch=0;fight.boot1?.(e,1);e.st='shove';e.tt=.69;e.hp=0;e.vx=3;run(6);return [e.st,e.hp,document.getElementById('pop').textContent]"
C="G.inv=0;G.hp=1;F.raging=0;const e=F.rv;if(e){e.s=G.s;e.x=G.x+1.5;e.st='ride'}GA.hurt('Blasted!');const m=G.mode;for(let i=0;i<30;i++)run(1);await new Promise(r=>setTimeout(r,1700));return [m,document.getElementById('os').textContent]"
def go():
    import playwright
run([('rs0',"const R=fight.rival;"+A),('rs1',B),('rs2',C)],w=360,h=740,q='gfx=low',mobile=True)
