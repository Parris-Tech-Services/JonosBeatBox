// Exact checked-out pages, isolated localhost, no real mic or updater writes.
'use strict';
const {chromium,firefox}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.join(__dirname,'..'),out=process.env.BEATBOX_SCREENSHOTS||'/tmp/beatbox-p0-visual';
const names=['index.html','drum-tutor.html','beat-lab.html'];
const localArt=["/assets/production-art/02-home-studio.webp","/assets/production-art/03-master-kit.webp","/assets/production-art/04-kick-normal.webp","/assets/production-art/04-kick-hit.webp","/assets/production-art/05-snare-normal.webp","/assets/production-art/05-snare-hit.webp","/assets/production-art/06-high-tom-normal.webp","/assets/production-art/06-high-tom-hit.webp","/assets/production-art/07-mid-tom-normal.webp","/assets/production-art/07-mid-tom-hit.webp","/assets/production-art/08-floor-tom-normal.webp","/assets/production-art/08-floor-tom-hit.webp","/assets/production-art/09-hi-hat-normal.webp","/assets/production-art/09-hi-hat-hit.webp","/assets/production-art/10-crash-normal.webp","/assets/production-art/10-crash-hit.webp","/assets/production-art/11-ride-normal.webp","/assets/production-art/11-ride-hit.webp","/assets/production-art/12-rhythm-forest-stage.webp"];
const sources=Object.fromEntries(names.map(n=>[n,fs.readFileSync(path.join(root,n))]));
const hashes=Object.fromEntries(names.map(n=>[n,crypto.createHash('sha256').update(sources[n]).digest('hex')]));
const sizes=[[1600,900],[1366,768],[1280,720],[390,844],[800,450]];
const screens=['home','studio','creator','arcade','jam','adventure','stage'];
const themes={'index.html':'#ux-theme','drum-tutor.html':'#theme','beat-lab.html':'#pg-theme-toggle'};
async function run(engine){
 const browser=await engine.launch(engine===chromium?{executablePath:process.env.BEATBOX_BROWSER_PATH}:{});
 const errors=[],unexpected=[],records=[],defects=[];
 try{
  for(const [width,height] of sizes){
   const page=await browser.newPage({viewport:{width,height},reducedMotion:'no-preference'});
   page.setDefaultTimeout(7000);
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>{
    const u=new URL(r.request().url()),name=u.pathname.slice(1);
    if(u.origin==='http://localhost'&&r.request().method()==='GET'){
     if(names.includes(name))return r.fulfill({body:sources[name],contentType:'text/html; charset=utf-8'});
     if(localArt.includes(u.pathname))return r.fulfill({body:fs.readFileSync(path.join(root,u.pathname.slice(1))),contentType:'image/webp'});
     if(['/update-status.json','/update-versions.json'].includes(u.pathname))return r.fulfill({status:503,body:'No installed updater in test'});
    }
    unexpected.push(r.request().method()+' '+r.request().url());return r.abort();
   });
   await page.addInitScript(()=>{if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Simulated unavailable','NotFoundError')}});
   const open=async(name)=>{await page.goto('http://localhost/'+name+'?automic=0');await page.waitForFunction(()=>document.documentElement.dataset.bbMotion!==undefined)};
   const shot=async(label,theme)=>{
    if(width===1600){await page.screenshot({path:path.join(out,engine.name()+'-'+theme+'-'+label+'.png'),fullPage:true,animations:'disabled'})}
   };
   async function layout(label,theme,primary){
    const report=await page.evaluate(sel=>{
     const target=document.querySelector(sel),r=target?.getBoundingClientRect(),s=target?getComputedStyle(target):null;
     const overflow=document.documentElement.scrollWidth-innerWidth;
     const overflowNodes=overflow>2?Array.from(document.querySelectorAll('body *')).filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.right>innerWidth+2&&!e.closest('.scroll')}).map(e=>({tag:e.tagName,id:e.id||null,className:typeof e.className==='string'?e.className.slice(0,100):'',right:Math.round(e.getBoundingClientRect().right)})).slice(0,12):[];
     const main=getComputedStyle(document.body);
     return {overflow,overflowNodes,primary:target?{width:Math.round(r.width),height:Math.round(r.height),top:Math.round(r.top),bottom:Math.round(r.bottom),font:s.fontSize,color:s.color,background:s.backgroundColor}:null,bodyFont:main.fontFamily,bodySize:main.fontSize};
    },primary);
    records.push({label,theme,width,height,...report});
    if(report.overflow>2)defects.push({label,theme,width,height,issue:'document horizontal overflow',pixels:report.overflow,nodes:report.overflowNodes});
    if(!report.primary||report.primary.width===0||report.primary.height===0)defects.push({label,theme,width,height,issue:'primary action hidden'});
    if(report.primary&&report.primary.height<40)defects.push({label,theme,width,height,issue:'primary target <40px',heightPx:report.primary.height});
   }
   try{
    for(const theme of ['dark','light']){
     await open('index.html');
     if(await page.locator('html').getAttribute('data-theme')!==theme)await page.click(themes['index.html']);
     assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
     await layout('home',theme,'#mic');await shot('home-idle',theme);
     await page.click('#ux-tap-proxy');assert.equal(await page.evaluate(()=>__beatbox.hitCount),1);await shot('home-hit',theme);
     await page.click('.ux-settings summary');await shot('settings',theme);
     await page.click('#open-desk');assert.ok(await page.isVisible('#sound-desk'));await shot('sound-desk',theme);
     await page.click('#desk-close');
     await page.locator('#mode').selectOption('custom');assert.ok(await page.isVisible('#patternRow'));await page.locator('#mode').selectOption('spectrum');
     // Local service is intentionally absent; version selector must fail closed.
     await page.waitForFunction(()=>document.querySelector('#version-status').textContent.includes('unavailable'));
     assert.ok(await page.isDisabled('#version-apply'));await shot('version-offline',theme);
     await page.locator('#bb-motion').check();
     assert.equal(await page.locator('html').getAttribute('data-bb-motion'),'reduce');
     await open('drum-tutor.html');assert.equal(await page.locator('html').getAttribute('data-theme'),theme);assert.ok(await page.isChecked('#bb-motion'));
     await layout('studio',theme,'#play');await shot('studio',theme);
     await open('beat-lab.html');assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
     await layout('creator',theme,'#play');await shot('creator',theme);
     for(const tab of ['arcade','jam','adventure','stage']){
      await page.click('[data-tab='+tab+']');
      assert.equal(await page.getAttribute('[data-tab='+tab+']','aria-pressed'),'true');
      await layout(tab,theme,({arcade:'#pg-start',jam:'#pg-band',adventure:'#pg-map button:not(:disabled)',stage:'#pg-pads [data-lane=low]'})[tab]);await shot(tab,theme);
     }
     assert.ok(await page.isChecked('#pg-reduce'));
     await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>document.querySelector('#pg-reduce').disabled);
     await page.emulateMedia({reducedMotion:'no-preference'});await page.waitForFunction(()=>!document.querySelector('#pg-reduce').disabled);
     assert.ok(await page.isChecked('#pg-reduce'));await page.uncheck('#pg-reduce');
     await open('index.html');assert.equal(await page.locator('html').getAttribute('data-bb-motion'),'full');
    }
   }finally{await page.close()}
  }
  const report={engine:engine.name(),version:browser.version(),source_sha256:hashes,records,defects,errors,unexpected,limitations:'800x450 is a compact CSS viewport proxy, not actual 200% browser zoom; 1600x900 provisional native; screenshot review and physical acceptance separate.'};
  fs.writeFileSync(path.join(out,engine.name()+'-report.json'),JSON.stringify(report,null,2));
  console.log('P0_BROWSER_REPORT '+JSON.stringify(report));
  assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
  assert.deepEqual(defects,[]);
 }finally{await browser.close()}
}
(async()=>{fs.mkdirSync(out,{recursive:true});for(const result of await Promise.allSettled([run(chromium),run(firefox)]))if(result.status==='rejected'){console.error(result.reason);process.exitCode=1}})().catch(e=>{console.error(e);process.exitCode=1});
