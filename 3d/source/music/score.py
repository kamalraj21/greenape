# Greenape "Night Run" theme. Three stems that always line up: groove (swagger), riff (fight), drop (Frenzy and Rage).
import numpy as np,subprocess
from scipy.signal import butter,sosfilt,lfilter,fftconvolve,resample
sr=44100;bpm=148;b=60/bpm;bars=32;N=int(round(bars*4*b*sr));rng=np.random.default_rng(7);OUT='/home/claude/g3d/web/snd/'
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
def sw(q):return q*.25+(.028 if q%2 else 0)      # sixteenth with a lazy swing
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
# ---- guitar: plucked strings, drive, speaker cabinet
def string(m,l,mute,seed):
    n=int(l*sr);r=np.random.default_rng(seed);f=f0(m)*(1+r.normal()*.0012);P=sr/f;d=.55 if mute else .12;M=int(P-1);fr=P-1-M;g=(.952 if mute else .9975)
    h=np.convolve([1-fr,fr],[d/2,1-d,d/2])*g;a=np.zeros(M+len(h));a[0]=1;a[M:M+len(h)]-=h;x=np.zeros(n);k=int(P);e=r.uniform(-1,1,k);x[:k]=filt(e,3400 if mute else 6500);pk=int(P*.17);x[pk:]-=.8*x[:-pk];return lfilter([1],a,x)
def amp(x,drive):
    x=filt(x,110,'high');x=peak(x,720,.8,5);x=np.tanh(drive*x);x=np.tanh(1.8*(x+.12*x*x));x=filt(x,85,'high');x=filt(x,4000,'low',4);x=peak(x,2100,1.1,2.5);x=peak(x,420,.9,-1);return peak(x,115,1,4)
C={}
def chord(m,l,mute=False,kind='5',take=0):
    k=(m,l,mute,kind,take)
    if k not in C:
        sec=l*b+(.02 if mute else .06);iv={'5':(0,7,12),'1':(0,),'8':(0,12)}[kind];x=sum(string(m+i,sec,mute,hash((m,i,take,int(l*100)))%2**31) for i in iv);x/=max(1e-6,abs(x).max());x=amp(x*(1. if mute else .8),11 if mute else 9);n=len(x);x=x*np.minimum(1,(n-np.arange(n))/(.010*sr));C[k]=x
    return C[k]
