# war drums for the Rage loop: taiko, chest beats and a pounding engine of toms, drawn onto the track's own beat map
import numpy as np
from scipy.signal import butter,sosfilt
sr=44100;rng=np.random.default_rng(11);T=lambda d:np.arange(int(d*sr))/sr
def filt(x,f,t='low',o=2):return sosfilt(butter(o,f,t,fs=sr,output='sos'),x)
norm=lambda x:x/abs(x).max()
def drum(f0,f1,d,click=.5,skin=.5,drive=2.2):   # pitch falls as the skin settles; the click is what a phone can play
    t=T(d*4);ph=2*np.pi*np.cumsum(f1+(f0-f1)*np.exp(-t/.035))/sr;x=np.sin(ph)*np.exp(-t/d)+.45*np.sin(2.3*ph)*np.exp(-t/(d*.35))
    n=rng.normal(size=len(t));x+=skin*norm(filt(n,[260,1400],'band'))*np.exp(-t/.045)+click*norm(filt(n,[1500,6000],'band'))*np.exp(-t/.010);return norm(np.tanh(drive*x))
ODA=[drum(150+r,62+r/3,.24,.75,.7) for r in(0,6,-5)];TOM=[drum(250+r,128+r/2,.10,.7,.65) for r in(0,12,-9)];HI=[drum(410+r,215+r/2,.055,.8,.6) for r in(0,20,-16)]
CH=[norm(filt(drum(320+r,150,.05,.35,1.1),2600)) for r in(0,18)]
def crash():t=T(1.5);n=rng.normal(size=len(t));return norm(filt(n,[2800,12000],'band')*np.exp(-t/.42)+.5*filt(n,[900,3000],'band')*np.exp(-t/.10))
def boom():t=T(1.3);return norm(np.tanh(2*np.sin(2*np.pi*np.cumsum(44+70*np.exp(-t/.05))/sr)*np.exp(-t/.34)+.6*norm(filt(rng.normal(size=len(t)),900))*np.exp(-t/.13)))
def layer(beats,end,n):
    """beats: time of every beat, end: where the loop closes, n: samples. Stereo, wraps round the seam."""
    B=np.append(beats,end);L=np.zeros((n,2));N=int(end*sr);at=lambda b:np.interp(b,np.arange(len(B)),B)
    def put(b,x,g,pan=0):
        i=int((at(b)+rng.normal()*.002)*sr);p=(pan+1)*np.pi/4;s=np.outer(x*g*rng.uniform(.93,1.05),[np.cos(p)*1.41,np.sin(p)*1.41])
        for k,o in((max(i,0),0),):
            m=min(len(s),N-k);L[k:k+m]+=s[:m];r=s[m:];L[:len(r)]+=r
    pick=lambda a:a[rng.integers(len(a))]
    for bar in range(len(beats)//4):
        b=bar*4;last=bar%4==3;big=bar%4==0
        for q,g in((0,1),(1.5,.62),(2,.85),(3,.55),(3.5,.75)):put(b+q,pick(ODA),g)
        for s in range(16):   # sixteenths that never let up, with a gallop accent
            g=(.72 if s%4==0 else .42 if s%2==0 else .56 if s%4==3 else .32)
            if last and s>=8:continue
            put(b+s/4,pick(TOM),g,-.35 if s%2 else .35)
        if last:   # the roll that throws you into the next four bars
            for s in range(16):put(b+2+s/8,pick(HI if s>7 else TOM),.30+.045*s,(-1)**s*.55)
        if bar%2==1:
            for s in range(6):put(b+1+s/6,CH[s%2],.42+.03*s,(-1)**s*.7)   # chest beats
        if big:put(b,boom(),.7);put(b,crash(),.50,.2)
        elif bar%4==2:put(b,crash(),.28,-.3)
    return L
