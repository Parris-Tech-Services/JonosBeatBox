"use strict";
const {chromium,firefox}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const pageSource=fs.readFileSync(path.join(__dirname,"../drum-tutor.html"));
async function run(engine){const browser=await engine.launch();try{
 const page=await browser.newPage({reducedMotion:"reduce"}),errors=[];page.on("pageerror",e=>errors.push(e.message));await page.route("**/*",r=>r.request().resourceType()==="document"?r.fulfill({body:pageSource,contentType:"text/html"}):r.abort());
 await page.clock.install();await page.goto("http://localhost/drum-tutor.html?automic=0");await page.waitForFunction(()=>window.__beatboxTutorFlow);
 const state=()=>page.evaluate(()=>window.__beatboxTutorFlow.state());
 await page.evaluate(()=>{const e=document.getElementById("tempo");e.value="160";e.dispatchEvent(new Event("input"));document.getElementById("metronome").checked=false;document.getElementById("sound").checked=false;const f=document.getElementById("tutor-flow-enable");f.checked=true;f.dispatchEvent(new Event("change"));const w=document.getElementById("waitMode");w.checked=true;w.dispatchEvent(new Event("change"))});
 assert.equal((await state()).intensity,"gentle","Flow opt-in succeeds with monotonic test clock");
 const click=id=>page.evaluate(id=>document.getElementById(id).click(),id);
 await click("play");await click("tap");assert.equal((await state()).xp,0,"count-in no XP");await page.clock.runFor(1800);await click("tap");assert.equal((await state()).xp,5);assert.equal((await state()).streak,1);
 await click("tap");assert.equal((await state()).xp,5,"cannot match next held beat early");
 await page.clock.runFor(500);await click("tap");assert.equal((await state()).xp,10);assert.equal((await state()).streak,2);
 await click("play");await page.clock.runFor(5000);assert.equal((await state()).streak,2);assert.equal((await state()).xp,10);
 await click("play");await page.clock.runFor(500);await click("tap");assert.equal((await state()).xp,15);assert.equal((await state()).streak,3);
 await click("reset");assert.equal((await state()).streak,0);assert.equal((await state()).xp,15);
 await page.evaluate(()=>{const w=document.getElementById("waitMode");w.checked=false;w.dispatchEvent(new Event("change"));const t=document.getElementById("timingOffset");t.value="0";t.dispatchEvent(new Event("input"))});
 await click("play");await page.clock.runFor(1550);await click("tap");await page.clock.runFor(180);assert.equal((await state()).xp,20);assert.equal((await state()).streak,1);
 await page.clock.runFor(400);assert.equal((await state()).streak,0,"miss breaks timed streak");assert.equal((await state()).xp,20);
 await click("play");await page.reload();assert.equal((await state()).xp,20);assert.equal((await state()).streak,0);assert.deepEqual(errors,[]);
 console.log(engine.name()+" Tutor Flow: count-in, Wait Mode, pause/resume, accepted hit, miss, restart and saved XP passed");
 }finally{await browser.close()}}
Promise.allSettled([run(chromium),run(firefox)]).then(rs=>{for(const r of rs)if(r.status==="rejected"){console.error(r.reason);process.exitCode=1}});
