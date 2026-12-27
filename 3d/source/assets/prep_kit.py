from chop import *
from PIL import Image
O,im=parts('kit_raw.glb');P,U,F=join(O)
def used(s):
    m=np.zeros((s,s),np.uint8)
    for q in (U[F]*s*16).round().astype(np.int32): cv2.fillConvexPoly(m,q-8,1,shift=4)
    return m
m0=used(2048);print('coverage',m0.mean(),{k:v.shape for k,v in im.items()})
def pad(a,m):   # nearest used texel everywhere, so mipmaps never pick up the black gaps
    _,l=cv2.distanceTransformWithLabels(1-m,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);y,x=np.nonzero(m);t=np.zeros(l.max()+1,np.int64);t[l[y,x]]=np.arange(len(y));i=t[l];return a[y[i],x[i]]
W='/home/claude/g3d/web/tex/'
for n,k,q in(('c','BaseColor',87),('n','Normal',88),('m','RoughMetal',90)):
    a=pad(im[k],m0)
    for tag,s in(('hi',2048),('lo',1024)):
        z=s//2 if n=='m' else s;Image.fromarray(cv2.resize(a,(z,z),interpolation=cv2.INTER_AREA)[...,::-1]).save(f'{W}arms_{tag}_{n}.webp',quality=q,method=5)
