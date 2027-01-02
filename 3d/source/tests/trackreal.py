# The live page with the real posthog-js library; every request to PostHog is caught here and goes nowhere.
import json,gzip,mimetypes,sys
from playwright.sync_api import sync_playwright
LIB=open('/tmp/ph/package/dist/array.js','rb').read()
def go(human):
    R=[]
    def serve(route):
        q=route.request;u=q.url.split('?')[0]
        if u.endswith('/static/array.js'):return route.fulfill(body=LIB,content_type='text/javascript',headers={'Access-Control-Allow-Origin':'*'})
        if 'posthog.com' in u:
            b=q.post_data_buffer
            if b:
                try:
                    try:b=gzip.decompress(b)
                    except Exception:pass
                    j=json.loads(b);j=j.get('batch',j) if isinstance(j,dict) else j
                    for e in (j if isinstance(j,list) else [j]):R.append((u.split('.com')[1],e.get('event'),e.get('properties',{}).get('ref'),{k:v for k,v in e.get("properties",{}).items() if k in("mode","walls","ended","kos","build")}))
                except Exception as x:R.append((u,'unreadable',str(x)[:60],len(b)))
            return route.fulfill(status=200,body='{"status":1}',content_type='application/json',headers={'Access-Control-Allow-Origin':'*'})
        if '/greenape/3d/' not in u:return route.abort()
        p=u.split('/3d/')[1] or 'index.html'
        try:b=open('/home/claude/g3d/web/'+p,'rb').read()
        except FileNotFoundError:return route.fulfill(status=404)
        if human and p=='js/track.js':b=b.replace(b'autocapture: false',b'opt_out_useragent_filter: true, autocapture: false')   # test only: let the headless browser through PostHog's bot filter
        route.fulfill(body=b,content_type='text/javascript' if p.endswith('.js') else mimetypes.guess_type(p)[0] or 'application/octet-stream')
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']+(['--disable-blink-features=AutomationControlled'] if human else []))
        c=b.new_context(viewport=dict(width=320,height=560),**(dict(user_agent='Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36') if human else {}));c.route('**/*',serve);g=c.new_page()
        g.goto('https://kamalraj21.github.io/greenape/3d/?gfx=low&ref=whatsapp',wait_until='commit');g.wait_for_function("document.getElementById('load').classList.contains('ready')",timeout=300000);g.click('#lgo',timeout=90000);g.evaluate("GA.roam()");g.wait_for_timeout(3000);g.evaluate("(()=>{const w=GA.W.walls[0];GA.startSpray(w);GA.G.sprayT=1;w.cov=w.cells;GA.In.down=true})()");g.wait_for_timeout(3000);g.evaluate("document.getElementById('quit').onclick()");g.wait_for_timeout(15000)
        print('bot filter off (stands in for a person)' if human else 'automated browser, as live',g.evaluate("[posthog.__loaded,posthog.version||posthog.LIB_VERSION]"));[print('  ',x) for x in R] or print('   sent nothing');b.close()
go(True)
