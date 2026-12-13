// Run with Playwright on NODE_PATH. No real microphone is requested.
const {chromium,firefox}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const files=['index.html','drum-tutor.html','beat-lab.html'];
async function run(engine){
 const browser=await engine.launch(engine===chromium?{executablePath:process.env.BEATBOX_BROWSER_PATH}:{});
 try{
  const page=await browser.newPage({forcedColors:'active',reducedMotion:'reduce',viewport:{width:1366,height:768}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
   const name=new URL(route.request().url()).pathname.slice(1);
   if(!files.includes(name))return route.abort();
   return route.fulfill({contentType:'text/html',body:fs.readFileSync(path.join(__dirname,'..',name))});
  });
  await page.addInitScript(()=>{navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Unavailable','NotFoundError')}});
  async function open(name){
   await page.goto('http://localhost/'+name+'?automic=0');
   assert.ok(await page.evaluate(()=>matchMedia('(forced-colors: active)').matches&&matchMedia('(prefers-reduced-motion: reduce)').matches),engine.name()+' media');
  }
  const key=k=>page.keyboard.press(k);
  async function tab(selector){
   for(let i=0;i<120;i++){
    await key('Tab');
    const result=await page.evaluate(s=>{
     const e=document.activeElement;
     if(!e.matches(s))return null;
     const style=getComputedStyle(e);
     return e.matches(':focus-visible')&&parseFloat(style.outlineWidth)>=2&&style.outlineStyle!=='none'&&style.transitionDuration.split(',').every(t=>parseFloat(t)<=(t.endsWith('ms')?1:.001));
    },selector);
    if(result!==null){
     if(!result)console.log(selector,await page.evaluate(()=>{const e=document.activeElement,s=getComputedStyle(e);return [e.matches(':focus-visible'),s.outlineWidth,s.outlineStyle,s.transitionDuration]}));
     assert.ok(result,selector+' focus or motion');return}
   }
   assert.fail('Unreachable '+selector);
  }
  await open(files[0]);
  await tab('#app-version');await key('Enter');
  assert.ok(await page.isVisible('#about-dialog'));
  await key('Escape');
  assert.ok(await page.evaluate(()=>document.activeElement.id==='app-version'));
  await tab('#ux-tap-proxy');await key('Space');
  assert.deepEqual(await page.evaluate(()=>[__beatbox.hitCount,__beatbox.parts.length,__beatbox.flashTotal]),[1,0,0]);
  await tab('.ux-settings summary');await key('Space');
  assert.ok(await page.isVisible('#gain'),'Free Play settings');
  assert.equal(await page.evaluate(()=>__beatbox.hitCount),1);
  await open(files[1]);
  await tab('#creator');await key('Space');
  assert.ok(await page.isVisible('#editor'));
  await tab('#practice-breaks summary');await key('Space');
  assert.ok(await page.isVisible('#practice-minutes'),'Practice timer');
  await open(files[2]);
  await tab('[data-tab=arcade]');await key('Enter');
  assert.equal(await page.getAttribute('[data-tab=arcade]','aria-pressed'),'true');
  await tab('[data-tab=stage]');await key('Space');
  assert.equal(await page.getAttribute('[data-tab=stage]','aria-pressed'),'true');
  await tab('#pg-pads [data-lane=low]');await key('Space');
  assert.match(await page.innerText('#pg-now'),/LOW|KICK/i);
  assert.deepEqual(errors,[]);
  console.log(engine.name(),'keyboard, reduced motion and forced colors passed');
 }finally{await browser.close()}
}
Promise.allSettled([run(chromium),run(firefox)]).then(results=>{
 for(const r of results)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1}
});
