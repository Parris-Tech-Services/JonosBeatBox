// Run with NODE_PATH pointing to a Playwright installation; see --help below.
const { chromium, firefox } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const output = process.env.BEATBOX_SCREENSHOTS || '/tmp/beatbox-browser-smoke';
const engine = process.argv[2] || 'chromium';
if (!['chromium', 'firefox'].includes(engine)) throw Error('Usage: node tests/browser-smoke.cjs [chromium|firefox]');
const server = http.createServer((req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
  if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404).end(); return; }
    const ext = path.extname(file);
    res.setHeader('Content-Type', ({'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.svg':'image/svg+xml'})[ext] || 'application/octet-stream');
    res.end(data);
  });
});
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    const options = {headless: true};
    if (process.env.BEATBOX_BROWSER_PATH) options.executablePath = process.env.BEATBOX_BROWSER_PATH;
    browser = await ({chromium, firefox})[engine].launch(options);
    const page = await browser.newPage({viewport:{width:1366,height:768}});
    const errors = [], external = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', route => {
      if (route.request().url().startsWith(base + '/')) return route.continue();
      external.push(route.request().url()); return route.abort();
    });
    fs.mkdirSync(output, {recursive:true});
    for (const [url, selector, name] of [['index.html','#screen','home'],['drum-tutor.html','#pattern','studio'],['beat-lab.html','#grid','creator']]) {
      await page.goto(`${base}/${url}`);
      await page.locator(selector).waitFor({state:'visible'});
      await page.screenshot({path:path.join(output, `${engine}-${name}.png`),fullPage:true});
    }
    assert.equal(await page.locator('#grid button').count(),64);
    for (const tab of ['arcade','jam','adventure','stage']) {
      await page.locator(`[data-tab="${tab}"]`).click();
      assert.equal(await page.locator(`[data-tab="${tab}"]`).getAttribute('aria-pressed'),'true');
      await page.screenshot({path:path.join(output, `${engine}-${tab}.png`),fullPage:true});
    }
    await page.locator('#pg-pads [data-lane=low]').click();
    assert.match(await page.locator('#pg-now').innerText(), /LOW/i);
    await page.locator('[data-tab=adventure]').click();
    assert.equal(await page.locator('#pg-map .pg-zone').count(),5);
    assert.equal(await page.locator('#pg-map .pg-zone button:disabled').count(),14);
    await page.locator('[data-tab=arcade]').click();
    assert.equal(await page.locator('#pg-game option').count(),5);
    await page.locator('#pg-start').click();
    await page.waitForFunction(() => window.__beatboxPlayground.state().kind === 'arcade');
    await page.locator('#pg-stop').click();
    assert.equal(await page.evaluate(() => window.__beatboxPlayground.state().kind),null);
    assert.deepEqual(external,[],'unexpected external requests');
    assert.deepEqual(errors,[],'browser exceptions');
    console.log(`PASS ${engine}: three pages, five Playground views, pads, adventure, arcade start/stop, no external requests or page exceptions; screenshots: ${output}`);
  } finally { if (browser) await browser.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
