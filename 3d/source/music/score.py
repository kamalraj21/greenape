# Greenape "Night Run", primal version. Every sound is made here except the recorded ape grunts.
# Three stems that always line up: groove (prowl), riff (fight), drop (Frenzy and Rage). 132 BPM, E minor pentatonic.
import numpy as np,subprocess
from scipy.signal import butter,sosfilt,lfilter,fftconvolve,resample
sr=44100;bpm=132;b=60/bpm;bars=32;N=int(round(bars*4*b*sr));rng=np.random.default_rng(7);OUT='/home/claude/g3d/web/snd/'
f0=lambda m:440*2**((m-69)/12)
def filt(x,f,t='low',o=2):return sosfilt(butter(o,f,t,fs=sr,output='sos'),x)
def peak(x,f,q,db):
    A=10**(db/40);w=2*np.pi*f/sr;a=np.sin(w)/(2*q);c=np.cos(w);return lfilter(np.array([1+a*A,-2*c,1-a*A])/(1+a/A),np.array([1+a/A,-2*c,1-a/A])/(1+a/A),x)
T=lambda n:np.arange(n)/sr
class Bus:
    def __init__(s):s.x=np.zeros((N,2))
    def put(s,at,x,g=1.,pan=0.):   # at in beats; wraps so the loop has no seam
        i=int(round(at*b*sr))%N;x=np.asarray(x);l,r=np.cos((pan+1)*np.pi/4)*1.414,np.sin((pan+1)*np.pi/4)*1.414
        idx=(i+np.arange(len(x)))%N;s.x[idx,0]+=x*g*l;s.x[idx,1]+=x*g*r
def sw(q):return q*.25+(.018 if q%2 else 0)      # sixteenth with a lazy swing
# ---- drums
def kick(d=.16,click=1.):n=int(.45*sr);t=T(n);return np.tanh(3.2*np.sin(2*np.pi*(46*t+185/42*(1-np.exp(-42*t))))*np.exp(-t/d))*.95+click*(.45*filt(rng.normal(size=n),2600,'high')*np.exp(-t/.004)+.35*np.sin(2*np.pi*(150*t+400/90*(1-np.exp(-90*t))))*np.exp(-t/.03))
def snare(big=True):
    n=int(.5*sr);t=T(n);body=np.sin(2*np.pi*(182*t+30/30*(1-np.exp(-30*t))))*np.exp(-t/.075)+.6*np.sin(2*np.pi*331*t)*np.exp(-t/.045);nz=filt(rng.normal(size=n),[1400,9500],'band');e=np.exp(-t/(.13 if big else .08));x=np.tanh(2.1*(body*.8+nz*e*.9))
    for d in(.009,.019):k=int(d*sr);x[k:]+=.35*(nz*np.exp(-t/.012))[:n-k]
    return x
def hat(d,g=1):n=int(max(.06,d*6)*sr);t=T(n);m=sum(np.sign(np.sin(2*np.pi*f*t)) for f in(3170,4120,5410,6530,7890,8810));return g*filt(filt(m*.12+rng.normal(size=n)*.6,7000,'high'),15000)*np.exp(-t/d)
def crash(d=1.1):n=int(2.6*sr);t=T(n);return filt(rng.normal(size=n)+.05*sum(np.sign(np.sin(2*np.pi*f*t)) for f in(2170,3121,4370,5511,6901)),2600,'high')*np.exp(-t/d)*np.minimum(1,t/.002+.4)
def tom(f):n=int(.4*sr);t=T(n);return np.tanh(2*np.sin(2*np.pi*(f*t+f*.9/25*(1-np.exp(-25*t))))*np.exp(-t/.13))
# ---- 808 with slides
def sub(m,l,to=None,drive=2.6):
    n=int(l*b*sr);t=T(n);f=np.full(n,f0(m));
    if to is not None:k=np.clip((t/(l*b)-.55)/.25,0,1);f=f0(m)*(f0(to)/f0(m))**k
    ph=2*np.pi*np.cumsum(f)/sr;x=np.sin(ph+1.6*np.exp(-t/.018));x=np.tanh(drive*x*np.exp(-t/(l*b*1.4)));return (x+.62*filt(np.tanh(7*x),[220,2200],'band'))*np.minimum(1,(n-np.arange(n))/(.012*sr))*np.minimum(1,t/.002)
