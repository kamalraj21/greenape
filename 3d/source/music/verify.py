import librosa,numpy as np,json,re
T=json.loads(re.search(r'TRACKS = (.*);',open('/home/claude/g3d/web/js/tracks.js').read()).group(1))
for f,d in T.items():
    y,sr=librosa.load('/home/claude/g3d/web/snd/%s.mp3'%('anthem' if f=='rage' else f),sr=22050)
    a,b=int(d['a']*sr),int(d['b']*sr); lp=np.concatenate([y[:b],y[a:a+int(8*sr)]]);h=64
    o=librosa.onset.onset_strength(y=lp,sr=sr,hop_length=h,aggregate=np.median); B=np.array(d['beats']);ext=np.concatenate([B,B[B>=d['a']-.01][:16]-d['a']+d['b']])
    off=[]
    for t in ext:
        i=int(t*sr/h);w=o[max(0,i-17):i+18];off.append((np.argmax(w)-min(17,i))*h/sr*1e3)
    off=np.array(off);n=len(B);iv=np.diff(ext)*1e3
    print(f,'beats',n,'offset ms med %.0f, |>30| %.0f%%'%(np.median(off),(abs(off-np.median(off))>30).mean()*100),'after seam',off[n:n+8].round().tolist(),'before',off[n-4:n].round().tolist(),'iv around seam',iv[n-4:n+3].round().tolist(),'iv range',iv.min().round(),iv.max().round())
    dB=lambda s:20*np.log10(np.sqrt((s**2).mean())+1e-9);print('  level around seam',[round(dB(lp[b+int(k*.1*sr):b+int((k+1)*.1*sr)]),1) for k in range(-5,5)],'sample jump',abs(lp[b]-lp[b-1]).round(3),'typ',np.percentile(abs(np.diff(lp)),99).round(3))
