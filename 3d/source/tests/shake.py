# film strip of the paint view: shake, hover, press
import sys;sys.path.insert(0,'/home/claude/g3d/tools');from shot import run
import cv2,numpy as np
st=lambda sd:f"F.gang.forEach(e=>{{e.on=false;e.rig.g.visible=false}});GA.jobs.wait=99;G.hp=5;const w=W.walls.filter(w=>!w.done&&w.side=={sd})[0];G.s=w.s-4;G.x=w.side*3;run(2);startSpray(w);run(%d);return 1"
fr=lambda n:f"cops.forEach(c=>c.on=false);run({n});return [hero.S.shk?.toFixed(3),hero.S.press]"
pr=lambda x,y,n:f"cops.forEach(c=>c.on=false);for(let i=0;i<{n};i++){{G.aim.set({x},{y});In.down=true;advance(1/60)}};In.down=false;return [hero.S.press]"
def go(w,h,out):
    J=[('k0',"play();run(60);"+st(1)%30)]+[(f'k{i}',fr(4)) for i in range(1,5)]+[('k5',fr(40)),('k6',pr(.4,.6,20)),('k7',pr(.8,.4,20)),('k8',"G.mode='ride';document.body.dataset.spray=0;run(2);"+st(-1)%58),('k9',pr(.5,.5,20))]
    run(J,w=w,h=h,q='gfx=low',mobile=True);I=[cv2.imread(f'/tmp/k{i}.jpg') for i in range(10)];cv2.imwrite(out,np.vstack([np.hstack(I[:5]),np.hstack(I[5:])]))
go(360,740,'/tmp/shk_p.jpg');go(740,360,'/tmp/shk_l.jpg')
