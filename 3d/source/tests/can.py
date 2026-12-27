import sys;sys.path.insert(0,'/home/claude/g3d/tools');from shot import run
import cv2,numpy as np
def go(w,h,q,out):
    st=lambda sd:f"F.gang.forEach(e=>{{e.on=false;e.rig.g.visible=false}});F.next=99;F.copT=99;GA.jobs.wait=99;G.hp=5;G.mode='ride';document.body.dataset.spray=0;const w=W.walls.filter(w=>!w.done&&w.side=={sd})[0]||W.walls.find(w=>!w.done);G.s=w.s-4;G.x=w.side*3;run(2);startSpray(w);run(75);"
    aim=lambda x,y,n:f"cops.forEach(c=>c.on=false);for(let i=0;i<{n};i++){{G.aim.set({x},{y});In.down=true;In.px={x};In.py={y};advance(1/60)}}return [G.mode,G.aim.x,hero.can.visible]"
    J=[('c0',"play();run(60);"+st(1)+"return W.walls.map(w=>w.side).join()"),('c1',aim(.2,.75,30)),('c2',aim(.85,.3,30)),('c3',st(-1)+"return G.wall.side"),('c4',aim(.8,.8,30)),('c5',aim(.15,.2,30)),('c6',"G.mode='ride';document.body.dataset.spray=0;hero.S.aim=0;GA.dir.view='rider';G.x=0;keys.n=0;run(120);return GA.dir.view")]
    run(J,w=w,h=h,q=q,mobile=w<1000);I=[cv2.imread(f'/tmp/c{i}.jpg') for i in range(7)];cv2.imwrite(out,np.hstack(I) if h>w else np.vstack([np.hstack(I[:3]),np.hstack(I[4:])]))
go(390,800,'gfx=low','/tmp/can_p.jpg');go(800,380,'gfx=low','/tmp/can_l.jpg')
