"use strict";
const {chromium,firefox}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const raw=fs.readFileSync(path.resolve(__dirname,"../modules/flow-hud.js"),"utf8"),source=raw.split("\nif(typeof module")[0];
async function run(engine){const browser=await engine.launch();try{
 const page=await browser.newPage({offline:true,viewport:{width:1366,height:768}});
 const errors=[],requests=[];page.on("pageerror",e=>errors.push(e.message));page.on("request",r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
 await page.setContent('<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'"><style>body{margin:8px;font:16px system-ui}#host{max-width:100%;min-width:0;width:420px;box-sizing:border-box}</style><button id="before">Start</button><div id="host"></div><button id="after">Stop</button><script>'+source+';const H=BeatBoxFlowHUDFactory(),style=document.createElement("style");style.textContent=H.CSS;document.head.append(style);window.hud=H.mount(document.getElementById("host"));window.snap=(streak,xp=streak*5,extra={})=>{const tier=H.THRESHOLDS.filter(v=>v<=streak).length-1,next=H.THRESHOLDS[tier+1]??null,i=Math.floor(Math.sqrt(xp/100)),start=100*i*i,end=100*(i+1)*(i+1);return {streak,best:streak,tier,next,progress:next===null?1:(streak-H.THRESHOLDS[tier])/(next-H.THRESHOLDS[tier]),xp,sessionXp:xp,level:{level:i+1,start,end,progress:(xp-start)/(end-start)},milestone:tier,intensity:"gentle",...extra}};window.update=(s,t,o)=>hud.update(s,t,o);window.notices=0;new MutationObserver(()=>{window.notices++}).observe(document.querySelector("[role=status]"),{childList:true,characterData:true,subtree:true});</script>');
 const update=(streak,xp,t,extra={},active=true)=>page.evaluate(({streak,xp,t,extra,active})=>window.update(window.snap(streak,xp,extra),t,{active}),{streak,xp,t,extra,active});
 assert.equal((await page.locator(".bb-flow-panel").isVisible()),false);
 await update(0,0,0);assert.equal(await page.locator(".bb-flow-panel").isVisible(),true);
 await update(5,25,100);assert.match(await page.locator("[role=status]").textContent(),/Awakening/);
 const notices=await page.evaluate(()=>window.notices);
 for(let i=6;i<10;i++)await update(i,i*5,100+i);
 assert.equal(await page.evaluate(()=>window.notices),notices,"no per-hit announcements");
 await update(20,100,400);assert.match(await page.locator("[role=status]").textContent(),/Level 2/);
 await update(0,100,500,{best:20,milestone:3});assert.match(await page.locator("[role=status]").textContent(),/New personal best/);
 await update(0,100,3000,{best:20,milestone:3});assert.equal(await page.locator("[role=status]").textContent(),"");
 assert.equal(await page.getByRole("progressbar").count(),2);
 assert.equal(await page.getByRole("progressbar",{name:"Progress to next player level"}).count(),1);
 for(const [w,h] of [[1600,900],[1366,768],[1280,720],[390,844],[683,384],[320,480]]){
  await page.setViewportSize({width:w,height:h});await update(100,1000000000,3100,{best:1000000000,milestone:6});
  const result=await page.evaluate(()=>{const panel=document.querySelector(".bb-flow-panel"),p=panel.getBoundingClientRect();return {overflow:document.documentElement.scrollWidth>innerWidth,contained:[...panel.querySelectorAll("*")].every(n=>{const b=n.getBoundingClientRect();return b.left>=p.left-1&&b.right<=p.right+1}),height:p.height,width:p.width}});
  assert.equal(result.overflow,false,"page overflow "+w);assert.equal(result.contained,true,"HUD content clipped "+w);assert.ok(result.height>0&&result.width>0);
 }
 await page.locator("#before").focus();await page.keyboard.press("Tab");assert.equal(await page.evaluate(()=>document.activeElement.id),"after");
 await page.emulateMedia({forcedColors:"active"});assert.equal(await page.locator(".bb-flow-panel").isVisible(),true);assert.equal(await page.getByRole("progressbar").count(),2);
 await update(100,1000000000,3200,{intensity:"off"});assert.equal(await page.locator(".bb-flow-panel").isVisible(),false);
 await update(100,1000000000,3300,{},false);assert.equal(await page.locator(".bb-flow-panel").isVisible(),false);
 await update(100,1000000000,3400);assert.equal(await page.locator("[role=status]").textContent(),"");
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);console.log(engine.name()+" HUD: six layout widths, two labelled meters, milestone deduplication, keyboard traversal, forced colours and offline operation passed");
 }finally{await browser.close()}}
Promise.allSettled([run(chromium),run(firefox)]).then(results=>{for(const r of results)if(r.status==="rejected"){console.error(r.reason);process.exitCode=1}});
