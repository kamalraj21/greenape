from chop import *
d=open('kick.glb','rb').read();n=struct.unpack('<I',d[12:16])[0];j=json.loads(d[20:20+n])
print({k:len(v) if isinstance(v,list) else v for k,v in j.items()});print([ (o.get('name'),[round(x,3) for x in o.get('translation',[0,0,0])],[round(x,3) for x in o.get('rotation',[])],o.get('scale'),o.get('children')) for o in j['nodes']])
print(j['skins'],j['meshes'],[i['name'] for i in j['images']])
V,N,U,F,im=load('kick.glb');print(V.shape,F.shape,V.min(0),V.max(0));C=im[[i['name'] for i in j['images']].index('BaseColor')];S=scene(V,F);c=(0,1.08,0);h=1.2
cv2.imwrite('/tmp/k1.jpg',np.hstack([view(S,V,F,U,C,y,c,h,w=480,h=800) for y in(0,40,90,180)]))
for i in im: print(i.shape,[np.unique(i[...,k][::8,::8],return_counts=True)[1].size for k in range(3)])
