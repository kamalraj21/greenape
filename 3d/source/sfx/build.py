# Action sounds: free CC0 recordings (sfx/pick) layered so that they still hit on a phone speaker.
import numpy as np,subprocess
from scipy.signal import butter,sosfilt,resample,fftconvolve
sr=44100;P='/home/claude/g3d/sfx/pick/';OUT='/home/claude/g3d/web/snd/';rng=np.random.default_rng(5)
filt=lambda x,f,t='low',o=2:sosfilt(butter(o,f,t,fs=sr,output='sos'),x)
bp=lambda x,a,b:filt(x,[a,b],'band');T=lambda n:np.arange(n)/sr;nz=lambda n:rng.normal(size=n)
def L(f,rate=1.,a=0,b=None):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',P+f if '/' not in f else f,'-f','f32le','-ac','1','-ar',str(sr),'-'],capture_output=True).stdout,np.float32).astype(float);x=x[int(a*sr):int(b*sr) if b else None];x=x/abs(x).max();return resample(x,int(len(x)/rate)) if rate!=1 else x
def mix(l,*parts):
    y=np.zeros(int(l*sr))
    for at,x,g in parts:i=int(at*sr);m=min(len(x),len(y)-i);y[i:i+m]+=x[:m]*g
    return y
def out(n,y,drive=1.2,peak=.86,rate='96k',fade=.03):
    k=int(fade*sr);y=filt(y,38 if n not in TILT else 55,'high');y=y/abs(y).max();y=y+(TILT.get(n,0)*filt(y,1100,'high',1));y=y/abs(y).max();y=np.tanh(drive*y)/np.tanh(drive);y[-k:]*=np.linspace(1,0,k);subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac','1','-i','-','-b:a',rate,OUT+n+'.mp3'],input=(y*peak).astype(np.float32).tobytes(),check=True)
