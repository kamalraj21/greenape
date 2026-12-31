import sys;sys.path.insert(0,'/home/claude/g3d/tools');from shot import run
J="""const {step,beats}=GA;const o=[];const LR={};window.LOG=q=>{const L=F.lock;LR[q]=(LR[q]||[]);LR[q].push([+L.t.toFixed(1),+L.b.toFixed(2)])};const SECS=120;for(const mode of MODES){for(let n=0;n<N;n++){play();let t=0,w=0,hits=0,hp=G.hp,empty=0,ride=0,sp=0,duck=0,jump=0,ev=[],kosc=0,lastTag=0,tagT=[],spS=0,bad=0,deaths=0,koW={};const O=new Map(),why={};let lb=0;
while(t<SECS&&G.mode!=='over'){t+=1/60;In.jump=In.kick=In.spray=In.brake=In.nitro=In.rage=In.hit=0;In.down=false;let tx=1.45;
 if(G.mode==='spray'){sp+=1/60;if(mode!=='passive'){In.down=true;const q=t*1.5;G.aim.set(.5+.46*Math.sin(q),.5+.4*Math.sin(q*5.3))}}
 else{ride+=1/60;const te=F.tell,near=F.foes().filter(e=>Math.abs(track.delta(e.s,G.s))<5&&Math.abs(e.x-G.x)<4.5);
  for(const c of traffic){const d=track.delta(c.s,G.s);if(d>0&&d<(c.dir>0?16:34)&&Math.abs(c.x-tx)<2.3)tx=c.x>1?-.2+(c.x>3?0:4.4):1.45}
  if(mode!=='passive'&&mode!=='mash'&&G.next&&G.nd<40&&G.nd>-3){tx=G.next.side*6;if(G.nd<14)In.brake=G.v>16?1:0;if(G.can)In.hit=1}
  if(mode==='mash')In.hit=Math.floor(t*6)!==Math.floor((t-1/60)*6)?1:0;
  if(mode==='smart'||mode==='ok'){const miss=mode==='ok'?.35:.06;if(te){if(te._r===undefined||te._w!==te.tt&&te.tt<.05)te._r=Math.random();te._w=te.tt;const flank=te.k==='rat'||te.k==='cop'||te.shots>=2;
     if(te._r>miss){if(flank){if(te._r>.7&&te.w>.55){In.hit=!G.hl}else if(te.w>.84){if(te.high)duck=.35;else jump=.1}}else if(te.k==='boar'&&te.w>.66)tx=G.x+(te.lock>0?-3:3)}}
     const op=near.find(e=>e.open>0&&e.hits<3);if(op&&!te&&F.atk<=0&&F.cd<=0)In.hit=!G.hl?1:0;if(G.quick)In.hit=1;if(!te&&near[0]&&F.kcd<=0&&F.hot)In.kick=1;
     if(!te&&F.offer&&Math.random()<.004)In.pay=1;else In.pay=0}
   if((duck-=1/60)>0)In.brake=1;if((jump-=1/60)>0)In.jump=1;
   const bl=GA.fight.crates.find(c=>c.on&&c.k==='block'&&track.delta(c.s,G.s)>2&&track.delta(c.s,G.s)<7&&Math.abs(c.x-G.x)<1.9);if(bl)In.jump=1;if(G.warn&&G.warn.k>.86)In.jump=1;if(F.rage>=100&&mode!=='passive')In.rage=1
  In.x=Math.max(-1,Math.min(1,(tx-G.x)*.8));if(F.lock&&(mode==='ok'||mode==='smart')){const L=F.lock,q=L.side;In.kick=In.jump=In.nitro=0;In.hit=0;In.brake=0;if(L.ph!==L._p){L._p=L.ph;L._r=Math.random()}const ms=mode==='ok'?.35:.1;if(L.ph==='punch'&&L._r>ms&&L.pt>.45)In.brake=1;if(L.ph==='pull'&&L._r>ms&&L.pt>.35&&L.pt<.39)In.hit=1;if(L.ph==='slam'&&L._r>ms)In.x=q;else{L._s=(L._s||0)-1/60;if(L._s<0){L._d=-(L._d||1);L._s=L._d<0?.3:.36}In.x=q*(L._d||-1)}}else if(!F.lock&&!F.tell&&(mode==='ok'||mode==='smart')&&near.length&&!F.stunt){if(Math.random()<.006)GA._st=1+Math.floor(Math.random()*3);if(GA._st===1){if(G.y<.05)In.jump=1;else if(G.y>.7){In.hit=1;GA._st=0}}else if(GA._st===2){In.nitro=1;if(G.boost>.6){In.hit=1;GA._st=0}}else if(GA._st===3){In.brake=1;if(G.duck>.4){In.kick=1;GA._st=0}}}if(G.quick&&mode!=='mash')In.x*=1}
 step(1/60);if(F.kos!==kosc){kosc=F.kos;const p=document.getElementById('pop').textContent.replace(/ [+].*/,'')+(F.raging>0?' R':F.frenzy>0?' F':'')+' '+(F.item||'');koW[p]=(koW[p]||0)+1}if(beats.n!==lb){lb=beats.n;ev.push(t)}{const z=(G.qn||0)+G.tags*100;if(z!==lastTag){lastTag=z;ev.push(t)}}if(G.hp<hp){hits++;const p=document.getElementById('pop').textContent;why[p]=(why[p]||0)+1}hp=G.hp;if(IMM&&G.hp<2)G.hp=hp=5;
 for(const e of F.gang){const x=e.on&&e.st==='wind';if(x&&!O.get(e)){w++;ev.push(t)}O.set(e,x)}
 if(G.mode==='ride'&&!F.gang.some(e=>e.on&&e.st!=='ko'&&Math.abs(track.delta(e.s,G.s))<12))empty+=1/60;if(!isFinite(G.s+G.x+G.y+G.v)){bad=1;break}}
 ev.sort((a,b)=>a-b);const g=ev.slice(1).map((x,i)=>x-ev[i]);
 o.push(mode+' '+JSON.stringify({s:Math.round(t),end:G.mode,attacks:w,hits,why,raged:koW.R,kos:F.kos,perf:F.perf,blk:F.blk,frz:F.frz,quick:G.qn,walls:G.tags,spray:Math.round(sp),perWall:+(sp/Math.max(1,G.tags)).toFixed(1),emptyPct:Math.round(empty/ride*100),evGap:+(g.reduce((a,b)=>a+b,0)/g.length).toFixed(1),maxGap:+Math.max(...g).toFixed(1),bag:G.bag,mult:G.mult,locks:GA.fight.lock?.n,won:GA.fight.lock?.won,lost:GA.fight.lock?.lost,sn:F.sn,chn:F.chn,chh:F.chh,riv:[GA.fight.rival?.seen,GA.fight.rival?.met||0,JSON.stringify(GA.fight.rival?.info?.()||null)],/*RIV*/beats:beats.log,bad}))}}o.push('LOCKS '+JSON.stringify(LR));return o.join('\\n')"""
a=sys.argv
run([('',J.replace('MODES',a[1]).replace('N;n++',a[2]+';n++').replace('IMM',a[3]))],q='gfx=low')
