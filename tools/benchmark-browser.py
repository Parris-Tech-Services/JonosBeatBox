#!/usr/bin/env python3
"""Measure browser display and Canvas draw cadence, not microphone latency."""
import argparse
import hashlib
import json
import math
import platform
import statistics
from pathlib import Path
from playwright.sync_api import sync_playwright

PAGES = {'idle': 'index.html', 'demo': 'index.html', 'stage': 'beat-lab.html?activity=stage'}
PROBE = r"""(() => {
const original=window.requestAnimationFrame.bind(window), methods=['fillRect','clearRect','stroke','fill','drawImage','fillText','strokeRect'];
let active=false, draw=false, frames=[], draws=[], lastDraw=-1;
for(const name of methods){const fn=CanvasRenderingContext2D.prototype[name];CanvasRenderingContext2D.prototype[name]=function(...args){if(active)draw=true;return fn.apply(this,args)}}
window.requestAnimationFrame=callback=>original(t=>{active=true;draw=false;try{return callback(t)}finally{if(draw&&lastDraw!==t){draws.push(t);lastDraw=t}active=false}});
window.bbProbe={measure:ms=>new Promise(resolve=>{frames=[];draws=[];lastDraw=-1;const begin=performance.now();function frame(t){frames.push(t);if(t-begin>=ms)resolve({frames,draws,elapsed:t-begin});else original(frame)}original(frame)})};
})()"""


def metrics(times, elapsed):
    if not math.isfinite(elapsed) or elapsed <= 0 or any(not math.isfinite(x) for x in times):
        raise ValueError('invalid timestamps')
    gaps = [b-a for a,b in zip(times,times[1:])]
    if any(g <= 0 for g in gaps):
        raise ValueError('timestamps must strictly increase')
    return {'count':len(times),'fps':len(times)*1000/elapsed,
            'median_ms':statistics.median(gaps) if gaps else None,
            'p95_ms':sorted(gaps)[math.ceil(.95*len(gaps))-1] if gaps else None,
            'gaps_over_50ms':sum(g>50 for g in gaps)}


def compare(baseline, current):
    if baseline['conditions'] != current['conditions']:
        raise ValueError('baseline conditions differ')
    a,b=baseline['canvas'],current['canvas']
    if not a['fps'] or a['p95_ms'] is None or b['p95_ms'] is None:
        return {'status':'NOT_COMPARABLE'}
    fps_change=(b['fps']/a['fps']-1)*100
    p95_change=(b['p95_ms']/a['p95_ms']-1)*100
    return {'status':'REVIEW' if fps_change < -10 or p95_change > 10 else 'WITHIN_10_PERCENT',
            'fps_change_pct':fps_change,'p95_change_pct':p95_change}


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--url',required=True,help='Trusted local app origin, e.g. http://127.0.0.1:8765')
    p.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1])
    p.add_argument('--engine',choices=['chromium','firefox'],default='chromium')
    p.add_argument('--browser-path');p.add_argument('--scenario',choices=list(PAGES),default='demo')
    p.add_argument('--width',type=int,default=1600);p.add_argument('--height',type=int,default=900)
    p.add_argument('--seconds',type=int,default=30);p.add_argument('--baseline',type=Path)
    p.add_argument('--output',type=Path,required=True);p.add_argument('--machine-label',required=True)
    a=p.parse_args()
    from urllib.parse import urlsplit
    u=urlsplit(a.url)
    if u.scheme!='http' or u.hostname not in ('127.0.0.1','localhost','::1') or u.username or u.password or u.path not in ('','/') or u.query or u.fragment:
        p.error('Use an explicit loopback HTTP origin only')
    if not 5<=a.seconds<=120 or not 320<=a.width<=3840 or not 240<=a.height<=2160:
        p.error('Invalid duration or viewport')
    origin=a.url.rstrip('/');route=PAGES[a.scenario];path=route.split('?')[0];errors=[];unexpected=[]
    with sync_playwright() as pw:
        opts={'headless':True}
        if a.browser_path: opts['executable_path']=a.browser_path
        browser=getattr(pw,a.engine).launch(**opts)
        try:
            context=browser.new_context(viewport={'width':a.width,'height':a.height},reduced_motion='no-preference',permissions=[])
            page=context.new_page();page.add_init_script(PROBE);page.on('pageerror',lambda e:errors.append(str(e)))
            def guard(r):
                if r.request.url.startswith(origin+'/') and r.request.method=='GET':r.continue_()
                elif r.request.url.startswith('data:'):r.continue_()
                else:unexpected.append(r.request.url);r.abort()
            page.route('**/*',guard)
            response=page.goto(origin+'/'+route+('&' if '?' in route else '?')+'automic=0')
            source_hash=hashlib.sha256((a.root/path).read_bytes()).hexdigest()
            if response is None or not response.ok or hashlib.sha256(response.body()).hexdigest()!=source_hash:
                raise RuntimeError('Served HTML does not match the local candidate')
            if a.scenario=='demo':page.locator('#demo').click()
            elif a.scenario=='stage':page.locator('#pg-pads [data-lane=low]').click()
            page.wait_for_timeout(1000)
            actual=page.evaluate('document.documentElement.dataset.theme || "dark"')
            raw=page.evaluate('(ms)=>window.bbProbe.measure(ms)',a.seconds*1000)
            if errors or unexpected:raise RuntimeError(f'Browser errors={errors}; unexpected requests={unexpected}')
            result={'conditions':{'machine':a.machine_label,'platform':platform.system(),'engine':a.engine,'browser':browser.version,'scenario':a.scenario,'viewport':[a.width,a.height],'seconds':a.seconds,'theme':actual},'served_source_sha256':source_hash,'display':metrics(raw['frames'],raw['elapsed']),'canvas':metrics(raw['draws'],raw['elapsed']),'limitations':'Browser RAF and instrumented Canvas2D draw callbacks only; served HTML hash verified against local candidate. No CPU, memory, or audio latency measurement. Headless, no physical device claim.'}
            if a.baseline:result['comparison']=compare(json.loads(a.baseline.read_text()),result)
            a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
        finally:browser.close()

if __name__=='__main__':main()
