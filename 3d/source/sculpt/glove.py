# Greenape's gloved hand round a spray can, sculpted as a distance field in the can's own space (+y up the can, +z away from the eye, right hand, x<0 = outer side).
# Output: web/glove.glb with hand_leather, hand_skin, hand_trim, hand_metal (each with a "lift" morph for the index finger) and cuff_*.
import numpy as np,json,struct,sys
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter,map_coordinates
import fast_simplification as fs
H=float(sys.argv[1]) if len(sys.argv)>1 else .0017
A=lambda *p:np.array(p,float);U=lambda v:v/np.linalg.norm(v)
# ---- skeleton
W=A(-.085,-.165,-.225);RY=np.radians(24)
def ry(p):c,q=np.cos(RY),np.sin(RY);return A(p[0]*c-p[2]*q,p[1],p[2]*c+p[0]*q)
F={'index':dict(j=[ry(A(-.106,.036,-.040)),ry(A(-.104,.140,-.032)),A(-.052,.212,-.036),A(-.003,.1830,-.003)],r=[.0345,.0315,.0295,.0245],cut=(0,.66)),
 'mid':dict(j=[ry(A(-.118,-.012,-.022)),ry(A(-.062,-.016,.073)),ry(A(.026,-.018,.091)),ry(A(.072,-.020,.054))],r=[.0345,.0320,.0300,.0258],cut=(0,.74)),
 'ring':dict(j=[ry(A(-.116,-.064,-.022)),ry(A(-.061,-.068,.072)),ry(A(.026,-.070,.090)),ry(A(.070,-.072,.054))],r=[.0328,.0304,.0284,.0245],cut=(0,.74)),
 'pinky':dict(j=[ry(A(-.104,-.108,-.034)),ry(A(-.062,-.112,.060)),ry(A(.014,-.114,.085)),ry(A(.056,-.115,.058))],r=[.0290,.0268,.0250,.0218],cut=(0,.74)),
 'thumb':dict(j=[A(-.028,-.112,-.165),A(.030,-.060,-.126),A(.086,-.010,-.072),A(.104,.028,-.012)],r=[.0430,.0365,.0345,.0300],cut=(1,.30))}
lo,hi=A(-.205,-.265,-.325),A(.165,.262,.150);N=np.ceil((hi-lo)/H).astype(int)+1;ax=[(lo[i]+H*np.arange(N[i])).astype(np.float32) for i in range(3)];X,Y,Z=np.meshgrid(*ax,indexing='ij');print('grid',N,X.size/1e6,'M')
def dot(p,d):return (X-p[0])*d[0]+(Y-p[1])*d[1]+(Z-p[2])*d[2]
def cone(a,b,ra,rb,bias=0):
    d=b-a;L=d@d;t=np.clip(dot(a,d)/L,0,1);return np.sqrt((X-a[0]-t*d[0])**2+(Y-a[1]-t*d[1])**2+(Z-a[2]-t*d[2])**2)-(ra+(rb-ra)*t+bias*np.sin(np.pi*t)),t
def sph(c,r):return np.sqrt((X-c[0])**2+(Y-c[1])**2+(Z-c[2])**2)-r
def ell(c,rad,R):
    q=[dot(c,R[i])/rad[i] for i in range(3)];k=np.sqrt(q[0]**2+q[1]**2+q[2]**2);return (k-1)*min(rad)
def smin(a,b,k):h=np.maximum(k-abs(a-b),0)/k;return np.minimum(a,b)-h*h*k*.25
smax=lambda a,b,k:-smin(-a,-b,k)
def side(f):   # the finger's own plane: n is its hinge axis, out(i) points to the back of phalanx i
    j=F[f]['j'];n=U(np.cross(j[2]-j[1],j[3]-j[2]));return n
def outv(f,i):
    j=F[f]['j'];d=U(j[i+1]-j[i]);n=side(f);o=np.cross(n,d);ctr=(j[0]+j[3])/2;return U(o if o@((j[1]+j[2])/2-ctr)>0 else -o)
# ---- bare hand
def finger(f,a=0,b=3,grow=0.):
    j,r=F[f]['j'],F[f]['r'];D=None
    for i in range(a,b):
        d,t=cone(j[i],j[i+1],r[i]+grow,r[i+1]+grow,-.0016 if i<2 else -.0004)
        D=d if D is None else smin(D,d,.010)
    for i in range(max(a,1),min(b,3)):   # knuckles stand proud on the back of the finger
        D=smin(D,sph(j[i]+outv(f,i)*.0035,r[i]*.985+grow),.010)
    if b==3:   # soft pad under the tip
        D=smin(D,sph(j[3]-outv(f,2)*.0016-U(j[3]-j[2])*.006,r[3]*1.02+grow),.008)
    return D
