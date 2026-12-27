from lib import *
import scipy.sparse as sp,scipy.sparse.linalg as sl,sys
J=dict(HIPC=(0,-.28,-.03),WA=(0,-.12,-.04),NE=(0,.47,-.06),SH=(.34,.33,-.10),EL=(.53,.02,-.12),WR=(.585,-.185,.02),HA=(.535,-.42,.06),FI=(.62,-.40,.06),HIP=(.15,-.28,-.02),KN=(.23,-.54,.0),AN=(.25,-.80,-.05),MO=(0,.475,.20))
json.dump(J,open('joints.json','w'))
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def weights(P,F,col):
    q=np.round(P*1e5).astype(np.int64);_,ix,inv=np.unique(q,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();p=P[ix];c=col[ix].astype(float);n=len(p);f=inv[F]
    x,y,z=p.T;s=np.where(x>=0,0,1);ax=np.abs(x);mx=c.max(1);sat=(mx-c.min(1))/np.maximum(mx,1);green=(c[:,1]>c[:,0]*1.12)&(c[:,1]>c[:,2]*1.12)&(mx>30);pink=(c[:,2]>c[:,1]*1.8)&(mx>90);fur=green|pink;dark=(mx<75)&~green
    lab=np.zeros(n,int);lab[y>-.17]=1
    # vest hem hangs lower than the belt line at the front straps, keep those with the hips
    head=(y>.447-.69*z)&(ax<.30);head&=~(dark&(z<.10)&(y<.57));head&=~((ax>.17)&(y<.50));lab[head]=2
    arm=(ax>np.where(y>.2,.33,.305))&(y>-.62);near=(ax>.26)&(ax<np.where(y>.17,.40,.325))&(y>-.12)&(y<.46);arm=np.where(near,fur&(ax>.285),arm);arm|=(ax>np.where(y<-.44,.42,.325))&(y<.16)&(y>-.62);arm&=~((y<-.44)&(ax<.42))&(ax>.26)&~((y<-.12)&(ax<.325));arm&=~((y>.36)&dark)
    ar=np.where(y>.02,3,4);ar=np.where(y<-.15,5,ar);lab=np.where(arm,ar,lab);fing=arm&(y<-.395)&~((ax<.525)&(y>-.47)&(z>.06));lab=np.where(fing,14,lab)
    leg=(y<-.26)&~arm;lab=np.where(leg,np.where(y>-.54,10,np.where(y>-.83,11,16)),lab)
    # soft fields across joints
    K=18;W0=np.zeros((n,K));W0[np.arange(n),lab]=1
    a=arm
    def mix(m,lo,hi,t): W0[m]=0;W0[m,lo]=1-t[m];W0[m,hi]=t[m]
    d_el=(p*[1,1,1]-0)[:,1];t=ss(.13,-.08,y);m=a&(y>-.08);mix(m,3,4,t);t=ss(-.12,-.19,y);m=a&(y<=-.08)&(y>-.30);mix(m,4,5,t)
    m=leg|((lab==0)&(y<=-.2)&~a);side=ss(.015,.06,ax);t=ss(-.20,-.37,y)*side;m1=m&(y>-.42);mix(m1,0,10,t);t=ss(-.46,-.62,y);m2=m&(y<=-.42)&(y>-.70);mix(m2,10,11,t);t=ss(-.76,-.86,y);m3=m&(y<=-.70);mix(m3,11,16,t)
    t=ss(-.20,-.13,y);m=(lab<2)&(y>-.20)&(y<-.10)&~dark;mix(m,0,1,t)
    # graph diffusion: strong near seams only
    e=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);e=np.unique(np.sort(e,1),axis=0);e=e[e[:,0]!=e[:,1]];l=np.linalg.norm(p[e[:,0]]-p[e[:,1]],axis=1);k=1/np.maximum(l,.002)
    A=sp.coo_matrix((np.r_[k,k],(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(n,n)).tocsr();D=np.asarray(A.sum(1)).ravel();A=sp.diags(1/np.maximum(D,1e-9))@A
    sm=np.zeros(n);d=np.linalg.norm(np.stack([ax,y,z],1)-J['SH'],axis=1);sm=np.maximum(sm,ss(.26,.12,d)*np.where(fur|((lab==1)&~dark&(ax<.27)),1,0));sm=np.maximum(sm,((lab==2)|(lab==1))*ss(.10,.02,np.abs(y-(.447-.69*z)))*(ax<.24)*~dark);sm=np.maximum(sm,((lab==14)|(lab==5))*ss(.06,.02,np.abs(y+.395)));sm=np.maximum(sm,(~a)*(y<-.17)*(y>-.42)*.8*~(y>-.2))
    W=W0.copy()
    for _ in range(26): W=W*(1-.75*sm[:,None])+(A@W)*(.75*sm[:,None])
    W=W/W.sum(1,keepdims=True)
    # mirror indices
    mir={3:6,4:7,5:8,10:12,11:13,14:15,16:17};R=s==1
    for l_,r_ in mir.items(): W[R,r_]=W[R,l_];W[R,l_]=0
    o=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,o,1);w/=w.sum(1,keepdims=True);w=np.round(w*255).astype(int);w[:,0]+=255-w.sum(1);return o[inv].astype(np.uint8),w[inv].astype(np.uint8),lab[inv]
def glb(path,P,N,U,F,jo,we):
    b=b'';bv=[];ac=[]
    def add(a,ct,ty,tg,nrm=False,mm=False):
        nonlocal b
        while len(b)%4:b+=b'\0'
        bv.append(dict(buffer=0,byteOffset=len(b),byteLength=a.nbytes,target=tg));b+=a.tobytes();d=dict(bufferView=len(bv)-1,componentType=ct,count=len(a) if a.ndim>1 else a.size,type=ty)
        if nrm:d['normalized']=True
        if mm:d['min']=a.min(0).tolist();d['max']=a.max(0).tolist()
        if tg==34962 and a.ndim>1: bv[-1]['byteStride']=a.strides[0]
        ac.append(d);return len(ac)-1
    n=np.zeros((len(N),4),np.int8);n[:,:3]=np.round(N*127)
    A=dict(POSITION=add(P.astype('<f4'),5126,'VEC3',34962,mm=True),NORMAL=add(n,5120,'VEC3',34962,True),TEXCOORD_0=add(np.round(U*65535).astype('<u2'),5123,'VEC2',34962,True),JOINTS_0=add(jo,5121,'VEC4',34962),WEIGHTS_0=add(we,5121,'VEC4',34962,True));idx=add(F.astype('<u4').ravel(),5125,'SCALAR',34963)
    while len(b)%4:b+=b'\0'
    j=json.dumps(dict(asset=dict(version='2.0',generator='greenape rig; base mesh Meshy AI'),extensionsUsed=['KHR_mesh_quantization'],extensionsRequired=['KHR_mesh_quantization'],scene=0,scenes=[dict(nodes=[0])],nodes=[dict(mesh=0,name='nape')],meshes=[dict(name='nape',primitives=[dict(attributes=A,indices=idx)])],accessors=ac,bufferViews=bv,buffers=[dict(byteLength=len(b))])).encode();j+=b' '*(-len(j)%4)
    open(path,'wb').write(struct.pack('<III',0x46546C67,2,28+len(j)+len(b))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(b),0x004E4942)+b)
