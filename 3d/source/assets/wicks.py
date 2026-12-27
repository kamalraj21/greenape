from chop import *
import scipy.sparse as sp,scipy.sparse.csgraph as cg
for f in('boar','wick'):
    V,N,U,F,im=load(f+'.glb');d=open(f+'.glb','rb').read();n=struct.unpack('<I',d[12:16])[0];j=json.loads(d[20:20+n]);C=im[[i['name'] for i in j['images']].index('BaseColor')]
    q=np.round(V*1e4).astype(int);_,ix,inv=np.unique(q,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();P=V[ix];G=inv[F.astype(int)];m=len(P);A=sp.coo_matrix((np.ones(len(G)*2),(np.r_[G[:,0],G[:,1]],np.r_[G[:,1],G[:,2]])),(m,m));k,l=cg.connected_components(A,False);col=samp(C,U[ix]).max(1);o=[]
    for i in range(k):
        p=P[l==i];s=np.ptp(p,axis=0)
        if max(s[0],s[2])<.03 and .015<s[1]<.12 and p[:,1].mean()>1.55 and abs(p[:,0].mean())>.3 and col[l==i].mean()<90: o.append([round(float(p[:,0].mean()),3),round(float(p[:,1].max()),3),round(float(p[:,2].mean()),3)])
    print(f,len(o),o)
