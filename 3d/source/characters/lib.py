import numpy as np,json,struct,cv2
import open3d as o3d
T=o3d.core.Tensor
def load(p='raw.glb'):
    d=open(p,'rb').read();n=struct.unpack('<I',d[12:16])[0];j=json.loads(d[20:20+n]);b=d[28+n:]
    def bv(i): v=j['bufferViews'][i];o=v.get('byteOffset',0);return b[o:o+v['byteLength']]
    def acc(i):
        a=j['accessors'][i];t={5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']];k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
        x=np.frombuffer(bv(a['bufferView']),t,count=a['count']*k,offset=a.get('byteOffset',0));return x.reshape(-1,k) if k>1 else x
    p=j['meshes'][0]['primitives'][0];A=p['attributes'];im=[cv2.imdecode(np.frombuffer(bv(i['bufferView']),np.uint8),1) for i in j['images']]
    return acc(A['POSITION']).copy(),acc(A['NORMAL']).copy(),acc(A['TEXCOORD_0']).copy(),acc(p['indices']).reshape(-1,3).astype(np.uint32),im
def scene(V,F):
    s=o3d.t.geometry.RaycastingScene();s.add_triangles(T(V.astype(np.float32)),T(F.astype(np.uint32)));return s
def samp(im,uv): h,w=im.shape[:2];return im[np.clip((uv[:,1]*h).astype(int),0,h-1),np.clip((uv[:,0]*w).astype(int),0,w-1)]
def view(S,V,F,UV,im,yaw,c=(0,0,0),H=1.0,w=500,h=700,col=None,clay=False,pitch=0):
    y,x=np.mgrid[0:h,0:w];a=np.radians(yaw);b=np.radians(pitch);r=np.array([np.cos(a),0,-np.sin(a)]);f=-np.array([np.sin(a)*np.cos(b),np.sin(b),np.cos(a)*np.cos(b)]);u=np.cross(r,f)
    s=2*H/h;o=np.array(c)-f*5+((x-w/2)*s)[...,None]*r+(-(y-h/2)*s)[...,None]*u
    R=np.concatenate([o,np.broadcast_to(f,o.shape)],-1).astype(np.float32).reshape(-1,6);A=S.cast_rays(T(R));t=A['t_hit'].numpy();k=np.isfinite(t);p=A['primitive_ids'].numpy()[k];q=A['primitive_uvs'].numpy()[k];n=A['primitive_normals'].numpy()[k]
    n=np.where((n@f)[:,None]>0,-n,n);L=np.array([.4,.6,.7])@np.stack([r,u,-f]);L/=np.linalg.norm(L);sh=.45+.6*np.clip(n@L,0,1)
    if clay: C=np.full((k.sum(),3),200.)
    elif col is not None: g=F[p];C=col[g[:,0]]*(1-q.sum(1))[:,None]+col[g[:,1]]*q[:,:1]+col[g[:,2]]*q[:,1:]
    else: g=F[p];C=samp(im,UV[g[:,0]]*(1-q.sum(1))[:,None]+UV[g[:,1]]*q[:,:1]+UV[g[:,2]]*q[:,1:]).astype(float)
    o=np.full((h*w,3),60.);o[k]=np.clip(C*sh[:,None],0,255);return o.reshape(h,w,3).astype(np.uint8)
