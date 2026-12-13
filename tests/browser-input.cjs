// NODE_PATH=/path/to/node_modules node tests/browser-input.cjs
const {chromium,firefox}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {renderKit,writeWav}=require('../tools/drum-kit-emulator.cjs');
const html=fs.readFileSync(path.join(__dirname,'../index.html'));
async function run(engine,options){
 const browser=await engine.launch(options);
 try{
  const page=await browser.newPage({viewport:{width:1366,height:768}});
  page.setDefaultTimeout(7000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().resourceType()==='document'
    ?r.fulfill({contentType:'text/html',body:html}):r.abort());
  await page.addInitScript(()=>{
   const read=AnalyserNode.prototype.getFloatTimeDomainData;
   AnalyserNode.prototype.getFloatTimeDomainData=function(samples){
    read.call(this,samples);
    if(!window.signal && samples.some(v=>Math.abs(v)>.001))window.signal=true;
   };
   const devices=navigator.mediaDevices;
   const get=devices.getUserMedia.bind(devices);
   devices.getUserMedia=async constraints=>{
    if(window.failure)throw new DOMException('Simulated failure',window.failure);
    const stream=await get(constraints);
    window.track=stream.getAudioTracks()[0];window.permissionAt=performance.now();
    return stream;
   };
  });
  await page.goto('http://localhost/index.html?automic=0');
  await page.click('#ux-tap-proxy');
  assert.equal(await page.evaluate(()=>window.__beatbox.hitCount),1);
  await page.click('.ux-settings summary');
  await page.locator('#gain').press('End');
  await page.reload();
  assert.equal(await page.inputValue('#gain'),'4');
  await page.click('.ux-settings summary');
  await page.click('#full');
  await page.waitForFunction(()=>!!document.fullscreenElement);
  await page.click('#full');
  await page.waitForFunction(()=>!document.fullscreenElement);
  await page.click('.ux-settings summary');
  for(const [name,message] of Object.entries({
   NotAllowedError:'Microphone blocked',NotFoundError:'No microphone found',
   NotReadableError:'Microphone busy',OverconstrainedError:'Selected microphone missing'
  })){
   await page.evaluate(name=>window.failure=name,name);
   await page.click('#mic');
   await page.waitForFunction(text=>document.getElementById('status').textContent.includes(text),message).catch(async error=>{
    console.error(engine.name(),name,await page.textContent('#status'),errors);
    throw error;
   });
   assert.ok(await page.isEnabled('#mic'));
   await page.click('#demo');
   assert.match(await page.textContent('#source'),/DEMO/);
   await page.click('#stop');
  }
  await page.evaluate(()=>{window.failure=null;window.beforeMicHits=window.__beatbox.hitCount});
  await page.click('#mic');
  await page.waitForFunction(()=>window.track?.readyState==='live'&&window.__beatbox.micReady);
  // Firefox's native fake input is a continuous tone. Chromium plays a WAV.
  const readyMs=await page.evaluate(()=>performance.now()-window.permissionAt);
  assert.ok(readyMs<=10000,'Mic listening readiness exceeded ten seconds: '+readyMs);
  if(engine===chromium){await page.waitForFunction(()=>window.__beatbox.hitCount>window.beforeMicHits);const hitMs=await page.evaluate(()=>performance.now()-window.permissionAt);assert.ok(hitMs<=10000,'First detected kick exceeded ten seconds: '+hitMs);console.log(engine.name(),'permission-to-first-detected-kick-ms',Math.round(hitMs));}
  else console.log(engine.name(),'permission-to-listening-ms',Math.round(readyMs),'continuous fake tone, not a drum recognition test');
  await page.waitForFunction(()=>window.signal===true);
  await page.evaluate(()=>{
   window.oldTrack=window.track;
   oldTrack.stop(); // stop() alone does not dispatch the device removal event.
   oldTrack.dispatchEvent(new Event('ended'));
   window.signal=false;
  });
  assert.match(await page.textContent('#status'),/disconnected/);
  assert.equal(await page.evaluate(()=>window.__beatbox.micReady),false);
  await page.click('#mic');
  await page.waitForFunction(()=>window.track!==window.oldTrack&&window.signal&&window.__beatbox.micReady);
  await page.click('#stop');
  assert.equal(await page.evaluate(()=>window.track.readyState),'ended');
  assert.deepEqual(errors,[]);
  console.log(engine.name(),'passed');
 }finally{await browser.close()}
}
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'beatbox-input-'));
 try{
  const file=path.join(dir,'kit.wav');
  writeWav(file,renderKit({duration:4500,noise:0,events:[{ms:2500,drum:'kick',velocity:.8}]}));
  const results=await Promise.allSettled([
   run(chromium,{executablePath:process.env.BEATBOX_BROWSER_PATH,args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture='+file]}),
   run(firefox,{firefoxUserPrefs:{'media.navigator.streams.fake':true,'media.navigator.permission.disabled':true}})
  ]);
  for(const result of results)if(result.status==='rejected'){console.error(result.reason);process.exitCode=1}
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
})();
