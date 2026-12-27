# Splits textures, and hides two masks in the unused red channel: 128 = gang paint, 255 = lamps.
from chop import *
from PIL import Image
O,im=parts();C,M,N=im['BaseColor'],im['RoughMetal'].copy(),im['Normal'];b,g,r=[C[...,i].astype(int) for i in range(3)];mx=C.max(2)
paint=((mx<75)&(b>=r*1.12)&(b>=g)).astype(np.uint8)*255;paint=cv2.medianBlur(paint,5)
lamp=np.zeros(C.shape[:2],np.uint8)
def polys(o,cond):
    c=o['P'][o['F']].mean(1);return (o['U'][o['F'][cond(c)]]*2048).round().astype(np.int32)
for q in polys(O['fork'],lambda c:(c[:,2]>.17)&(c[:,1]>-.12)): cv2.fillConvexPoly(lamp,q,255)
lamp&=((r>150)&(g>90)&(b<110)).astype(np.uint8)*255
t=np.zeros_like(lamp)
for q in polys(O['body'],lambda c:c[:,2]<-.9): cv2.fillConvexPoly(t,q,255)
lamp|=t&((r>130)&(g<40)).astype(np.uint8)*255
print('red channel was',M[...,2].min(),M[...,2].max(),'paint',(paint>0).mean(),'lamp',(lamp>0).mean())
# keep paint only where the frame, tank, guard or headlight shell is, not tyres or spokes
k=np.zeros_like(lamp)
for n in('body','fork'):
    for q in (O[n]['U'][O[n]['F']]*2048).round().astype(np.int32): cv2.fillConvexPoly(k,q,255)
M[...,2]=np.where(lamp>0,255,np.where((paint>0)&(k>0),128,0))
W='/home/claude/g3d/web/tex/'
for tag,s in(('hi',2048),('lo',1024)):
    R=lambda a,z,i=cv2.INTER_AREA:a if a.shape[0]==z else cv2.resize(a,(z,z),interpolation=i)
    for n,a,q in(('c',C,86),('n',N,88)): Image.fromarray(R(a,s)[...,::-1]).save(f'{W}chop_{tag}_{n}.webp',quality=q,method=5)
    Image.fromarray(R(M,s//2)[...,::-1]).save(f'{W}chop_{tag}_m.webp',quality=90,method=5)
V=C.copy();V[M[...,2]==128]=(40,40,220);V[M[...,2]==255]=(60,255,255);P,U,F=join(O);S=scene(P,F);cv2.imwrite('/tmp/m1.jpg',np.hstack([view(S,P,F,U,V,y,(0,.55,.1),1.0,w=700,h=500,pitch=10) for y in(60,200)]))
