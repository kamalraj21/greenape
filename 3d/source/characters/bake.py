from lib import *
import fast_simplification as fs,xatlas,sys
R=np.load('raw.npz');V,N,U,F=R['V'].astype(np.float64),R['N'],R['U'],R['F']
col,mr,nor=[cv2.imread(n+'.png') for n in('col','mr','nor')]
q=np.round(V*2e5).astype(np.int64);_,ix,inv=np.unique(q,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();W=V[ix];G=inv[F];G=G[(G[:,0]!=G[:,1])&(G[:,1]!=G[:,2])&(G[:,0]!=G[:,2])];print('weld',len(W),len(G))
S=scene(V,F)
def lin(n,A,B,C):return A
def vn(P,f):
    a=np.cross(P[f[:,1]]-P[f[:,0]],P[f[:,2]]-P[f[:,0]]);n=np.zeros_like(P)
    for i in range(3): np.add.at(n,f[:,i],a)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
unit=lambda a:a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-12)
def tb(P,uv,f):   # per-face edges for the derivative frame three.js uses
    return P[f[:,1]]-P[f[:,0]],P[f[:,2]]-P[f[:,0]],uv[f[:,1]]-uv[f[:,0]],uv[f[:,2]]-uv[f[:,0]]
def frame(q0,q1,s0,s1,n):
    a=np.cross(q1,n);b=np.cross(n,q0);t=a*s0[:,:1]+b*s1[:,:1];bt=a*s0[:,1:]+b*s1[:,1:];d=np.maximum((t*t).sum(1),(bt*bt).sum(1));s=1/np.sqrt(np.maximum(d,1e-30));return t*s[:,None],bt*s[:,None]
