from chop import *
from PIL import Image
W='/home/claude/g3d/web/tex/'
def used(U,F,s=2048):
    m=np.zeros((s,s),np.uint8)
    for q in ((U[F]%1.0001)*s*16).round().astype(np.int32): cv2.fillConvexPoly(m,q-8,1,shift=4)
    return m
def pad(a,m):
    _,l=cv2.distanceTransformWithLabels(1-m,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);y,x=np.nonzero(m);t=np.zeros(l.max()+1,np.int64);t[l[y,x]]=np.arange(len(y));i=t[l];return a[y[i],x[i]]
for f,hi,lo in(('inferno',2048,1024),('gilt',2048,768),('vault',1536,768),('pursuit',1536,768),('street',1024,768),('marks',1024,768),('ritual',1024,768)):
    O,im=parts(f+'.glb');P,U,F=join(O);m=used(U,F);print(f,'coverage',round(float(m.mean()),2))
    e=None
    for n,k,q in(('c','BaseColor',86),('n','Normal',87),('m','RoughMetal',90)):
        a=pad(im[k],m)
        if f=='marks' and n=='c': base=a
        if f=='marks' and n=='m': Image.fromarray(cv2.resize(base*(a[...,2:3]>200),(512,512),interpolation=cv2.INTER_AREA)[...,::-1]).save(W+'marks_e.webp',quality=88,method=5)
        for tag,s in(('hi',hi),('lo',lo)):
            z=s//2 if n=='m' else s;Image.fromarray(cv2.resize(a,(z,z),interpolation=cv2.INTER_AREA)[...,::-1]).save(f'{W}{f}_{tag}_{n}.webp',quality=q,method=5)
