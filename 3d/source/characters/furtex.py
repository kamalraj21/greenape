from lib import *
from PIL import Image
R=np.load('raw.npz');S=scene(R['V'],R['F']);im=cv2.imread('col.png')
# unlit straight-on crop of the shoulder fur
a=view(S,R['V'],R['F'],R['U'],im,90,(.4,.265,-.10),.085,w=512,h=512);cv2.imwrite('/tmp/fur.jpg',a)
Image.fromarray(a[...,::-1]).resize((256,256),3).save('../web/tex/ape_fur.webp',quality=82)
