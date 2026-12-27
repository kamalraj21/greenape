from lib import *
V,N,U,F,im=load();print([i.shape for i in im],U.min(0),U.max(0))
np.savez('raw.npz',V=V,N=N,U=U,F=F)
for i,n in enumerate(['col','mr','nor']): cv2.imwrite(n+'.png',im[i])
S=scene(V,F);cv2.imwrite('/tmp/r1.jpg',np.hstack([view(S,V,F,U,im[0],y) for y in(0,90,180,270)]))
cv2.imwrite('/tmp/r2.jpg',np.hstack([view(S,V,F,U,im[0],0,(0,.6,0),.38,w=600),view(S,V,F,U,im[0],0,(0,.6,0),.38,w=600,clay=True),view(S,V,F,U,im[0],0,(-.55,-.35,0),.3,w=600)]))