can=np.maximum(np.sqrt(X**2+Z**2)-.0612,Y-.125);dome=np.sqrt((X/1.0)**2+((Y-.118)/.55)**2+Z**2)-.060;CAN=np.minimum(can,dome)
def palm(grow):
    D=None
    for k,(f,ra) in enumerate((('index',.046),('mid',.050),('ring',.047),('pinky',.042))):
        d,_=cone(W+A(.012-.008*k,.020-.014*k,.012),F[f]['j'][0],ra+grow,F[f]['r'][0]*1.10+grow);D=d if D is None else smin(D,d,.030)
    t,_=cone(W+A(.030,.012,.020),F['thumb']['j'][0]+A(.006,.010,.010),.046+grow,.045+grow);D=smin(D,t,.040)
    web,_=cone(F['thumb']['j'][1]+A(-.018,-.006,.010),F['index']['j'][0]+A(.012,-.020,-.016),.021+grow,.023+grow);D=smin(D,web,.034)   # the web between thumb and index
    hy,_=cone(W+A(-.018,-.016,.030),F['pinky']['j'][0]+A(.004,-.008,.000),.040+grow,.028+grow);D=smin(D,hy,.030)
    return D
def cutpos(f):i,t=F[f]['cut'];j=F[f]['j'];return j[i]+(j[i+1]-j[i])*t,U(j[i+1]-j[i]),F[f]['r'][i]+(F[f]['r'][i+1]-F[f]['r'][i])*t
LE=.0044
# ---- glove
G=palm(LE)
# the fingers meet the palm one at a time so the creases between them stay
for f in F:
    d=finger(f,0,3,LE);p,n,r=cutpos(f);d=np.maximum(d,np.minimum(dot(p,n),np.sqrt((X-p[0])**2+(Y-p[1])**2+(Z-p[2])**2)-0 if 0 else dot(p,n)))
    G=smin(G,d,.016 if f!='thumb' else .026)
    q=dot(p,n);rad=np.sqrt(np.maximum((X-p[0])**2+(Y-p[1])**2+(Z-p[2])**2-q*q,0));G=smin(G,np.sqrt((rad-(r+.0016))**2+(q+.0015)**2)-.0032,.0024)   # rolled hem
# his gloves have a round hole over every knuckle and a window of green fur on the back of the hand
back=U(A(-.50,.52,-.70));HOLES=[]
pal=palm(LE);
def surf(D,c,o):   # from a point inside, walk out along o to the surface
    f=sampler(D);t=np.linspace(0,.09,181);v=f(c+t[:,None]*o);i=int(np.argmax(v>0));return c+o*t[i]
def sampler(D):
    def f(p):
        q=((np.atleast_2d(p)-lo)/H).T;return map_coordinates(D,q,order=1,mode='nearest')
    return f
for f in('index','mid','ring','pinky'):
    j=F[f]['j'];o=U(outv(f,0)+(back*.55 if f!='index' else A(.10,.35,-1.0)*1.5));HOLES.append((surf(G,j[0],o),o,F[f]['r'][0]*.50,f))
mc=(W*.42+F['mid']['j'][0]*.18+F['index']['j'][0]*.40);WO=U(A(-.16,.46,-.87));WC=surf(G,mc,WO);WD=U((F['mid']['j'][0]+F['index']['j'][0])/2-W);WD=U(WD-WO*(WD@WO));WN=np.cross(WO,WD);WS=(.0330,.0235)
def rim(c,o,r):q=dot(c,o);return q,np.sqrt(np.maximum((X-c[0])**2+(Y-c[1])**2+(Z-c[2])**2-q*q,0))-r
def window(grow=0.):
    u,w,q=dot(WC,WD),dot(WC,WN),dot(WC,WO);a=np.maximum(abs(u)-(WS[0]-.008),0);b=np.maximum(abs(w)-(WS[1]-.008),0);return np.sqrt(a*a+b*b)-.008-grow,q
for c,o,rr,f in HOLES:
    q,e=rim(c,o,rr);d=np.where(abs(q)<.022,e,9.).astype(np.float32);G=smax(G,-d,.0022);G=smin(G,np.sqrt((e-.0022)**2+np.minimum(abs(q-.0005),.03)**2)-.0030,.0026)
e,q=window();G=smax(G,-np.where(abs(q)<.024,e,9.).astype(np.float32),.0022)
# seams: a groove down both sides of every finger and round the thumb, and two darts on the back of the hand
SEAM=[]   # polylines, in rough position, pushed to the surface afterwards
for f in F:
    j=F[f]['j'];n=side(f);p,nn,_=cutpos(f)
    for s in(1,-1):
        pts=[];a0=.34 if f!='thumb' else .05
        for t in np.linspace(a0,F[f]['cut'][1]-.07 if F[f]['cut'][0]==0 else 1,12):pts.append(j[0]+(j[1]-j[0])*t+n*s*.05)
        if F[f]['cut'][0]==1:
            for t in np.linspace(.08,F[f]['cut'][1]-.10,4):pts.append(j[1]+(j[2]-j[1])*t+n*s*.05)
        SEAM.append((f,pts))
for c,o,rr,f in HOLES:
    u=U(np.cross(o,A(.2,.9,.3)));w=np.cross(o,u);SEAM.append(('hole',[c+o*.004+(u*np.cos(a)+w*np.sin(a))*(rr+.0092) for a in np.linspace(0,2*np.pi,26)]))
