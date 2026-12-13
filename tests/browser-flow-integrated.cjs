"use strict";
const {chromium,firefox}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const pages=Object.fromEntries(["index.html","beat-lab.html"].map(n=>[n,fs.readFileSync(path.resolve(__dirname,"..",n))]));
async function run(engine){const browser=await engine.launch();try{
 const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:"reduce"}),errors=[],external=[];
 page.on("pageerror",e=>errors.push(e.message));page.on("request",r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith("http://localhost/"))external.push(r.url())});page.on("dialog",d=>d.accept());
 await page.addInitScript(()=>{if(navigator.mediaDevices)Object.defineProperty(navigator.mediaDevices,"getUserMedia",{value:async()=>{throw new DOMException("fixture: no microphone","NotAllowedError")}});localStorage.setItem("beatbox-flow-v1",localStorage.getItem("beatbox-flow-v1")||JSON.stringify({version:1,xp:500,best:100,intensity:"gentle",world:0}));});
 await page.route("**/*",r=>{const name=new URL(r.request().url()).pathname.split("/").pop();return r.request().resourceType()==="document"&&pages[name]?r.fulfill({contentType:"text/html",body:pages[name]}):r.abort()});
 await page.goto("http://localhost/beat-lab.html?activity=adventure");
 await page.waitForFunction(()=>window.__beatboxPlayground);
 for(const [i,name] of ["Rhythm Forest","Neon City","Space Dome","Volcano Stage","Galaxy Arena"].entries()){
  await page.locator(".pg-zone .world-stage").nth(i).click();
  assert.equal(await page.locator("#pg-title").textContent(),name);
  assert.equal(await page.evaluate(()=>window.__beatboxPlayground.state().world),i);
  assert.equal(await page.locator("#pg-flow-world").isDisabled(),true);
  await page.locator("#pg-world-back").click();assert.equal(await page.locator(".pg-zone").count(),5);
 }
 await page.locator("#pg-map .pg-zone").first().locator("button").first().click();
 assert.equal(await page.locator("#pg-title").textContent(),"Rhythm Forest");assert.match(await page.locator("#pg-subtitle").textContent(),/Warm up/);
 await page.locator("#pg-stop").click();assert.equal(await page.evaluate(()=>window.__beatboxPlayground.state().mission),0);
 await page.locator("#pg-start").click();assert.equal(await page.evaluate(()=>window.__beatboxPlayground.state().mission),0);
 await page.locator("#pg-world-back").click();await page.locator(".pg-zone .world-stage").first().click();
 await page.locator("#pg-flow-cosmetics > summary").click();await page.selectOption("#pg-flow-reward-skin","jade");
 assert.equal(await page.evaluate(()=>window.__beatboxPlayground.flow().rewards.equipped.skin),"jade");
 assert.equal(await page.locator('#pg-flow-reward-effect option[value="comet-trail"]').isDisabled(),true);
 await page.locator("#pg-flow-cosmetics details summary").click();await page.locator("#pg-flow-export").click();
 const backup=await page.locator("#pg-flow-backup").inputValue();assert.equal(JSON.parse(backup).progress.xp,500);
 await page.locator("#pg-flow-reward-reset").click();assert.equal(await page.evaluate(()=>window.__beatboxPlayground.flow().rewards.equipped.skin),"classic");
 await page.locator("#pg-flow-backup").fill(backup);await page.locator("#pg-flow-import").click();await page.locator("#pg-flow-import").click();
 assert.equal(await page.evaluate(()=>window.__beatboxPlayground.flow().xp),500);
 assert.equal(await page.evaluate(()=>window.__beatboxPlayground.flow().rewards.equipped.skin),"jade");
 assert.equal(await page.locator("#pg-flow-level-meter").getAttribute("aria-label"),"Progress to next player level");
 await page.goto("http://localhost/index.html?automic=0");await page.waitForFunction(()=>window.__beatboxFlow);
 assert.equal(await page.evaluate(()=>window.__beatboxFlow.state().rewards.equipped.skin),"jade");
 assert.equal(await page.evaluate(()=>window.__beatboxFlow.state().xp),500);
 // Free Play starts on the classic stage by design; opt into Flow before judging hits.
 await page.click(".bb-flow-settings summary");
 await page.selectOption("#flow-intensity","spectacular");
 await page.waitForFunction(()=>window.__beatboxFlow.state().intensity==="spectacular");
 await page.click("#ux-tap-proxy");await page.waitForTimeout(100);await page.click("#ux-tap-proxy");assert.equal(await page.evaluate(()=>window.__beatboxFlow.state().xp),510);
 for(const w of [1366,1280,390,683]){await page.setViewportSize({width:w,height:844});assert.equal(await page.locator("#flow-level-meter").isVisible(),true)}
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);console.log(engine.name()+" integrated Flow: five worlds, mission restart, locked/equipped rewards, idempotent backup, cross-page progress, native level meter and offline requests passed");
 }finally{await browser.close()}}
Promise.allSettled([run(chromium),run(firefox)]).then(rs=>{for(const r of rs)if(r.status==="rejected"){console.error(r.reason);process.exitCode=1}});
