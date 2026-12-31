# cuts the Suno tracks into seamless, bar-aligned loops and writes js/tracks.js (loop points and the beat map)
import numpy as np,json,subprocess
sr=44100;I='/home/claude/g3d/music/suno_in/';OUT='/home/claude/g3d/web/snd/';PRE=.4225;XF=int(.03*sr)
def load(f):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',I+f+'.mp3','-f','f32le','-ac','2','-ar',str(sr),'-'],capture_output=True).stdout,np.float32).reshape(-1,2).astype(float)
def snap(x,t):return t-.008   # the beat grid is accurate to a few ms (drift.py), so cut just ahead of the hit
PLAN={'cruise':dict(parts=[(0,40)],loop=(8,40),entry=[0]),'fight':dict(parts=[(28,60)],loop=(0,32),entry=[0,8,16,24]),'rage':dict(parts=[(49,57),(66,74)],loop=(0,16),entry=[0,8])}
TR={}
for f,P in PLAN.items():
    x=load(f);J=json.load(open(I+f+'.json'));bt=np.array(J['beats'])[J['phase']:];bar=lambda k:bt[4*k];seg=[];beats=[];pos=0.
    for a,b in P['parts']:
        A,B=snap(x,bar(a)),snap(x,bar(b));print(f,a,b,'snap %+.0f %+.0f ms'%((A-bar(a))*1e3,(B-bar(b))*1e3));s=x[int(A*sr):int(B*sr)+XF].copy();q=np.arange(4*a,4*b);w=np.interp(q,[4*a,4*b],[A-bar(a),B-bar(b)]);beats+=list(bt[q]+w-A+pos);seg.append((s,x[max(0,int(A*sr)-XF):int(A*sr)]));pos+=(int(B*sr)-int(A*sr))/sr
    y=np.zeros((int(round(pos*sr))+XF+int(.6*sr),2));p=0;r=np.linspace(0,1,XF)[:,None]
    for s,_ in seg:n=len(s)-XF;s=s.copy();s[-XF:]*=np.sqrt(1-r);s[:XF if p else 0]*=1;y[p:p+len(s)]+=s;p+=n   # each part rings 30 ms into the next
    L0=beats[4*P['loop'][0]];L1=pos;i0,i1=int(L0*sr),int(L1*sr)
    lead=y[i0-XF:i0] if i0>XF else np.resize(seg[0][1],(XF,2)) if len(seg[0][1])==XF else np.zeros((XF,2))
    y[i1-XF:i1]=y[i1-XF:i1]*np.sqrt(1-r)+lead*np.sqrt(r);y[i1:i1+int(.6*sr)]=y[i0:i0+int(.6*sr)]
    g=.142/np.sqrt((y[i0:i1]**2).mean());y*=g;z=np.concatenate([np.zeros((int(PRE*sr),2)),y]);k=int(.12*sr);q=int(PRE*sr)
    if i0==0:z[q-k:q]=y[i1-k:i1]   # some browsers decode mp3 a few ms late, so the run-up holds music too, not silence
    print(f,'%.1fs'%(len(z)/sr),'gain %.2f'%g,'peak %.2f'%abs(z).max());z=np.clip(z,-1,1);subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i','-','-b:a','160k','-map_metadata','-1',OUT+('anthem' if f=='rage' else f)+'.mp3'],input=z.astype(np.float32).tobytes(),check=True)
    b=np.round(np.array(beats)+PRE,3);TR[f]=dict(a=round(L0+PRE,5),b=round(L1+PRE,5),bar0=P['loop'][0],entry=[int(e) for e in P['entry']],beats=b.tolist())
open('/home/claude/g3d/web/js/tracks.js','w').write('// made by source/music/cut.py: loop start and end in seconds, first bar of the loop, bars it may start on, and the time of every beat\nexport const TRACKS = '+json.dumps(TR,separators=(',',':'))+';\n')
