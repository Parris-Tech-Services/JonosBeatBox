'use strict';
const {chromium,firefox}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),files=['index.html','beat-lab.html','drum-tutor.html'],sources=Object.fromEntries(files.map(n=>[n,fs.readFileSync(path.join(root,n))]));
const arts=new Set([...sources['index.html'].toString().matchAll(/\/assets\/production-art\/[a-z0-9-]+\.webp/g)].map(m=>m[0]));
async function run(engine){
 const browser=await engine.launch(engine===chromium?{args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']}:{firefoxUserPrefs:{'media.navigator.streams.fake':true,'media.navigator.permission.disabled':true}});
 const errors=[],unexpected=[];let count=0;const check=(value,msg)=>{assert.ok(value,msg);count++};
 try{
 const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
 page.setDefaultTimeout(10000);page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{const u=new URL(r.request().url()),name=u.pathname.slice(1);if(u.origin==='http://localhost'&&r.request().method()==='GET'){if(files.includes(name))return r.fulfill({body:sources[name],contentType:'text/html; charset=utf-8'});if(arts.has(u.pathname))return r.fulfill({body:fs.readFileSync(path.join(root,name)),contentType:'image/webp'});if(['/update-status.json','/update-versions.json'].includes(u.pathname))return r.fulfill({status:503,body:'Offline'});if(u.pathname==='/favicon.ico')return r.fulfill({status:204,body:''})}unexpected.push(r.request().url());return r.abort()});
 await page.addInitScript(()=>{const get=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=async constraints=>{const stream=await get(constraints);window.cqTestTrack=stream.getAudioTracks()[0];return stream}});
 await page.goto('http://localhost/index.html?automic=0');const link=page.locator('a[href="beat-lab.html?activity=creatures"]');check(await link.isVisible(),'home entry');await link.click();await page.waitForFunction(()=>window.__beatboxPlayground?.state().view==='creatures');
 const state=()=>page.evaluate(()=>window.__beatboxPlayground.creature()),flow=()=>page.evaluate(()=>window.__beatboxPlayground.flow());
 check(await page.locator('#pg-creatures').isVisible(),'native section');check((await state()).selected==='rockitten','starter');check(await page.locator('#cq-rockat').isDisabled(),'locked evolution');check(await page.locator('#pg-mic-state').innerText().then(x=>x.includes('Mic off')),'explicit microphone start');
 // Native fake device lifecycle; synthetic accepted detector boundary tested separately below.
 await page.click('#pg-mic');await page.waitForFunction(()=>window.cqTestTrack?.readyState==='live');await page.waitForFunction(()=>/listening/i.test(document.querySelector('#pg-mic-state').textContent));check(true,'mic listening');await page.click('#pg-mic');check(await page.evaluate(()=>window.cqTestTrack.readyState==='ended'),'mic stopped');
 await page.locator('#pg-tempo').fill('160');await page.click('#cq-start');const start=await flow();const initial=await state();check(!!initial.round,'round created');check(start.intensity!=='off','training enables Flow');
 // Count-in and duplicate input must not earn extra XP. Use real pad click, then
 // dispatch through the app's accepted microphone boundary for remaining beats.
 await page.locator('#pg-pads button').first().click();check((await flow()).xp===start.xp,'count-in zero XP');
 await page.evaluate(async()=>{const api=window.__beatboxPlayground,r=api.creature().round;for(let i=0;i<8;i++){await new Promise(resolve=>setTimeout(resolve,Math.max(0,r.targets[i]-performance.now())));if(i===0)document.querySelector('#pg-pads button').click();else api.hit('mid',true);api.hit('mid',true)}});
 await page.waitForFunction(()=>window.__beatboxPlayground.creature().round===null);check((await flow()).xp===start.xp+40,'eight unique timed matches');check((await state()).result.includes('8 of 8'),'round score');check(await page.locator('#cq-lambert').isEnabled(),'new discovery');
 await page.click('#cq-lambert');check((await state()).selected==='lambert','equip');await page.locator('#cq-show-stage').check();await page.click('[data-tab=stage]');await page.waitForFunction(()=>document.querySelector('#cq-stage-label').textContent.includes('Lambert'));check(await page.locator('#cq-stage-label').isVisible(),'companion on live stage');
 await page.click('[data-tab=creatures]');await page.click('#cq-start');await page.click('#cq-cancel');check((await state()).round===null,'stop clears round');check((await flow()).xp===start.xp+40,'stop retains XP');
 await page.reload();await page.waitForFunction(()=>window.__beatboxPlayground?.state().view==='creatures');check((await state()).selected==='lambert','saved companion');check((await flow()).xp===start.xp+40,'saved shared XP');
 // Legacy migration is a read-only discovery floor. No Flow award.
 await page.evaluate(()=>{localStorage.setItem('beatbox-creature-quest-v1',JSON.stringify({version:1,xp:64,selected:'rockitten'}))});await page.reload();await page.waitForFunction(()=>window.__beatboxPlayground?.state().view==='creatures');check((await state()).xp>=320,'legacy progress');check((await flow()).xp===start.xp+40,'no duplicate migration credit');await page.click('#cq-evolve');check((await state()).selected==='rockat','first evolution');await page.click('#cq-evolve');check((await state()).selected==='jemuar','second evolution');await page.click('#cq-rockitten');check((await state()).selected==='rockitten','earlier form retained');
 await page.setViewportSize({width:390,height:844});check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'compact viewport');check(await page.locator('#pg-reduce').isChecked(),'reduced motion');
 await page.click('[data-tab=create]');check(await page.locator('#pg-old').isVisible(),'creator preserved');await page.click('[data-tab=adventure]');check(await page.locator('#pg-map').isVisible(),'adventure preserved');
 assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);console.log(engine.name()+': '+count+' Creature Quest browser checks passed (fake microphone lifecycle and synthetic accepted hit boundary; physical drum acceptance separate)');
 }finally{await browser.close()}
}
(async()=>{await run(chromium);await run(firefox)})().catch(e=>{console.error(e);process.exitCode=1});
