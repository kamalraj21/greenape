from lib import *
from PIL import Image
W='/home/claude/g3d/web/tex/'
P=np.array(Image.open('/home/claude/g3d/web/art/patch.webp').convert('RGBA'));y,x=np.mgrid[0:1024,0:1024];r=np.hypot(x-512,y-560);P[(r>210)&(y>335)&(y<770)&(x>280)&(x<745)]=0
Image.fromarray(P).save('patch_fix.png')
for k in('hi','lo'):
    Z=np.load(k+'_tx.npz');m,p,n=Z['m'],Z['p'],Z['n'];c=cv2.imread(k+'_c.png');mr=cv2.imread(k+'_m.png').astype(np.float32)
    t=c[m].astype(np.float32);u=-p[:,0]/.46+.5;v=.5-(p[:,1]-.140)/.46;ok=(n[:,2]<-.35)&(u>0)&(u<1)&(v>0)&(v<1)&(t.max(1)<120)&(np.abs(p[:,0])<.24)
    pd=-len(u)%1024;gr=lambda a:np.pad(np.clip(a,-1,2)*1023,(0,pd)).astype(np.float32).reshape(-1,1024);q=cv2.remap(P[...,[2,1,0,3]].astype(np.float32),gr(u),gr(v),cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT).reshape(-1,4)[:len(u)]
    lum=t.mean(1,keepdims=True);wear=np.clip(1.15-np.clip(lum-38,0,60)/70,.45,1);a=(q[:,3:]/255)*ok[:,None]*wear*.95;t=t*(1-a)+q[:,:3]*.86*a*np.clip(.72+lum/90,.6,1.1);c[m]=np.clip(t,0,255)
    mm=m.astype(np.uint8);f=c.copy()   # bleed past chart edges again
    for _ in range(8):
        b=cv2.blur(f.astype(np.float32)*mm[...,None],(3,3));w=cv2.blur(mm.astype(np.float32),(3,3));e=(mm==0)&(w>0);f[e]=b[e]/w[e][:,None];mm[e]=1
    cv2.imwrite(k+'_cp.png',f);nn=cv2.imread(k+'_n.png');mr=mr.astype(np.uint8);s=2048 if k=='hi' else 1024
    R=lambda im,z:cv2.resize(im,(z,z),interpolation=cv2.INTER_AREA) if z!=im.shape[0] else im
    for nme,im,z,ql in(('c',f,s,86),('n',nn,s,88),('m',mr,s//2,82)): Image.fromarray(R(im,z)[...,::-1]).save(f'{W}ape_{k}_{nme}.webp',quality=ql,method=5)
Z=np.load('hi.npz');S=scene(Z['P'],Z['F']);cv2.imwrite('/tmp/b.jpg',view(S,Z['P'],Z['F'],Z['U'],cv2.imread('hi_cp.png'),180,(0,.15,0),.45,w=800,h=800))
