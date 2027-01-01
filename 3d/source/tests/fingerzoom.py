import sys;sys.path.insert(0,'/home/claude/g3d/tools');from shot import run
import cv2,numpy as np
st=lambda sd:f"F.gang.forEach(e=>{{e.on=false;e.rig.g.visible=false}});GA.jobs.wait=99;G.hp=5;const w=W.walls.filter(w=>!w.done&&w.side=={sd})[0];G.s=w.s-4;G.x=w.side*3;run(2);startSpray(w);run(72);"
p="for(let i=0;i<20;i++){G.aim.set(.5,.5);In.down=true;advance(1/60)};In.down=false;"
run([('z0',"play();run(60);"+st(1)+"return 1"),('z1',p+"return 1"),('z2',"G.mode='ride';run(2);"+st(-1)+p+"return 1")],w=900,h=1700,q='gfx=low',mobile=False)
I=[cv2.imread(f'/tmp/z{i}.jpg') for i in range(3)];cv2.imwrite('/tmp/z.jpg',np.hstack([i[800:1500,200:900] for i in I]))