# ---- the ape himself (his recorded grunts) as the crowd
raw=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',OUT+'ape.mp3','-f','f32le','-ac','1','-ar',str(sr),'-'],capture_output=True).stdout,np.float32).astype(float)
en=np.convolve(abs(raw),np.ones(1200)/1200,'same');on=[];i=0
while i<len(raw)-3000:
    if en[i]>.22*en.max() and (not on or i-on[-1]>.16*sr):on.append(max(0,i-500))
    i+=200
print('ape grunts at',[round(o/sr,2) for o in on])
def grunt(k,rate):
    s=raw[on[k%len(on)]:][:int(.26*sr)].copy();s/=abs(s).max()+1e-9;s*=np.minimum(1,(len(s)-np.arange(len(s)))/(.07*sr));return resample(s,int(len(s)/rate))
def gang(k,l=.32):   # a whole crew shouting: one grunt, eight throats, plus a voiced "ohh"
    n=int(l*sr);o=np.zeros((n+4000,2));t=T(n)
    for v in range(8):
        g=grunt(k+v,.72+.09*v+rng.normal()*.02);d=int(rng.uniform(0,.022)*sr);p=rng.uniform(-.9,.9);m=min(len(g),len(o)-d);o[d:d+m,0]+=g[:m]*(1-p)*.5;o[d:d+m,1]+=g[:m]*(1+p)*.5
    for v in range(6):
        f=rng.uniform(118,150)*(1+.10*np.exp(-t/.05)-.16*t/l);p=np.cumsum(f)/sr;src=2*(p%1)-1+.15*rng.normal(size=n);y=1.0*filt(src,[430,640],'band')+.75*filt(src,[820,1120],'band')+.18*filt(src,[2300,2900],'band');y*=np.minimum(1,t/.012)*np.exp(-np.maximum(0,t-.12)/.07);q=rng.uniform(-.8,.8);o[:n,0]+=y*(1-q)*.55;o[:n,1]+=y*(1+q)*.55
    return np.tanh(1.3*o/abs(o).max())
def put2(B,at,x,g):i=int(round(at*b*sr))%N;idx=(i+np.arange(len(x)))%N;B.x[idx]+=x*g
def room(x,s,mix,cut=5200):
    n=int(s*sr);out=x.copy()
    for c in(0,1):
        ir=np.random.default_rng(20+c).normal(size=n)*np.exp(-np.arange(n)/sr/(s*.22));ir=filt(filt(ir,cut),350,'high');ir/=np.sqrt((ir**2).sum());w=fftconvolve(np.concatenate([x[-n:,c],x[:,c]]),ir)[n:n+N];out[:,c]+=mix*w
    return out

