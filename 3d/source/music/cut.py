# cuts the Suno tracks into seamless, bar-aligned loops and writes js/tracks.js (loop points and the beat map)
import numpy as np,json,subprocess,sys
from scipy.signal import resample_poly
sys.path.insert(0,'/home/claude/g3d/music')
import war
UP=(17,18)   # the first Rage track ran one semitone higher and 6% faster than the track as made, so it feels like a change of gear
sr=44100;I='/home/claude/g3d/music/suno_in/';OUT='/home/claude/g3d/web/snd/';PRE=.4225;XF=int(.03*sr)
def load(f):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',I+f+'.mp3','-f','f32le','-ac','2','-ar',str(sr),'-'],capture_output=True).stdout,np.float32).reshape(-1,2).astype(float)
def snap(x,t):return t-.008   # the beat grid is accurate to a few ms (drift.py), so cut just ahead of the hit
PLAN={'cruise':dict(parts=[(0,40)],loop=(8,40),entry=[0]),'fight':dict(parts=[(28,60)],loop=(0,32),entry=[0,8,16,24]),'rage':dict(src='rage2',parts=[(32,40),(4,12),(60,68)],loop=(0,24),entry=[0,8,16])}
TR={}
for f,P in PLAN.items():
    src=P.get('src',f);x=load(src);J=json.load(open(I+src+'.json'));bt=np.array(J['beats'])[J['phase']:];bar=lambda k:bt[4*k];seg=[];beats=[];pos=0.
    for a,b in P['parts']:
        A,B=snap(x,bar(a)),snap(x,bar(b));print(f,a,b,'snap %+.0f %+.0f ms'%((A-bar(a))*1e3,(B-bar(b))*1e3));s=x[int(A*sr):int(B*sr)+XF].copy();s=np.concatenate([s,np.zeros((max(0,int(B*sr)+XF-int(A*sr)-len(s)),2))]);s*=.12/np.sqrt((s**2).mean()) if f=='rage' else 1;q=np.arange(4*a,4*b);w=np.interp(q,[4*a,4*b],[A-bar(a),B-bar(b)]);beats+=list(bt[q]+w-A+pos);seg.append((s,x[max(0,int(A*sr)-XF):int(A*sr)]));pos+=(int(B*sr)-int(A*sr))/sr
    y=np.zeros((int(round(pos*sr))+XF+int(.6*sr),2));p=0;r=np.linspace(0,1,XF)[:,None]
    for s,_ in seg:n=len(s)-XF;s=s.copy();s[-XF:]*=np.sqrt(1-r);s[:XF if p else 0]*=1;y[p:p+len(s)]+=s;p+=n   # each part rings 30 ms into the next
    L0=beats[4*P['loop'][0]];L1=pos;i0,i1=int(L0*sr),int(L1*sr)
    lead=y[i0-XF:i0] if i0>XF else np.resize(seg[0][1],(XF,2)) if len(seg[0][1])==XF else np.zeros((XF,2))
    y[i1-XF:i1]=y[i1-XF:i1]*np.sqrt(1-r)+lead*np.sqrt(r);y[i1:i1+int(.6*sr)]=y[i0:i0+int(.6*sr)]
    if f=='rage' and src=='rage':   # only for the first Rage track, which needed the help; the revised one plays as it was made
        k=UP[0]/UP[1];body=resample_poly(y[i0:i1],*UP,axis=0,padtype='wrap') if False else resample_poly(np.concatenate([y[i0:i1]]*3),*UP,axis=0)[int(round((i1-i0)*k)):][:int(round((i1-i0)*k))];beats=[b*k for b in beats];L1*=k;i1=len(body);L1=i1/sr
        body=body/np.sqrt((body**2).mean());lo=war.filt(body.T,150).T;body=body-.45*lo;d=war.layer(beats,L1,i1);d=d-.78*war.filt(d.T,120).T+2.4*war.filt(d.T,900,'high',1).T;   # most of the drum lives where a phone can play it
        env=np.sqrt(np.convolve((d**2).mean(1),np.ones(900)/900,'same'));env/=env.max();body*=(1-.42*env)[:,None]
        m=.21*body+.42*d/np.sqrt((d**2).mean());body=1.6*np.tanh(m/1.6);   # rounded, not crushed: a flat wall of sound tires the ear
        body=body+.45*war.filt(body.T,2200,'high',1).T;y=np.concatenate([body,body[:int(.6*sr)]]);print('rage layer',i1/sr)
    g=(.150 if f=='rage' else .142)/np.sqrt((y[i0:i1]**2).mean());y*=g;y=np.where(abs(y)>.7,np.sign(y)*(.7+.28*np.tanh((abs(y)-.7)/.28)),y);z=np.concatenate([np.zeros((int(PRE*sr),2)),y]);k=int(.12*sr);q=int(PRE*sr)
    if i0==0:z[q-k:q]=y[i1-k:i1]   # some browsers decode mp3 a few ms late, so the run-up holds music too, not silence
    print(f,'%.1fs'%(len(z)/sr),'gain %.2f'%g,'peak %.2f'%abs(z).max());z=np.clip(z,-1,1);subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i','-','-b:a','160k','-map_metadata','-1',OUT+('anthem' if f=='rage' else f)+'.mp3'],input=z.astype(np.float32).tobytes(),check=True)
    b=np.round(np.array(beats)+PRE,3);TR[f]=dict(a=round(L0+PRE,5),b=round(L1+PRE,5),bar0=P['loop'][0],entry=[int(e) for e in P['entry']],beats=b.tolist())
open('/home/claude/g3d/web/js/tracks.js','w').write('// made by source/music/cut.py: loop start and end in seconds, first bar of the loop, bars it may start on, and the time of every beat\nexport const TRACKS = '+json.dumps(TR,separators=(',',':'))+';\n')