SEAM.append(('hole',[WC+WO*.005+WD*(WS[0]+.006)*np.sign(np.cos(a))*abs(np.cos(a))**.45+WN*(WS[1]+.006)*np.sign(np.sin(a))*abs(np.sin(a))**.45 for a in np.linspace(0,2*np.pi,44)]))
def grad(D):
    f=sampler(D);e=H*.9
    def g(p):
        p=np.atleast_2d(p);v=np.stack([f(p+np.eye(3)[i]*e)-f(p-np.eye(3)[i]*e) for i in range(3)],1);return v/np.maximum(np.linalg.norm(v,axis=1,keepdims=True),1e-9)
    return g
def push(D,pts,it=60):
    f,g=sampler(D),grad(D);p=np.array(pts,float)
    for _ in range(it):p-=g(p)*np.clip(f(p),-.006,.006)[:,None]*.8
    return p
G=smax(G,-(CAN-.0004),.0015)
G0=G.copy();LINES=[(k,push(G0,pts)) for k,pts in SEAM]
def resample(p,st):
    L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];n=max(2,int(L[-1]/st));s=np.linspace(0,L[-1],n);return np.stack([np.interp(s,L,p[:,i]) for i in range(3)],1)
def near(p,r):   # distance to a polyline, only in a thin box round it
    D=np.full(X.shape,9.,np.float32);q=resample(p,.0022)
    for a in q:
        i0=np.maximum(((a-r-lo)/H).astype(int),0);i1=np.minimum(((a+r-lo)/H).astype(int)+2,N);s=tuple(slice(i0[k],i1[k]) for k in range(3));D[s]=np.minimum(D[s],np.sqrt((X[s]-a[0])**2+(Y[s]-a[1])**2+(Z[s]-a[2])**2))
    return D
for k,p in LINES:G=G+.0017*np.exp(-(near(p,.006)/.0017)**2)
# folds where leather bunches: inside of the bend, across the thumb web, and at the wrist
def folds(c,d,wd,lam,amp,R=.05):
    q=dot(c,d)+.003*np.sin(70*(X+Z));return amp*np.exp(-(q/wd)**2)*np.exp(-np.maximum(sph(c,R),0)/.010)*np.sin(q*2*np.pi/lam)
t=F['thumb']['j'];G=G+folds(t[1]-A(0,.004,0),U(t[2]-t[0]),.022,.0105,.0013,.040)+folds(W+A(.01,.03,.03),U(F['mid']['j'][0]-W),.040,.0150,.0017,.070)
rng=np.random.default_rng(4);nz=gaussian_filter(rng.normal(size=X.shape).astype(np.float32),.010/H);G=G+.0009*nz/nz.std()
# ---- skin: only the fingertips show
SK=None;NAIL=[]
for f in F:
    p,n,r=cutpos(f);ia=F[f]['cut'][0];d=np.maximum(finger(f,ia,3),-(dot(p,n)+.016));j=F[f]['j'];o=outv(f,2);dd=U(j[3]-j[2]);nn=np.cross(dd,o)
    for jj in((1,2) if ia==0 else (2,)):   # ape knuckles: deep stacked wrinkles on the back, one fold inside
        o1=U(outv(f,jj-1)+outv(f,jj));ax_=U(U(j[jj+1]-j[jj])+U(j[jj]-j[jj-1]));bk=np.clip(dot(j[jj],o1)/.014,0,1);loc=np.exp(-np.maximum(sph(j[jj],F[f]['r'][jj]*1.9),0)/.004);q=dot(j[jj],ax_)+.0011*np.sin(dot(j[jj],np.cross(o1,ax_))*210)
        for s_,a_ in((-.0125,.55),(-.0078,.9),(-.0028,1.25),(.0024,1.25),(.0074,.9),(.0120,.55)):d=d+.0017*a_*bk*loc*np.exp(-((q-s_)/.0015)**2)
        d=d-.0016*bk*loc*np.exp(-(q/.011)**2);d=d+.0024*np.clip(-dot(j[jj],o1)/.012,0,1)*loc*np.exp(-(q/.0020)**2)
    R_=F[f]['r'][3];c=j[3]+o*(R_*.60)+dd*(R_*.18);rad=(R_*.86,R_*.52,R_*.70);e=ell(c,rad,(dd,o,nn))
    d=np.maximum(d,-(abs(e)-.0009)*1.0-.0000) if 0 else d+.0016*np.exp(-((e)/.0016)**2)*np.clip(dot(c-o*R_*.1,o)/.003,0,1)   # the fold round the nail
    plate=np.maximum(e+.0010,-(dot(c,o)-R_*.16));d=smin(d,plate,.0008);NAIL.append((c,rad,(dd,o,nn),o,R_));SK=d if SK is None else np.minimum(SK,d)