env=lambda n,a,d:np.minimum(1,T(n)/a)*np.exp(-T(n)/d)
fade=lambda x,s=.01:x*np.minimum(1,(len(x)-np.arange(len(x)))/(s*sr))
nz=lambda n:rng.normal(size=n)
glide=lambda f,n:np.interp(np.arange(n)/n,np.linspace(0,1,len(f)),f)
def saw(f):p=np.cumsum(f)/sr;return 2*(p%1)-1
def bp(x,lo,hi,o=2):return filt(x,[lo,hi],'band',o)
# ---- skins and wood
def taiko(f=62,d=.42,hit=1.):n=int(1.1*sr);t=T(n);return fade(np.tanh(2.6*(np.sin(2*np.pi*(f*t+f*.9/22*(1-np.exp(-22*t))))*np.exp(-t/d)+.35*np.sin(2*np.pi*f*1.59*t)*np.exp(-t/(d*.4))+.18*np.sin(2*np.pi*f*2.3*t)*np.exp(-t/(d*.3))))+hit*(.55*bp(nz(n),300,2400)*np.exp(-t/.018)+.25*filt(nz(n),3000,'high')*np.exp(-t/.005)),.05)
def djb():n=int(.4*sr);t=T(n);return np.tanh(2.2*np.sin(2*np.pi*(78*t+60/30*(1-np.exp(-30*t))))*np.exp(-t/.11))+.25*bp(nz(n),200,900)*np.exp(-t/.02)
def djt(f=330):n=int(.28*sr);t=T(n);return np.tanh(1.8*(np.sin(2*np.pi*(f*t+f*.12/60*(1-np.exp(-60*t))))+.45*np.sin(2*np.pi*f*1.51*t)*np.exp(-t/.03))*np.exp(-t/.065))+.3*bp(nz(n),900,4000)*np.exp(-t/.006)
def djs():n=int(.25*sr);t=T(n);return .8*np.sin(2*np.pi*640*t)*np.exp(-t/.022)+.5*np.sin(2*np.pi*1130*t)*np.exp(-t/.016)+1.1*bp(nz(n),1500,8000)*np.exp(-t/.026)
def log(m):n=int(.36*sr);t=T(n);f=f0(m);return np.tanh(2.4*(np.sin(2*np.pi*f*t)+.5*np.sin(2*np.pi*f*2.76*t)*np.exp(-t/.018)+.25*np.sin(2*np.pi*f*5.1*t)*np.exp(-t/.007))*np.exp(-t/.085))
def shaker(g=1,l=.05):n=int(.12*sr);t=T(n);return g*filt(nz(n),5200,'high')*np.minimum(1,t/(l*.35))*np.exp(-np.maximum(0,t-l*.35)/(l*.4))
def bone():n=int(.09*sr);t=T(n);return (np.sin(2*np.pi*2350*t)+.6*np.sin(2*np.pi*3480*t))*np.exp(-t/.012)
def chest(f=205):n=int(.13*sr);t=T(n);return np.tanh(2.2*(np.sin(2*np.pi*(f*t+f*.35/70*(1-np.exp(-70*t))))+.55*np.sin(2*np.pi*f*2.12*t)*np.exp(-t/.014))*np.exp(-t/.027))+.55*bp(nz(n),500,2300)*np.exp(-t/.008)   # a gorilla beating his chest: hollow, fast, open handed
def claps():
    n=int(.35*sr);x=np.zeros((n,2))
    for k in range(9):
        d=int(abs(rng.normal())*.011*sr);m=n-d;c=bp(nz(m),rng.uniform(700,1100),rng.uniform(2600,5200))*np.exp(-T(m)/rng.uniform(.012,.028));p=rng.uniform(-.9,.9);x[d:,0]+=c*(1-p);x[d:,1]+=c*(1+p)
    return x/abs(x).max()
