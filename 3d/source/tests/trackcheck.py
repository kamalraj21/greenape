# Plays the page as if it were live, with PostHog replaced by a recorder: nothing leaves this machine.
import json,time,urllib.request,mimetypes
from playwright.sync_api import sync_playwright
STUB="window.posthog={__loaded:false,S:[],init(k,o){this.o=o;this.__loaded=true;o.loaded()},capture(e,p){localStorage.T=(localStorage.T||'')+e+':'+(p.ended||'')+' ';this.S.push([e,p]);window.REC(JSON.stringify([e,p]))}}"
R=[]
def serve(route):
    u=route.request.url.split('?')[0]
    if 'posthog' in u:return route.fulfill(body=STUB,content_type='text/javascript',headers={'Access-Control-Allow-Origin':'*'})
    if 'kamalraj21.github.io/greenape/3d/' not in u:return route.abort()
    p=u.split('/3d/')[1] or 'index.html'
    try:b=open('/home/claude/g3d/web/'+p,'rb').read()
    except FileNotFoundError:return route.fulfill(status=404)
    route.fulfill(body=b,content_type='text/javascript' if p.endswith('.js') else 'font/woff2' if p.endswith('woff2') else mimetypes.guess_type(p)[0] or 'application/octet-stream')
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);c=b.new_context(viewport=dict(width=320,height=560),has_touch=True,is_mobile=True);c.route('**/*',serve)
    def page(q=''):
        g=c.new_page();g.on('pageerror',lambda e:print('ERR',str(e)[:200]));g.expose_function('REC',lambda s:R.append(json.loads(s)));g.goto('https://kamalraj21.github.io/greenape/3d/?gfx=low'+q,wait_until='commit');return g
    def show(t):
        print('\n'+t,c.pages[-1].evaluate('localStorage.T'));[print('  ',e,{k:v for k,v in x.items() if k not in('game','build','device')}) for e,x in R];R.clear()
    g=page('&ref=whatsapp');g.wait_for_function("document.getElementById('load').classList.contains('ready')",timeout=300000);g.click('#lgo',timeout=90000);g.wait_for_timeout(1000)
    print(g.evaluate("JSON.stringify(posthog.o)"))
    g.evaluate("GA.mission(0)");g.wait_for_timeout(6000);g.evaluate("GA.G.tags=3;GA.end(true)");g.wait_for_timeout(1000);g.evaluate("GA.mission(1)");g.wait_for_timeout(3000);g.evaluate("GA.end(false)");g.wait_for_timeout(1000);g.evaluate("GA.play()");g.wait_for_timeout(3000);g.evaluate("document.getElementById('quit').onclick()");g.evaluate("GA.roam()");g.wait_for_timeout(25000);g.evaluate("GA.hurt('x')");g.evaluate("TRACK.run.t");g.reload(wait_until='commit');g.wait_for_timeout(3000);show('First visit, then a refresh');
    g.wait_for_timeout(1000);g.evaluate("addEventListener('pagehide',()=>{localStorage.setItem('ga3d_an_last',String(Date.now()-36e5*20));localStorage.setItem('ga3d_an_first',String(Date.now()-864e5))})");g.close();R.clear();g=page();g.wait_for_timeout(3000);show('Back the next day');g.close();R.clear()
    g=page('&me=1');g.wait_for_timeout(2000);g.close();R.clear();g=page();g.wait_for_timeout(2000);show('Own phone marked with ?me=1 (should be empty)');b.close()
