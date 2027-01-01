import librosa,numpy as np,json
import sys
for f in (sys.argv[1:] or ('cruise','fight','rage')):
    y,sr=librosa.load(f'/home/claude/g3d/music/suno_in/{f}.mp3',sr=22050);h=64
    J=json.load(open(f'/home/claude/g3d/music/suno_in/{f}.json'));B=np.array(J['beats'])[J['phase']:]
    S=abs(librosa.stft(y,n_fft=512,hop_length=h));fr=librosa.fft_frequencies(sr=sr,n_fft=512)
    L=np.log1p(30*S);o=np.maximum(0,L[:,2:]-L[:,:-2]).mean(0);o=np.concatenate([[0],o,[0]])
    W=int(.11*sr/h);out=[]
    for k in range(0,len(B)-16,8):
        acc=np.zeros(2*W+1)
        for t in B[k:k+16]:
            i=int(t*sr/h)
            if i>W and i+W<len(o):acc+=o[i-W:i+W+1]
        pk=np.argsort(acc)[::-1];a=pk[0];q=next((z for z in pk if abs(z-a)>8),a);out.append((k//4,round((a-W)*h/sr*1e3),round((q-W)*h/sr*1e3),round(acc[q]/acc[a],2)))
    print(f,out)
