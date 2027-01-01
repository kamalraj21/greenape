# Films the loading screen as a first-time visitor on a slowed connection, then as a returning one.
import time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for n,w,h in [('P',390,800),('L',740,360),('S',320,568),('D',1280,720)]:
        c=b.new_context(viewport=dict(width=w,height=h),has_touch=n!='D',is_mobile=n!='D');g=c.new_page();err=[];g.on('pageerror',lambda e:err.append(str(e)[:200]))
        cd=c.new_cdp_session(g);cd.send('Network.enable')
        if n=='P':cd.send('Network.emulateNetworkConditions',dict(offline=False,latency=40,downloadThroughput=4e6,uploadThroughput=1e6))
        g.goto('http://localhost:8790/index.html?gfx=low',wait_until='commit')
        if n=='P':
            for i in range(3):time.sleep(1.6);g.screenshot(path=f'/tmp/L{n}{i}.jpg',type='jpeg',quality=88,timeout=120000)
        g.wait_for_function("document.getElementById('load').classList.contains('ready')",timeout=280000);time.sleep(.7);g.screenshot(path=f'/tmp/L{n}r.jpg',type='jpeg',quality=88,timeout=120000)
        g.click('#lgo',timeout=60000);time.sleep(1.5);g.screenshot(path=f'/tmp/L{n}m.jpg',type='jpeg',quality=88,timeout=120000);print(n,g.evaluate("[document.getElementById('load').hidden,document.getElementById('menu').hidden]"),err)
        if n=='S':
            g.click('#bstory',timeout=60000);g.wait_for_function("document.getElementById('load').classList.contains('ready')",timeout=60000);time.sleep(.5);g.screenshot(path='/tmp/Lst.jpg',type='jpeg',timeout=120000);g.click('#lgo',timeout=60000);time.sleep(1);print('story again',g.evaluate("[document.getElementById('load').hidden,document.getElementById('menu').hidden]"))
            g.reload();g.wait_for_function("document.getElementById('load').hidden",timeout=280000);print('returning: straight to menu',g.evaluate("document.getElementById('menu').hidden"))
        c.close()
