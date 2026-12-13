"use strict";
// Native browser acceptance; deterministic pad bursts supplement real keyboard/touch input.
// No physical microphone or installed Lenovo acceptance is implied.
const {chromium,firefox}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const pages=Object.fromEntries(["index.html","beat-lab.html"].map(name=>[name,fs.readFileSync(path.join(__dirname,"..",name))]));
async function run(engine){
 const browser=await engine.launch(engine===chromium?{executablePath:process.env.BEATBOX_BROWSER_PATH}:{});try{
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:"reduce"});
  page.setDefaultTimeout(10000);const errors=[],external=[];
  page.on("pageerror",e=>errors.push(e.message));page.on("request",r=>{if(!r.url().startsWith("http://localhost/")&&!r.url().startsWith("data:"))external.push(r.url())});
  await page.addInitScript(()=>{
   if(navigator.mediaDevices)Object.defineProperty(navigator.mediaDevices,"getUserMedia",{value:async()=>{throw new DOMException("fixture: no mic","NotAllowedError")}});
   window.__flowArtSeen=[];const draw=CanvasRenderingContext2D.prototype.drawImage;
   CanvasRenderingContext2D.prototype.drawImage=function(image,...args){if(image instanceof HTMLImageElement&&image.src.startsWith("data:image/webp")){const id=image.src.slice(0,100);if(!window.__flowArtSeen.includes(id))window.__flowArtSeen.push(id)}return draw.call(this,image,...args)}
  });
  await page.route("**/*",r=>{const name=new URL(r.request().url()).pathname.split("/").pop();return r.request().resourceType()==="document"&&pages[name]?r.fulfill({contentType:"text/html",body:pages[name]}):r.abort()});
  await page.goto("http://localhost/beat-lab.html?activity=stage");
  await page.selectOption("#pg-flow-intensity","spectacular");
  const state=()=>page.evaluate(()=>window.__beatboxPlayground.flow());
  const hashes=[];
  for(let world=0;world<5;world++){
   await page.selectOption("#pg-flow-world",String(world));
   await page.waitForFunction(n=>window.__flowArtSeen.length>=n,world+1);
   const seen=new Set();
   for(const threshold of [0,5,10,20,35,50,100]){
    const previous=(await state()).streak;
    await page.evaluate(n=>{for(let i=0;i<n;i++)window.__beatboxPlayground.hit("low")},threshold-previous);
    await page.waitForFunction(n=>window.__beatboxPlayground.flow().streak===n,threshold);
    await page.waitForTimeout(90);
    const png=await page.locator("#pg-canvas").screenshot();seen.add(crypto.createHash("sha256").update(png).digest("hex"));
   }
   assert.equal(seen.size,7,"distinct captured states world "+world);
   const before=await state();await page.evaluate(()=>window.__beatboxPlayground.halt());const after=await state();
   assert.equal(after.streak,0);assert.equal(after.xp,before.xp);assert.equal(after.best,100);hashes.push(...seen);
  }
  assert.equal(hashes.length,35);assert.equal((await state()).xp,2500);assert.equal(await page.evaluate(()=>window.__flowArtSeen.length),5);
  await page.locator("#pg-pads button").first().click();await page.keyboard.press("Space");assert.equal((await state()).streak,2);
  await page.evaluate(()=>window.__beatboxPlayground.halt());const retained=(await state()).xp;
  await page.goto("http://localhost/index.html?automic=0");await page.waitForFunction(()=>window.__beatboxFlow?.state().xp>0);
  assert.equal(await page.evaluate(()=>window.__beatboxFlow.state().xp),retained);
  // Free Play deliberately starts on the classic stage, not a leaked Playground Flow world.
  assert.equal(await page.evaluate(()=>window.__beatboxFlow.state().intensity),"off");
  await page.click(".bb-flow-settings summary");
  await page.selectOption("#flow-intensity","spectacular");
  await page.waitForFunction(()=>window.__flowArtSeen.length>=1);
  for(let i=0;i<5;i++){await page.click("#ux-tap-proxy");await page.waitForTimeout(90)}
  assert.equal(await page.evaluate(()=>window.__beatboxFlow.state().streak),5);
  await page.waitForFunction(()=>window.__beatboxFlow.state().streak===0,{},{timeout:5000});
  assert.equal(await page.evaluate(()=>window.__beatboxFlow.state().xp),retained+25);
  // Confirm the global saved-data reset also clears pending and persisted Flow XP.
  await page.click(".ux-settings summary");await page.click("#open-data");await page.check("#confirm-data");
  await Promise.all([page.waitForEvent("load"),page.click("#erase-data")]);
  assert.equal(await page.evaluate(()=>localStorage.getItem("beatbox-flow-v1")),null);
  assert.equal(await page.evaluate(()=>window.__beatboxFlow.state().xp),0);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log(engine.name()+" Flow: 35 rendered world-tier states, 5 decoded in-game illustrations, keyboard/pad, Free Play timeout, cross-page XP, scoped reset, no external requests.");
 }finally{await browser.close()}
}
Promise.allSettled([run(chromium),run(firefox)]).then(results=>{for(const r of results)if(r.status==="rejected"){console.error(r.reason);process.exitCode=1}});
