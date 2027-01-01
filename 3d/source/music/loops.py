# finds bar lines and loop points in the Suno tracks
import librosa,numpy as np,json,sys
def load(f):
    y,sr=librosa.load(f'/home/claude/g3d/music/suno_in/{f}.mp3',sr=22050);h=128
    H,P=librosa.effects.hpss(y);o=librosa.onset.onset_strength(y=y,sr=sr,hop_length=h,aggregate=np.median)
    S=abs(librosa.stft(P,n_fft=1024,hop_length=h));fr=librosa.fft_frequencies(sr=sr,n_fft=1024);d=lambda a,b:np.maximum(0,np.diff(np.log1p(20*S[(fr>=a)&(fr<b)]).mean(0),prepend=0))
    low,mid,al=d(30,140),d(1200,5000),d(30,9000)
    _,b=librosa.beat.beat_track(onset_envelope=al,sr=sr,hop_length=h,start_bpm=float(__import__('os').environ.get('BPM','133')),tightness=600);t=b*h/sr
    # straighten: robust local line through 17 beats
    k=np.arange(len(t));g=np.empty(len(t))
    for i in k:
        w=k[max(0,i-10):i+11];p=np.polyfit(w,t[w],1);r=abs(t[w]-np.polyval(p,w));q=w[r<=np.median(r)*2.5+1e-3];p=np.polyfit(q,t[q],1);g[i]=np.polyval(p,i)
    at=lambda e,x:np.array([e[max(0,int((v-.03)*sr/h)):int((v+.04)*sr/h)+1].max() if v*sr/h<len(e)-8 else 0 for v in x])
    sc=[(at(low,g[p::4]).mean()+at(low,g[p+2::4]).mean()*.5-at(mid,g[p::4]).mean()*.3+at(mid,g[p+1::4]).mean()*.3+at(mid,g[p+3::4]).mean()*.3) for p in range(4)]
    C=librosa.feature.chroma_cqt(y=H,sr=sr,hop_length=512);cb=librosa.util.sync(C,(g*sr/512).astype(int));ch=np.array([1-np.dot(cb[:,i],cb[:,i-1])/(np.linalg.norm(cb[:,i])*np.linalg.norm(cb[:,i-1])+1e-9) if 0<i<cb.shape[1] else 0 for i in range(len(g))]);hc=[ch[p::4].mean() for p in range(4)]
    return y,sr,g,sc,hc,low,mid,C
if __name__=='__main__':
    for f in (sys.argv[1:] or ('cruise','fight','rage')):
        y,sr,g,sc,hc,low,mid,C=load(f);iv=np.diff(g)
        print(f,len(g),'beats, local bpm %.1f..%.1f'%(60/iv.max(),60/iv.min()),'phase drums',np.round(sc,3),'chords',np.round(hc,3))
        p=int(np.argmax(np.array(sc)/max(sc)+np.array(hc)/max(hc)));bars=g[p::4];nb=len(bars)-1
        M=librosa.feature.mfcc(y=y,sr=sr,n_mfcc=14,hop_length=512);F=[]
        for i in range(nb):
            e=np.linspace(bars[i],bars[i+1],9)*sr/512;F.append(np.concatenate([np.concatenate([C[:,int(a):max(int(a)+1,int(b))].mean(1)*3,M[1:,int(a):max(int(a)+1,int(b))].mean(1)/40]) for a,b in zip(e[:-1],e[1:])]))
        F=np.array(F);D=np.linalg.norm(F[:,None]-F[None],axis=2);D/=np.median(D)
        r=[20*np.log10(np.sqrt((y[int(a*sr):int(b*sr)]**2).mean())+1e-6) for a,b in zip(bars[:-1],bars[1:])];print('  phase',p,'bars',nb,'rms',np.round(r,0).astype(int).tolist())
        nov=[0]*nb
        for i in range(4,nb-4):nov[i]=D[i-4:i,i:i+4].mean()-.5*D[i-4:i,i-4:i].mean()-.5*D[i:i+4,i:i+4].mean()
        print('  section starts',[(int(i),round(float(nov[i]),2)) for i in sorted(np.argsort(nov)[-9:])])
        c=[]
        for a in range(0,nb-9):
            for b in range(a+8,nb-1):
                if (b-a)%4==0:c.append((round(float((D[a,b]+D[a+1,b+1]+(D[a-1,b-1] if a else 1))/3),2),a,b))
        for L in((40,48),(28,36),(8,8),(16,16)):print('  loops',L,sorted(q for q in c if L[0]<=q[2]-q[1]<=L[1])[:5])
        json.dump({'beats':g.tolist(),'phase':p},open(f'/home/claude/g3d/music/suno_in/{f}.json','w'))