TILT={**{f'hit{i}':1.5 for i in range(3)},'big0':1.8,'big1':1.8,'kick':1.5,'bat':2.6,'crash0':1.6,'crash1':1.3,'boom':1.2,'gun':2.6,'nitro':.6}   # extra bite above 1 kHz
E=lambda n,d:np.exp(-T(n)/d)
def slap(b=1.,d=.02):n=int(.16*sr);return bp(nz(n),700*b,3800*b)*E(n,d)+.6*filt(nz(n),3500,'high')*E(n,d*.35)
def meat(d=.05):n=int(.2*sr);return bp(nz(n),160,900)*E(n,d)
norm=lambda x:x/abs(x).max()
# fists: three light, two heavy, so the same one never repeats
for i,(p,b) in enumerate((('pm0',1.),('pm2',1.18),('pm4',.88))):out(f'hit{i}',mix(.38,(0,L(p+'.ogg'),.8),(.018,norm(slap(b)),.75),(.02,norm(meat()),.45),(.03,norm(slap(b*.7,.012)),.3)),1.7)
for i,(p,q,b) in enumerate((('ph0','pl0',.85),('ph3','pl2',.72))):out(f'big{i}',mix(.62,(0,L(p+'.ogg'),1.),(.012,L(q+'.ogg'),.35),(.02,norm(slap(b,.034)),.95),(.022,norm(meat(.09)),.7),(.055,norm(slap(b*.8,.02)),.45),(.085,norm(slap(b*.7,.02)),.3)),2.2)
out('kick',mix(.6,(0,L('ph1.ogg',.86),1.),(.01,L('pl0.ogg',.9),.55),(.015,norm(slap(.55,.045)),.9),(.02,norm(meat(.12)),.9),(.06,L('Car_Hood_Close.ogg',1.25,.1),.4)),2.2)
def crack():n=int(.12*sr);t=T(n);return sum(a*np.sin(2*np.pi*f*t)*np.exp(-t/d) for f,a,d in((560,1,.03),(1170,.8,.018),(1890,.6,.012),(3100,.4,.007)))+.7*bp(nz(n),1500,6000)*E(n,.007)
out('bat',mix(.55,(0,norm(crack()),1.),(0,L('wh0.ogg',1.2),.6),(.004,L('ph2.ogg'),.7),(.012,norm(slap(1.1,.02)),.45)),2.)
out('chain',mix(.7,(0,L('chain1.ogg',.42),.75),(.01,L('chain2.ogg',.5),.55),(.012,L('pl2.ogg',1.3),.5),(.015,norm(slap(1.2,.03)),.7),(.06,L('chain3.ogg',.45),.5)),1.9)
out('rattle',L('chainr.wav',.42)[:int(1.*sr)],1.6,.7)
# cars and metal
n=int(1.3*sr);low=lambda f=58,d=.22:np.sin(2*np.pi*(f*T(n)+f*1.2/20*(1-np.exp(-20*T(n)))))*E(n,d)
def crunch(d=.13):x=bp(nz(n),250,2600)*E(n,d);g=np.clip(np.interp(T(n),np.arange(0,1.4,.013),rng.uniform(0,1.3,len(np.arange(0,1.4,.013)))),.15,1.3);return norm(x*g)
for i,(g,h) in enumerate((('glass3','mh1'),('glass1','mh3'))):out(f'crash{i}',mix(1.3,(0,L('crash.ogg',.9+.16*i),1.),(0,low(56+8*i),.7),(.004,crunch(),.9),(.01,L('Car_Hood_Close.ogg',.8+.2*i,.12),.75),(.02,L(h+'.ogg',.8),.5),(.05,L(g+'.ogg'),.42),(.17,L('Car_Hood_Close.ogg',1.35,.12),.35),(.24,L(g+'.ogg',1.2),.22)),2.,rate='112k')
out('clank',mix(.5,(0,L('Car_Hood_Close.ogg',1.5,.12),.9),(0,L('pl2.ogg',1.2),.5),(.004,norm(slap(1.4,.02)),.5),(.03,L('chain2.ogg',.6),.2)),1.6)
out('boom',mix(1.5,(0,L('ex2.ogg'),1.),(0,L('exl.ogg',1.2,.12),.8),(0,crunch(.2),.6),(0,low(48,.35),.7),(0,norm(slap(.8,.05)),.6)),2.,rate='112k')
out('gun',mix(.95,(0,L('gun.wav',1.1,.17),.9),(0,norm(slap(.8,.06)),1.),(0,norm(filt(nz(n),4500)*E(n,.12)),.6),(0,low(70,.12),.8)),2.4)
hn=norm(L('Car_Horn.ogg',1.,.05,.32));k=int(.05*sr);sus=hn[int(.06*sr):int(.2*sr)]
def honk(l,r):
    y=np.zeros(int(l*sr)+len(sus));i=0;w=np.hanning(len(sus))
    while i<int(l*sr):y[i:i+len(sus)]+=sus*w;i+=len(sus)//2
    y=y[len(sus)//2:int(l*sr)];return resample(y*np.minimum(1,(len(y)-np.arange(len(y)))/k),int(len(y)/r))
m=honk(.85,1.);g=np.interp(np.arange(len(m)),[0,.45*len(m),.6*len(m),len(m)],[1.10,1.08,.90,.86]);pos=np.cumsum(g);m=np.interp(pos,np.arange(len(m)),m,right=0)*np.interp(np.arange(len(m)),[0,.4*len(m),.55*len(m),len(m)],[.35,.9,1,.05]);out('horn',m,1.3,.8)   # drops in pitch as it goes by
n2=int(1.1*sr);t=T(n2);v=np.interp(t,[0,.45,.6,1.1],[1.25,1.2,.86,.8]);ph=np.cumsum(v*92)/sr;eng=sum(np.sin(2*np.pi*ph*h+h)/h**.6 for h in(1,2,3,4,6,8))+.5*nz(n2);air=bp(nz(n2),350,1800)*1.6;w=np.exp(-((t-.5)/.17)**2);out('pass',(norm(np.tanh(eng))*.5+norm(air))*w,1.3,.8)
n3=int(.75*sr);t=T(n3);f=1150+260*np.sin(2*np.pi*3.1*t)-420*t;sk=np.tanh(2.2*np.sin(2*np.pi*np.cumsum(f*(1+.03*filt(nz(n3),90)*6))/sr))+.5*bp(nz(n3),900,3500)+.5*norm(np.resize(L('sk1.ogg'),n3));out('skid',bp(sk,650,5200)*np.minimum(1,t/.02)*np.exp(-t/.33),1.2,.75)
out('nitro',mix(1.5,(0,norm(slap(.6,.07)),1.),(0,low(62,.16),.8),(.02,L('thr.ogg',1.6)[:int(1.4*sr)]*np.exp(-T(int(1.4*sr))/.5),.6),(.0,norm(filt(nz(int(1.4*sr)),5000)*np.exp(-((T(int(1.4*sr))-.28)/.30)**2)),.75),(.10,norm(slap(.7,.04)),.55),(.19,norm(slap(.8,.03)),.35)),1.8)
for i,(a,r) in enumerate((('spl12',1.),('spl06',.8))):out(f'splash{i}',mix(.8,(0,L(a+'.ogg',r,.02),1.),(0,norm(filt(bp(nz(int(.4*sr)),600,6000),7000)*E(int(.4*sr),.09)),.5)),1.3,.8)
# spray can: the ball rattles, then the hiss kicks in
r=norm(L('rattle.wav',1.35));tick=lambda:(lambda n:norm(sum(a*np.sin(2*np.pi*f*T(n))*np.exp(-T(n)/d) for f,a,d in((2350,1,.012),(3900,.7,.009),(5600,.5,.006)))))(int(.07*sr))
out('shake',mix(.62,*[(at,tick(),g) for at,g in((0,.7),(.09,.9),(.17,.6),(.26,1),(.35,.7),(.43,.95),(.5,.5))],(0,r,.25)),1.4,.7)
out('burst',mix(.42,(0,L('air1.wav',.7,.12),1.),(0,norm(bp(nz(int(.35*sr)),1800,9000)*E(int(.35*sr),.12)),.8),(0,tick(),.3)),1.3,.7)
# the ape: real grunts, speeding up and rising, into a real roar
A=L('/home/claude/g3d/web/snd/ape.mp3');en=np.convolve(abs(A),np.ones(1200)/1200,'same');on=[];i=0
while i<len(A)-3000:
    if en[i]>.22*en.max() and (not on or i-on[-1]>.16*sr):on.append(max(0,i-500))
    i+=200
def gr(k,r):s=norm(A[on[k%len(on)]:][:int(.26*sr)]);s=s*np.minimum(1,(len(s)-np.arange(len(s)))/(.07*sr));return resample(s,int(len(s)/r))
R=L('roar.flac',1.,.02,1.3)
def warp(x,f):n=int(len(x)*1.05/np.mean(f));p=np.cumsum(np.interp(np.arange(n)/n,np.linspace(0,1,len(f)),f));return np.interp(p,np.arange(len(x)),x,right=0)
# Rage: four chest beats that speed up, then the roar hits at once with a blast under it, three voices deep, and a second roar climbs over the tail
def chest(f,g=1.):n=int(.22*sr);t=T(n);return norm(np.tanh(2.4*(np.sin(2*np.pi*np.cumsum(f+f*np.exp(-t/.02))/sr)*np.exp(-t/.06)+.8*norm(bp(nz(n),300,1700))*np.exp(-t/.03)+.35*norm(bp(nz(n),1800,5200))*np.exp(-t/.008))))*g
howl=warp(R,(1.05,1.55,1.45,1.6,1.15));low2=warp(R,(.62,.80,.72,.60));hi=warp(R,(1.55,2.05,1.95,2.2,1.6));at=.40
growl=lambda x,f=31:x*(1+.55*np.sign(np.sin(2*np.pi*f*T(len(x)))))   # flutter in the throat
def grit(x,d=3.):return norm(np.tanh(d*norm(x)))
swell=(lambda n:norm(bp(nz(n),500,5000))*(T(n)/T(n)[-1])**2.6)(int(at*sr))
parts=[(0,swell,.42)]+[(t,chest(f),g) for t,f,g in((0,105,.62),(.135,112,.70),(.245,120,.80),(.33,130,.92))]
parts+=[(at,norm(low(44,.42)),1.0),(at,L('ex2.ogg'),.62),(at,norm(slap(.6,.07)),.8),(at,grit(growl(howl),2.4),1.15),(at,grit(growl(low2,24),3.4),.85),(at+.03,grit(hi,1.8),.42),(at+.40,grit(growl(warp(R,(1.3,1.80,1.95,1.6)),36),2.6),1.10),(at+.44,grit(low2,2.8),.80),(at+.84,grit(growl(warp(R,(1.5,2.1,2.0,1.4)),40),2.4),.95),(at+.86,grit(warp(R,(.8,.9,.7)),2.4),.60)]
b=mix(2.6,*parts);ir=nz(int(1.1*sr))*E(int(1.1*sr),.22);ir/=np.sqrt((ir**2).sum());b=b+.15*fftconvolve(b,filt(ir,5200))[:len(b)];TILT['rage']=.7;out('rage',b,1.8,.93,'128k',.3)
# what a smash sounds like while he rages: a body blow, a blast and torn metal in one
TILT['smash']=1.3;out('smash',mix(1.0,(0,L('ph1.ogg',.8),1.),(0,norm(low(52,.24))[:int(sr)],.95),(0,L('ex0.ogg',1.1),.6),(.004,crunch(.10)[:int(.9*sr)],.75),(.01,norm(slap(.6,.05)),.9),(.03,L('Car_Hood_Close.ogg',.75,.12),.55),(.06,L('glass1.ogg',1.1),.28)),2.3,.92,'112k',.12)
out('spent',mix(1.1,(0,grit(warp(R,(.95,.80,.62)),1.6),.8),(.0,low2,.4)),1.3,.8)
out('ook',mix(.5,(0,gr(1,1.35),.8),(.15,gr(3,1.7),1.)),1.4,.8);out('roar',mix(1.3,(0,norm(warp(R,(1.05,1.35,1.2,1.))),1.),(0,low2,.45)),1.6,.85)

z=L('air2.wav')[int(.12*sr):int(1.88*sr)];z=z/np.sqrt((z**2).mean())*.2+.13*norm(bp(nz(len(z)),1700,7500))*2;c=int(.2*sr);w=np.linspace(0,1,c);z[:c]=z[:c]*np.sqrt(w)+z[-c:]*np.sqrt(1-w);z=z[:-c];out('spray',np.concatenate([z,z[:int(.06*sr)]]),1.1,.7,fade=.001)