def lead(m,l,vib=True):n=int(l*b*sr);t=T(n);f=f0(m)*(1+(.006*np.sin(2*np.pi*5.6*t)*np.clip(t/.18-.6,0,1) if vib else 0));p=np.cumsum(np.broadcast_to(f,n))/sr;x=(2*(p%1)-1)+.7*(2*((p*1.007)%1)-1)+.4*np.sign(np.sin(2*np.pi*p*.5));x=np.tanh(1.7*filt(x,3600));return filt(x,220,'high')*np.minimum(1,t/.004)*np.exp(-t/(l*b*1.3))*np.minimum(1,(n-np.arange(n))/300)
def bell(m):n=int(.35*sr);t=T(n);f=f0(m);return np.tanh(2*filt(sum(np.sign(np.sin(2*np.pi*f*r*t)) for r in(1,1.504)),[f*.9,min(f*7,9000)],'band')*np.exp(-t/.07))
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
# ================= arrangement, E minor with a dirty flat five
E=40;SEC=lambda br:'ABAC'[(br//8)%4]
RA=[[(0,0,1.5,0),(2,0,.5,1),(3,0,.5,1),(4,3,1,0),(6,0,.5,1),(7,0,.5,1),(8,0,1,0),(10,6,.5,0),(11,5,.75,0),(13,3,.5,0),(14,0,.5,1),(15,0,.5,1)],   # (sixteenth, semitones above E, length in beats, palm mute)
    [(0,0,1.5,0),(2,0,.5,1),(3,0,.5,1),(4,3,1,0),(6,0,.5,1),(7,0,.5,1),(8,0,.5,1),(9,0,.5,1),(10,10,.75,0),(12,8,.75,0),(14,7,.5,0),(15,6,.25,0)]]
RB=[0,8,3,10]      # E, C, G, D: the wide open part
G,R,D=Bus(),Bus(),Bus();K=kick();K2=kick(.10,1.3);SN=snare();SN2=snare(False);CR=crash()
GR,GD=Bus(),Bus()   # guitar groups
for br in range(bars):
    o=br*4;s=SEC(br);v=br%2;last=br%8==7;brk=s=='C' and br%8>=4   # last four bars of C strip down, then build
    root=0 if s!='B' else RB[(br%8)//2]
    # --- groove: half-time, snare on three
    kp=[(0,1),(3,.8),(6,.9),(10,.95)] if v==0 else [(0,1),(5,.75),(7,.9),(10,.95),(13,.7)]
    if brk:kp=[(0,1)]
    for q,g in kp:G.put(o+sw(q),K,.80*g)
    G.put(o+2,SN,1.05);
    if not brk:G.put(o+2+.008,filt(SN,6000),.25,.4)
    if v and not brk:G.put(o+sw(15),SN2,.22,-.2)
    for q in range(0,16,2):G.put(o+sw(q),hat(.018 if q%4 else .03),(.36 if q%4==0 else .26)*(.6 if brk else 1),.25)
    if not brk:
        roll={1:(12,6),3:(4,6),5:(12,8),7:(8,12)}.get(br%8)
        if roll:
            for i in range(roll[1]):G.put(o+roll[0]*.25+i*1/roll[1],hat(.012),.10+.012*i,.25-.5*i/roll[1])
        G.put(o+sw(7),hat(.09),.13,-.3)
    if br%8==0:G.put(o,CR,.22,-.25)
    sb=E-12+root;sb=sb if sb>=26 else sb
    if brk:G.put(o,sub(sb,3.6),.46)
    elif v==0:
        for q,m,l,to in((0,sb,1.25,None),(6,sb,.9,None),(10,sb+3,.7,sb),(13,sb,.7,None)):G.put(o+sw(q),sub(m,l,to),.46)
    else:
        for q,m,l,to in((0,sb,1.1,None),(5,sb,.45,None),(7,sb,.7,None),(10,sb+10 if s!='B' else sb+7,.9,sb),(14,sb+1,.5,sb)):G.put(o+sw(q),sub(m,l,to),.46)
    if not brk:   # muted bass guitar lick, so the groove has a tune of its own
        for q,m in(((3,0),(4,3),(9,0),(11,-2),(12,0)) if v==0 else((3,0),(4,3),(6,6),(8,5),(9,3),(11,0))):G.put(o+sw(q),chord(E+root+m,.24,True,'1',9),.34,-.15)
        for q in(3,9,11):G.put(o+sw(q),filt(rng.normal(size=int(.03*sr)),[2500,8000],'band')*np.exp(-T(int(.03*sr))/.008),.20,.5)
    if last:
        for i,f in enumerate((190,150,120,92)):G.put(o+3+i*.25,tom(f),.5,-.5+.33*i)
    if br%4==3 and not brk:put2(G,o+3.5,gang(br),.34)
    # --- riff: guitars left and right, each its own take
    if s in'A' or (s=='C' and not brk):
        for q,m,l,mu in RA[v]:
            ln=l*.5 if not mu else .24
            for tk,p in((0,-.85),(1,.85)):GR.put(o+sw(q)+(.006 if tk else 0),chord(E+m,ln,bool(mu),'5' if not mu else '8',tk),(.50 if not mu else .56),p)
        if v:
            for q,m in((2,76),(3,76),(6,79),(8,76),(11,82),(12,81),(14,79)):R.put(o+sw(q),bell(m),.10,.3)
    elif s=='B':
        for q,l in((0,1.5),(6,.5),(8,1),(12,.5),(14,.5)):
            for tk,p in((0,-.85),(1,.85)):GR.put(o+sw(q)+(.006 if tk else 0),chord(E+root,l,False,'5',tk),.50,p)
        for q,m,l in[[(0,76,1.5),(6,79,1),(10,81,.5),(12,79,1)],[(0,76,1),(4,74,1),(8,71,2)]][v]:R.put(o+sw(q),lead(m,l),.15,-.1);R.put(o+sw(q)+.75,lead(m,l),.04,.6)
    else:
        for q in range(16):GR.put(o+q*.25,chord(E,.2,True,'8',q%2),.30+.018*q+.05*(br%4),-.7 if q%2 else .7)
        if br%4==3:
            for q in range(16):R.put(o+q*.25,SN2,.08+.022*q)
    # --- drop: straight double-time punk, crew on the off beats
    for q in range(8):D.put(o+q*.5,(crash(.16) if q%2==0 else hat(.05)),.16,.3)
    for q in(0,3,4,6,8,11,12,14) if not last else(0,2,4,6,8,10,12,14):D.put(o+q*.25,K2,.80)
    for q in(1,3):D.put(o+q,SN,.86);D.put(o+q+.004,filt(rng.normal(size=int(.2*sr)),[1800,9000],'band')*np.exp(-T(int(.2*sr))/.06),.20,-.5)
    if last:
        for i in range(8):D.put(o+3+i*.125,SN2 if i%2 else tom(170-12*i),.34+.03*i,-.4+.1*i)
    if br%4==0:D.put(o,CR,.42,-.4);D.put(o,crash(.8),.30,.5)
    rt=RB[(br%8)//2] if s in'BC' else [0,0,3,5][br%4]
    for q in range(8):
        n=sub(E-12+rt,.46,None,4.5);D.put(o+q*.5,n,.44)
    for q,l in((0,.5),(2,.5),(3,.25),(4,.5),(6,.5),(8,.5),(10,.5),(11,.25),(12,.5),(14,.5)):
        for tk,p in((2,-.95),(3,.95)):GD.put(o+q*.25+(.005 if tk==3 else 0),chord(E+rt+(12 if s=='B' and q>=8 else 0),l*.96,False,'5',tk),.44,p)
    mel=[[(0,83,.5),(2,83,.5),(4,86,.75),(7,83,.25),(8,81,.5),(10,79,.5),(12,81,1)],[(0,83,.5),(2,83,.5),(4,88,.75),(7,86,.25),(8,83,1),(12,82,.5),(14,81,.5)],[(0,79,.5),(2,79,.5),(4,83,.75),(7,79,.25),(8,81,.5),(10,83,.5),(12,86,1)],[(0,81,.5),(2,83,.5),(4,81,.5),(6,79,.5),(8,76,2)]][br%4]
    for q,m,l in mel:D.put(o+q*.25,lead(m-rt*0,l,False),.13,.15);D.put(o+q*.25,lead(m-12,l,False),.09,-.25)
    for q in((.5,1.5) if v==0 else(.5,1.5,2.5,3,3.5)):put2(D,o+q,gang(br*3+int(q*2)),.40)
# pump: everything breathes with the kick
def pump(B,qs,dep,ln=.17):
    e=np.ones(N);n=int(ln*sr);c=1-dep*(1-np.linspace(0,1,n)**.7)
    for br in range(bars):
        for q in qs(br):i=int((br*4+sw(q))*b*sr);idx=(i+np.arange(n))%N;e[idx]=np.minimum(e[idx],c)
    return e[:,None]
pk=lambda br:(0,3,6,10) if br%2==0 else(0,5,7,10,13)
riff=(room(GR.x,.5,.10)+room(R.x,.9,.30))*pump(R,pk,.38);groove=room(G.x,.35,.07)
drop=room(D.x,.45,.10)+room(GD.x,.5,.10)*pump(D,lambda br:(0,3,4,6,8,11,12,14),.30,.11)
def finish(x,knee,rms):
    x=np.column_stack([filt(x[:,c],28,'high') for c in(0,1)]);x=x/np.quantile(abs(x),knee);x=np.where(abs(x)<.6,x,np.sign(x)*(.6+.4*np.tanh((abs(x)-.6)/.4)));return x*rms/np.sqrt((x**2).mean())
S={'groove':finish(groove,.997,.150),'riff':finish(riff,.996,.105),'drop':finish(drop,.995,.185)}
def write(name,y,rate='144k'):subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac',str(y.shape[1] if y.ndim>1 else 1),'-i','-','-b:a',rate,name],input=y.astype(np.float32).tobytes(),check=True)
if __name__=='__main__':
    pre=int(.4225*sr)
    for k,x in S.items():write(OUT+k+'.mp3',np.concatenate([x[-pre:],x,x[:int(1.2*sr)]]))     # a little lead-in and tail, so the browser loops a clean middle
    np.save('/tmp/stems.npy',np.stack([S['groove'],S['riff'],S['drop']]).astype(np.float32))
    # one-shots, in the same key
    n=int(1.1*sr);t=T(n);st=np.zeros((n,2));
    for tk,c in((0,0),(1,1)):
        x=chord(E,2.2,False,'5',tk+5)[:n];st[:len(x),c]+=x*.8
    k=kick(.22,1.5);st[:len(k)]+=k[:,None]*.9;s=SN;st[:len(s)]+=s[:,None]*.55;cr=crash(.5)[:n];st+=cr[:,None]*.30;st*=np.exp(-t/.42)[:,None];write(OUT+'stab.mp3',np.tanh(st*.7)*.85,'128k')
    n=int(.42*sr);t=T(n);src=np.concatenate([gang(1),np.zeros((sr,2))])[:,0]+.4*filt(rng.normal(size=sr+int(.32*sr)+4000),[600,5000],'band')[:len(np.concatenate([gang(1),np.zeros((sr,2))]))]
    pos=np.abs(np.interp(t,[0,.07,.13,.20,.26,.31,.42],[0,.10,.02,.13,.05,.16,.02]))*sr;g=np.interp(t,[0,.005,.068,.075,.13,.135,.2,.205,.26,.265,.40,.42],[0,1,1,.05,.05,1,1,.05,.05,1,.8,0]);x=np.interp(pos,np.arange(len(src)),src)*g;write(OUT+'scratch.mp3',np.tanh(2*x)*.8,'96k')
    n=int(.55*sr);t=T(n);x=np.tanh(3.5*np.sin(2*np.pi*(52*t+230/34*(1-np.exp(-34*t))))*np.exp(-t/.11))*.9;x+=1.1*filt(rng.normal(size=n),[250,2600],'band')*np.exp(-t/.030);x+=.7*filt(rng.normal(size=n),4000,'high')*np.exp(-t/.007);
    for d in(.021,.034,.052,.071):i=int(d*sr);m=n-i;x[i:]+=.45*filt(rng.normal(size=m),[900,5200],'band')*np.exp(-T(m)/.008)
    write(OUT+'smack.mp3',np.tanh(1.1*x)*.85,'96k')
    print('loop',N/sr,'s')
