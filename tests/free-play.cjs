const {chromium,firefox}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const engine=process.argv[2]||'chromium';
 const browser=await ({chromium,firefox})[engine].launch({executablePath:process.env.BEATBOX_BROWSER_PATH});
 try {
  const errors=[];
  for(const [width,height] of [[1600,900],[1366,768],[1280,720],[390,844]]){
   const p=await browser.newPage({viewport:{width,height},reducedMotion:width===390?'reduce':'no-preference'});
   p.setDefaultTimeout(4000);
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
   const shot=name=>p.screenshot({timeout:30000,path:path.join(process.env.BEATBOX_SCREENSHOTS||'/tmp/free-play',engine+'-'+width+'-'+name+'.png'),fullPage:true});
   await shot('idle');
   await p.click('#ux-tap-proxy');
   await shot('hit');
   assert.match(await p.innerText('#count'),/1\b/);
   await p.click('#ux-theme');
   await shot('light');
   await p.click('.ux-settings summary');
   await shot('settings');
   await p.click('#open-desk');
   await shot('desk');
   await p.click('#desk-close');
   await p.click('.ux-settings summary');
   if(process.argv.includes('--baseline')){await p.close();continue}
   await p.click('.effects summary');
   const modes=p.locator('#ux-modes button');
   assert.equal(await modes.count(),12);
   for(const b of await modes.all()){
    await b.click();
    assert.equal(await p.inputValue('#mode'),await b.getAttribute('data-value'));
   }
   await p.click('.effects summary');
   await p.click('#demo');
   await p.waitForSelector('#source:text("DEMO")');
   await p.click('#stop');
   assert.equal(await p.innerText('#source'),'Mic off');
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   if(width===1366){
    const home=p.url();
    for(const [i,selector] of ['#mic','#pattern','#pg-arcade','#pg-jam','#pg-adventure','#grid'].entries()){
     await p.locator('.activities a').nth(i).click();
     await p.waitForSelector(selector);
     await p.goto(home);
    }
   }
   await p.close();
   console.log(engine,width,'passed');
  }
  assert.deepEqual(errors,[]);
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
