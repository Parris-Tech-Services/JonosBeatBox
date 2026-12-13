#!/usr/bin/env python3
import importlib.util
from pathlib import Path
import unittest
from playwright.sync_api import sync_playwright

spec=importlib.util.spec_from_file_location('bench',Path(__file__).with_name('benchmark-browser.py'))
b=importlib.util.module_from_spec(spec);spec.loader.exec_module(b)

class Tests(unittest.TestCase):
    def test_metrics(self):
        r=b.metrics([0,20,40,100],100);self.assertEqual(r['median_ms'],20);self.assertEqual(r['p95_ms'],60);self.assertEqual(r['gaps_over_50ms'],1)
    def test_empty(self):self.assertIsNone(b.metrics([],100)['p95_ms'])
    def test_invalid(self):
        for times,elapsed in [([2,1],100),([0,0],100),([float('nan')],100),([],0)]:
            with self.assertRaises(ValueError):b.metrics(times,elapsed)
    def test_comparison(self):
        x={'conditions':{'machine':'fixture'},'canvas':{'fps':30,'p95_ms':40}}
        y={'conditions':x['conditions'],'canvas':{'fps':24,'p95_ms':50}}
        self.assertEqual(b.compare(x,y)['status'],'REVIEW');self.assertEqual(b.compare(x,x)['status'],'WITHIN_10_PERCENT')
        with self.assertRaises(ValueError):b.compare(x,{**y,'conditions':{}})
    def test_real_chromium_probe(self):
        with sync_playwright() as p:
            opts={'headless':True}
            if Path('/usr/bin/chromium').exists():opts.update(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
            browser=p.chromium.launch(**opts)
            try:
                page=browser.new_page();page.set_content('<canvas></canvas>');page.evaluate(b.PROBE)
                page.evaluate('''()=>{const c=document.querySelector('canvas').getContext('2d');function draw(){c.fillRect(0,0,10,10);requestAnimationFrame(draw)}requestAnimationFrame(draw)}''')
                r=page.evaluate('()=>bbProbe.measure(700)');self.assertGreater(len(r['frames']),5);self.assertGreater(len(r['draws']),5);self.assertGreater(b.metrics(r['draws'],r['elapsed'])['fps'],0)
            finally:browser.close()

if __name__=='__main__':unittest.main(verbosity=2)
