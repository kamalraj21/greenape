import numpy as np
from score import *
Z=np.load('/tmp/stems.npy');mx={'groove':Z[0],'groove+riff':Z[0]+Z[1],'drop+riff':Z[2]+.45*Z[1]}
for k,x in {**dict(zip(('stem g','stem r','stem d'),Z)),**mx}.items():
    m=x.mean(1);F=np.abs(np.fft.rfft(m[:sr*48]))**2;f=np.fft.rfftfreq(sr*48,1/sr);e=[10*np.log10(F[(f>=l)&(f<h)].sum()/F.sum()) for l,h in((28,60),(60,120),(120,250),(250,500),(500,1000),(1000,2000),(2000,4000),(4000,8000),(8000,16000))]
    side=(x[:,0]-x[:,1])/2;print(f'{k:12s} peak {abs(x).max():.2f} crest {20*np.log10(abs(x).max()/np.sqrt((x**2).mean())):.1f}dB width {np.sqrt((side**2).mean()/(m**2).mean()):.2f} bands',np.round(e,1))
for m in(40,43,50,52):
    x=sum(string(m,1.5,False,s) for s in(1,2,3));F=np.abs(np.fft.rfft(x*np.hanning(len(x)),2**19));f=np.fft.rfftfreq(2**19,1/sr);w=(f>f0(m)*.9)&(f<f0(m)*1.1);p=f[w][F[w].argmax()];print('string',m,'off by',round(1200*np.log2(p/f0(m)),1),'cents')