for c,o,rr,f in HOLES:
    k=sph(F[f]['j'][0]+o*.0005,np.linalg.norm(c-F[f]['j'][0])-.0016);q,e=rim(c,o,rr);u=U(np.cross(o,F[f]['j'][1]-F[f]['j'][0]))
    for s_ in(-.0085,-.0030,.0028,.0085):k=k+.0014*np.exp(-((dot(c,np.cross(o,u))-s_+.0010*np.sin(dot(c,u)*260))/.0013)**2)
    SK=np.minimum(SK,np.maximum(np.maximum(k,e-.0055),-(q+.016)))
SK=SK+.00055*gaussian_filter(rng.normal(size=X.shape).astype(np.float32),.0045/H)/max(1e-9,gaussian_filter(rng.normal(size=(60,60,60)).astype(np.float32),.0045/H).std())
SK=smax(SK,-(CAN-.0002),.0012)
i0=F['index']['j'];SK=np.maximum(SK,0.1590-Y+.0*X) if 0 else SK
# ---- index lift: how each point follows the finger when it leaves the cap
def rot(k,a):k=U(k);K=np.array([[0,-k[2],k[1]],[k[2],0,-k[0]],[-k[1],k[0],0]]);return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
def segd(p,a,b):d=b-a;t=np.clip((p-a)@d/(d@d),0,1);return np.linalg.norm(p-a-t[:,None]*d,axis=1),t
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def lift(p,n=None):
    j=F['index']['j'];hn=side('index');S=1
    if (rot(hn,.1)@(j[3]-j[2]))[1]<(j[3]-j[2])[1]:S=-1
    an=np.radians([2,6,12])*S;di=np.min([segd(p,j[i],j[i+1])[0] for i in range(3)],0);o=[]
    for f in('mid','ring'):o.append(segd(p,F[f]['j'][0],F[f]['j'][1])[0])
    o.append(segd(p,W,j[0])[0]);tj=F['thumb']['j'];o+=[segd(p,tj[i],tj[i+1])[0] for i in range(3)];o.append(segd(p,F['mid']['j'][1],F['mid']['j'][2])[0]);own=ss(-.006,.012,np.min(o,0)-di)
    w=[ss(-.016,.024,(p-j[0])@U(j[1]-j[0])),ss(-.015,.015,(p-j[1])@U(U(j[1]-j[0])+U(j[2]-j[1]))),ss(-.012,.012,(p-j[2])@U(U(j[2]-j[1])+U(j[3]-j[2])))];w=[own*q for q in w]
    q=p.copy();m=None if n is None else n.copy()
    for i in(2,1,0):R=rot(hn,an[i]);a=(q-j[i])@R.T+j[i];q=q+(a-q)*w[i][:,None];
    if m is not None:
        for i in(2,1,0):a=m@rot(hn,an[i]).T;m=m+(a-m)*w[i][:,None]
        m/=np.linalg.norm(m,axis=1,keepdims=True)
    return q-p,(None if m is None else m-n)
# ---- meshes
def mesh(D,target):
    v,t,_,_=marching_cubes(D,0.,spacing=(H,)*3);v=v+lo;t=t[:,::-1]
    import trimesh
    m=trimesh.Trimesh(v,t,process=False);c=m.split(only_watertight=False);m=trimesh.util.concatenate([q for q in c if len(q.faces)>150]);v,t=np.asarray(m.vertices),np.asarray(m.faces)
    v,t=fs.simplify(v.astype(np.float32),t.astype(np.int32),target_reduction=max(0,1-target/len(t)),agg=3);f,g=sampler(D),grad(gaussian_filter(D,.5));v=v.astype(float)
    for _ in range(2):v-=g(v)*np.clip(f(v),-H,H)[:,None]*.7
    n=g(v);a=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]])
    if (np.einsum('ij,ij->i',a,n[t[:,0]])<0).mean()>.5:t=t[:,::-1]
    return v,n,t
def cavity(D,v,s):f=sampler(gaussian_filter(D,s/H)-D);return f(v)
OUT={}
v,n,t=mesh(G,18000);cv=cavity(G,v,.0035);cb=cavity(G,v,.012)
base=np.tile(A(.0250,.0212,.0215),(len(v),1))
wear=ss(.0003,.0016,cv)[:,None];dirt=ss(-.0001,-.0016,cv)[:,None];broad=ss(.000,.006,cb)[:,None];mot=(.5+.5*np.sin(v[:,0]*160+np.sin(v[:,1]*130)*2+v[:,2]*110))[:,None]
pt=ss(.35,.95,sampler(gaussian_filter(rng.normal(size=X.shape).astype(np.float32),.016/H)/gaussian_filter(rng.normal(size=(60,60,60)).astype(np.float32),.016/H).std())(v))[:,None];col=base*(1+.5*broad)*(.85+.3*mot);col=col*(1-.55*pt)+A(.066,.038,.027)*.55*pt;col=col*(1-wear*.8)+A(.150,.098,.072)*wear*.8;col*=1-.72*dirt;OUT['hand_leather']=(v,n,t,col)
v,n,t=mesh(SK,15000);cv=cavity(SK,v,.0025);col=np.tile(A(.500,.315,.262),(len(v),1))
for f in F:   # warmer towards the tip, paler on the pad
    j=F[f]['j'];d,tt=segd(v,j[2],j[3]);m=(np.linalg.norm(v-j[3],axis=1)<.06)&(d<.04);k=(ss(.3,1,tt)*m)[:,None];col=col*(1-.45*k)+A(.54,.29,.240)*.45*k;o=outv(f,2);pk=(m*ss(0,.016,-(v-j[3])@o))[:,None];col=col*(1-.35*pk)+A(.56,.36,.29)*.35*pk
