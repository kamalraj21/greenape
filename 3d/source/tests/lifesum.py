import sys,re,collections as C
k=[x.split(' ') for l in open(sys.argv[1]) if l.startswith('KL') for x in l[3:].strip().split('|')]
print(len(k),'avg life',round(sum(float(x[1]) for x in k)/len(k),2),'no attack',sum(x[2]=='0' for x in k),'attacks/KO',round(sum(int(x[2]) for x in k)/len(k),2))
for w,n in C.Counter(x[3] for x in k).most_common():
  q=[x for x in k if x[3]==w];print(w,n,'life',round(sum(float(x[1]) for x in q)/n,1),'0att',sum(x[2]=='0' for x in q))
