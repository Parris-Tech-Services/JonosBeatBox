'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),os=require('node:os');
const {chromium,firefox}=require('playwright');
const stage=path.resolve(process.argv[2]||'.');
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.json':'application/json'};
const apps=[
 {id:'sticklab',root:path.join(stage,'sticklab'),start:'#listen-toggle',stop:'#listen-toggle',prepare:async p=>p.click('#tab-trainer'),active:async p=>p.waitForFunction(()=>document.querySelector('#listen-toggle').textContent.includes('Stop Listen'))},
 {id:'beatsense',root:path.join(stage,'beatsense'),start:'#listen',stop:'#listen',prepare:async()=>{},active:async p=>p.waitForFunction(()=>document.querySelector('#listen').classList.contains('listening'))},
 {id:'drumcraft',root:path.join(stage,'drumcraft','dist'),base:'/drumcraft/',start:'[aria-label="Start tuner"]',stop:'[aria-label="Stop tuner"]',prepare:async()=>{},active:async p=>p.locator('[aria-label="Stop tuner"]').waitFor()}
];
async function serve(app){
 const prefix=app.base||'/';
 const server=http.createServer((req,res)=>{
  try{
   const u=new URL(req.url,'http://127.0.0.1');
   if(!['GET','HEAD'].includes(req.method)||!u.pathname.startsWith(prefix))throw Error('path');
   const rel=decodeURIComponent(u.pathname.slice(prefix.length))||'index.html';
   const file=path.resolve(app.root,rel);
   if(!file.startsWith(app.root+path.sep)||!fs.statSync(file).isFile())throw Error('file');
   res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
   res.end(req.method==='HEAD'?undefined:fs.readFileSync(file));
  }catch{res.writeHead(404);res.end()}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 return {server,origin:'http://127.0.0.1:'+server.address().port,url:'http://127.0.0.1:'+server.address().port+prefix};
}
function wav(file){
 const rate=48000,n=rate*16,buf=Buffer.alloc(44+n*2);
 buf.write('RIFF');buf.writeUInt32LE(buf.length-8,4);buf.write('WAVEfmt ',8);buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22);buf.writeUInt32LE(rate,24);buf.writeUInt32LE(rate*2,28);buf.writeUInt16LE(2,32);buf.writeUInt16LE(16,34);buf.write('data',36);buf.writeUInt32LE(n*2,40);
 for(let k=0;k<n;k++){const t=k/rate,p=t%.5;buf.writeInt16LE(Math.round(12000*Math.sin(2*Math.PI*180*t)*Math.exp(-p*22)),44+k*2)}
 fs.writeFileSync(file,buf);
}
async function run(engine,app,fixture){
 const local=await serve(app),errors=[],remote=[],browser=await engine.launch(engine===chromium?{args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture='+fixture]}:{firefoxUserPrefs:{'media.navigator.streams.fake':true,'media.navigator.permission.disabled':true}});
 try{
  const context=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce',serviceWorkers:'block'});
  const page=await context.newPage();page.setDefaultTimeout(15000);
  await page.route('**/*',r=>{const url=new URL(r.request().url());if(url.origin===local.origin)return r.continue();remote.push(url.origin);return r.abort()});
  page.on('pageerror',e=>errors.push(String(e)));
  await page.addInitScript(()=>{const get=navigator.mediaDevices?.getUserMedia.bind(navigator.mediaDevices);if(!get)return;window.__micTracks=[];navigator.mediaDevices.getUserMedia=async c=>{const s=await get(c);window.__micTracks.push(...s.getAudioTracks());return s}});
  await page.goto(local.url);await app.prepare(page);await page.locator(app.start).click();
  await page.waitForFunction(()=>window.__micTracks?.some(t=>t.readyState==='live'));
  await app.active(page);
  await page.waitForTimeout(1600);
  const track=await page.evaluate(()=>({count:window.__micTracks.length,live:window.__micTracks.filter(t=>t.readyState==='live').length}));
  assert.equal(track.live,1,app.id+' single live mic');
  await page.locator(app.stop).click();await page.waitForFunction(()=>window.__micTracks.length>0&&window.__micTracks.every(t=>t.readyState==='ended'));
  // Reload from the same isolated loopback origin while external requests remain blocked.
  await page.reload();await app.prepare(page);await page.locator(app.start).waitFor();
  assert.equal(await page.evaluate(()=>window.__micTracks.length),0,'no automatic capture after reload');
  assert.deepEqual(errors,[],app.id+' JS errors');
  assert.deepEqual(remote,[],app.id+' unexpected external requests');
  console.log(engine.name()+' '+app.id+': native fake-device microphone start, stop, offline reload and request trace PASS; physical accuracy not measured');
  await context.close();
 }finally{await browser.close();await new Promise(r=>local.server.close(r))}
}
(async()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'beatbox-mic-'));try{const file=path.join(dir,'180hz-120bpm.wav');wav(file);for(const app of apps)for(const engine of [chromium,firefox])await run(engine,app,file)}finally{fs.rmSync(dir,{recursive:true,force:true})}})().catch(e=>{console.error(e);process.exitCode=1});
