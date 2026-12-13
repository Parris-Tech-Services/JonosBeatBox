// Run with Playwright on NODE_PATH. Uses isolated temporary browser contexts.
const {chromium,firefox}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'));
const keys=['beatbox-v1','beatbox-best-v1','beatbox-input-v1','beatbox-mode-set-v1',
 'beatbox-desk-v1','beatbox-theme-v1','beatbox-drum-kit-v1','beatbox-custom-v1',
 'beatbox-progress-v1','beatbox-playground-v1','jono-beat-lab-v1','beatbox-flow-v1','beatbox-motion-v1','beatbox-creature-quest-v1'];
async function run(engine){
 const browser=await engine.launch(engine===chromium?{executablePath:process.env.BEATBOX_BROWSER_PATH}:{});
 try{
  const page=await browser.newPage({viewport:{width:640,height:480}});
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().resourceType()==='document'?r.fulfill({contentType:'text/html',body:html}):r.abort());
  await page.goto('http://localhost/index.html?automic=0');
  await page.click('.ux-settings summary');
  await page.evaluate(keys=>{
   for(const key of keys)localStorage.setItem(key,'fixture');
   localStorage.setItem('beatbox-unrelated','keep');
  },keys);
  const snapshot=()=>page.evaluate(()=>({...localStorage}));
  const before=await snapshot();
  await page.click('#open-data');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'keep-data');
  assert.ok(await page.isDisabled('#erase-data'));
  await page.check('#confirm-data');
  await page.keyboard.press('Escape');
  assert.deepEqual(await snapshot(),before);
  await page.click('#open-data');
  assert.ok(await page.isDisabled('#erase-data'));
  await page.click('#keep-data');
  assert.deepEqual(await snapshot(),before);
  await page.click('#open-data');
  await page.evaluate(()=>{
   const original=Storage.prototype.removeItem;
   Storage.prototype.removeItem=function(key){
    Storage.prototype.removeItem=original;
    throw new DOMException('blocked','SecurityError');
   };
  });
  await page.check('#confirm-data');
  await page.click('#erase-data');
  assert.ok(await page.isVisible('#data-error'));
  assert.deepEqual(await snapshot(),before);
  await page.addInitScript(()=>{window.afterReset={...localStorage}});
  await Promise.all([page.waitForEvent('load'),page.click('#erase-data')]);
  assert.deepEqual(await page.evaluate(()=>window.afterReset),{'beatbox-unrelated':'keep'});
  assert.equal(await page.inputValue('#gain'),'1');
  await page.click('#ux-tap-proxy');
  assert.equal(await page.evaluate(()=>window.__beatbox.hitCount),1);
  assert.deepEqual(errors,[]);
  console.log(engine.name(),'cancel, blocked storage, retry, scoped deletion and restart passed');
 }finally{await browser.close()}
}
Promise.allSettled([run(chromium),run(firefox)]).then(results=>{
 for(const r of results)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1}
});
