#!/usr/bin/env python3
"""Test shared motion with actual browser media queries; full app mode needs a checkout."""
import argparse
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
KEY = 'beatbox-motion-v1'
FILES = ('index.html','drum-tutor.html','beat-lab.html')


def fixture(browser):
    source = (ROOT/'tools/integrate-shared-motion.cjs').read_text()
    script = source[source.index('function installMotion('):source.index('\nfunction control(')]
    page = browser.new_page(reduced_motion='no-preference')
    try:
        page.set_content('<input type="checkbox" id="bb-motion"><span id="bb-motion-note"></span>')
        page.evaluate('''() => {let saved=null; const data={getItem:()=>saved,setItem:(k,v)=>saved=v,removeItem:()=>saved=null};Object.defineProperty(window,'localStorage',{value:data});window.readFixture=()=>saved;}''')
        page.evaluate('(' + script + ')(window,document,"bb-motion",v=>window.effective=v)')
        assert page.locator('html').get_attribute('data-bb-motion') == 'full'
        page.locator('#bb-motion').check()
        assert page.evaluate('readFixture()') == 'reduce'
        page.emulate_media(reduced_motion='reduce')
        page.wait_for_function('document.getElementById("bb-motion").disabled')
        assert page.locator('#bb-motion').is_checked()
        assert page.locator('#bb-motion-note').inner_text() == 'On · system setting'
        page.emulate_media(reduced_motion='no-preference')
        page.wait_for_function('!document.getElementById("bb-motion").disabled')
        assert page.locator('#bb-motion').is_checked()
        page.locator('#bb-motion').uncheck()
        assert page.evaluate('readFixture()') is None
        assert page.locator('html').get_attribute('data-bb-motion') == 'full'
    finally:
        page.close()


def app(browser):
    page = browser.new_page(reduced_motion='no-preference', viewport={'width':1366,'height':768})
    errors, unexpected = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    def route(r):
        from urllib.parse import urlsplit
        u = urlsplit(r.request.url)
        if u.scheme == 'http' and u.netloc == 'localhost' and u.path[1:] in FILES and r.request.method == 'GET':
            r.fulfill(content_type='text/html; charset=utf-8', body=(ROOT/u.path[1:]).read_bytes())
        elif u.scheme == 'http' and u.netloc == 'localhost' and u.path in ('/update-status.json','/update-versions.json') and r.request.method == 'GET':
            r.fulfill(status=404, body='No installed updater in test')
        else:
            unexpected.append(r.request.url)
            r.abort()
    page.route('**/*', route)
    page.add_init_script('''() => {if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException("Unavailable","NotFoundError")}}''')
    def open_page(name):
        page.goto('http://localhost/'+name+'?automic=0'+('&activity=stage' if name=='beat-lab.html' else ''))
    try:
        open_page('index.html')
        page.locator('.ux-settings summary').click()
        page.locator('#bb-motion').check()
        assert page.evaluate('(key)=>localStorage.getItem(key)',KEY) == 'reduce'
        before=page.evaluate('__beatbox.hitCount')
        page.locator('.ux-settings summary').click()
        page.locator('#ux-tap-proxy').click()
        assert page.evaluate('__beatbox.hitCount') == before+1
        assert page.evaluate('__beatbox.parts.length===0 && __beatbox.flashTotal===0')
        for name in FILES[1:]:
            open_page(name)
            assert page.locator('html').get_attribute('data-bb-motion') == 'reduce'
        page.locator('#pg-reduce').uncheck()
        assert page.evaluate('(key)=>localStorage.getItem(key)',KEY) is None
        open_page('drum-tutor.html')
        assert page.locator('html').get_attribute('data-bb-motion') == 'full'
        page.emulate_media(reduced_motion='reduce')
        page.wait_for_function('document.documentElement.dataset.bbMotion==="reduce"')
        assert page.locator('#bb-motion').is_disabled()
        page.emulate_media(reduced_motion='no-preference')
        page.wait_for_function('document.documentElement.dataset.bbMotion==="full"')
        assert not errors,errors
        assert not unexpected,unexpected
    finally:
        page.close()


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--engine',choices=('chromium','firefox'),default='chromium')
    parser.add_argument('--app',action='store_true')
    args=parser.parse_args()
    with sync_playwright() as p:
        opts={'headless':True}
        if args.engine=='chromium':
            if os.environ.get('BEATBOX_BROWSER_PATH'):
                opts['executable_path']=os.environ['BEATBOX_BROWSER_PATH']
            elif Path('/usr/bin/chromium').is_file():
                opts['executable_path']='/usr/bin/chromium'
        browser=getattr(p,args.engine).launch(**opts)
        try:
            fixture(browser)
            print('PASS fixture',args.engine,browser.version)
            if args.app:
                app(browser)
                print('PASS full app',args.engine,browser.version)
        finally:
            browser.close()


if __name__=='__main__':
    main()