for f in F:   # his skin greys over the joints, like his face
    for jj in(1,2):q=F[f]['j'][jj];k=(ss(1.5,.75,np.linalg.norm(v-q-outv(f,jj-1)*F[f]['r'][jj]*.8,axis=1)/F[f]['r'][jj]))[:,None];col=col*(1-.55*k)+A(.300,.190,.168)*.55*k
mt=(.5+.5*np.sin(v[:,0]*230+np.sin(v[:,1]*170+v[:,2]*140)*2.2))[:,None];col*=.90+.16*mt;col*=1-.70*ss(0,-.0010,cv)[:,None];col*=1+.22*ss(.0004,.0016,cv)[:,None]
# nails: smooth plates, paler at the free edge
def nail(c,rad,R,o,r,nr=7,ns=26):
    V,Nn,C,T=[],[],[],[];e=2.7
    for i in range(nr+1):
        q=i/nr
        for k in range(ns):
            a=k/ns*2*np.pi;ca,sa=np.cos(a),np.sin(a);m=(abs(ca)**e+abs(sa)**e)**(-1/e);u,w=q*ca*m,q*sa*m;hh=np.sqrt(max(0,1-.80*w*w-.50*u*u))
            V.append(c-R[0]*rad[0]*.10+R[0]*rad[0]*.74*u+R[2]*rad[2]*.90*w+o*(rad[1]*hh+.0002-.0022*(q>.99)));Nn.append(U(R[0]*.50*u/rad[0]+R[2]*.80*w/rad[2]*1.2+o*hh/rad[1]))
            tip=ss(.50,.72,u);C.append(A(.085,.052,.042)*(1-tip)+A(.235,.195,.155)*tip if q<.99 else A(.05,.03,.026))
    for i in range(nr):
        for k in range(ns):a,b=i*ns+k,i*ns+(k+1)%ns;T+=[[a,a+ns,b],[b,a+ns,b+ns]]
    return np.array(V),np.array(Nn),np.array(T),np.array(C)
parts=[(v,n,t,col)]
for a in NAIL:
    V,Nn,T,C=nail(*a);f=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);fl=np.einsum('ij,ij->i',f,Nn[T[:,0]]+Nn[T[:,1]]+Nn[T[:,2]])<0;T[fl]=T[fl][:,::-1];parts.append((V,Nn,T,C))
o_=0;T_=[]
for q in parts:T_.append(q[2]+o_);o_+=len(q[0])
v,n,t,col=np.concatenate([q[0] for q in parts]),np.concatenate([q[1] for q in parts]),np.concatenate(T_),np.concatenate([q[3] for q in parts])
OUT['hand_skin']=(v,n,t,col)
# trim: thread and piping. metal: studs.
def capsule(a,b,r,seg=6):
    d=b-a;L=np.linalg.norm(d);d=d/L;u=U(np.cross(d,A(.3,.9,.2)));w=np.cross(d,u);V,Nn,T=[],[],[];prof=[(-r*.8,.25*r),(0,r),(L,r),(L+r*.8,.25*r)]
    for h,q in prof:
        for k in range(seg):c=np.cos(k/seg*2*np.pi)*u+np.sin(k/seg*2*np.pi)*w;V.append(a+d*h+c*q);Nn.append(U(c+d*(-.8 if h<0 else .8 if h>L else 0)))
    for i in range(len(prof)-1):
        for k in range(seg):p,q=i*seg+k,i*seg+(k+1)%seg;T+=[[p,q,p+seg],[q,q+seg,p+seg]]
    return np.array(V),np.array(Nn),np.array(T)
def merge(L):
    V,Nn,T,C=[],[],[],[];o=0
    for (v,n,t),c in L:V.append(v);Nn.append(n);T.append(t+o);C.append(np.tile(c,(len(v),1)));o+=len(v)
    V,Nn,T,C=np.concatenate(V),np.concatenate(Nn),np.concatenate(T),np.concatenate(C);a=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);fl=np.einsum('ij,ij->i',a,Nn[T[:,0]]+Nn[T[:,1]]+Nn[T[:,2]])<0;T[fl]=T[fl][:,::-1];return V,Nn,T,C
