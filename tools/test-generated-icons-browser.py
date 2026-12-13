#!/usr/bin/env python3
"""Local, offline browser gate for generated artwork (no installer or device access)."""
import argparse
import base64
import hashlib
import http.server
import json
import threading
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

PAGES = {
    'index.html': ('#ux-theme', {'app':1,'free-play':1,'practice':1,'arcade':1,'jam-along':1,'adventure':1,'create':1,'settings':1,'help':1}),
    'drum-tutor.html': ('#theme', {'app':1,'free-play':1,'arcade':1,'practice':2,'create':2}),
    'beat-lab.html': ('#pg-theme-toggle', {'app':1,'free-play':2,'practice':1,'create':1,'arcade':1,'jam-along':1,'adventure':1}),
}
SIZES = ((1600,900),(1366,768),(1280,720),(390,844))
READ_ONLY_ROUTES = {'/update-status.json','/update-versions.json'}


def handler(root):
    class Handler(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            path = urlsplit(self.path).path
            name = 'index.html' if path == '/' else path[1:]
            if name in PAGES:
                body = (root / name).read_bytes()
                self.send_response(200)
                self.send_header('Content-Type','text/html; charset=utf-8')
                self.send_header('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'")
                self.send_header('Cache-Control','no-store')
                self.send_header('Content-Length',str(len(body)))
                self.end_headers()
                self.wfile.write(body)
            else:
                # No updater is running in this isolated browser test.
                self.send_error(404)
        def log_message(self,*args):
            pass
    return Handler


def check_images(page, root, expected):
    actual = page.locator('img[data-bb-art]').evaluate_all("""async images => await Promise.all(images.map(async i => {
      await i.decode(); return {name:i.dataset.bbArt,src:i.getAttribute('src'),alt:i.getAttribute('alt'),hidden:i.getAttribute('aria-hidden'),width:i.naturalWidth,height:i.naturalHeight};
    }))""")
    counts = {}
    for i in actual:
        name = i['name']
        assert name in expected, name
        counts[name] = counts.get(name,0)+1
        assert i['alt'] == '' and i['hidden'] == 'true', name
        assert (i['width'],i['height']) == (256,256), name
        prefix = 'data:image/webp;base64,'
        assert i['src'].startswith(prefix), name
        assert base64.b64decode(i['src'][len(prefix):],validate=True) == (root/'assets/generated-icons'/f'{name}.webp').read_bytes(), name
    assert counts == expected, (counts,expected)


def layout(page, selector):
    # Check the labelled artwork containers, not the deliberately scrollable sequencer.
    bad = page.locator(selector).evaluate_all("""nodes => nodes.flatMap(n => {
      const r=n.getBoundingClientRect(); if(!r.width||!r.height)return [];
      const child=n.querySelector('img[data-bb-art]'); const ir=child?.getBoundingClientRect();
      return r.left < -2 || r.right > innerWidth+2 || n.scrollWidth>n.clientWidth+2 || (ir && (ir.width<24||ir.height<24||ir.left<r.left-2||ir.right>r.right+2)) ? [n.innerText.trim().slice(0,80)] : [];
    })""")
    assert not bad, f'Clipped artwork controls: {bad}'


def run(browser, root, base, output, engine, selected):
    records = []
    for width,height in SIZES:
        context=browser.new_context(viewport={'width':width,'height':height},reduced_motion='reduce')
        page=context.new_page()
        errors, unexpected = [], []
        page.on('pageerror',lambda e: errors.append(str(e)))
        def route(r):
            url=r.request.url
            parsed=urlsplit(url)
            allowed={f'/{n}' for n in PAGES}|{'/'}|READ_ONLY_ROUTES
            if url.startswith(base+'/') and parsed.path in allowed and r.request.method=='GET':
                r.continue_()
            elif parsed.scheme=='data':
                r.continue_()
            else:
                unexpected.append((r.request.method,url));r.abort()
        page.route('**/*',route)
        try:
            for name in selected:
                theme, expected=PAGES[name]
                page.goto(base+'/'+name,wait_until='load')
                check_images(page,root,expected)
                for appearance in ('dark','light'):
                    # Shared theme persists across pages; the button describes the next theme.
                    current=page.locator('html').get_attribute('data-theme') or 'dark'
                    if current != appearance:
                        page.locator(theme).click()
                    assert (page.locator('html').get_attribute('data-theme') or 'dark') == appearance
                    if name=='index.html':
                        layout(page,'.activities a')
                        page.locator('.ux-settings summary').click()
                        expect(page.locator('.ux-settings img[data-bb-art=settings]')).to_be_visible()
                        page.screenshot(path=str(output/f'{engine}-{width}x{height}-{appearance}-settings.png'),full_page=True)
                        page.locator('.ux-settings summary').click()
                    elif name=='drum-tutor.html':
                        layout(page,'header .nav, header #tutor, header #creator')
                        page.locator('#creator').focus();page.keyboard.press('Enter')
                        expect(page.locator('#creator')).to_have_attribute('aria-pressed','true')
                        expect(page.locator('.bb-create-art')).to_be_visible()
                        page.locator('#tutor').focus();page.keyboard.press('Enter')
                        expect(page.locator('.bb-practice-art')).to_be_visible()
                    else:
                        layout(page,'#pg-nav button')
                        for tab in ('arcade','jam','adventure','stage','create'):
                            target=page.locator(f'#pg-nav [data-tab={tab}]')
                            target.focus();page.keyboard.press('Enter')
                            expect(target).to_have_attribute('aria-pressed','true')
                            page.screenshot(path=str(output/f'{engine}-{width}x{height}-{appearance}-{tab}.png'),full_page=True)
                    page.screenshot(path=str(output/f'{engine}-{width}x{height}-{appearance}-{name}.png'),full_page=True)
                    records.append({'page':name,'viewport':[width,height],'theme':appearance})
                assert not errors,errors
                assert not unexpected,unexpected
        finally:
            context.close()
    return records


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1])
    parser.add_argument('--engine',choices=('chromium','firefox'),default='chromium')
    parser.add_argument('--browser-path')
    parser.add_argument('--output',type=Path,default=Path('/tmp/beatbox-artwork-evidence'))
    parser.add_argument('--pages',nargs='+',choices=list(PAGES),default=list(PAGES))
    args=parser.parse_args()
    args.output.mkdir(parents=True,exist_ok=True)
    root=args.root.resolve()
    server=http.server.ThreadingHTTPServer(('127.0.0.1',0),handler(root))
    thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
    try:
        with sync_playwright() as p:
            opts={'headless':True}
            if args.browser_path: opts['executable_path']=args.browser_path
            elif args.engine=='chromium' and Path('/usr/bin/chromium').is_file(): opts['executable_path']='/usr/bin/chromium'
            if args.engine=='chromium': opts['args']=['--no-sandbox']
            browser=getattr(p,args.engine).launch(**opts)
            try:
                records=run(browser,root,f'http://127.0.0.1:{server.server_port}',args.output,args.engine,args.pages)
                result={'engine':args.engine,'browser_version':browser.version,'source_sha256':{n:hashlib.sha256((root/n).read_bytes()).hexdigest() for n in args.pages},'passed':records}
                (args.output/f'{args.engine}-result.json').write_text(json.dumps(result,indent=2)+'\n')
                print(f'PASS {args.engine}: {len(records)} page/viewport/theme combinations; zero unexpected requests or browser errors')
            finally: browser.close()
    finally:
        server.shutdown();server.server_close();thread.join(2)

if __name__=='__main__': main()
