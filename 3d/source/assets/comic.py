# Turns the stills into inked, halftoned comic panels: web/art/s1..s4.webp
import cv2, numpy as np
def go(n,crop,size,gain=1.,sat=1.12,q=78):
    a=cv2.imread(f'/tmp/st_p{n}.jpg');h,w=a.shape[:2];x0,y0,x1,y1=[int(v*s) for v,s in zip(crop,(w,h,w,h))];a=a[y0:y1,x0:x1]
    a=cv2.resize(a,size,interpolation=cv2.INTER_AREA if a.shape[1]>size[0] else cv2.INTER_CUBIC);s=a.copy()
    for _ in range(3): s=cv2.bilateralFilter(s,7,26,7)
    f=s.astype(np.float32)/255; f=np.clip(f*gain,0,1); f=f**.92; f=f*f*(3-2*f)*.55+f*.45
    g=cv2.cvtColor(f,cv2.COLOR_BGR2GRAY)[...,None]; f=np.clip(g+(f-g)*sat,0,1)
    # ink: dark side of edges only
    y=cv2.cvtColor(s,cv2.COLOR_BGR2GRAY).astype(np.float32)/255; d=cv2.GaussianBlur(y,(0,0),.9)-.985*cv2.GaussianBlur(y,(0,0),1.9); ink=1-np.clip((-d-.008)*26,0,1)*.9
    # halftone in the mid-shadows
    H,W=y.shape; X,Y=np.meshgrid(np.arange(W),np.arange(H)); u=(X+Y)*.7071/5.2; v=(X-Y)*.7071/5.2; dots=(np.cos(u*6.283)+np.cos(v*6.283))*.25+.5; l=cv2.GaussianBlur(g[...,0] if g.ndim==3 else g,(0,0),2); band=np.clip(1-abs(l-.20)/.16,0,1); ht=1-band*.34*(dots>np.clip(l*1.5+.28,0,1))
    f=f*(ink*ht)[...,None]; cv2.imwrite(f'/tmp/c{n}.png',(np.clip(f,0,1)*255).astype(np.uint8))
    from PIL import Image; Image.open(f'/tmp/c{n}.png').save(f'web/art/s{n}.webp',quality=q,method=6)
go(1,(.16,.0,.95,.92),(880,512),1.25,1.25); go(2,(.13,.14,.87,.94),(600,730),1.25,1.2); go(3,(.12,.10,.97,1),(600,715),1.08); go(4,(.10,.04,1,1),(900,500),1.06,1.2)