THREAD=A(.175,.165,.160);gs,gg=sampler(G),grad(gaussian_filter(G,1.));L=[]
for k,p in LINES:
    q=resample(p,.0068);nr=gg(q);tg=np.gradient(q,axis=0);tg/=np.linalg.norm(tg,axis=1,keepdims=True)+1e-9;sd=np.cross(nr,tg)
    for s in((1,-1) if k in('index','thumb') else (1,)):
        c=push(G,q+sd*s*.0034,20);
        for a,tt,nn in zip(c,tg,gg(c)):
            if np.sqrt(a[0]**2+a[2]**2)<.0635 and a[1]<.13:continue
            L.append((capsule(a-tt*.0019+nn*.0002,a+tt*.0019+nn*.0002,.00095,4),THREAD))
# pink paint, as on his arms: blobs and runs laid on the surface
PINK=A(.95,.030,.42)
def splat(c,o,R,seed,D,arms=9):
    g=np.random.default_rng(seed);u=U(np.cross(o,A(.3,.8,.2)));w=np.cross(o,u);ns=64;a=np.linspace(0,2*np.pi,ns,endpoint=False);rr=np.full(ns,.62)+.07*np.sin(3*a+seed)+.05*np.sin(5*a+2*seed)
    for _ in range(arms):b=g.uniform(0,2*np.pi);rr+=g.uniform(.15,.85)*np.exp(-((np.angle(np.exp(1j*(a-b))))/g.uniform(.07,.14))**2)
    V=[c];T=[];K=5
    for i in range(1,K+1):V+=[c+(u*np.cos(q)+w*np.sin(q))*R*x*i/K for q,x in zip(a,rr)]
    for k in range(ns):T.append([0,1+k,1+(k+1)%ns])
    for i in range(K-1):
        for k in range(ns):p,q=1+i*ns+k,1+i*ns+(k+1)%ns;T+=[[p,p+ns,q],[q,p+ns,q+ns]]
    V=push(D,np.array(V),40);n=grad(gaussian_filter(D,1.))(V);V=V+n*.0009;return V,n,np.array(T)
def dots(c,o,R,seed,D,m):
    g=np.random.default_rng(seed);u=U(np.cross(o,A(.3,.8,.2)));w=np.cross(o,u);out=[]
    for _ in range(m):b,q=g.uniform(0,6.28),g.uniform(1.1,2.3)*R;out.append(splat(push(D,[c+(u*np.cos(b)+w*np.sin(b))*q],60)[0],o,g.uniform(.0016,.0044),int(g.integers(999)),D,2))
    return out
tb=F['thumb']['j'];c1=surf(G,tb[0]*.45+tb[1]*.55,U(A(.25,.62,-.74)));L.append((splat(c1,U(A(.25,.62,-.74)),.0175,3,G),PINK));L+=[(q,PINK) for q in dots(c1,U(A(.25,.62,-.74)),.018,5,G,9)]
ix=F['index']['j'];o2=U(A(.1,.25,-.95));c2=surf(G,ix[0]*.62+ix[1]*.38,o2);L.append((splat(c2,o2,.0100,8,G,7),PINK));L+=[(q,PINK) for q in dots(c2,o2,.011,6,G,6)]
o3=U(A(-.2,.5,-.85));c3=surf(SK,ix[1]*.35+ix[2]*.65,o3);L+=[(q,PINK) for q in dots(c3,o3,.0075,11,SK,7)]
OUT['hand_trim']=merge(L)
def stud(c,o,d,r,h,n=4):
    u=U(d-o*(d@o));w=np.cross(o,u);V,Nn,T=[],[],[];rings=[(1.0,-.002),(1.0,.0012),(.86,.0020),(.10,h)]
    P=[[c+o*z+(np.cos((k+.5)/n*2*np.pi)*u+np.sin((k+.5)/n*2*np.pi)*w)*r*q for k in range(n)] for q,z in rings]
    for i in range(3):
        for k in range(n):
            a,b,e,f=P[i][k],P[i][(k+1)%n],P[i+1][(k+1)%n],P[i+1][k];m=U(np.cross(b-a,f-a));m=m if m@((a+b+e+f)/4-c-o*.0)>0 or m@o>0 else -m;s=len(V);V+=[a,b,e,f];Nn+=[m]*4;T+=[[s,s+1,s+2],[s,s+2,s+3]]
    s=len(V);V+=P[3];Nn+=[o]*n;T+=[[s,s+k,s+k+1] for k in range(1,n-1)];return np.array(V),np.array(Nn),np.array(T)
CH=A(.66,.67,.70)
def spike(c,o,r,h,n=10):
    u=U(np.cross(o,A(.31,.2,.9)));w=np.cross(o,u);V,Nn,T=[],[],[];prof=[(1.10,-.004),(1.12,.0030),(.98,.0052),(.90,.0058),(.52,h*.52),(.16,h*.92),(.0,h)];P=np.array(prof);d=np.gradient(P*A(r,1),axis=0)
    for (q,z),g in zip(prof,d):
        for k in range(n):a=k/n*2*np.pi;e=np.cos(a)*u+np.sin(a)*w;V.append(c+o*z+e*r*q);Nn.append(U(e*g[1]-o*g[0]+e*1e-6))
    for i in range(len(prof)-1):
        for k in range(n):a,b=i*n+k,i*n+(k+1)%n;T+=[[a,b,a+n],[b,b+n,a+n]]
    return np.array(V),np.array(Nn),np.array(T)