def marimba(m,l=.5):n=int(l*sr);t=T(n);f=f0(m);return fade((np.sin(2*np.pi*f*t)+.34*np.sin(2*np.pi*f*3.93*t)*np.exp(-t/.05)+.12*np.sin(2*np.pi*f*9.2*t)*np.exp(-t/.014)+.10*bp(nz(n),800,3000)*np.exp(-t/.005))*np.exp(-t/(.24*220/f+.05)))
# ---- throats
def didg(m,l,mouth,drive=2.2,rough=0):   # drone whose mouth opens and shuts: mouth = one letter per sixteenth, o a i .
    n=int(l*b*sr);t=T(n);f=f0(m)*(1+.012*np.sin(2*np.pi*5.1*t)+.05*np.exp(-t/.03));s=saw(f)+.5*np.sign(np.sin(2*np.pi*np.cumsum(f)/sr))+.05*nz(n);s=s*(1+rough*np.sin(2*np.pi*31*t))
    V={'o':(1,.12,.04,.05),'a':(.7,1,.28,.18),'i':(.6,.22,1.,.75),'.':(.18,.02,0,0)};k=max(1,len(mouth));sm=np.ones(int(.022*sr));sm/=len(sm);out=np.zeros(n)
    for j,(lo,hi) in enumerate(((95,430),(480,1050),(1150,1900),(2300,3300))):
        w=np.array([V[c][j] for c in mouth])[np.minimum(k-1,(np.arange(n)*k//n))];out+=bp(s,lo,hi)*np.convolve(w,sm,'same')*(1,1.25,1.5,1.3)[j]
    return fade(np.tanh(drive*out)*np.minimum(1,t/.006),.02)
def hoot(f,l,air=.25):   # soft ape hoo
    n=int(l*sr);t=T(n);p=glide(f,n);ph=2*np.pi*np.cumsum(p)/sr;x=np.sin(ph)+.38*np.sin(2*ph)+.14*np.sin(3*ph)+air*bp(nz(n),300,1500);return fade(np.tanh(1.5*x)*np.sin(np.pi*np.clip(t/l,0,1))**.55,.02)
def scream(f,l,rasp=.6):   # full ape scream with torn edges
    n=int(l*sr);t=T(n);p=glide(f,n)*(1+.03*np.sin(2*np.pi*11*t)+.012*filt(nz(n),60)*8);s=saw(p)+.6*saw(p*1.006)+.35*saw(p*.5);s*=1+rasp*np.sign(np.sin(2*np.pi*(62+9*np.sin(9*t))*t))*.6;s+=.5*nz(n);x=1.1*bp(s,750,1350)+1.2*bp(s,1500,2500)+.6*bp(s,2900,4200)+.3*bp(s,300,600);return fade(np.tanh(2.4*x)*np.minimum(1,t/.018)*np.minimum(1,(l-t)/(l*.35)),.02)
def roar(l=1.2,f=(70,118,96,58)):   # big cat, big chest
    n=int(l*sr);t=T(n);p=glide(f,n);s=saw(p)+.7*saw(p*1.013)+.9*nz(n);am=.55+.45*np.sin(2*np.pi*np.cumsum(glide((26,38,30,20),n))/sr);op=np.sin(np.pi*np.clip(t/l,0,1))**.6;x=(1.2*bp(s,110,420)+1.0*bp(s,480,950)*op+.75*bp(s,1100,2300)*op**2)*am;return fade(np.tanh(3.*x)*np.minimum(1,t/.03)*np.minimum(1,(l-t)/(l*.5)),.03)
def trumpet(l=.9):   # elephant
    n=int(l*sr);t=T(n);p=glide((300,520,690,640,720,430),n)*(1+.02*np.sin(2*np.pi*27*t));s=saw(p)+.5*saw(p*1.5)+.15*nz(n);return fade(np.tanh(2.2*(bp(s,500,1500)+.9*bp(s,1700,3600)))*np.minimum(1,t/.05)*np.minimum(1,(l-t)/.2),.02)
def frog(k=6,f=880):   # croak, used as percussion
    n=int(.19*sr);t=T(n);s=np.maximum(0,np.sin(2*np.pi*(38+4*k)*t))**8;return fade(np.tanh(2*bp(s*(np.sin(2*np.pi*f*t)+.5*nz(n)),f*.55,f*1.7))*np.sin(np.pi*t/t[-1])**.5)
def bird(k):n=int(.22*sr);t=T(n);return fade(np.sin(2*np.pi*np.cumsum(glide([(1900,2700,2200),(3100,2300,2900,2000),(2400,2400,3300)][k%3],n))/sr)*np.sin(np.pi*t/t[-1])*(1+.4*np.sin(2*np.pi*34*t)))
def horn(m,l,bend=1.5,drive=2.):   # war horn: several tusks, slightly apart, scooping up to the note
    n=int(l*b*sr);t=T(n);out=np.zeros((n,2))
    for v in range(4):
        d=1+(v-1.5)*.0045;f=f0(m)*d*2**(-bend*np.exp(-t/.035)/12)*(1+.004*np.sin(2*np.pi*(5+v*.3)*t+v));s=saw(f)+.4*saw(f*2);br=np.clip(t/.05,0,1)*(.55+.45*np.exp(-t/.25));x=.8*filt(s,650)+br*1.1*bp(s,650,2300)+br*.35*bp(s,2300,5200);x=np.tanh(drive*x)*np.minimum(1,t/.012)*np.minimum(1,(n-np.arange(n))/(.05*sr));p=(-.8,-.25,.25,.8)[v];out[:,0]+=x*(1-p)*.5;out[:,1]+=x*(1+p)*.5
    return out*.5
def crew(kind,l=.26,k=0):   # the troop shouting: ooh or ah, with his real grunts underneath
    n=int(l*sr);t=T(n);o=np.zeros((n+3000,2));F={'o':((330,520),(720,960),(2200,2700)),'a':((650,950),(1100,1500),(2500,3200))}[kind]
    for v in range(9):
        f=rng.uniform(128,185)*(1.22 if kind=='a' else 1)*(1+.14*np.exp(-t/.04)-.18*t/l);s=saw(f)*(1+.35*np.sin(2*np.pi*rng.uniform(45,70)*t))+.22*nz(n);y=sum(w*bp(s,*q) for w,q in zip((1.,.8,.28),F))*np.minimum(1,t/.010)*np.exp(-np.maximum(0,t-l*.45)/(l*.2));q=rng.uniform(-.85,.85);d=int(rng.uniform(0,.018)*sr);o[d:d+n,0]+=y*(1-q);o[d:d+n,1]+=y*(1+q)
    for v in range(4):g=grunt(k+v,.8+.1*v);m=min(len(g),len(o));p=rng.uniform(-.7,.7);o[:m,0]+=g[:m]*(1-p)*.8;o[:m,1]+=g[:m]*(1+p)*.8
    return np.tanh(1.5*o/abs(o).max())
# ================= the track
E=40;G,GB,R,D,DB=Bus(),Bus(),Bus(),Bus(),Bus();SH=lambda:shaker(1,.05)
TK=[taiko(58,.5),taiko(74,.36),taiko(98,.26),taiko(128,.2)];ST=taiko(52,.30,1.8);CR=crash()
SEC=lambda br:'ABCA'[(br//8)%4]
ROOT={'A':(0,0,0,0,3,3,0,0),'B':(0,0,5,5,3,3,-2,-2),'C':(0,)*8}
def mono(x):return np.asarray(x)
HOOK=[[(0,64),(3,67),(6,69),(8,67),(11,64),(14,62)],[(0,64),(3,67),(6,71),(8,69),(10,67),(12,64)]]          # log drums say it, horns shout it back
for br in range(bars):
    o=br*4;s=SEC(br);v=br%2;p8=br%8;last=p8==7;rt=ROOT[s][p8];thin=s=='C' and p8<4
    # ---- groove: prowling. Three-three-two stomps, hands on skins, wood and a growl
    for q,g in ((0,1),(6,.62),(8,.85),(14,.5)) if not thin else ((0,1),(8,.6)):G.put(o+sw(q),ST if q in(0,8) else TK[0],.62*g)
    for q,k,g in ((3,2,.5),(6,1,.55),(11,2,.5),(12,3,.42)) if v==0 else ((3,2,.5),(6,1,.55),(10,3,.42),(11,2,.5),(13,3,.46),(15,2,.4)):G.put(o+sw(q),TK[k],.52*g*(.6 if thin else 1),-.35 if k==2 else .35)
    for q in(4,12):put2(G,o+sw(q),claps(),.42 if not thin else .25);G.put(o+sw(q),djs(),.34,-.1)
    PAT='b.t.s.tt.bt.s.t.' if v==0 else 'b.tts.t.bt.ts.tt'
    for q,c in enumerate(PAT):
        if c!='.' and not thin:G.put(o+sw(q)+rng.normal()*.004,{'b':djb,'t':(lambda:djt(330 if q%4 else 290)),'s':djs}[c](),{'b':.34,'t':.24,'s':.22}[c]*rng.uniform(.85,1.1),.28)
    for q in range(16):G.put(o+sw(q),SH(),(.17 if q%4==2 else .10 if q%2==0 else .055),-.45)
    for q in((2,5,10,13) if v else(2,7,10,15)):G.put(o+sw(q),bone(),.10,.55)
    for q,m in HOOK[v]:G.put(o+sw(q),log(m+(rt if s=='B' else 0)-0),.30,-.2+.05*(q%5));G.put(o+sw(q),log(m-12+(rt if s=='B' else 0)),.26,.1)
    mouth=('oaoi.oa.oaio.oa.' if v==0 else 'oa.oaioaoia.oioa') if not thin else 'o.o.a.i.o.a.i.i.'
    GB.put(o,didg(E-12+12*(rt<-9)+rt,4,mouth),.40);sb=E-12+rt
    for q,l in((0,1.3),(6,.45),(8,1.2),(14,.45)):GB.put(o+sw(q),sub(max(sb,28) if sb>=26 else sb+12,l,None,2.),.36)
    if v:G.put(o+sw(7),frog(4,820),.20,.6);G.put(o+sw(9),frog(7,1010),.16,.6)
    if br%4==1:G.put(o+2.5,bird(br),.05,-.8);G.put(o+3,bird(br+1),.045,-.75)
    if br%4==3 and not thin:                       # he answers: hoo, hoo, HOO
        for q,f in((8,(210,300,260)),(10,(240,350,300)),(12,(300,470,380))):G.put(o+q*.25,hoot(f,.24+.06*(q==12)),.34,.15)
    if last:                                       # chest beat into the next eight
        for i in range(12):G.put(o+2+i/6,chest(190+18*(i%2)),.40+.02*i,-.35 if i%2 else .35)
        if s!='C':G.put(o+3.45,scream((420,760,640),.34),.20,-.1)
    if s=='C' and p8>=4:                           # pant hoot: quicker, higher, until it breaks
        r=(p8-4);st=(1,.5,.5,.25)[r];k=int(4/st)
        for i in range(k):
            u=(r+i/k)/4;G.put(o+i*st,hoot((190+190*u,300+330*u,240+240*u),min(.26,st*b*.8),.3),.20+.18*u,-.3 if i%2 else .3)
            if st>=.5:G.put(o+i*st+st*.5,hoot((150+90*u,130+80*u),.13,1.1),.13,.1)
    if p8==0:G.put(o,CR,.13,.4);G.put(o,taiko(46,.8,1.4),.5)
    # ---- riff: horns call, the troop answers, marimba runs underneath
    ho=HOOK[v] if s!='C' else [(0,64),(6,64),(8,67),(14,62)]
    if not(s=='C' and p8<2):
        for (q,m),nx in zip(ho,[h[0] for h in ho[1:]]+[16]):put2(R,o+q*.25,horn(m-24+rt,(nx-q)*.25*.86),.62);put2(R,o+q*.25,horn(m-12+rt,(nx-q)*.25*.80,2.2),.40)
    ost=(64,71,67,69,64,74,71,67) if v==0 else (64,71,69,67,62,67,69,71)
    for q in range(16):R.put(o+sw(q),marimba(ost[q%8]+(12 if s=='B' and q>=8 else 0)+(rt if s=='B' else 0)),.20*(1.15 if q%4==0 else .85),.55 if q%2 else -.55)
    for q in range(16):
        if (q*7+br)%5<3:R.put(o+sw(q),djt(410 if q%3 else 360),.13+.05*(q%4==3),-.6)
    for q,c in(((4,'o'),(12,'a')) if v==0 else((4,'o'),(10,'o'),(12,'a'))):put2(R,o+q*.25,crew(c,.24,br+q),.30)
    if last:R.put(o+2.5,trumpet(.75),.20,.4)
    # ---- drop: the stampede. Everyone stomps on every beat and the ape sings lead
    for q in range(4):D.put(o+q,ST,.72);D.put(o+q,kick(.12,1.1),.55)
    for q in(1,3):put2(D,o+q,claps(),.62);D.put(o+q,djs(),.42,.2)
    for q in range(16):
        if q%4:D.put(o+q*.25,TK[(1,2,3)[(q+br)%3]],(.34 if q%4==2 else .24),(-.5,.5,.1)[q%3])
        D.put(o+q*.25,shaker(1,.04),.16 if q%4==2 else .09,.5 if q%2 else -.5)
    r2=(0,0,3,5)[p8//2] if s!='B' else (0,5,3,-2)[p8//2]
    for q in range(8):DB.put(o+q*.5+.25*(q%2==0)*0,sub(E-12+max(r2,0)+(10 if r2<0 else 0),.42,None,3.4),.34 if q%2 else .22)
    DB.put(o,didg(E-12+max(r2,0)+(10 if r2<0 else 0),4,'.aia.aia.aiaiaia' if v==0 else '.aia.aii.iaiaiii',4.2,.5),.50)
    for q,c in(((0,'o'),(2,'o'),(4,'a'),(6,'a'),(10,'o'),(12,'a')) if v==0 else((0,'o'),(2,'o'),(4,'a'),(7,'o'),(8,'a'),(10,'a'),(12,'a'),(14,'a'))):put2(D,o+q*.25,crew(c,.20,br+q),.50)
    for (q,m),nx in zip(HOOK[v],[h[0] for h in HOOK[v][1:]]+[16]):put2(D,o+q*.25,horn(m-12+r2,(nx-q)*.25*.8,2.5,2.8),.44);put2(D,o+q*.25,horn(m+r2,(nx-q)*.25*.6,3,2.4),.20)
    if br%4==3:
        for i in range(16):D.put(o+2+i/8,chest(185+22*(i%2)),.36+.02*i,-.6 if i%2 else .6)
        D.put(o+3,scream((430,900,780,560),.42),.34,0)
    if br%4==0:D.put(o,CR,.34,-.4);D.put(o,roar(1.25),.42,.1)
    if p8==4:D.put(o+2,trumpet(.9),.24,-.5)
def pump(qs,dep,ln=.16):
    e=np.ones(N);n=int(ln*sr);c=1-dep*(1-np.linspace(0,1,n)**.7)
    for br in range(bars):
        for q in qs(br):i=int((br*4+sw(q))*b*sr);idx=(i+np.arange(n))%N;e[idx]=np.minimum(e[idx],c)
    return e[:,None]
pg=lambda br:(0,8)
groove=room(G.x,.55,.13)+GB.x*pump(pg,.55);riff=room(R.x,.9,.24)*pump(pg,.30);drop=room(D.x,.55,.11)+DB.x*pump(lambda br:(0,4,8,12),.60,.18)
def finish(x,knee,rms):
    x=np.column_stack([filt(x[:,c],42,'high') for c in(0,1)]);x=x+np.column_stack([1.25*filt(x[:,c],1000,'high',1)+.5*filt(x[:,c],4200,'high',1) for c in(0,1)]);   # tilt towards what a phone speaker can play
    x=x/np.quantile(abs(x),knee);x=np.where(abs(x)<.6,x,np.sign(x)*(.6+.4*np.tanh((abs(x)-.6)/.4)));return x*rms/np.sqrt((x**2).mean())
S={'groove':finish(groove,.997,.142),'riff':finish(riff,.997,.112),'drop':finish(drop,.995,.185)}
def write(name,y,rate='144k'):subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac',str(y.shape[1] if y.ndim>1 else 1),'-i','-','-b:a',rate,name],input=y.astype(np.float32).tobytes(),check=True)
if __name__=='__main__':
    pre=int(.4225*sr)
    for k,x in S.items():write(OUT+k+'.mp3',np.concatenate([x[-pre:],x,x[:int(1.2*sr)]]))
    np.save('/tmp/stems.npy',np.stack([S['groove'],S['riff'],S['drop']]).astype(np.float32))
    # knockout: war drum, horn and a roar. Perfect dodge: a cheeky "ook ook". Frenzy call: pant hoot into a scream
    n=int(1.15*sr);t=T(n);x=np.zeros((n,2));k=taiko(50,.5,2.)[:n];x[:len(k)]+=k[:,None]*.95;h=horn(E,2,3,3)[:n];x[:len(h)]+=h*.75;h=horn(E+12,2,4,3)[:n];x[:len(h)]+=h*.4;r=roar(.95,(88,140,110,64));x[:len(r)]+=r[:,None]*.55;c=claps();x[:len(c)]+=c*.6;x*=np.exp(-t/.5)[:,None];write(OUT+'stab.mp3',np.tanh(x*.9)*.85,'128k')
    n=int(.46*sr);x=np.zeros(n)
    for at,f,l in((0,(330,520,430),.15),(.17,(430,760,620),.20)):h=hoot(f,l,.2);i=int(at*sr);x[i:i+len(h)]+=h
    write(OUT+'scratch.mp3',np.tanh(1.6*x)*.8,'96k')
    A=np.zeros(int(1.7*sr));at=0
    for i in range(6):h=hoot((230+45*i,340+75*i,280+60*i),.17,.3);j=int(at*sr);A[j:j+len(h)]+=h*(.5+.09*i);at+=.19-.012*i
    h=scream((520,980,880,1040,600),.62);j=int(at*sr);A[j:j+len(h)]+=h[:len(A)-j]*.95;write(OUT+'call.mp3',np.tanh(1.3*A)*.85,'112k')
    print('loop',N/sr,'s')
