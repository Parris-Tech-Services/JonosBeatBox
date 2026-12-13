// Uses only native simulated microphone inputs in fresh Playwright profiles.
const {chromium,firefox}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const pages=[
 ['index.html','#source','#mic','#stop'],
 ['drum-tutor.html','#mic-status','#mic-listen','#mic-listen'],
 ['beat-lab.html','#pg-mic-state','#pg-mic','#pg-mic']
];
async function run(engine){
 const browser=await engine.launch(engine===chromium?
  {executablePath:process.env.BEATBOX_BROWSER_PATH,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']}:
  {firefoxUserPrefs:{'media.navigator.streams.fake':true,'media.navigator.permission.disabled':true}});
 try{
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',route=>{
   const file=new URL(route.request().url()).pathname.slice(1);
   if(!pages.some(([name])=>name===file))return route.abort();
   return route.fulfill({body:fs.readFileSync(path.join(__dirname,'..',file)),contentType:'text/html'});
  });
  await page.addInitScript(()=>{
   const get=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
   navigator.mediaDevices.getUserMedia=async constraints=>{
    const stream=await get(constraints);
    window.inputTrack=stream.getAudioTracks()[0];
    return stream;
   };
   // Exercise the delayed startup callback deterministically after Stop.
   const timer=window.setTimeout;
   window.setTimeout=(fn,ms,...args)=>{
    if((ms===80||ms===900)&&String(fn).includes('startMic')){window.startup=fn;return 0}
    return timer(fn,ms,...args);
   };
  });
  for(const [name,label,start,stop] of pages){
   await page.goto('http://localhost/'+name);
   const copy=await page.innerText('body');
   assert.match(copy,/works offline/i);
   assert.match(copy,/never recorded|not recorded/i);
   if(name==='beat-lab.html')await page.click('[data-tab=stage]');
   else{
    assert.match(await page.innerText(label),/Mic off/);
    await page.click(start);
   }
   await page.waitForFunction(sel=>/Mic on · listening/i.test(document.querySelector(sel).textContent),label,{timeout:8000});
   await page.evaluate(sel=>{
    window.changes=0;
    new MutationObserver(()=>window.changes++).observe(document.querySelector(sel),{childList:true,characterData:true,subtree:true});
   },label);
   await page.waitForTimeout(350);
   assert.equal(await page.evaluate(()=>window.changes),0,name+' repeated live announcements');
   await page.click(stop);
   if(name!=='beat-lab.html')await page.evaluate(()=>window.startup());
   assert.match(await page.innerText(label),/Mic off/);
   assert.equal(await page.evaluate(()=>window.inputTrack.readyState),'ended');
   console.log(engine.name(),name,'passed');
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
}
Promise.allSettled([run(chromium),run(firefox)]).then(results=>{
 for(const r of results)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1}
});
