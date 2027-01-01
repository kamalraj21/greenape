import librosa,numpy as np,json,sys
def M(y,sr):
    S=abs(librosa.stft(y,n_fft=2048));fr=librosa.fft_frequencies(sr=sr,n_fft=2048);n=int(.02*sr);e=np.sqrt(np.convolve(librosa.effects.preemphasis(y)**2,np.ones(n)/n,'same'))[::n//2];pk=((e[1:-1]>e[:-2])&(e[1:-1]>=e[2:])&(e[1:-1]>1.25*np.median(e))).sum()/(len(y)/sr)
    return dict(rms=round(20*np.log10(np.sqrt((y**2).mean())),1),onset=round(float(librosa.onset.onset_strength(y=y,sr=sr).mean()),2),hits=round(pk,1),bright=int((S*fr[:,None]).sum()/S.sum()),low=int(100*(S[fr<120]**2).sum()/(S**2).sum()))
for n in('fight','anthem'):
    y,sr=librosa.load(f'/home/claude/g3d/web/snd/{n}.mp3',sr=44100);print(n,M(y,sr))
y,sr=librosa.load('/home/claude/g3d/music/suno_in/rage2.mp3',sr=44100);J=json.load(open('/home/claude/g3d/music/suno_in/rage2.json'));B=np.array(J['beats'])[J['phase']:][::4];print('first bar at',B[0])
for i in range(0,len(B)-4,4):print(i,M(y[int(B[i]*sr):int(B[i+4]*sr)],sr))
