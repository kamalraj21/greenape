# which triangles span bones that move far apart (arm vs body)?
from lib import *
for k in('hi','lo'):
    Z=np.load(k+'.npz');w=np.load(k+'_w.npz');P,F=Z['P'],Z['F'];W=np.zeros((len(P),18));np.add.at(W,(np.arange(len(P))[:,None],w['jo']),w['we']/255.)
    arm=W[:,3:9].sum(1)+W[:,14:16].sum(1);d=arm[F].max(1)-arm[F].min(1);b=(d>.35);c=P[F[b]].mean(1);print(k,b.sum());h,e=np.histogram(c[:,1],np.arange(-.7,.6,.1));print(dict(zip(e.round(1),h)))
    f=F[b];g=f[(P[f].mean(1)[:,1]<.1)];print(np.c_[P[g].mean(1)][:12].round(2).tolist())
