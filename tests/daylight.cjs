// Playwright with an isolated, offline origin. --before captures a baseline.
const { chromium, firefox } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const engine = process.argv[2] || 'chromium';
const before = process.argv.includes('--before');
const output = process.env.BEATBOX_SCREENSHOTS || '/tmp/beatbox-daylight';
(async()=>{
 const browser=await ({chromium,firefox})[engine].launch({executablePath:process.env.BEATBOX_BROWSER_PATH});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:900},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>Object.defineProperty(navigator,'mediaDevices',{value:undefined}));
  await page.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(url.origin==='http://localhost' && ['/index.html','/drum-tutor.html','/beat-lab.html'].includes(url.pathname))
    return route.fulfill({path:path.join(__dirname,'..',url.pathname),contentType:'text/html; charset=utf-8'});
   if(url.origin==='http://localhost'&&['/update-status.json','/update-versions.json'].includes(url.pathname))
    return route.fulfill({status:404,body:''});
   errors.push(url.href);return route.abort();
  });
  async function contrast(selector,minimum=7){
   const ratio=await page.locator(selector).first().evaluate(el=>{
    function luminance(rgb){
     const [r,g,b]=rgb.match(/[0-9.]+/g).slice(0,3).map(Number).map(v=>v/255)
      .map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
     return .2126*r+.7152*g+.0722*b;
    }
    let surface=el;
    while(getComputedStyle(surface).backgroundColor==='rgba(0, 0, 0, 0)')surface=surface.parentElement;
    const fg=luminance(getComputedStyle(el).color),bg=luminance(getComputedStyle(surface).backgroundColor);
    return (Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05);
   });
   console.log(selector,ratio.toFixed(2));
   assert.ok(ratio>=minimum,selector+' contrast '+ratio);
  }
  const go=name=>page.goto('http://localhost/'+name+'.html?automic=0');
  const shot=name=>page.screenshot({path:path.join(output,engine+'-'+(before?'before':'after')+'-'+name+'.png'),fullPage:true});
  async function check(id,light){
   await page.waitForFunction(([id,light])=>{
    const c=document.querySelector(id),rgb=c.getContext('2d').getImageData(4,4,1,1).data;
    return (rgb[0]>150)===light&&rgb[3]>0;
   },[id,light],{timeout:4000});
  }
  await go('index');
  await page.click('#ux-theme');
  await shot('home');
  if(!before)for(const id of ['#mic','.activities small','#source','#ux-tap-proxy'])await contrast(id);
  if(!before)await check('#screen',true);
  await page.click('#ux-tap-proxy');
  await shot('hit');
  await page.click('.ux-settings summary');
  await page.click('#open-desk');
  await shot('desk');
  await go('drum-tutor');
  await shot('studio');
  if(!before)for(const id of ['#play','#feedback','#lessons button span'])await contrast(id);
  if(!before)await check('#score',true);
  await go('beat-lab');
  await shot('creator');
  for(const tab of ['adventure','jam','stage','arcade']){
   await page.click('[data-tab='+tab+']');
   if(!before&&tab!=='adventure')await check('#pg-canvas',true);
   await shot(tab);
  }
  await page.click('#pg-pads [data-lane=low]');
  await shot('kick');
  if(!before)for(const id of ['#pg-cue','#pg-start','#pg-coach','#pg-pads button'])await contrast(id);
  await page.click('#pg-theme-toggle');
  await check('#pg-canvas',false);
  await shot('dark');
  await go('index');
  await check('#screen',false);
  assert.deepEqual(errors,[]);
  console.log(engine,'theme journey passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
