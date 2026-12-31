# records the real in-game mix through a scripted 26 s and measures it
import base64,numpy as np,subprocess
from playwright.sync_api import sync_playwright
JS="""async()=>{const {snd,G}=GA;snd.start('snd/');for(let i=0;i<200&&!snd.groove;i++)await new Promise(r=>setTimeout(r,50));const c=snd.c;await c.resume();
let last=null;const OUT=[];const p=c.createScriptProcessor(4096,2,1);p.onaudioprocess=e=>OUT.push(new Float32Array(e.inputBuffer.getChannelData(0)),new Float32Array(e.inputBuffer.getChannelData(1)));
const src=snd.tap||snd.out;const T=c.currentTime;return [!!snd.groove,!!snd.riff,!!snd.drop,Object.keys(snd).join(),c.sampleRate]}"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']);pg=b.new_page();er=[];pg.on('pageerror',lambda e:er.append(str(e)));pg.on('console',lambda m:er.append(m.text) if m.type=='error' else None)
    pg.add_init_script("""const o=AudioNode.prototype.connect;window.OUT=[];AudioNode.prototype.connect=function(d,...a){if(d===this.context.destination&&!window.P){const c=this.context,P=window.P=c.createScriptProcessor(4096,2,2);P.onaudioprocess=e=>{if(window.REC)OUT.push([e.inputBuffer.getChannelData(0).slice(),e.inputBuffer.getChannelData(1).slice()])};o.call(this,P);const z=c.createGain();z.gain.value=0;o.call(P,z);o.call(z,d)}return o.call(this,d,...a)}""")
    pg.goto('http://localhost:8790/index.html?step&gfx=low');pg.wait_for_function('window.READY===1',timeout=200000)
    print(pg.evaluate(JS))
    r=pg.evaluate("""async()=>{const s=GA.snd,c=s.c;REC=1;const t0=c.currentTime,log=[];const base={play:1,rpm:.6,v:.6,nitro:0,siren:0,spray:0,muffle:0,slow:0,hi:0,adr:0};
    const at=[[4,()=>{base.adr=1}],[8,()=>{s.thump(1);}],[9,()=>{s.thump(1)}],[10,()=>{s.stab(.8);s.thump(1)}],[11,()=>s.dip()],[13,()=>{base.hi=1;log.push(s.beat()%1)}],[15,()=>{s.thump(1);s.stab(.8)}],[19,()=>{base.hi=0}],[22,()=>{base.muffle=1;base.play=0}]];
    await new Promise(r=>{const h=setInterval(()=>{const t=c.currentTime-t0;while(at.length&&t>at[0][0])at.shift()[1]();s.frame({...base});if(t>25){clearInterval(h);r()}},16)});REC=0;const n=OUT.length*4096,f=new Int16Array(n*2);OUT.forEach((x,i)=>{for(let k=0;k<4096;k++){f[(i*4096+k)*2]=Math.max(-1,Math.min(1,x[0][k]))*32767;f[(i*4096+k)*2+1]=Math.max(-1,Math.min(1,x[1][k]))*32767}});const u=new Uint8Array(f.buffer);let z='';for(let i=0;i<u.length;i+=32768)z+=String.fromCharCode(...u.subarray(i,i+32768));return [c.sampleRate,btoa(z),log]}""")
    print(er);b.close()
a=np.frombuffer(base64.b64decode(r[1]),np.int16).reshape(-1,2)/32768;sr=r[0];print(sr,len(a)/sr,r[2]);import wave
w=wave.open('/home/claude/g3d/music/ingame.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(int(sr));w.writeframes((a*32767).astype(np.int16).tobytes());w.close()
for n,x,y in[('ride calm',.5,4),('ride busy',5,8),('hits',8,11),('hurt dip',11,11.6),('gap',13,13.5),('frenzy',14,18.8),('back',20,22),('menu',23,25)]:
    q=a[int(x*sr):int(y*sr)];print(n,'rms %.1f peak %.2f'%(20*np.log10(np.sqrt((q**2).mean())+1e-9),abs(q).max()))
q=a[int(12.8*sr):int(14*sr)];print('around drop',[round(float(20*np.log10(np.sqrt((x**2).mean())+1e-9)),0) for x in np.array_split(q,24)])
