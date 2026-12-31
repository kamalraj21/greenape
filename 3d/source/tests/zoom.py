import sys;sys.path.insert(0,'/home/claude/g3d/tools');from shot import run
import cv2,numpy as np
w,h=int(sys.argv[1]),int(sys.argv[2]);J=[]
for z in range(3):
    J.append(('',f"play();G.runs=9;G.zoom={z};G.zoomS={z};run(60);return 0"))
    for i in range(4):J.append((f'z{z}{i}',"G.hp=5;G.inv=9;let k=330;while(k--){In.x=Math.max(-1,Math.min(1,(1.2-G.x)*.8));if(G.mode!=='ride')play();advance(1/60)};return 0"))
run(J,w=w,h=h,q='gfx=low',mobile=True)
R=[np.hstack([cv2.imread(f'/tmp/z{z}{i}.jpg') for i in range(4)]) for z in range(3)]
cv2.imwrite('/tmp/zoom.jpg',np.vstack(R) if w>h else np.hstack([np.hstack([cv2.imread(f'/tmp/z{z}{i}.jpg') for i in(1,2)]) for z in range(3)]))
