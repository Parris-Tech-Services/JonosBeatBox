// Run with NODE_PATH pointing to a Playwright installation; pass chromium or firefox as the first argument.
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
    page.setDefaultTimeout(5000);
    const shot = name => page.screenshot({path:path.join(output, `${engine}-${name}.png`),fullPage:true});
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
      await shot(name);
      if (name === 'home') {
        await page.click('.ux-settings summary');
        await shot('settings');
        await page.click('#open-desk');
        await page.waitForSelector('#sound-desk[open]');
        await shot('desk');
        await page.click('#desk-close');
        await page.click('.ux-settings summary');
        await page.click('#ux-theme');
        await shot('home-light');
        await page.click('#ux-theme');
      }
      if (name === 'studio') {
        const cards = page.locator('#lessons button');
        assert.equal(await cards.count(),30);
        for (let i=0; i<30; i++) {
          await cards.nth(i).click();
          assert.equal(await page.inputValue('#pattern'),String(i));
          assert.equal(await cards.nth(i).getAttribute('aria-pressed'),'true');
          await page.click('#play');
          await page.waitForFunction(() => document.querySelector('#play').textContent.includes('Pause'));
          await page.click('#play');
          assert.equal(await page.innerText('#play'),'Play');
        }
      }
    }
    assert.equal(await page.locator('#grid button').count(),64);
    for (const tab of ['arcade','jam','adventure','stage']) {
      await page.locator(`[data-tab="${tab}"]`).click();
      assert.equal(await page.locator(`[data-tab="${tab}"]`).getAttribute('aria-pressed'),'true');
      await page.screenshot({path:path.join(output, `${engine}-${tab}.png`),fullPage:true});
    }
    assert.equal(await page.locator('#pg-stage option').count(),5);
    for (let i=0; i<5; i++) {
      await page.selectOption('#pg-stage',{index:i});
      await page.click('#pg-pads [data-lane=low]');
      assert.match(await page.innerText('#pg-now'), /LOW/i);
      await shot('stage-'+i);
    }
    await page.click('[data-tab=adventure]');
    assert.equal(await page.locator('#pg-map .pg-zone').count(),5);
    assert.equal(await page.locator('#pg-map .pg-zone button:disabled').count(),14);
    for (const [tab,select,start,kind] of [
      ['arcade','#pg-game','#pg-start','arcade'],
      ['jam','#pg-genre','#pg-band','band']
    ]) {
      await page.click('[data-tab='+tab+']');
      assert.equal(await page.locator(select+' option').count(),5);
      for (let i=0; i<5; i++) {
        await page.selectOption(select,{index:i});
        await page.click(start);
        await page.waitForFunction(k => window.__beatboxPlayground.state().kind === k,kind);
        await shot(tab+'-'+i);
        await page.click('#pg-stop');
        assert.equal(await page.evaluate(() => window.__beatboxPlayground.state().kind),null);
      }
    }
    assert.deepEqual(external,[],'unexpected external requests');
    assert.deepEqual(errors,[],'browser exceptions');
    console.log(`PASS ${engine}: three pages, five Playground views, pads, adventure, arcade start/stop, no external requests or page exceptions; screenshots: ${output}`);
  } finally { if (browser) await browser.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
