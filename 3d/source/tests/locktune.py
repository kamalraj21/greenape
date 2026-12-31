# many isolated lock-ups per play style: who wins, how long, what decided it
import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);pg=b.new_page();er=[];pg.on('pageerror',lambda e:er.append(str(e)))
    pg.goto('http://localhost:8790/index.html?step&gfx=low');pg.wait_for_function('window.READY===1',timeout=200000)
    for lv in (0,6):
      for m in ('skill','okay','slow','hold','mash','none'):
        r=pg.evaluate("""([m,lv])=>{const {G,F,In,step,play,track,fight,traffic,jobs,beats}=GA,N=14,O={};let T=[],W=0,Lo=0,D=0,cl=[],lens=[];window.LOG=q=>window.LW=q;for(let i=0;i<N;i++){play();G.runs=9;for(let k=0;k<30;k++)step(1/60);F.gang.forEach(e=>{e.on=false});G.s=track.L*(.05+.9*i/N);G.tags=lv;G.hp=5;G.inv=0;G.x=(i%3-1)*2;const e=fight.spawn(['rat','hyena','boar'][i%3],.4);e.tough=true;e.hp=4;e.x=G.x+(i%2?1.6:-1.6);e.v=G.v;G.v=20;G.mode='ride';fight.lock.start(e);const w0=fight.lock.won,l0=fight.lock.lost;let t=0,dir=-1,sw=0,re=0;F.copT=99;jobs.wait=99;beats.t=99;
          while(F.lock&&t<12){t+=1/60;const L=F.lock,s=L.side,gap=(L.e.x-G.x)*s;let st=0;In.hit=In.brake=In.kick=In.jump=In.nitro=In.rage=0;const lag=m==='skill'?.15:m==='okay'?.35:.6;
           if(m==='hold')st=s;else if(m==='mash')In.hit=Math.floor(t*6)!==Math.floor((t-1/60)*6)?1:0;else if(m!=='none'){const miss=m==='okay'?.3:m==='slow'?.6:.05;if(L.ph!==L._p){L._p=L.ph;L._r=Math.random()}
             if(L.ph==='punch'&&L._r>miss&&L.pt>.72-.3+lag*.3)In.brake=1;else if(L.ph==='pull'&&L._r>miss&&L.pt>lag+.15&&L.pt<lag+.18)In.hit=1;
             if(L.ph==='slam'&&L._r>miss)st=s;else{sw-=1/60;if(sw<0){dir*=-1;sw=dir<0?(m==='slow'?.5:.28)+Math.random()*.1:(m==='slow'?.6:.34)}st=s*dir}}
           In.x=st;for(const c of traffic)c.s=track.wrap(G.s+400);step(1/60)}
          lens.push(t);if(fight.lock.won>w0)W++;else if(fight.lock.lost>l0)Lo++;else D++;O[window.LW]=(O[window.LW]||0)+1}
          lens.sort((a,b)=>a-b);return {win:W,lose:Lo,draw:D,med:+lens[N>>1].toFixed(1),max:+lens[N-1].toFixed(1),O}}""",[m,lv]);print(lv,m,r)
    print(er);b.close()
