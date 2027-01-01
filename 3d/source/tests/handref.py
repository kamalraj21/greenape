# the current fist and cuff, in the can's own space, for sculpting against
import sys;sys.path.insert(0,'/home/claude/g3d/tools')
from playwright.sync_api import sync_playwright
import json
JS="""(sd)=>{const {G,F,In,W,advance,play,startSpray,hero,cam}=GA;play();for(let i=0;i<30;i++)advance(1/60);GA.jobs.wait=99;const w=W.walls.filter(w=>!w.done&&w.side==sd)[0];G.s=w.s-4;G.x=w.side*3;advance(1/60);startSpray(w);for(let i=0;i<110;i++)advance(1/60);hero.g.updateWorldMatrix(true,true);
 let sk;hero.body.traverse(o=>{if(o.isSkinnedMesh&&!sk)sk=o});const g=sk.geometry,p=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,V=new cam.position.constructor(),inv=hero.can.matrixWorld.clone().invert(),out=[];
 for(let i=0;i<p.count;i++){V.fromBufferAttribute(p,i);sk.applyBoneTransform(i,V);V.applyMatrix4(sk.matrixWorld).applyMatrix4(inv);if(V.length()<.55){let b=0,m=0;for(let k=0;k<4;k++)if(sw.getComponent(i,k)>m){m=sw.getComponent(i,k);b=si.getComponent(i,k)}out.push([+V.x.toFixed(4),+V.y.toFixed(4),+V.z.toFixed(4),b,+m.toFixed(2)])}}
 const c=cam.position.clone().applyMatrix4(inv),bn={};for(const i of [3,4,5,6,7,8,14,15]){V.setFromMatrixPosition(hero.bones[i].matrixWorld).applyMatrix4(inv);bn[i]=V.toArray().map(v=>+v.toFixed(3))}
 return {side:hero.S.aimSide,cam:c.toArray().map(v=>+v.toFixed(3)),bn,n:out.length,out}}"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for sd in(1,-1):
        pg=b.new_page(viewport={'width':360,'height':740});pg.goto('http://localhost:8790/index.html?step&gfx=low');pg.wait_for_function('window.READY===1',timeout=200000);r=pg.evaluate(JS,sd);json.dump(r,open(f'/home/claude/g3d/sculpt/handref_{sd}.json','w'));o=r.pop('out');print(r)
        import collections,numpy as np
        a=np.array(o)
        for k in sorted(set(a[:,3])):q=a[a[:,3]==k][:,:3];print(int(k),len(q),q.min(0).round(3),q.max(0).round(3),q.mean(0).round(3))
