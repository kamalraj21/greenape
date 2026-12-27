from chop import *
import sys
L=dict(inferno=(90,40,180),gilt=(90,40,180),vault=(90,40,200),pursuit=(90,40,200),street=(35,),marks=(20,),ritual=(30,))
rows=[]
for f in L:
    d=open(f+'.glb','rb').read();n=struct.unpack('<I',d[12:16])[0];j=json.loads(d[20:20+n]);O,im=parts(f+'.glb');print('==',f,sum(len(o['F']) for o in O.values()),{k:v.shape[0] for k,v in im.items()},len(j['materials']),[k for k in j if k in('skins','animations')],[ {k:v for k,v in o.items() if k in('rotation','scale')} for o in j['nodes'] if 'rotation' in o or 'scale' in o][:3])
    for k,o in O.items(): P=o['P']+o['t'];print('  ',k,len(o['F']),'org',o['t'].round(3).tolist(),'min',P.min(0).round(2).tolist(),'max',P.max(0).round(2).tolist())
    C=im['BaseColor'];M=im['RoughMetal'][...,2];print('   mask 255:%.3f 128:%.3f'%((M>200).mean(),((M>90)&(M<170)).mean()))
    if len(L[f])>1:
        P,U,F=join(O);S=scene(P,F);lo,hi=P.min(0),P.max(0);c=(lo+hi)/2;H=max(hi[1]-lo[1],(hi[2]-lo[2])*.62)*.56
        r=[view(S,P,F,U,C,y,c,H,w=640,h=400,pitch=14) for y in L[f]]
    else:
        r=[]
        for k,o in O.items():
            P=o['P'];lo,hi=P.min(0),P.max(0);S=scene(P,o['F']);r.append(view(S,P,o['F'],o['U'],C,L[f][0],(lo+hi)/2,max(hi-lo)*.6,w=480,h=400,pitch=16))
        r=[np.hstack(r)[:, :1920]];r=[np.pad(r[0],((0,0),(0,1920-r[0].shape[1]),(0,0)))]
    rows.append(np.hstack(r))
cv2.imwrite('/tmp/k1.jpg',np.vstack(rows[:4]));cv2.imwrite('/tmp/k2.jpg',np.vstack(rows[4:]))
