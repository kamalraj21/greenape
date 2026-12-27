# Astra character -> game: same bone names every time, remapped to the game's joint order.
import sys;f=sys.argv[1]
from chop import *
from rig import glb
from PIL import Image
d=open(f+'.glb','rb').read();n=struct.unpack('<I',d[12:16])[0];j=json.loads(d[20:20+n]);b=d[28+n:]
def acc(i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']];k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']];return np.frombuffer(b,t,count=a['count']*k,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,k)
A=j['meshes'][0]['primitives'][0]['attributes'];V,N,U,F,im=load(f+'.glb');I={i['name']:x for i,x in zip(j['images'],im)}
O=['hips','chest','head','upperArm.L','foreArm.L','hand.L','upperArm.R','foreArm.R','hand.R','jaw','thigh.L','shin.L','thigh.R','shin.R','fingers.L','fingers.R','foot.L','foot.R']
S=j['skins'][0]['joints'];mp=np.array([O.index(j['nodes'][s]['name']) for s in S]);W=acc(A['WEIGHTS_0']).astype(float);W/=W.sum(1,keepdims=True);jo=mp[acc(A['JOINTS_0'])].astype(np.uint8);jo[W==0]=0
w=np.round(W*255).astype(int);w[np.arange(len(w)),w.argmax(1)]+=255-w.sum(1);print('bones used',len(np.unique(jo[w>0])))
glb(f'/tmp/{f}_full.glb',V,N,U,F,jo,w.astype(np.uint8))
s=2048;m=np.zeros((s,s),np.uint8)
for q in (U[F]*s*16).round().astype(np.int32): cv2.fillConvexPoly(m,q-8,1,shift=4)
_,l=cv2.distanceTransformWithLabels(1-m,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);y,x=np.nonzero(m);t=np.zeros(l.max()+1,np.int64);t[l[y,x]]=np.arange(len(y));i=t[l]
for n,k,q in(('c','BaseColor',87),('n','Normal',87),('m','RoughMetal',90)):
    a=I[k][y[i],x[i]]
    for tag,z in(('hi',2048),('lo',1024)):
        if tag=='lo' and n=='n' and f!='kick': z=512
        z=z//2 if n=='m' else z;Image.fromarray(cv2.resize(a,(z,z),interpolation=cv2.INTER_AREA)[...,::-1]).save(f'/home/claude/g3d/web/tex/{f}_{tag}_{n}.webp',quality=q,method=5)
