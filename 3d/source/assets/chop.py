import sys;sys.path.insert(0,'/home/claude/g3d/hero_new')
from lib import *
def parts(p='raw.glb'):
    d=open(p,'rb').read();n=struct.unpack('<I',d[12:16])[0];j=json.loads(d[20:20+n]);b=d[28+n:]
    def acc(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t={5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']];k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];x=np.frombuffer(b,t,count=a['count']*k,offset=v.get('byteOffset',0)+a.get('byteOffset',0));return x.reshape(-1,k) if k>1 else x
    O={}
    for o in j['nodes']:
        P,N,U,F,c=[],[],[],[],0
        for q in j['meshes'][o['mesh']]['primitives']:
            A=q['attributes'];p_=acc(A['POSITION']);P.append(p_);N.append(acc(A['NORMAL']));U.append(acc(A['TEXCOORD_0']));F.append(acc(q['indices']).reshape(-1,3).astype(int)+c);c+=len(p_)
        O[o['name']]=dict(t=np.array(o.get('translation',[0,0,0])),P=np.concatenate(P),N=np.concatenate(N),U=np.concatenate(U),F=np.concatenate(F))
    im={i['name']:cv2.imdecode(np.frombuffer(b[j['bufferViews'][i['bufferView']].get('byteOffset',0):][:j['bufferViews'][i['bufferView']]['byteLength']],np.uint8),1) for i in j['images']}
    return O,im
def join(O):
    P,U,F,c=[],[],[],0
    for o in O.values(): P.append(o['P']+o['t']);U.append(o['U']);F.append(o['F']+c);c+=len(o['P'])
    return np.concatenate(P),np.concatenate(U),np.concatenate(F)
if __name__=='__main__':
    O,im=parts();P,U,F=join(O);print({k:v.shape for k,v in im.items()},U.min(0),U.max(0));S=scene(P,F);C=im['BaseColor'];c=(0,.55,.1)
    cv2.imwrite('/tmp/a1.jpg',np.vstack([np.hstack([view(S,P,F,U,C,y,c,.85,w=820,h=600,pitch=p) for y,p in((90,5),(40,15))]),np.hstack([view(S,P,F,U,C,0,c,.75,w=547,h=600),view(S,P,F,U,C,180,c,.75,w=547,h=600,pitch=12),view(S,P,F,U,C,60,c,.85,w=546,h=600,clay=True,pitch=20)])]))
    cv2.imwrite('/tmp/a2.jpg',cv2.resize(C,(800,800)))
