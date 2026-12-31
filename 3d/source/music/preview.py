# what the game does with the three layers, as one listenable track: prowl, fight builds, Frenzy drop, back to the fight
from score import *
Z=np.load('/tmp/stems.npy').astype(float);B4=4*b*sr;L=int(24*B4);t=np.arange(L)/B4;ix=np.arange(L)%N
g=np.where((t>=14)&(t<22),0,1.);r=np.interp(t,[0,3.9,6,13.99,14,21.99,22,24],[0,.1,1,1,.42,.42,.8,.5]);d=np.where((t>=14)&(t<22),1.3,0)
x=Z[0][ix]*g[:,None]+Z[1][ix]*r[:,None]+Z[2][ix]*d[:,None];q=(t>13.75)&(t<14);x[q]*=.05
def shot(f,bar,v):
    y=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',OUT+f,'-f','f32le','-ac','2','-ar',str(sr),'-'],capture_output=True).stdout,np.float32).reshape(-1,2);i=int(bar*B4);x[i:i+len(y)]+=y[:max(0,L-i)]*v
shot('call.mp3',13.1,.6);shot('stab.mp3',8,.6);shot('stab.mp3',11.5,.6);shot('stab.mp3',18,.6);shot('scratch.mp3',10,.6);x[-int(2*sr):]*=np.linspace(1,0,int(2*sr))[:,None]
x*=1.2;x=np.where(abs(x)<.6,x,np.sign(x)*(.6+.36*np.tanh((abs(x)-.6)/.36)));write('/home/claude/g3d/out/Greenape jungle music preview.mp3',x,'192k')
