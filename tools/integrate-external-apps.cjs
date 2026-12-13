'use strict';
// Generates an isolated candidate; never edits the shipped page in place.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function transform(html,module){
 if(html.includes('<!-- beatbox-external-apps-candidate -->'))throw Error('Already integrated');
 const once=(a,b)=>{if(html.split(a).length!==2)throw Error('Unexpected source anchor: '+a);html=html.replace(a,()=>b)};
 const marker='</section></details><div class="help ux-foot">Works offline';
 once(marker,'</section><section class="bb-setting-group"><h3>Other drum apps</h3><p>Explore optional local music tools. BeatBox releases the microphone while another app is open.</p><button type="button" id="bb-open-external">Explore other drum apps</button></section></details><div class="help ux-foot">Works offline');
 once('<main><nav class="activities"', '<!-- beatbox-external-apps-candidate --><dialog id="bb-external-dialog" aria-labelledby="bb-external-title" style="max-width:min(680px,92vw);max-height:88vh;overflow:auto;background:var(--panel);color:var(--ink);border:1px solid var(--line);border-radius:12px;padding:18px"><h2 id="bb-external-title">Other drum apps</h2><p>Optional offline music tools. Only reviewed local apps can open.</p><div id="bb-external-mount"></div><button type="button" id="bb-external-dismiss">Close catalogue</button></dialog><main><nav class="activities"');
 html=html.replace('</style>','.external-app-card{display:grid;grid-template-columns:1.5rem 1fr auto;gap:4px 10px;align-items:center;border-top:1px solid var(--line);padding:10px 0}.external-app-card p{grid-column:2/4;margin:2px 0;font-size:14px;color:var(--sub)}.external-app-card button{grid-column:2/4;justify-self:start}#bb-external-mount button{min-height:40px;margin:3px}#bb-external-mount button:focus-visible{outline:3px solid #53b9ff}'+ '</style>');
 once('const lite=new URLSearchParams(location.search).get("lite")==="1";', 'const lite=new URLSearchParams(location.search).get("lite")==="1";\nconst externalToken=document.querySelector(\'meta[name="beatbox-external-token"]\')?.content||"";const externalKey="beatbox-external-session-v1";let externalSaved=null,externalHold=!!externalToken;try{externalSaved=JSON.parse(localStorage.getItem(externalKey)||"null");externalHold=externalHold||!!externalSaved}catch{if(externalToken)externalHold=true}');
 once('async function startMic(automatic=false){','async function startMic(automatic=false){if(externalHold){status("Microphone held while another music app is active.");return "cancelled"}');
 once('function demo(){stop();','function demo(){if(externalHold)return;stop();');
 once('function hit(now,manual=false,zoneOverride=""){','function hit(now,manual=false,zoneOverride=""){if(externalHold)return;');
 once('requestAnimationFrame(render);if(document.hidden)return;','requestAnimationFrame(render);if(document.hidden||externalHold)return;');
 once('if(autoStartMic){const generation=bootGeneration;','if(autoStartMic&&!externalHold){const generation=bootGeneration;');
 // The catalogue model is inlined; no additional updater payload.
 const integration=String.raw`
(function(){
 const dialog=$("bb-external-dialog"),dismiss=$("bb-external-dismiss"),openButton=$("bb-open-external");
 const tokenValid=/^[A-Za-z0-9_-]{32,128}$/.test(externalToken);
 async function call(action,body){
  if(!tokenValid||location.origin!=="http://127.0.0.1:8765")throw Error("Local launcher not installed");
  const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),7000);
  try{const r=await fetch("/external-app/"+action,{method:"POST",headers:{"Content-Type":"application/json","X-BeatBox-External":externalToken},body:JSON.stringify(body),cache:"no-store",signal:ac.signal});if(!r.ok)throw Error("Launcher unavailable");return await r.json()}finally{clearTimeout(timer)}
 }
 const transport={status:operation=>call("status",{operation:operation??null}),open:(id,operation)=>call("open",{id,operation}),close:(id,operation)=>call("close",{id,operation})};
 const host={
  async pause(){
   if(externalHold||pendingAudio||$("mic").disabled)throw Error("Wait until microphone startup finishes");
   const snapshot={mic:source==="mic",demo:source==="demo"};
   // If durable marker cannot be saved, do not launch.
   localStorage.setItem(externalKey,JSON.stringify(snapshot));externalSaved=snapshot;externalHold=true;
   const tracks=stream?.getTracks()||[];stop();flow.flush(performance.now(),true);
   if(tracks.some(t=>t.readyState!=="ended")){externalHold=false;localStorage.removeItem(externalKey);throw Error("Capture not released")}
   return snapshot;
  },
  async restore(snapshot){
   externalHold=false;
   try{
    if(snapshot?.mic){const result=await startMic(false);if(result!=="started")throw Error("Mic restart failed")}
    else if(snapshot?.demo)demo();
    localStorage.removeItem(externalKey);externalSaved=null;
   }catch(e){stop();externalHold=true;throw e}
  }
 };
 let timer=null,api;
 const paint=v=>{
  dismiss.disabled=externalHold||["pausing","opening","running","closing","uncertain","restore-failed"].includes(v.phase);
  clearTimeout(timer);
  if(v.phase==="running"||v.phase==="uncertain")timer=setTimeout(()=>api.refresh(),1200);
 };
 api=window.BeatBoxExternalApps.mount(document,$("bb-external-mount"),{transport,host,onChange:paint});
 dismiss.onclick=()=>{if(!externalHold)dialog.close()};
 dialog.addEventListener("cancel",e=>{if(externalHold)e.preventDefault()});
 openButton.onclick=()=>{dialog.showModal();api.refresh()};
 async function bootCheck(){
  if(!externalHold)return;
  if(!tokenValid){status("External app session requires adult recovery. Microphone stays off.");return}
  try{
   const r=await transport.status(null);
   if(r.state!=="idle"){status("Another app session needs adult recovery. Microphone stays off.");return}
   if(externalSaved){await host.restore(externalSaved)}
   else{externalHold=false;if(autoStartMic&&!document.hidden)await startMic(true)}
  }catch{status("Cannot verify external app session. Microphone stays off.")}
 }
 bootCheck();
 window.addEventListener("pagehide",()=>clearTimeout(timer),{once:true});
})();
`;
 const end='window.addEventListener("pagehide",()=>{cancelBootMic();request++;release();source="idle"});\n</script>';
 // Inlining inside the main script keeps host functions in their lexical scope.
 once(end,'window.addEventListener("pagehide",()=>{cancelBootMic();request++;release();source="idle"});\n'+module+'\n'+integration+'\n</script>');
 return html;
}
function main(){
 const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'index.html'),'utf8'),module=fs.readFileSync(path.join(root,'modules/external-apps.js'),'utf8');
 const out=transform(source,module);assert.ok(out.includes('bb-open-external'));assert.ok(out.includes('externalHold'));assert.ok(out.includes('beatbox-external-token'));assert.throws(()=>transform(out,module));
 const scripts=[...out.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];assert.ok(scripts.length>0);
 for(const s of scripts)new Function(s[1]);
 if(process.argv[2])fs.writeFileSync(path.resolve(process.argv[2]),out,{flag:'wx'});
 console.log('External app Settings candidate: '+scripts.length+' inline scripts compiled, guarded source anchors and idempotency verified; no shipped page changed');
}
if(require.main===module)main();
module.exports={transform};
