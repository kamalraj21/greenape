import re,json,glob
for f in sorted(glob.glob('/tmp/mb_*.out')):
    t=open(f).read();e=re.findall(r'.*(?:PAGEERR|ERR ).*',t)
    if e:print(f,e[:2])
    for x in re.findall(r'^(?:ok|smart) (\{.*\})',t,re.M):
        j=json.loads(x);print(j['M'],'WON' if j['done'] else 'no ',f"stage {j['stg']} c{j['c']}",'*'*j['stars'],j['s'],'s hits',j['hits'],j['bad'])
t=open('/tmp/roam.out').read();print('roam',re.findall(r'.*(?:PAGEERR|ERR ).*',t)[:3])
for x in re.findall(r'^ok (\{.*\})',t,re.M):
    j=json.loads(x);print({k:j[k] for k in('TF','revived','rep','heat','hits','kos','attacks','walls','copA','s','bad')})