def make(tris,size,name):
    P,f=fs.simplify(W.astype(np.float32),G.astype(np.int32),target_count=tris,agg=3);P=P.astype(np.float64);k=(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2]);f=f[k];n=vn(P,f)
    # make sure normals agree with the source
    c=P[f].mean(1);A=S.compute_closest_points(T(c.astype(np.float32)));ref=N[F[A['primitive_ids'].numpy()]].mean(1);fn=np.cross(P[f[:,1]]-P[f[:,0]],P[f[:,2]]-P[f[:,0]]);print(name,len(f),'flipped',((fn*ref).sum(1)<0).mean())
    hd=(c[:,1]>.40)&(np.abs(c[:,0])<.27);at=xatlas.Atlas()
    parts=[]
    for m,s in((hd,1.75),(~hd,1.0)):
        g=f[m];u,i=np.unique(g,return_inverse=True);i=i.reshape(-1,3);parts.append((u,i));at.add_mesh((P[u]*s).astype(np.float32),i.astype(np.uint32),n[u].astype(np.float32))
    co=xatlas.ChartOptions();co.max_iterations=2;po=xatlas.PackOptions();po.resolution=size;po.padding=5;po.bilinear=True;at.generate(co,po);print('charts',at.chart_count,'util',at.utilization,at.width,at.height,at.atlas_count)
    VI,FI,UV=[],[],[];o=0
    for k,(u,i) in enumerate(parts):
        vm,ii,uv=at[k];VI.append(u[vm]);FI.append(ii.astype(int)+o);UV.append(uv);o+=len(vm)
    VI=np.concatenate(VI);FI=np.concatenate(FI);UV=np.concatenate(UV).astype(np.float64);PP,NN=P[VI],n[VI]
    # rasterise texels
    fid=np.full((size,size),-1,np.int32);uvp=UV*size
    import ctypes,subprocess,os
    if not os.path.exists('ras.so'):
        open('ras.c','w').write('''#include <math.h>
void ras(int n,const double*t,int S,int*fid,float*bc){for(int k=0;k<n;k++){const double*a=t+6*k;double x0=a[0],y0=a[1],x1=a[2],y1=a[3],x2=a[4],y2=a[5];double d=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(fabs(d)<1e-12)continue;
int ax=floor(fmin(x0,fmin(x1,x2))-1),bx=ceil(fmax(x0,fmax(x1,x2))+1),ay=floor(fmin(y0,fmin(y1,y2))-1),by=ceil(fmax(y0,fmax(y1,y2))+1);
for(int y=ay<0?0:ay;y<by&&y<S;y++)for(int x=ax<0?0:ax;x<bx&&x<S;x++){double px=x+.5,py=y+.5;double b=((px-x0)*(y2-y0)-(x2-x0)*(py-y0))/d,c=((x1-x0)*(py-y0)-(px-x0)*(y1-y0))/d,e=1-b-c;double m=fmin(b,fmin(c,e));if(m>=-1e-6){fid[y*S+x]=k;bc[2*(y*S+x)]=b;bc[2*(y*S+x)+1]=c;}}}}''')
        subprocess.check_call('gcc -O3 -shared -fPIC ras.c -o ras.so -lm',shell=True)
    L=ctypes.CDLL('./ras.so');bc=np.zeros((size,size,2),np.float32);t=uvp[FI].reshape(-1,6).copy();L.ras(len(FI),t.ctypes.data_as(ctypes.c_void_p),size,fid.ctypes.data_as(ctypes.c_void_p),bc.ctypes.data_as(ctypes.c_void_p))
    m=fid>=0;k=fid[m];b=bc[m].astype(np.float64);w=np.stack([1-b.sum(1),b[:,0],b[:,1]],1);g=FI[k];p=(PP[g]*w[...,None]).sum(1);nn=unit((NN[g]*w[...,None]).sum(1))
    D=.02;ra=np.concatenate([p+nn*D,-nn],1).astype(np.float32);H=S.cast_rays(T(ra));t=H['t_hit'].numpy();C=S.compute_closest_points(T(p.astype(np.float32)));cp=np.linalg.norm(C['points'].numpy()-p,axis=1);use=np.isfinite(t)&(np.abs(t-D)<np.maximum(.004,cp*2.5))
    pi=np.where(use,H['primitive_ids'].numpy(),C['primitive_ids'].numpy());pu=np.where(use[:,None],H['primitive_uvs'].numpy(),C['primitive_uvs'].numpy());print('texels',m.mean(),'ray',use.mean(),'dist',np.percentile(cp,[50,99]))
    hw=np.stack([1-pu.sum(1),pu[:,0],pu[:,1]],1);hf=F[pi];huv=(U[hf]*hw[...,None]).sum(1);hn=unit((N[hf]*hw[...,None]).sum(1))
    def bil(im,uv):
        h,wd=im.shape[:2];return cv2.remap(im,(uv[:,0]*wd-.5).astype(np.float32).reshape(-1,1024) if 0 else (uv[:,0]*wd-.5).astype(np.float32)[None].reshape(1,-1)[:, :],(uv[:,1]*h-.5).astype(np.float32)[None],cv2.INTER_LINEAR) if 0 else samp(im,uv)
    def fil(im): return cv2.resize(im,(size,size),interpolation=cv2.INTER_AREA) if im.shape[0]>size else im
    # high-res normal in object space (glTF: green up in v-down uv, bitangent = -d/dv)
    a0,a1,s0,s1=tb(V,U,hf);ht,hb=frame(a0,a1,s0,s1,hn);nm=samp(nor,huv)[:,::-1].astype(np.float64)/127.5-1
    wn=unit(ht*nm[:,:1]-hb*nm[:,1:2]+hn*nm[:,2:]);wn=np.where(((wn*hn).sum(1)<0)[:,None],hn,wn)
    q0,q1,s0,s1=tb(PP,UV,g);lt,lb=frame(q0,q1,s0,s1,nn)
    tx=unit(lt);ty=-unit(lb);nl=np.stack([(wn*tx).sum(1),(wn*ty).sum(1),np.maximum((wn*nn).sum(1),.05)],1);nl=unit(nl)
    def fill(vals):
        im=np.zeros((size,size,3),np.uint8);im[m]=vals;mm=m.astype(np.uint8);out=im.copy()
        for _ in range(8):
            c_=cv2.blur(out.astype(np.float32)*mm[...,None],(3,3));w_=cv2.blur(mm.astype(np.float32),(3,3));e=(mm==0)&(w_>0);out[e]=(c_[e]/w_[e][:,None]);mm[e]=1
        return out
    IC=fill(samp(col,huv));IM=fill(samp(mr,huv));IN=fill(np.clip((nl[:,::-1]*.5+.5)*255,0,255));
    for n_,i_ in(('c',IC),('m',IM),('n',IN)): cv2.imwrite(f'{name}_{n_}.png',i_)
    np.savez(name+'_tx.npz',m=m,p=p.astype(np.float32),n=nn.astype(np.float32));np.savez(name+'.npz',P=PP,N=NN,U=UV,F=FI,src=VI)
    return PP,FI,UV,IC
hi=make(70000,2048,'hi');lo=make(30000,2048,'lo')
o=[]
for P,f,uv,c in(hi,lo): s=scene(P,f);o.append(np.hstack([view(s,P,f,uv,c,0),view(s,P,f,uv,c,0,(0,.55,0),.42,w=600),view(s,P,f,uv,c,0,(0,.55,0),.42,w=600,clay=True),view(s,P,f,uv,c,180)]))
cv2.imwrite('/tmp/r3.jpg',np.vstack(o));cv2.imwrite('/tmp/r4.jpg',cv2.resize(cv2.imread('hi_c.png'),(900,900)))