# ---- fur: pointed clumps like the ones on his arms, dark at the root
def tuft(c,o,d,L_,w,g,bend=.35):
    sd=U(np.cross(o,d));V,Nn,C,T=[],[],[],[];K=5;tw=g.uniform(-.25,.25);hue=g.uniform(0,1);tip=A(.190,.235,.060)*(1-hue)+A(.110,.165,.042)*hue;root=A(.040,.064,.017)
    for i in range(K):
        t=i/(K-1);p=c+d*L_*t+o*(L_*(bend*t-.30*t*t)+.0012)+sd*L_*tw*t*t;ww=w*(1-t**1.7)*(.75+.5*np.sin(np.pi*min(1,t*1.4)))+1e-5
        for k,(a,b) in enumerate(((-1,-.1),(0,.55),(1,-.1))):V.append(p+sd*ww*a+o*ww*b);Nn.append(U(o+sd*a*.75+d*.12));C.append(root*(1-t**.7)+tip*t**.7*(1.25 if k==1 else .85))
    for i in range(K-1):
        for k in(0,1):a=i*3+k;T+=[[a,a+1,a+3],[a+1,a+4,a+3]]
    return np.array(V),np.array(Nn),np.array(T),np.array(C)
def mergec(L):
    o=0;T=[]
    for q in L:T.append(q[2]+o);o+=len(q[0])
    V,Nn,T=np.concatenate([q[0] for q in L]),np.concatenate([q[1] for q in L]),np.concatenate(T);f=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);fl=np.einsum('ij,ij->i',f,Nn[T[:,0]]+Nn[T[:,1]]+Nn[T[:,2]])<0;T[fl]=T[fl][:,::-1];return V,Nn,T,np.concatenate([q[3] for q in L])
e,q=window(.004);BD=np.maximum(np.maximum(palm(-.0004),e),-(q+.018));v,n,t=mesh(BD,900);FU=[(v,n,t,np.tile(A(.050,.075,.020),(len(v),1)))];g=np.random.default_rng(2);bs=sampler(palm(-.0004))
for a in np.arange(-WS[0]-.001,WS[0]-.003,.0062):
    for b in np.arange(-WS[1]+.001,WS[1],.0056):
        c=push(BD,[WC+WD*(a+g.uniform(-.002,.002))+WN*(b+g.uniform(-.002,.002))],25)[0];FU.append(tuft(c-WO*.0008,WO,U(WD+WN*(.30*np.sin(a*90+b*60)+g.uniform(-.14,.14))),g.uniform(.0200,.0290),g.uniform(.0050,.0076),g,.30))
for f in F:   # fur spilling out of the glove on to the back of each finger
    p0,n0,r0=cutpos(f);i0_=F[f]['cut'][0];o=outv(f,i0_) if f!='thumb' else U(outv(f,1)+A(.0,.35,-.9));w=np.cross(n0,o);j=F[f]['j'];nx=U(j[i0_+1]-j[i0_])
    for row,(off,cnt,ln) in enumerate(((-.0040,15,.0260),(.0030,11,.0200))):
        for a in np.linspace(-1.15,1.15,cnt):
            a=a+g.uniform(-.07,.07);d0=U(o*np.cos(a)+w*np.sin(a));c=push(SK,[p0+n0*(off+g.uniform(-.0015,.0015))+d0*(r0+.002)],30)[0]
            if np.hypot(c[0],c[2])<.068 and c[1]<.14:continue
            FU.append(tuft(c,d0,U(nx+w*np.sin(a)*.25*g.uniform(.3,1)+w*g.uniform(-.16,.16)),ln*g.uniform(.7,1.15)*(1-.35*abs(a)/1.15),g.uniform(.0036,.0054),g,.26))
OUT['hand_fur']=mergec(FU)
# ---- cuff: from the wrist back over the forearm. Own space: +y runs towards the elbow, +z is the back of the hand.
def lathe(prof,seg=56,rib=None):
    V,Nn,T=[],[],[];P=np.array(prof);d=np.gradient(P,axis=0)
    for i,(r,y) in enumerate(P):
        for k in range(seg):
            a=k/seg*2*np.pi;q=r*(1+.10*np.cos(a)**2-.04)+ (rib(a,y) if rib else 0);V.append([np.cos(a)*q,y,np.sin(a)*q]);Nn.append(U(A(np.cos(a)*d[i,1],-d[i,0],np.sin(a)*d[i,1])+1e-9))
    for i in range(len(P)-1):
        for k in range(seg):a,b=i*seg+k,i*seg+(k+1)%seg;T+=[[a,a+seg,b],[b,a+seg,b+seg]]
    return np.array(V),np.array(Nn),np.array(T)
def roundp(a,b,r0,r1,th,n=8):   # a padded band between heights a and b
    y=np.linspace(a,b,n);return [(r0+(r1-r0)*(q-a)/(b-a)+th*np.sin(np.pi*(q-a)/(b-a))**.55,q) for q in y]
