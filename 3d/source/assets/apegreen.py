# Recolours Greenape's fur: khaki and patchy olive become one green ramp (deep roots to lime tips). Skin, leather, gold, mohawk and paint are left alone.
import numpy as np, sys
from PIL import Image
S='old/web34/tex/';D='web/tex/'
def lin(a): return np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
def enc(a): a=np.clip(a,0,1);return np.where(a<=.0031308,a*12.92,1.055*a**(1/2.4)-.055)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
P=np.array([0,.10,.24,.40,.60,.85,1.0]) # brightness in the old picture
C=np.array([[10,24,10],[22,58,18],[44,102,30],[72,148,44],[116,190,66],[170,222,112],[212,238,160]])/255.
def fix(f,o,force=False):
    im=Image.open(S+f).convert('RGB');a=np.asarray(im).astype(float)/255;r,g,b=a[...,0],a[...,1],a[...,2]
    k=np.ones_like(r) if force else ss(.965,1.06,g/(r+1e-3))*ss(1.12,1.32,(g+1e-3)/(b+1e-3))*ss(.07,.16,g)*ss(1.02,1.12,(np.maximum(r,g))/(b+1e-3))*(1-ss(.72,.86,np.minimum(r,np.minimum(g,b))))
    v=.25*r+.65*g+.10*b; v=np.clip(v*1.06,0,1)
    n=np.stack([np.interp(v,P,C[:,i]) for i in range(3)],-1); n=n*.90+a*.10
    out=a+(n-a)*k[...,None]; Image.fromarray((np.clip(out,0,1)*255+.5).astype('uint8')).save(D+o,quality=92,method=6); print(f,round(k.mean(),3))
    return k
k=fix('ape_hi_c.webp','ape_hi_c.webp');fix('ape_lo_c.webp','ape_lo_c.webp');fix('ape_fur.webp','ape_fur.webp',True)
