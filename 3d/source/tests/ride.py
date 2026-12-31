# records the real in-game mix through a scripted 26 s and measures it
import base64,numpy as np,subprocess
from playwright.sync_api import sync_playwright
JS="""async()=>{const {snd,G}=GA;snd.start('snd/');for(let i=0;i<200&&!snd.cur;i++)await new Promise(r=>setTimeout(r,50));const c=snd.c;await c.resume();
let last=null;const OUT=[];const p=c.createScriptProcessor(4096,2,1);p.onaudioprocess=e=>OUT.push(new Float32Array(e.inputBuffer.getChannelData(0)),new Float32Array(e.inputBuffer.getChannelData(1)));
const src=snd.tap||snd.out;const T=c.currentTime;return [!!snd.cur,!!snd.riff,!!snd.drop,Object.keys(snd).join(),c.sampleRate]}"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']);pg=b.new_page();er=[];pg.on('pageerror',lambda e:er.append(str(e)));pg.on('console',lambda m:er.append(m.text) if m.type=='error' else None)
    pg.add_init_script("""const o=AudioNode.prototype.connect;window.OUT=[];AudioNode.prototype.connect=function(d,...a){if(d===this.context.destination&&!window.P){const c=this.context,P=window.P=c.createScriptProcessor(4096,2,2);P.onaudioprocess=e=>{if(window.REC)OUT.push([e.inputBuffer.getChannelData(0).slice(),e.inputBuffer.getChannelData(1).slice()])};o.call(this,P);const z=c.createGain();z.gain.value=0;o.call(P,z);o.call(z,d)}return o.call(this,d,...a)}""")
    pg.goto('http://localhost:8790/index.html?step&gfx=low');pg.wait_for_function('window.READY===1',timeout=200000)
    print(pg.evaluate(JS))
    r=pg.evaluate("""async()=>{const {snd,G,F,In,keys,advance,play,fight,cops,traffic,W,track,swag}=GA,c=snd.c;const CNT={};for(const m of['shot']){const o=snd[m].bind(snd);snd[m]=(f,...a)=>{CNT[f]=(CNT[f]||0)+1;return o(f,...a)}}
    play();G.runs=9;for(let i=0;i<60;i++)advance(1/60);window.REC=1;const t0=c.currentTime;let last=t0,ev={},err='',late=0,log=[];
    await new Promise(r=>{const h=setInterval(()=>{try{const now=c.currentTime;let n=Math.min(6,Math.round((now-last)*60));if(n>5)late++;last+=n/60;const t=now-t0;while(n-->0){G.hp=Math.max(G.hp,3);for(const k in keys)if(k!=='n')keys[k]=0;const e=F.gang.find(e=>e.on&&e.st!=='ko'&&Math.abs(track.delta(e.s,G.s))<4&&Math.abs(e.x-G.x)<3.6);G._n=(G._n||0)+1;In.x=Math.max(-1,Math.min(1,((G.next&&G.nd<45&&G.nd>0?G.next.side*5.6:1.4)-G.x)*.6));
      if(e&&G._n%16===0){(G._n%48===0)?keys.k=1:keys.e=1}if(!e&&G.can&&G._n%20===0)keys.e=1;if(G.mode==='spray'){In.spray=1;In.x=Math.sin(G._n*.05);In.u=Math.sin(G._n*.031)}else In.spray=0;keys.n=t>9&&t<10.5?1:0;
      if(t>3&&!ev.a){ev.a=1;fight.arm('bat')}if(t>14&&!ev.c){ev.c=1;fight.arm('chain')}if(t>17&&!ev.b){ev.b=1;const q=cops[0];GA.spawnCop(q,-20)}if(t>24&&!ev.w){ev.w=1;const q=cops.find(c=>c.on);q&&GA.wreck(q)}if(t>27&&!ev.r){ev.r=1;F.rage=100;F.raging=0;G.mode='ride';fight.rage();log.push('rage '+t.toFixed(1))}if(snd.cur&&snd.cur.n!==ev.m){ev.m=snd.cur.n;log.push(ev.m+' '+t.toFixed(1)+' beat '+(snd.beat()%4).toFixed(2))}if(G.mode==='over')play();advance(1/60)}
      if(t>38){clearInterval(h);r()}}catch(e){err=String(e.stack);clearInterval(h);r()}},14)});REC=0;const n=OUT.length*4096,f=new Int16Array(n*2);OUT.forEach((x,i)=>{for(let k=0;k<4096;k++){f[(i*4096+k)*2]=Math.max(-1,Math.min(1,x[0][k]))*32767;f[(i*4096+k)*2+1]=Math.max(-1,Math.min(1,x[1][k]))*32767}});const u=new Uint8Array(f.buffer);let z='';for(let i=0;i<u.length;i+=32768)z+=String.fromCharCode(...u.subarray(i,i+32768));return [c.sampleRate,btoa(z),CNT,err,late,log,Object.keys(snd.buf).filter(k=>!snd.buf[k])]}""")
    print(er,r[2:]);b.close()
a=np.frombuffer(base64.b64decode(r[1]),np.int16).reshape(-1,2)/32768;sr=int(r[0]);print(len(a)/sr,'s');import wave
w=wave.open('/home/claude/g3d/music/ride.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(sr);w.writeframes((a*32767).astype(np.int16).tobytes());w.close()
print('rms per 2s',[round(float(20*np.log10(np.sqrt((x**2).mean())+1e-9)),1) for x in np.array_split(a,19)],'peak',abs(a).max(),'clipped',int((abs(a)>.985).sum()))
