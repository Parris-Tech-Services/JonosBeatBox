// Real DOM events with a controlled browser clock. No real microphone.
const assert=require('node:assert/strict');
const {chromium,firefox}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
 const engine=process.argv[2]||'chromium';
 const browser=await ({chromium,firefox})[engine].launch({executablePath:process.env.BEATBOX_BROWSER_PATH});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{window.testTime=0;performance.now=()=>window.testTime});
  await page.goto(pathToFileURL(path.resolve(__dirname,'../drum-tutor.html')).href+'?automic=0');
  page.setDefaultTimeout(5000);
  const click=id=>page.locator('#'+id).click();
  const advance=ms=>page.evaluate(ms=>window.testTime+=ms,ms);
  const history=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('beatbox-progress-v1')).at(-1));
  await page.uncheck('#metronome');
  await page.selectOption('#pattern','2');
  await page.check('#waitMode');
  await click('play');
  await advance(15000);
  await page.waitForFunction(()=>document.querySelector('#feedback').textContent.includes('Your turn'));
  await page.screenshot({path:'/tmp/'+engine+'-wait.png',fullPage:true,timeout:30000});
  assert.ok(await page.evaluate(()=>document.querySelector('#feedback').getBoundingClientRect().bottom<=innerHeight));
  for(let beat=0;beat<4;beat++){
   await advance(9000);
   assert.equal(await page.evaluate(()=>nowBeat()),beat);
   if(beat===0)await page.keyboard.press('Space');else await click('tap');
   assert.equal(await page.evaluate(()=>hits),beat+1);
   await click('tap');
   assert.equal(await page.evaluate(()=>hits),beat+1);
  }
  await advance(9000);
  assert.equal(await page.evaluate(()=>nowBeat()),4);
  await click('play');
  assert.equal((await history()).accuracy,100);
  await page.uncheck('#waitMode');
  await page.selectOption('#pattern','0');
  await page.selectOption('#difficulty','75');
  await click('play');
  await advance(4100);
  await click('tap');
  assert.equal(await page.evaluate(()=>hits),0);
  await page.selectOption('#difficulty','180');
  await click('tap');
  assert.match(await page.innerText('#feedback'),/^A little late \(100 ms\)$/);
  await advance(3900);
  await click('tap');
  await advance(4000);
  await page.selectOption('#pattern','1');
  const session=await history();
  assert.equal(session.lesson,'Heartbeat');
  assert.equal(session.accuracy,25);
  await page.uncheck('#loop');
  await page.check('#waitMode');
  // Drive the real lesson transport to each distinct notation position.
  const completed=await page.evaluate(async()=>{
   const select=document.querySelector('#pattern');
   let completed=0;
   for(const option of select.options){
    select.value=option.value;
    select.dispatchEvent(new Event('change'));
    const targets=[...new Set(events().map(e=>e.beat))].sort((a,b)=>a-b);
    await play();
    for(const beat of targets){
     window.testTime+=20000;
     if(nowBeat()!==beat)throw Error(option.text+' missed '+beat);
     document.querySelector('#tap').click();
    }
    window.testTime+=20000;
    if(hits!==targets.length||nowBeat()<beatCount())throw Error(option.text+' did not finish');
    pause();
    completed++;
   }
   return completed;
  });
  assert.equal(completed,30);
  assert.deepEqual(errors,[]);
  console.log(engine,'PASS wait, chords, duplicate taps, difficulty, feedback, loop accuracy and lesson attribution');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
