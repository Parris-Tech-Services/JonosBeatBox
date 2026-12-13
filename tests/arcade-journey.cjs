// Real browser UI with deterministic patterns and simulated audio timestamps.
// Run with Playwright installed: node tests/arcade-journey.cjs chromium|firefox
const assert=require('node:assert/strict');
const {chromium,firefox}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
 const engine=process.argv[2]||'chromium';
 const browser=await ({chromium,firefox})[engine].launch({executablePath:process.env.BEATBOX_BROWSER_PATH});
 try{
  const p=await browser.newPage({viewport:{width:1600,height:900}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(10000);
  await p.addInitScript(()=>{
   window.seconds=0;
   Object.defineProperty(AudioContext.prototype,'currentTime',{get:()=>window.seconds});
   Date.now=()=>123;
  });
  await p.goto(pathToFileURL(path.resolve(__dirname,'../beat-lab.html')).href+'?activity=arcade');
  const tab=name=>p.click('[data-tab='+name+']');
  const progress=()=>p.evaluate(()=>window.__beatboxPlayground.progress());
  await p.uncheck('#pg-guide');
  await p.check('#pg-strict');
  async function round(button,firstOffset=0,miss=false){
   await p.click(button);
   await p.waitForFunction(()=>window.__beatboxPlayground.state().kind==='arcade');
   const total=await p.evaluate(({firstOffset,miss})=>{
    const value=id=>document.getElementById('pg-'+id).value;
    const pattern=BeatBoxPlay.challenge(value('game'),+value('level'),123);
    const beat=60/+value('tempo');
    const response=window.seconds+.3+(pattern.listen?pattern.length*beat:0)+2*beat;
    const strike=lane=>document.querySelector('#pg-pads [data-lane='+lane+']').click();
    window.seconds=response-beat;
    strike('mid'); // last count-in click must not score
    if(!miss)pattern.events.forEach(({beat:n,lane},i)=>{
     window.seconds=response+n*beat+(i===0?firstOffset:0);
     strike(lane);
    });
    window.seconds=response+pattern.length*beat+1;
    return pattern.events.length;
   },{firstOffset,miss});
   await p.waitForFunction(()=>!document.getElementById('pg-retry').disabled);
   const score=await p.innerText('#pg-score');
   assert.ok(score.includes((miss?0:total)+'/'+total+' matched'),score);
   assert.ok(score.includes(miss?' 0%':' 100%'),score);
   if(firstOffset)assert.match(await p.innerText('#pg-coach'),/1 early/);
  }
  for(const game of ['echo','match','memory','reflex','boss']){
   await p.selectOption('#pg-game',game);
   await round('#pg-start',-.08);
   await round('#pg-retry',0,true);
   assert.match(await p.innerText('#pg-coach'),/slower tempo/);
  }
  await tab('adventure');
  for(let i=0;i<15;i++){
   assert.equal(await p.locator('[data-mission-state=locked]').count(),14-i);
   await round('[data-mission-state=ready]');
   await p.click('#pg-return-map');
   assert.equal((await progress()).best[i],3);
   assert.equal(await p.locator('#pg-theme option').nth(4).evaluate(o=>o.disabled),i<2,await p.innerText('#pg-reward-status'));
  }
  await p.reload();
  await tab('adventure');
  assert.equal(await p.locator('[data-mission-state=done]').count(),15);
  assert.match(await p.innerText('#pg-badges'),/✓ Drum Hero/);
  assert.equal((await progress()).bestCombo,23);
  await tab('create');
  await p.locator('#grid button').first().click();
  const groove=()=>p.evaluate(()=>localStorage.getItem('jono-beat-lab-v1'));
  const saved=await groove();
  assert.ok(saved);
  await tab('jam');
  await p.click('#pg-band');
  await p.waitForFunction(()=>window.__beatboxPlayground.state().kind==='band');
  await p.click('#pg-stop');
  await tab('stage');
  await p.click('#pg-pads [data-lane=low]');
  for(let i=0;i<3;i++){
   await p.click('#pg-tap-tempo');
   if(i<2)await p.waitForTimeout(500);
  }
  await tab('adventure');
  assert.equal(await p.locator('#pg-badges .earned').count(),9);
  await p.screenshot({path:'/tmp/'+engine+'-journey.png',timeout:30000,fullPage:true});
  await tab('stage');
  await p.selectOption('#pg-theme','4');
  await tab('adventure');
  await p.evaluate(()=>localStorage.setItem('beatbox-theme-v1','light'));
  await p.click('.pg-reset-details summary');
  p.once('dialog',d=>d.dismiss());
  await p.click('#pg-reset-progress');
  assert.equal(Object.keys((await progress()).best).length,15);
  p.once('dialog',d=>d.accept());
  await p.click('#pg-reset-progress');
  assert.equal(await p.inputValue('#pg-theme'),'0');
  await p.reload();
  assert.deepEqual((await progress()).best,{});
  assert.equal(await p.evaluate(()=>localStorage.getItem('beatbox-theme-v1')),'light');
  assert.equal(await groove(),saved);
  await tab('adventure');
  assert.equal(await p.locator('#pg-badges .earned').count(),0);
  assert.deepEqual(errors,[]);
  console.log(engine,'PASS 5 games, retries, 15 missions, 45 stars, reload, reward and reset');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
