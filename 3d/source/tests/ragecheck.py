import librosa,numpy as np,subprocess,re
W='/home/claude/g3d/web/snd/'
for n,f in(('fight',W+'fight.mp3'),('rage before','/tmp/anthem_old.mp3'),('rage now',W+'anthem.mp3'),('roar now',W+'rage.mp3')):
    y,sr=librosa.load(f,sr=44100);S=abs(librosa.stft(y,n_fft=2048));fr=librosa.fft_frequencies(sr=sr,n_fft=2048);o=librosa.onset.onset_strength(y=y,sr=sr)
    n8=int(.02*sr);e=np.sqrt(np.convolve(librosa.effects.preemphasis(y)**2,np.ones(n8)/n8,'same'))[::n8//2];pk=((e[1:-1]>e[:-2])&(e[1:-1]>=e[2:])&(e[1:-1]>1.25*np.median(e))).sum()/(len(y)/sr)
    env=[round(20*np.log10(np.sqrt((y[i:i+4410]**2).mean())+1e-5)) for i in range(0,min(len(y),44100*3),4410)]
    print(n,'onset %.2f'%o.mean(),'strong hits/s %.1f'%pk,'crest %.1f'%(20*np.log10(abs(y).max()/np.sqrt((y**2).mean()))),'bright',int((S*fr[:,None]).sum()/S.sum()),'low%% %.0f'%(100*(S[fr<120]**2).sum()/(S**2).sum()),env if 'roar' in n else '')
