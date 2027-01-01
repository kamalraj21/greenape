# Story stills from the game itself: python3 stills.py  -> /tmp/st_*.jpg
import sys,base64;sys.path.insert(0,'/home/claude/g3d/tools');import shot
from playwright.sync_api import sync_playwright
K="""const {G,W,track,hero,cam,pipe,F,fight,turf,mis,dir,beats,traffic,renderer,advance,view}=GA;const S=(k=1)=>{for(let i=0;i<k;i++)advance(1/60)};
const V=cam.position.constructor;const P=(s,x,y)=>track.at(s,x,new V(),y);const SH=(a,b,f,ki=1)=>{let kl,bd=9;GA.scene.traverse(o=>{if(o.isLight&&o.position){const d=Math.abs(o.position.x-cam.position.x)+Math.abs(o.position.z-cam.position.z)+Math.abs(o.position.y-cam.position.y-1.1);if(d<bd){bd=d;kl=o}}});GA.scene.traverse(o=>{if(o.isInstancedMesh&&o.count>60&&o.material.emissive&&o.material.emissive.getHexString()==='ff9d00')o.visible=false});if(kl){kl.position.copy(a);kl.position.y+=.9;kl.intensity*=ki}cam.position.copy(a);cam.fov=f;cam.near=.05;cam.updateProjectionMatrix();cam.lookAt(b);cam.updateMatrixWorld();pipe.render();pipe.render();return renderer.domElement.toDataURL('image/jpeg',.95)};const clr=()=>{for(const e of F.gang){e.on=false;e.rig.g.visible=false}};
const chunks=(s)=>{for(const c of W.chunks){c.m.visible=Math.abs(track.delta(c.s,s))<150}};const paint=()=>{for(const w of W.walls){w.hit=w.done=true;w.g.clearRect(0,0,1024,512);w.g.drawImage(w.img,0,0);w.t.needsUpdate=true}};"""
J=[('p1',1280,640,"GA.play();dir.stop();beats.t=99;paint();S(330);dir.stop();clr();G.s=track.wrap(W.walls[3].s-60);G.x=-30;S(3);clr();hero.g.visible=false;const s=W.walls[3].s;chunks(s);return SH(P(s-38,-7.5,1.5),P(s+6,2,5.0),62)"),
('p2',800,900,"hero.g.visible=true;GA.play();dir.stop();beats.t=99;for(const w of W.walls){w.hit=w.done=false}S(200);clr();G.s=track.wrap(W.walls[1].s-45);G.v=15;G.hp=5;const ks=[['rat',-1.06,.3],['boar',.0,-.75],['hyena',1.08,.3]];const es=ks.map(([k,x,d])=>{const e=F.gang.find(e=>e.k===k&&!e.on&&!!e.b);fight.spawn(k,8,true);const q=F.gang.find(e=>e.k===k&&e.on&&e.b);return [q,x,d]});for(let i=0;i<30;i++){for(const [e,x,d] of es){e.on=true;e.st='ride';e.cd=9;e.s=track.wrap(G.s-16+d);e.x=x;e.v=G.v;e.vx=0;e.yaw=0;e.roll=0}G.inv=3;traffic.forEach((c,i)=>{c.s=track.wrap(G.s+300+i*20)});S()}dir.stop();for(const c of traffic)c.g.visible=false;chunks(G.s);hero.g.visible=false;for(const [e] of es)e.rig.g.visible=true;const s=G.s-16;pipe.bloom.strength=.10;return SH(P(s+6.3,.05,1.72),P(s,0,1.42),42,2.4)"),
('p3',800,900,"clr();hero.g.visible=true;GA.play();dir.stop();beats.t=99;S(200);clr();G.s=track.wrap(W.walls[2].s-50);G.x=1.5;G.v=14;dir.stop();S(40);clr();chunks(G.s);hero.S.look=0;const h=hero.g.position.clone(),a=P(G.s+2.5,G.x-1.25,1.55),b=h.clone();b.y=1.62;return SH(a,b,40)"),
('p4',1280,640,"clr();GA.play();dir.stop();beats.t=99;S(200);const w=W.walls[2];G.s=track.wrap(w.s+8);G.x=1;G.v=18;w.hit=w.done=true;w.g.clearRect(0,0,1024,512);w.g.drawImage(w.img,0,0);w.t.needsUpdate=true;let n=0;while(turf.r()<17&&n++<400){clr();G.s=track.wrap(w.s+5);G.x=1.2;G.y=0;S()}for(const c of traffic)c.g.visible=false;clr();dir.stop();chunks(G.s);hero.g.visible=true;return SH(P(G.s-4.6,G.x-1.5,1.15),P(G.s+14,G.x+1.6,2.7),56)")]
only=sys.argv[1:] 
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for n,w,h,js in J:
        if only and n not in only:continue
        pg=b.new_page(viewport=dict(width=w,height=h));pg.on('pageerror',lambda e:print('ERR',str(e)[:300]))
        pg.goto('http://localhost:8790/index.html?step&gfx=high&story=0');pg.wait_for_function('window.READY===1',timeout=280000)
        try:d=pg.evaluate('async()=>{'+K+js+'}');open(f'/tmp/st_{n}.jpg','wb').write(base64.b64decode(d.split(',')[1]));print(n,'ok')
        except Exception as e:print(n,str(e)[:400])
        pg.close()
