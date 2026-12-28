# the player's own view on a phone, one row per move
import sys;sys.path.insert(0,'/home/claude/g3d/tools');from shot import run
import cv2,numpy as np
src=open('/home/claude/g3d/tools/film.py').read();ns={};exec(src[src.index('cl='):src.index("J=[]")],ns);F0,M=ns['F0'].replace('.36','.55'),ns['M']
J=[('',"const t=performance.now();play();run(600);return ['ms per game step',((performance.now()-t)/600).toFixed(2)]")];R=['slam','back2','kick','copram','ko'];M['back2']=M['hook'];ST={'copram':14}
for m in R:
    J.append(('',F0+M[m]+"return 0"))
    for i in range(6):J.append((f'r_{m}_{i}',f"run({ST.get(m,5)});return 0"))
run(J,w=390,h=780,q='gfx=low',mobile=True)
cv2.imwrite('/tmp/real.jpg',np.vstack([np.hstack([cv2.resize(cv2.imread(f'/tmp/r_{m}_{i}.jpg')[150:680],(300,408)) for i in range(6)]) for m in R]))
