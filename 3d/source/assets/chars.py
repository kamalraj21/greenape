from chop import *
import cv2
R=[]
for f in('rat','boar','hyena','gnash','wick','mama'):
    d=open(f+'.glb','rb').read();n=struct.unpack('<I',d[12:16])[0];j=json.loads(d[20:20+n]);b=d[28+n:]
    def acc(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']];k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']];return np.frombuffer(b,t,count=a['count']*k,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,k)
    s=j['skins'][0];M=acc(s['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);H={j['nodes'][q]['name']:np.linalg.inv(m)[:3,3].round(3).tolist() for q,m in zip(s['joints'],M)}
    V,N,U,F,im=load(f+'.glb');nm=[i['name'] for i in j['images']];C=im[nm.index('BaseColor')];rm=im[nm.index('RoughMetal')][...,2]
    print(f,'meshes',[(m['name'],len(m['primitives'])) for m in j['meshes']],'tris',len(F),'bones',len(H),'bbox',V.min(0).round(2),V.max(0).round(2),'mat',len(j['materials']),'attr',list(j['meshes'][0]['primitives'][0]['attributes']),'tex',C.shape[0],'mask255',(rm>200).mean().round(4),'128',((rm>90)&(rm<170)).mean().round(3));print('  ',{k:v for k,v in H.items() if not k.endswith('.R')})
    S=scene(V,F);h=(V[:,1].max())/2+.05;R.append(np.hstack([view(S,V,F,U,C,y,(0,h-.03,0),h,w=330,h=520) for y in(0,90,180)]))
cv2.imwrite('/tmp/ch.jpg',np.vstack([np.hstack(R[i:i+2]) for i in(0,2,4)]))
