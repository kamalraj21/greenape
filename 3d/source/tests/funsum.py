import re,json,sys
d={}
for f in sys.argv[1:]:
  for l in open(f):
    m=re.match(r'(ok|smart|mash|passive) (\{.*\})',l)
    if m:d.setdefault(m[1],[]).append(json.loads(m[2]))
  t=open(f).read()
  print('errors:',re.findall(r'.*PAGEERR.*|.*ERR .*',t)[:3])
for k,v in d.items():
  n={};w={}
  for x in v:
    for a,b in (x.get('brainN')or{}).items():n[a]=n.get(a,0)+b
    for a,b in x['why'].items():w[a]=w.get(a,0)+b
  p={}
  for x in v:
    for a,b in (x.get('phys')or{}).items():p[a]=p.get(a,0)+b
  print('  phys',{a:round(b/len(v),1) for a,b in p.items()})
  print(k,len(v),{q:round(sum((x.get(q) or 0) for x in v)/len(v),1) for q in('attacks','hits','kos','perf','blk','frz','bag','locks','skill','copA','emptyPct')},{a:round(b/len(v),1) for a,b in n.items()},w,[x.get('style') for x in v],'bad',sum(x.get('bad',0) for x in v))
