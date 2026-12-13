"use strict";
const {chromium,firefox}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const html=fs.readFileSync(path.join(__dirname,"../index.html"));
async function run(engine){const browser=await engine.launch();try{
 const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:"no-preference"}),errors=[],requests=[];
 page.on("pageerror",e=>errors.push(e.message));page.on("request",r=>{if(r.resourceType()!=="document"&&/^https?:/.test(r.url())&&!["http://localhost/update-status.json","http://localhost/update-versions.json"].includes(r.url()))requests.push(r.url())});
 await page.route("**/*",r=>r.request().resourceType()==="document"?r.fulfill({body:html,contentType:"text/html"}):r.abort());
 await page.addInitScript(()=>localStorage.setItem("beatbox-flow-v1",JSON.stringify({version:1,xp:0,best:0,world:0,intensity:"spectacular"})));
 await page.clock.install();await page.goto("http://localhost/index.html?automic=0");
 const art=await page.evaluate(async()=>{const images=[...document.querySelectorAll("#bb-kit-art img")];await Promise.all(images.map(i=>i.decode()));return images.map(i=>({width:i.naturalWidth,height:i.naturalHeight,embedded:i.src.startsWith("data:image/webp")}))});
 assert.equal(art.length,9);assert.ok(art.every(a=>a.embedded&&a.width>0&&a.height>0));
 await page.clock.runFor(200);
 await page.evaluate(()=>window.__beatbox.hit(performance.now(),true,"kick"));
 await page.clock.runFor(80);
 const opacity=()=>page.evaluate(()=>Number(document.querySelector('[data-kit="kick"].bb-kit-hit').style.opacity));
 const lit=await opacity();assert.ok(lit>0&&lit<=.25,"bounded local hit feedback: "+lit);
 await page.clock.runFor(1900);assert.equal(await opacity(),0,"hit highlight fully decays");assert.equal(await page.evaluate(()=>window.__beatboxFlow.state().streak),0);
 await page.emulateMedia({reducedMotion:"reduce"});await page.clock.runFor(100);await page.evaluate(()=>window.__beatbox.hit(performance.now(),true,"kick"));await page.clock.runFor(100);assert.equal(await opacity(),0,"reduced motion suppresses hit overlay");
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);console.log(engine.name()+" embedded kit decode, capped hit highlight, silence decay, reduced motion and no runtime asset or external requests (existing localhost updater probes allowed) passed");
 }finally{await browser.close()}}
Promise.allSettled([run(chromium),run(firefox)]).then(rs=>{for(const r of rs)if(r.status==="rejected"){console.error(r.reason);process.exitCode=1}});