if __name__=='__main__':
    o=[]
    pal=np.array([[90,90,90],[200,120,40],[60,200,240],[60,60,230],[60,200,60],[230,60,200],[60,60,230],[60,200,60],[230,60,200],[0,0,0],[40,160,250],[230,230,60],[40,160,250],[230,230,60],[250,250,250],[250,250,250],[120,40,120],[120,40,120]],float)
    for k in('hi','lo'):
        Z=np.load(k+'.npz');P,N,U,F=Z['P'],Z['N'],Z['U'],Z['F'];im=cv2.imread(k+'_c.png');jo,we,lab=weights(P,F,samp(im,U));M=np.zeros((len(P),18));np.add.at(M,(np.arange(len(P))[:,None],jo),we/255.);a=M[:,3:9].sum(1)+M[:,14:16].sum(1);cut=((a[F].max(1)-a[F].min(1))>.45);F=F[~cut];print(k,'cut',cut.sum(),P[Z['F'][cut]].mean(1)[:,1].min() if cut.any() else 0);glb(f'ape_{k}.glb',P,N,U,F,jo,we);np.savez(k+'_w.npz',jo=jo,we=we,F=F);c=(pal[jo]*(we[...,None]/255)).sum(1);s=scene(P,F);o.append(np.hstack([view(s,P,F,U,im,y,col=c) for y in(0,50,90,180)]))
    cv2.imwrite('/tmp/w.jpg',o[0])
