"use strict";
const {chromium,firefox}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs");
const pages=["index.html","beat-lab.html","drum-tutor.html"];
async function run(engine){
 const browser=await engine.launch();let n=0;const ck=(v,m)=>{assert.ok(v,m);n++};
 try{
 const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:"reduce"});
 const errors=[],external=[];page.on("pageerror",e=>errors.push(e.message));
 await page.route("**/*",async route=>{const u=new URL(route.request().url());if(u.origin!=="http://localhost"){external.push(u.href);return route.abort()}const p=u.pathname.slice(1);if(pages.includes(p))return route.fulfill({body:fs.readFileSync(p),contentType:"text/html"});if(/^assets\/production-art\/[a-z0-9-]+\.webp$/.test(p)&&fs.existsSync(p))return route.fulfill({body:fs.readFileSync(p),contentType:"image/webp"});return route.fulfill({status:404,body:"Offline"})});
 await page.goto("http://localhost/index.html?automic=0");
 await page.waitForFunction(()=>window.__beatboxFreeCreatures);
 const state=()=>page.evaluate(()=>window.__beatboxFreeCreatures.state());
 const xp=()=>page.evaluate(()=>window.__beatboxFlow.state().xp);
 ck(await page.locator("#free-creature-toggle").isVisible(),"quick option");
 ck(await page.locator("#free-creature-panel").isHidden(),"inactive panel hidden");
 await page.click("#free-creature-toggle");
 ck(await page.locator("#mode").inputValue()==="creatures","effect selection");
 ck(await page.locator("#free-creature-panel").isVisible(),"panel visible");
 await page.waitForFunction(()=>window.__beatboxFreeCreatures.state().sprite);
 ck((await state()).selected==="rockitten","starter drawn");
 ck((await state()).count===1,"starter collection");
 ck(await page.evaluate(()=>window.__beatboxFlow.state().intensity!=="off"),"Flow XP enabled");
 const before=await xp();
 await page.click("#demo");await page.waitForTimeout(1300);ck(await xp()===before,"simulated demo earns no XP");
 await page.click("#stop");
 // A final simulated hit may have been within the shared 45 ms debounce window.
 await page.waitForTimeout(150);
 await page.evaluate(async()=>{for(let i=0;i<8;i++){window.__beatbox.hit(performance.now(),true);await new Promise(r=>setTimeout(r,90))}});
 ck(await xp()===before+40,"single XP path: "+await xp());
 await page.waitForFunction(()=>window.__beatboxFreeCreatures.state().count>=2);
 await page.selectOption("#free-creature-select","lambert");
 ck((await state()).selected==="lambert","equip discovered companion");
 await page.reload();await page.waitForFunction(()=>window.__beatboxFreeCreatures.state().sprite);
 ck((await state()).selected==="lambert","persistent companion");
 ck(await page.locator("#mode").inputValue()==="creatures","persistent effect");
 ck(await xp()===before+40,"XP persisted");
 await page.locator('#free-creature-panel a').click();
 await page.waitForFunction(()=>window.__beatboxPlayground?.state().view==="creatures");
 ck(await page.evaluate(()=>window.__beatboxPlayground.creature().selected==="lambert"),"shared companion with adventure");
 await page.evaluate(()=>{const k="beatbox-creature-quest-v1",s=JSON.parse(localStorage.getItem(k));localStorage.setItem(k,JSON.stringify({...s,selected:"nut",befriended:["nut"],learned:["nut"]}))});
 await page.goto("http://localhost/index.html?automic=0&mode=creatures");
 await page.waitForFunction(()=>window.__beatboxFreeCreatures.state().sprite);
 ck((await state()).selected==="nut","shared wild friendship");
 await page.setViewportSize({width:390,height:844});
 ck(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"compact layout");
 await page.click("#free-creature-toggle");
 ck(await page.locator("#free-creature-panel").isHidden(),"exit panel");
 ck(await page.locator("#mode").inputValue()!=="creatures","return to previous effect");
 ck(await page.evaluate(()=>window.__beatboxFlow.state().intensity==="off"),"normal effect restored");
 ck(await page.evaluate(()=>JSON.parse(localStorage.getItem("beatbox-creature-quest-v1")).befriended.includes("nut")),"friendship retained");
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log(engine.name()+": "+n+" Free Play companion checks passed");
 }finally{await browser.close()}
}
(async()=>{await run(chromium);await run(firefox)})().catch(e=>{console.error(e);process.exitCode=1});
