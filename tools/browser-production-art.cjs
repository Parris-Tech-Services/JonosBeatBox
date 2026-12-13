'use strict';
// Test the real application HTML with the proposed artwork transformation in memory.
// No live app files, network media, microphone or updater writes.
const {chromium,firefox}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const {integrate,verify,loadAssets}=require('./integrate-production-art.cjs');
const root=path.resolve(__dirname,'..'),out=process.env.BEATBOX_ART_SCREENSHOTS||'/tmp/beatbox-production-art';
fs.mkdirSync(out,{recursive:true});
const data=loadAssets(root),pages={};
for(const name of ['index.html','beat-lab.html','drum-tutor.html']){
 const before=fs.readFileSync(path.join(root,name),'utf8');
 const after=name==='drum-tutor.html'?before:integrate(name,before,data);
 if(name!=='drum-tutor.html')verify(name,before,after,data);
 for(const match of after.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(match[1],{filename:name});
 assert.ok(Buffer.byteLength(after)<1950000,name+' byte cap');
 pages[name]=after;
}
const report={sourceHashes:Object.fromEntries(Object.keys(pages).map(n=>[n,crypto.createHash('sha256').update(fs.readFileSync(path.join(root,n))).digest('hex')])),candidateHashes:Object.fromEntries(Object.entries(pages).map(([n,s])=>[n,crypto.createHash('sha256').update(s).digest('hex')])),engines:[]};
async function run(engine){
 const browser=await engine.launch(engine===chromium&&process.env.BEATBOX_BROWSER_PATH?{executablePath:process.env.BEATBOX_BROWSER_PATH}:{});
 const result={engine:engine.name(),version:browser.version(),checks:0,errors:[],unexpected:[]};
 const check=(x,m)=>{assert.ok(x,m);result.checks++};
 try{
 for(const [width,height] of [[1600,900],[390,844]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'no-preference'});
  page.setDefaultTimeout(10000);
  page.on('pageerror',e=>result.errors.push(e.message));
  await page.route('**/*',route=>{
   const u=new URL(route.request().url()),name=u.pathname.slice(1);
   if(u.origin==='http://localhost'&&route.request().method()==='GET'){
    if(pages[name])return route.fulfill({body:pages[name],contentType:'text/html; charset=utf-8'});
    if(['/update-status.json','/update-versions.json'].includes(u.pathname))return route.fulfill({status:503,body:'Offline test'});
    if(u.pathname==='/favicon.ico')return route.fulfill({status:204,body:''});
   }
   result.unexpected.push(route.request().method()+' '+u.href);return route.abort();
  });
  await page.addInitScript(()=>{if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Simulated unavailable','NotFoundError')}});
  const open=async(name,query='')=>{await page.goto('http://localhost/'+name+'?automic=0'+query);await page.waitForFunction(()=>document.documentElement.dataset.bbMotion!==undefined)};
  const shot=async(name)=>page.screenshot({path:path.join(out,engine.name()+'-'+width+'-'+name+'.png'),fullPage:true,animations:'disabled'});
  const observe=async(keys)=>{await page.waitForFunction(keys=>keys.every(k=>window.BeatBoxProductionArt?.ready(k)),keys);await page.evaluate(()=>{const api=window.BeatBoxProductionArt,original=api.draw;window.__artFrames=[];api.draw=function(ctx,w,h,energy,opts){const ok=original.call(this,ctx,w,h,energy,opts);if(ok){window.__artFrames.push({energy:Array.from(energy||[]),forest:!!opts?.forest,reduced:!!opts?.reduced,w,h});if(window.__artFrames.length>120)window.__artFrames.shift()}return ok}})};
  const families=['kick','snare','tomHigh','tomMid','floor','hat','crash','ride','kit'];
  try{
   await open('index.html');
   check(await page.locator('.bb-production-welcome-art').count()===1,'welcome art missing');
   check(await page.locator('#mic').isVisible(),'real play control missing');
   await shot('welcome-home');
   await observe(families);
   await page.locator('#mode').selectOption('stage');
   await page.waitForFunction(()=>window.__artFrames.some(f=>f.w>0&&f.h>0));
   check(true,'Free Play renderer used');
   for(const [i,family] of ['kick','tom','floor','snare','hats'].entries()){
    await page.waitForTimeout(80);
    await page.evaluate(family=>{window.__artFrames=[];window.__beatbox.hit(performance.now(),true,family)},family);
    await page.waitForFunction(i=>window.__artFrames.some(f=>f.energy[i]>.5),i);
    check(true,'Free Play '+family);
   }
   await shot('free-play');
   await open('beat-lab.html','&activity=adventure');
   await observe([...families,'forest']);
   await page.click('[data-tab=adventure]');
   check(await page.locator('#pg-map .pg-zone').count()===5,'world cards');
   await page.locator('#pg-map .pg-zone').first().locator('.world-stage').click();
   check(await page.locator('#pg-stage').inputValue()==='5','Forest free-play route');
   await page.waitForFunction(()=>window.__artFrames.some(f=>f.forest));
   check(true,'Forest renderer used');
   for(const [i,lane] of ['low','tom','floor','mid','high'].entries()){
    await page.evaluate(()=>window.__artFrames=[]);
    await page.locator('#pg-pads [data-lane='+lane+']').click();
    await page.waitForFunction(i=>window.__artFrames.some(f=>f.forest&&f.energy[i]>.5),i);
    check(true,'Playground '+lane);
   }
   await shot('forest-hit');
   await page.locator('#pg-reduce').check();
   await page.waitForFunction(()=>window.__artFrames.some(f=>f.forest&&f.reduced));
   check(true,'reduced motion propagated');
   await page.locator('#pg-reduce').uncheck();
   await page.click('[data-tab=adventure]');
   await page.locator('#pg-map .pg-zone').nth(1).locator('.world-stage').click();
   check(await page.locator('#pg-stage').inputValue()==='1','other stage ID preserved');
   await page.evaluate(()=>window.__artFrames=[]);
   await page.waitForFunction(()=>window.__artFrames.some(f=>!f.forest));
   check(true,'legacy stage fallback route');
   await page.click('[data-tab=adventure]');
   await page.locator('#pg-map .pg-zone').first().locator('button[data-mission-state=ready]').first().click();
   check(await page.locator('#pg-stage').inputValue()==='5','Forest mission route');
   await page.waitForFunction(()=>window.__artFrames.some(f=>f.forest));
   check(true,'Forest mission renderer');
   await page.click('[data-tab=jam]');check(await page.locator('#pg-band').isVisible(),'jam preserved');
   await page.click('[data-tab=create]');check(await page.locator('#pg-old').isVisible(),'creator preserved');
   await open('drum-tutor.html');check(await page.locator('#play').isVisible(),'tutor preserved');
  }finally{await page.close()}
 }
 }finally{await browser.close();report.engines.push(result);fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log('PRODUCTION_ART_REPORT '+JSON.stringify(result))}
 assert.deepEqual(result.errors,[]);assert.deepEqual(result.unexpected,[]);
}
(async()=>{await run(chromium);await run(firefox)})().catch(e=>{console.error(e);process.exitCode=1});
