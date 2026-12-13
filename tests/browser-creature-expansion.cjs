"use strict";
const {chromium,firefox}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {ROSTER,expansionFactory}=require("../modules/creature-expansion.js"),{integrate,assets}=require("../tools/integrate-creature-expansion.cjs");
const root=path.resolve(__dirname,".."),sources=Object.fromEntries(["index.html","beat-lab.html","drum-tutor.html"].map(n=>[n,fs.readFileSync(path.join(root,n),"utf8")]));
sources["beat-lab.html"]=integrate(sources["beat-lab.html"],ROSTER,assets(root),expansionFactory);
const artPaths=new Set(Object.values(sources).flatMap(s=>[...s.matchAll(/\/assets\/production-art\/[a-z0-9-]+\.webp/g)].map(m=>m[0])));
async function run(engine){const browser=await engine.launch();try{
 const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:"reduce"}),errors=[],unexpected=[];let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++};
 page.on("pageerror",e=>errors.push(e.message));await page.route("**/*",r=>{const u=new URL(r.request().url()),name=u.pathname.slice(1);if(u.origin==="http://localhost"&&r.request().method()==="GET"){if(sources[name])return r.fulfill({body:sources[name],contentType:"text/html; charset=utf-8"});if(artPaths.has(u.pathname))return r.fulfill({body:fs.readFileSync(path.join(root,name)),contentType:"image/webp"});if(["/update-status.json","/update-versions.json"].includes(u.pathname))return r.fulfill({status:503,body:"Offline"});if(u.pathname==="/favicon.ico")return r.fulfill({status:204,body:""})}unexpected.push(r.request().url());return r.abort()});
 await page.addInitScript(()=>{if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException("Fixture denies microphone","NotAllowedError")}});
 await page.goto("http://localhost/beat-lab.html?activity=creatures");await page.waitForFunction(()=>window.__beatboxPlayground?.state().view==="creatures");
 check(await page.locator(".cq-grid .cq-card").count()===40,"all 40 cards");
 await page.evaluate(()=>{window.cqArenaDraws=0;const orig=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(img,...args){if(img?.naturalWidth===960&&img.naturalHeight===540&&img.src?.startsWith("data:image/webp;base64,UklGR")){if(img.src==="data:image/webp;base64,"+window.cqExpectedArena)window.cqArenaDraws++}return orig.call(this,img,...args)}});
 await page.evaluate(data=>window.cqExpectedArena=data,assets(root).arena);
 await page.waitForFunction(()=>window.cqArenaDraws>0);check(true,"dedicated arena actually drawn");
 await page.click("[data-tab=stage]");await page.evaluate(()=>window.cqArenaDraws=0);await page.waitForTimeout(250);check(await page.evaluate(()=>window.cqArenaDraws===0),"arena does not leak into other stages");
 await page.click("[data-tab=creatures]");await page.waitForFunction(()=>window.cqArenaDraws>0);check(true,"arena restored on return");
 const decoded=await page.evaluate(async()=>Promise.all([...document.querySelectorAll(".cq-card .cq-sprite")].map(async el=>{const src=el.style.backgroundImage.slice(4,-1).replace(/^["']|["']$/g,""),img=new Image();img.src=src;await img.decode();return img.naturalWidth===128&&img.naturalHeight===88})));
 check(decoded.length===40&&decoded.every(Boolean),"all 40 decode offline");
 for(const w of expansionFactory(ROSTER).worlds){await page.selectOption("#cq-filter",w);check(await page.locator(".cq-card:visible").count()===ROSTER.filter(c=>c.habitat===w).length,"filter "+w)}
 await page.selectOption("#cq-filter","all");check(await page.locator(".cq-card:visible").count()===40,"all filter");
 const mission=ROSTER.find(c=>c.mission);check(await page.locator("#cq-"+mission.id).isDisabled(),"starter locked before mission");
 await page.evaluate(m=>{const best={};for(let i=0;i<m.done;i++)best[m.world*3+i]=3;localStorage.setItem("beatbox-playground-v1",JSON.stringify({best}))},mission.mission);
 await page.reload();await page.waitForFunction(()=>window.__beatboxPlayground?.state().view==="creatures");check(await page.locator("#cq-"+mission.id).isEnabled(),"mission discovery");check((await page.evaluate(()=>window.__beatboxPlayground.flow().xp))===0,"no extra XP");
 await page.click("#cq-"+mission.id);check((await page.evaluate(()=>window.__beatboxPlayground.creature().selected))===mission.id,"equip mission discovery");
 await page.evaluate(()=>localStorage.setItem("beatbox-flow-v1",JSON.stringify({version:1,xp:1440,best:0,intensity:"off",world:0})));await page.reload();await page.waitForFunction(()=>window.__beatboxPlayground?.state().view==="creatures");check(await page.locator(".cq-card:enabled").count()===40,"all forms unlocked");
 for(const c of ROSTER.filter(x=>x.next)){await page.click("#cq-"+c.id);await page.click("#cq-evolve");check((await page.evaluate(()=>window.__beatboxPlayground.creature().selected))===c.next,"evolve "+c.id)}
 await page.click("#cq-rockitten");check((await page.evaluate(()=>window.__beatboxPlayground.creature().selected))==="rockitten","retain earlier form");
 await page.click("#cq-encounter");check((await page.evaluate(()=>window.__beatboxPlayground.state().view))==="arcade","encounter route");check(await page.inputValue("#pg-game")==="echo","echo encounter");
 await page.click("[data-tab=creatures]");check((await page.evaluate(()=>window.__beatboxPlayground.flow().xp))===1440,"encounter not an XP grant");
 await page.setViewportSize({width:390,height:844});check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"compact no overflow");check(await page.locator("#pg-reduce").isChecked(),"reduced motion");
 assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);console.log(engine.name()+": "+checks+" expansion browser checks passed");
 }finally{await browser.close()}}
(async()=>{await run(chromium);await run(firefox)})().catch(e=>{console.error(e);process.exitCode=1});
