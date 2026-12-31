import sys,time,json
from playwright.sync_api import sync_playwright
# usage: shot.py out w h query script-lines...
INIT=None
def run(jobs,w=960,h=540,q='',mobile=False):
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        c=b.new_context(viewport=dict(width=w,height=h),has_touch=mobile,is_mobile=mobile,device_scale_factor=1);pg=c.new_page();log=[]
        if INIT:pg.add_init_script(INIT)
        pg.on('console',lambda m:log.append(m.text[:900]) if m.type in('error','warning') else None);pg.on('pageerror',lambda e:log.append('PAGEERR '+str(e)[:900]))
        t=time.time();pg.goto('http://localhost:8790/index.html?step&'+q)
        try:pg.wait_for_function('window.READY===1',timeout=280000)
        except Exception as e:print('NOT READY',str(e)[:100])
        print('load',round(time.time()-t,1))
        for name,js in jobs:
            t=time.time()
            try:r=pg.evaluate('async()=>{const {G,In,hero,W,track,cops,traffic,cam,pipe,renderer,advance,play,startSpray,spawnCop,keys,F,fight}=GA;const run=(n,dt=1/60)=>{for(let i=0;i<n;i++)advance(dt)};'+js+'}')
            except Exception as e:r='ERR '+str(e)[:500]
            if name:
                pg.evaluate("()=>{GA.renderer.info.reset();GA.pipe.render()}");i=pg.evaluate("()=>[GA.renderer.info.render.calls,GA.renderer.info.render.triangles]");pg.screenshot(path=f'/tmp/{name}.jpg',type='jpeg',quality=88);print(name,r,i,round(time.time()-t,1))
            else:print(r)
        print('\n'.join(dict.fromkeys(log))[:3000]);b.close()
