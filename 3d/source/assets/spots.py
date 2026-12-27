from chop import *
def lamps(f,o,cond):
    O,im=parts(f+'.glb');o=O[o];C=im['BaseColor'];M=im['RoughMetal'][...,2];c=o['U'][o['F']].mean(1);x=(c*2048).astype(int).clip(0,2047);g=M[x[:,1],x[:,0]]>200;b=C[x[:,1],x[:,0]].astype(int);P=o['P'][o['F']].mean(1)
    for nm,q in(('blue',(b[:,0]>150)&(b[:,2]<90)),('red',(b[:,2]>130)&(b[:,1]<60)),('warm',(b[:,2]>180)&(b[:,1]>90))):
        k=g&q
        if k.any():
            p=P[k];
            for s in(-1,0,1):
                z=p[(np.sign(np.round(p[:,0],1))==s)]
                if len(z): print(f,nm,s,'c',((z.min(0)+z.max(0))/2).round(3).tolist(),'size',(z.max(0)-z.min(0)).round(2).tolist())
lamps('gilt','fork',0);lamps('gilt','body',0);lamps('vault','body',0);lamps('inferno','fork',0);lamps('inferno','body',0)
def ray(f,ob,o,d):
    O,_=parts(f+'.glb');b=O[ob];S=scene(b['P'],b['F']);t=S.cast_rays(T(np.array([o+d],np.float32)))['t_hit'].numpy()[0];return (np.array(o)+np.array(d)*t).round(3).tolist()
for y in(.45,.55,.62,.7): print('fender',y,ray('inferno','body',[0,y,-3],[0,0,1]))
print('van side',[ray('vault','body',[3,1.5,z],[-1,0,0]) for z in(-.3,.1,.5)]);print('car door',[ray('pursuit','body',[3,.72,z],[-1,0,0]) for z in(-.6,0,.4)]);print('crate',ray('street','crate',[0,.5,3],[0,0,-1]),ray('street','crate',[.12,.4,3],[0,0,-1]),ray('street','crate',[.3,.5,3],[0,0,-1]))
O,im=parts('inferno.glb');b=O['body']['P'];e=b[(b[:,2]<-1.0)&(abs(b[:,0])>.18)&(b[:,1]<.5)];print('pipe tips',e.min(0),e.max(0))
# wick tips on the altar
import scipy.sparse as sp,scipy.sparse.csgraph as cg
O,im=parts('ritual.glb');o=O['altar'];q=np.round(o['P']*1e4).astype(int);_,ix,inv=np.unique(q,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();P=o['P'][ix];F=inv[o['F']];n=len(P);A=sp.coo_matrix((np.ones(len(F)*2),(np.r_[F[:,0],F[:,1]],np.r_[F[:,1],F[:,2]])),(n,n));k,l=cg.connected_components(A,False);w=[]
for i in range(k):
    p=P[l==i];s=np.ptp(p,axis=0)
    if max(s[0],s[2])<.035 and .02<s[1]<.12 and p[:,1].max()>1.2: w.append([*p.mean(0)[[0]].round(3),p[:,1].max().round(3),p.mean(0)[2].round(3)])
print(len(w),w)
