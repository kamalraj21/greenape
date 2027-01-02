# First-time players who love fighting and only react to what the screen says (after 0.6 s). How many walls do they paint, and do they get the shotgun?
import sys;sys.path.insert(0,'/home/claude/g3d/tools');from shot import run
J="""const out=[];for(const M of ['mission 1','free roam','night run']){const R=[];for(let k=0;k<4;k++){localStorage.clear();store_clear();M==='mission 1'?GA.mission(0):M==='free roam'?GA.roam():GA.play();G.runs=0;G.tips=0;G.st=null;let t=0,first=0,see=0,gun=0,guns=0,kos=0,lastK=0,walls=0,was=0,q=0;
while(t<137&&G.mode!=='over'){t+=1/60;In.hit=In.jump=In.brake=In.kick=In.x=0;In.down=false;
 if(G.mode==='spray'){In.down=true;q+=.025;G.aim.set(.5+.46*Math.sin(q),.5+.42*Math.sin(q*5.3))}
 else{const te=F.tell,near=F.foes().filter(e=>Math.abs(track.delta(e.s,G.s))<5&&Math.abs(e.x-G.x)<4.5);let tx=1.45;
 if(te&&te.w>.8&&Math.random()<.2)In.hit=!G.hl?1:0;else if(near[0]&&Math.floor(t*3)!==Math.floor((t-1/60)*3))In.hit=1;if(near[0])tx=Math.max(-3,Math.min(3,near[0].x+(G.x>near[0].x?2:-2)));
 const tip=document.getElementById('tip'),ptx=document.getElementById('pop').textContent,pop=(ptx!==window._pt?(window._pt=ptx,window._pa=t):0,t-window._pa<1.1&&t>=window._pa),say=+tip.style.opacity&&!pop?tip.textContent:'';const m=/(?:pink zone on the|pull in on the) (right|left)/.exec(say)||(document.getElementById('pgo')?.dataset.on==='1'?[0,document.getElementById('pgo').dataset.side==='r'?'right':'left']:null);
 if(m&&G.nd<60){see+=1/60;if(see>.6)tx=m[1]==='right'?6.4:-6.4}else if(!(G.nd<8&&G.nd>-3&&Math.abs(G.x)>3.4))see=0;if(G.nd<8&&G.nd>-6&&Math.abs(G.x)>3.4)tx=Math.sign(G.x)*6.4;if(/Tap SPRAY/.test(say))In.hit=G.hl?0:1;
 In.x=Math.max(-1,Math.min(1,(tx-G.x)*.8))}
 const n=W.walls.filter(w=>w.done).length,wd=G.wall?.done&&G.mode==='spray';GA.step(1/60);if(Math.floor(t*10)!==Math.floor((t-1/60)*10))GA.view(.1,true);if(G.wall?.done&&G.mode==='spray'&&!was){walls++;was=1;if(!first)first=Math.round(t)}if(G.mode!=='spray')was=0;if(F.item==='gun'&&!gun){guns++}gun=F.item==='gun';if(F.kos>lastK)kos+=F.kos-lastK;lastK=F.kos}
 R.push(`${walls} walls (first at ${first||'-'}s), ${kos} KO, shotgun ${guns}, ${G.mode==='over'?(G.hp>0?'won':'lost'):'still playing'} ${Math.round(t)}s`)}out.push(M+': '+R.join(' | '))}return out""".replace("store_clear();","")
for x in [1]:run([('',J)],740,360,'gfx=low',True)
