cd /home/claude/g3d; for m in "'ok'" "'smart'"; do for k in 1 2; do python3 tools/fun.py "[$m]" 6 0 > /tmp/lv_$(echo $m|tr -d "'")$k.out 2>&1 & done; done; wait
python3 - <<'P'
import re,json
for m in('ok','smart'):
    v=[json.loads(x) for k in(1,2) for x in re.findall(r'^'+m+r' (\{.*\})',open(f'/tmp/lv_{m}{k}.out').read(),re.M)]
    print(m,'died',sum(x['end']=='over' and x['s']<119 for x in v),'of',len(v),'secs',sorted(x['s'] for x in v),'hits',sum(x['hits'] for x in v)/len(v),'atk',round(sum(x['attacks'] for x in v)/len(v),1),'cop',round(sum(x['copA'] for x in v)/len(v),1),'walls',sum(x['walls'] for x in v)/len(v),'bad',sum(x['bad'] for x in v))
P
