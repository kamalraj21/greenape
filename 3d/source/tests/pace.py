import subprocess,re,json
o=open('/tmp/new.out').read();R=[json.loads(l.split(' ',1)[1]) for l in o.split('\n') if l[:2] in('ok','sm')]
a=lambda k:round(sum(r[k] for r in R)/len(R),2);print({k:a(k) for k in('attacks','hits','kos','perf','quick','walls','evGap','maxGap','bag','bad')});b={}
for r in R:
    for k,v in r['beats'].items():b[k]=b.get(k,0)+v
print(b)
