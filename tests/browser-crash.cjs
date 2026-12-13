// Run with the same Playwright installation as browser-input.cjs.
// Only the disposable browser and loopback server created here are crashed.
const {chromium}=require('playwright');
const {spawn,execFileSync}=require('node:child_process');
const {once}=require('node:events');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
async function start(port){
 const proc=spawn('python3',['-u','-c',`
import functools,http.server,runpy,sys
handler=runpy.run_path('tools/test-local-server.py')['HANDLER']
server=http.server.ThreadingHTTPServer(('127.0.0.1',int(sys.argv[1])),functools.partial(handler,directory='.'))
print('READY',server.server_port)
server.serve_forever()
`,String(port)],{cwd:root,stdio:['ignore','pipe','inherit']});
 let output='';
 const exit=once(proc,'exit');
 try{
  return await new Promise((resolve,reject)=>{
   const timeout=setTimeout(()=>reject(Error('Server timed out')),5000);
   proc.stdout.on('data',chunk=>{
    output+=chunk;
    const m=output.match(/READY (\d+)\n/);
    if(m){clearTimeout(timeout);resolve({proc,exit,port:Number(m[1])})}
   });
   exit.then(()=>{clearTimeout(timeout);reject(Error('Server exited'))},reject);
  });
 }catch(e){proc.kill();throw e}
}
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'beatbox-crash-'));
 const launch=()=>chromium.launchPersistentContext(dir,{executablePath:process.env.BEATBOX_BROWSER_PATH});
 let server,context;
 try{
  server=await start(0);
  execFileSync('python3',['-c',`
import pathlib,runpy,sys,tempfile
from unittest.mock import patch
launcher=runpy.run_path('tools/test-local-server.py')['LAUNCHER']
launcher['PORT']=int(sys.argv[1])
with tempfile.TemporaryDirectory() as tmp, patch.object(pathlib.Path,'home',return_value=pathlib.Path(tmp)), patch('subprocess.call',side_effect=AssertionError('Browser started')):
    try:
        launcher['main']()
    except SystemExit as error:
        assert 'occupied' in str(error)
    else:
        raise AssertionError('Missing occupied port warning')
`,String(server.port)],{cwd:root,timeout:5000});
  const url='http://127.0.0.1:'+server.port+'/?automic=0';
  context=await launch();
  const page=await context.newPage();
  await page.goto(url);
  await page.click('.ux-settings summary');
  await page.locator('#gain').press('End');
  server.proc.kill('SIGKILL');
  assert.equal((await server.exit)[1],'SIGKILL');
  await page.click('#ux-tap-proxy');
  assert.equal(await page.evaluate(()=>window.__beatbox.hitCount),1);
  await assert.rejects(page.reload(),/ERR_CONNECTION_REFUSED/);
  server=await start(server.port);
  await page.goto(url);
  assert.equal(await page.inputValue('#gain'),'4');
  const cdp=await context.newCDPSession(page);
  const closed=new Promise(resolve=>context.once('close',resolve));
  void cdp.send('Browser.crash').catch(()=>{});
  await Promise.race([closed,new Promise((_,reject)=>setTimeout(()=>reject(Error('Browser survived')),7000).unref())]);
  context=await launch();
  const recovered=await context.newPage();
  await recovered.goto(url);
  assert.equal(await recovered.inputValue('#gain'),'4');
  await recovered.click('#ux-tap-proxy');
  assert.equal(await recovered.evaluate(()=>window.__beatbox.hitCount),1);
  console.log('PASS server loss, manual restart, browser crash and relaunch with saved settings');
 }finally{
  if(server){server.proc.kill();await server.exit}
  if(context)await context.close().catch(()=>{});
  fs.rmSync(dir,{recursive:true,force:true});
 }
})().catch(e=>{console.error(e);process.exitCode=1});