fold=lambda a,y:.0016*np.sin(a*9+y*120)+.0011*np.sin(a*23-y*60)
CL=[(lathe([(.056,-.040),(.066,-.028),(.073,-.012),(.0765,.006),(.081,.026),(.086,.044),(.090,.060)],64,fold),A(.0250,.0212,.0215)),
    (lathe([(.084,.034),(.0935,.0335),(.0985,.0365),(.1000,.0410),(.1030,.056),(.1075,.078),(.1120,.100),(.1145,.1130),(.1135,.1175),(.1085,.1190),(.098,.1185)],72),A(.0205,.0172,.0175))]
OUT['cuff_leather']=merge(CL);rb=lambda y,o=0.:np.interp(y,[.036,.041,.056,.078,.100,.113],[.098,.100,.103,.1075,.112,.1145])+o
el=lambda a:(1+.10*np.cos(a)**2-.04);TR=[]
for y in(.0455,.1075):
    n=int(2*np.pi*rb(y)/.0085)
    for k in range(n):
        a=k/n*2*np.pi;da=.0026/rb(y);q=rb(y,.0006);p=lambda t:A(np.cos(t)*q*el(t),y,np.sin(t)*q*el(t));TR.append((capsule(p(a-da),p(a+da),.0012,4),THREAD))
OUT['cuff_trim']=merge(TR);ME=[]
for y,n,r_,h,off in((.0620,11,.0120,.034,0),(.0910,11,.0130,.038,.5)):
    for k in range(n):a=(k+off)/n*2*np.pi;o=U(A(np.cos(a),-.10,np.sin(a)));ME.append((spike(A(np.cos(a)*rb(y)*el(a),y,np.sin(a)*rb(y)*el(a)),o,r_,h),CH))
OUT['cuff_metal']=merge(ME);g=np.random.default_rng(9);FU=[]
for y,n,Lm,rr in((.110,46,.060,.090),(.122,44,.075,.088),(.140,40,.085,.085)):
    for k in range(n):a=(k+g.uniform(-.4,.4))/n*2*np.pi;o=A(np.cos(a),0,np.sin(a));FU.append(tuft(o*rr*el(a)+A(0,y,0),U(o+A(0,.15,0)),U(A(0,1,0)+A(-np.sin(a),0,np.cos(a))*g.uniform(-.3,.3)+o*.16),Lm*g.uniform(.75,1.2),g.uniform(.011,.017),g,.42))
OUT['cuff_fur']=mergec(FU)
# ---- write GLB
bins=[];views=[];acc=[];off=0
def add(a,ty,ct,target=None,mm=False):
    global off
    b=a.tobytes();b+=b'\0'*(-len(b)%4);views.append({'buffer':0,'byteOffset':off,'byteLength':len(b),**({'byteStride':4} if ct==5120 else {}),**({'target':target} if target else {})});bins.append(b);off+=len(b);acc.append({'bufferView':len(views)-1,'componentType':ct,'count':len(a) if ty!='SCALAR' else a.size,'type':ty,**({'min':a.min(0).tolist(),'max':a.max(0).tolist()} if mm else {}),**({'normalized':True} if ct in(5120,5121,5123) and ty!='SCALAR' else {})});return len(acc)-1
ms=[];nodes=[]
for k,(v,n,t,c) in OUT.items():
    n=n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9);i8=lambda a:np.concatenate([np.round(np.clip(a,-1,1)*127).astype(np.int8),np.zeros((len(a),1),np.int8)],1)
    at={'POSITION':add(v.astype(np.float32),'VEC3',5126,34962,True),'NORMAL':add(i8(n),'VEC3',5120,34962),'COLOR_0':add(np.round(np.c_[np.clip(c,0,1),np.ones(len(c))]*65535).astype(np.uint16),'VEC4',5123,34962)};pr={'attributes':at,'indices':add(t.astype(np.uint16 if len(v)<65536 else np.uint32).ravel(),'SCALAR',5123 if len(v)<65536 else 5125,34963)}
    if k.startswith('hand'):dp,dn=lift(v,n);pr['targets']=[{'POSITION':add(dp.astype(np.float32),'VEC3',5126,34962,True),'NORMAL':add(i8(dn),'VEC3',5120,34962)}];print('  lift max %.3f'%np.linalg.norm(dp,axis=1).max())
    ms.append({'name':k,'primitives':[pr],**({'weights':[0]} if 'targets' in pr else {})});nodes.append({'name':k,'mesh':len(ms)-1});print(k,len(v),'verts',len(t),'tris')
js=json.dumps({'asset':{'version':'2.0'},'scene':0,'scenes':[{'nodes':list(range(len(nodes)))}],'nodes':nodes,'meshes':ms,'accessors':acc,'bufferViews':views,'buffers':[{'byteLength':off}]},separators=(',',':')).encode();js+=b' '*(-len(js)%4);b=b''.join(bins)
open('/home/claude/g3d/web/glove.glb','wb').write(struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(b))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(b),b'BIN\0')+b);print('glb KB',(len(b)+len(js))//1024)
