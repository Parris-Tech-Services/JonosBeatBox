"use strict";
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports){module.exports=api;if(require.main===module&&process.argv.includes("--self-test")){(async function selfTest(api){
let n=0;const check=(v,m)=>{if(!v)throw Error(m);n++};
check(api.catalog.length===11,"catalog count");check(api.entries([]).length===5,"advanced apps hidden");check(api.entries([],true).length===11,"advanced catalogue");check(api.entries([]).every(x=>!x.ready),"default unavailable");
check(!api.entries([{id:"sticklab",state:"installed"}])[0].ready,"installed is not verified ready");
check(api.entries([{id:"sticklab",state:"ready",version:"1"}])[0].ready,"ready");
check(!api.entries([{id:"sticklab",state:"disabled"},{id:"sticklab",state:"ready"}])[0].ready,"duplicate fail closed");
check(api.entries([{id:"../../bin/sh",state:"ready"}]).every(x=>!x.ready),"unknown path");check(!api.entries([{id:"sticklab",state:"ready"},{id:"sticklab",state:"disabled"}])[0].ready,"duplicate reverse fail closed");
let events=[],mode="ok",serial=0,restoreFail=false,op,release;const ready=[{id:"sticklab",state:"ready"},{id:"aubio",state:"ready"}];
const transport={status:async id=>{events.push("status");if(mode==="offline")throw Error("offline");if(id)return {state:mode==="settled"?"idle":"running",app:"sticklab",operation:mode==="mismatch"?"wrong-id":id,apps:ready};return {state:"idle",apps:ready}},open:async(id,o)=>{events.push("open:"+id);op=o;if(mode==="ambiguous")throw Error("timeout");if(mode==="reject")return {state:"idle",operation:o};if(mode==="delay")await new Promise(r=>{release=r});return {state:"running",app:id,operation:o}},close:async(id,o)=>{events.push("close:"+id);op=o;if(mode==="ambiguous")throw Error("timeout");return {state:"idle",operation:o}}};
const host={pause:async()=>{events.push("pause");if(mode==="pauseFail")throw Error("pause");return {mic:true,view:"free"}},restore:async s=>{check(s.mic===true&&s.view==="free","snapshot preserved");events.push("restore");if(restoreFail)throw Error("audio")}};
const c=api.controller({transport,host,operationId:()=>`test-${++serial}-id`});
check(c.view().phase==="unavailable","initial");await c.open("sticklab");check(events.length===0,"no early launch");
await c.refresh();check(c.view().phase==="idle","service ready");await c.open("aubio");check(events.length===1,"advanced blocked");await c.open("../bin/sh");check(events.length===1,"unknown blocked");
await c.open("sticklab");check(events.slice(-2).join(",")==="pause,open:sticklab","pause precedes launch");check(c.view().phase==="running","running");
await c.open("sticklab");check(events.filter(x=>x.startsWith("open:")).length===1,"double launch blocked");
await c.close();check(events.slice(-2).join(",")==="close:sticklab,restore","close then restore");check(c.view().phase==="idle","return idle");
mode="pauseFail";await c.open("sticklab");check(c.view().phase==="idle"&&events.at(-1)==="pause","pause failure no launch");
mode="reject";await c.open("sticklab");check(c.view().phase==="idle"&&events.at(-1)==="restore","confirmed launch rejection restores");
mode="ambiguous";await c.open("sticklab");check(c.view().phase==="uncertain"&&events.at(-1)==="open:sticklab","unknown launch keeps audio paused");
mode="mismatch";await c.refresh();check(c.view().phase==="uncertain"&&events.at(-1)==="status","wrong operation not accepted");
mode="offline";await c.refresh();check(c.view().phase==="uncertain","offline keeps uncertain");
mode="settled";await c.refresh();check(c.view().phase==="idle"&&events.at(-1)==="restore","matching idle restores");
mode="ok";await c.open("sticklab");mode="ambiguous";await c.close();check(c.view().phase==="uncertain"&&events.at(-1)==="close:sticklab","unknown close no restore");
mode="settled";restoreFail=true;await c.refresh();check(c.view().phase==="restore-failed","restore failure visible");restoreFail=false;await c.refresh();check(c.view().phase==="idle","restore retry");
mode="delay";const opening=c.open("sticklab");await Promise.resolve();await Promise.resolve();check(c.view().phase==="opening","inflight opening");await c.open("sticklab");check(c.view().phase==="opening","concurrent launch denied");release();await opening;check(c.view().phase==="running","delayed success");
mode="settled";await c.refresh();check(c.view().phase==="idle"&&events.at(-1)==="restore","external exit reconciled");
mode="ok";await c.open("sticklab");await c.close();check(c.view().phase==="idle","clean end");
const make=tag=>({tag,children:[],attrs:{},append(...children){this.children.push(...children)},replaceChildren(...children){this.children=children},setAttribute(k,v){this.attrs[k]=v}});const root=make("section"),doc={createElement:make};const ui=api.mount(doc,root,{transport,host,operationId:()=>`ui-${++serial}-id`});check(root.children.length===5,"mount root");check(root.children[2].children.length===5,"visible app rows");const first=root.children[2].children[0];check(first.children[4].disabled,"unavailable button disabled");await root.children[3].onclick();check(!first.children[4].disabled,"ready button enabled");await first.children[4].onclick();check(root.children[4].disabled===false,"return button enabled");await root.children[4].onclick();check(root.children[4].disabled===true,"return disabled after exit");
return n;
})(api).then(n=>console.log(n+" external app checks passed"),e=>{console.error(e);process.exitCode=1})}}else root.BeatBoxExternalApps=api})(typeof globalThis!=="undefined"?globalThis:this,function factory(){
"use strict";
const rows=[
["sticklab","StickLab","Practice","drum","Rudiment practice and microphone timing; not full-kit classification",false],
["drumcraft","DrumCraft","Tuning","sliders","Acoustic drum tuning by frequency",false],
["beatsense","BeatSense","Practice","tempo","Live tempo estimation from microphone",false],
["friture","Friture","Sound exploration","wave","Live spectrum and waveform analysis",false],
["cava","CAVA","Sound exploration","bars","Lightweight audio visualisation",false],
["feedback","fee[dB]ack","Gaming","game","Acoustic scoring unverified; MIDI may be required",true],
["tapbeats","TapBeats","Creativity","music","Experimental microphone rhythm creation; recording review required",true],
["projectm","projectM","Sound exploration","stars","Visual effects; safe presets and GPU testing required",true],
["aubio","aubio","Engineering","wave","Independent onset and tempo detection",true],
["puredata","Pure Data drum transcription","Engineering","wave","Experimental kick, snare and hi-hat classification",true],
["x42","x42 Onset Trigger","Engineering","wave","Experimental kick audio to MIDI",true]
];
const catalog=Object.freeze(rows.map(([id,name,category,icon,description,advanced])=>Object.freeze({id,name,category,icon,description,advanced})));
const known=new Map(catalog.map(a=>[a.id,a]));
function inventory(raw){
 const result=new Map(),duplicates=new Set();
 if(!Array.isArray(raw))return result;
 for(const item of raw.slice(0,100)){
  if(!item||!known.has(item.id)||duplicates.has(item.id))continue;
  if(result.has(item.id)){result.delete(item.id);duplicates.add(item.id);continue;}
  result.set(item.id,{state:item.state,ready:item.state==="ready",version:typeof item.version==="string"?item.version.slice(0,80):""});
 }
 return result;
}
function entries(raw,advanced=false){
 const avail=inventory(raw);
 return catalog.filter(a=>advanced||!a.advanced).map(a=>{const av=avail.get(a.id),ready=av?.ready===true,installed=av?.state==="installed";return {...a,ready,installed,version:av?.version||"",status:ready?"Ready to open":installed?"Installed locally · not verified":a.advanced?"Experimental / not verified":"Not installed or not verified"}});
}
// Transport is injected: no direct network, process or shell execution here.
// Host pause must be atomic on rejection; restore must be safe to retry.
function controller({transport,host,advanced=false,operationId=()=>globalThis.crypto.randomUUID(),onChange=()=>{}}){
 let phase="unavailable",items=[],app=null,snapshot,paused=false,pending=null,session=null,detail="Local app service unavailable";
 const view=()=>({phase,app,detail,entries:entries(items,advanced),canReturn:phase==="running",canCheck:["unavailable","idle","running","uncertain","restore-failed"].includes(phase)});
 const emit=(p,d)=>{phase=p;detail=d;onChange(view());return view()};
 const valid=(r,op)=>r&&r.operation===op&&["idle","running"].includes(r.state);
 const newOp=()=>{const id=operationId();if(typeof id!=="string"||!/^[a-zA-Z0-9-]{8,80}$/.test(id))throw Error("Invalid operation ID");return id};
 async function restore(){
  if(paused){try{await host.restore(snapshot)}catch{return emit("restore-failed","App closed. BeatBox audio could not be restored; retry.")}}
  paused=false;snapshot=undefined;app=null;pending=null;session=null;
  return emit("idle","Ready to explore");
 }
 async function refresh(){
  if(!view().canCheck)return view();
  if(phase==="restore-failed"){emit("checking","Restoring BeatBox");return restore()}
  const op=pending||session;
  if(op)pending=op;
  emit("checking","Checking local app service");
  try{
   const r=await transport.status(op);
   if(Array.isArray(r?.apps))items=r.apps;
   if(op){
    if(!valid(r,op))return emit("uncertain","Waiting for the launcher to confirm the previous operation. BeatBox audio stays paused.");
    if(r.state==="idle")return restore();
    if(r.app===app){session=op;pending=null;return emit("running",known.get(app).name+" is open")}
    return emit("uncertain","Launcher session does not match. Ask an adult; BeatBox audio stays paused.");
   }
   if(r?.state==="idle")return emit("idle","Ready to explore");
   return emit("unavailable","Another app session is active or the service is unavailable");
  }catch{return emit(op?"uncertain":"unavailable",op?"Cannot confirm app exit. BeatBox audio stays paused.":"Local app service unavailable")}
 }
 async function open(id){
  if(phase!=="idle"||!entries(items,advanced).some(a=>a.id===id&&a.ready))return view();
  let op;try{op=newOp()}catch{return emit("idle","Could not prepare launch")}
  app=id;emit("pausing","Saving BeatBox and releasing the microphone");
  try{snapshot=await host.pause();paused=true}catch{app=null;return emit("idle","BeatBox could not pause safely; no app was opened")}
  pending=op;emit("opening","Opening "+known.get(id).name);
  try{
   const r=await transport.open(id,op);
   if(valid(r,op)&&r.state==="idle")return restore();
   if(valid(r,op)&&r.state==="running"&&r.app===id){session=op;pending=null;return emit("running",known.get(id).name+" is open")}
  }catch{}
  return emit("uncertain","Launch result unknown. Check the local service before restoring audio.");
 }
 async function close(){
  if(phase!=="running")return view();
  let op;try{op=newOp()}catch{return emit("running","Could not prepare return; retry")}
  pending=op;emit("closing","Returning to BeatBox");
  try{
   const r=await transport.close(app,op);
   if(valid(r,op)&&r.state==="idle")return restore();
   if(valid(r,op)&&r.state==="running"&&r.app===app){session=op;pending=null;return emit("running","App still open; retry return")}
  }catch{}
  return emit("uncertain","Cannot confirm app exit. BeatBox audio stays paused.");
 }
 return {view,refresh,open,close};
}
function mount(doc,container,options){
 if(!container)return null;
 const node=(tag,txt)=>{const e=doc.createElement(tag);if(txt!==undefined)e.textContent=txt;return e};
 const heading=node("h3","Explore other drum apps"),status=node("p"),list=node("div"),check=node("button","Check availability"),back=node("button","Return to BeatBox");
 status.setAttribute("role","status");status.setAttribute("aria-live","polite");
 list.setAttribute("role","list");check.type=back.type="button";
 container.replaceChildren(heading,status,list,check,back);
 const buttons=new Map();
 for(const a of entries([],options.advanced===true)){
  const icons={drum:"🥁",sliders:"🎚",tempo:"⏱",wave:"〰",bars:"▥",game:"🎮",music:"♪",stars:"✦"};
  const row=node("div"),glyph=node("span",icons[a.icon]||"♪"),title=node("strong",a.name),desc=node("p",a.category+" · "+a.description),state=node("p"),button=node("button","Open "+a.name);
  row.setAttribute("role","listitem");row.className="external-app-card";glyph.setAttribute("aria-hidden","true");button.type="button";button.disabled=true;button.onclick=()=>api.open(a.id);
  row.append(glyph,title,desc,state,button);list.append(row);buttons.set(a.id,{button,state});
 }
 const api=controller({...options,onChange:paint});
 function paint(v){
  status.textContent=v.detail;check.disabled=!v.canCheck;back.disabled=!v.canReturn;
  check.textContent=v.phase==="restore-failed"?"Retry restoring BeatBox":v.phase==="uncertain"?"Check app session":"Check availability";
  for(const a of v.entries){const b=buttons.get(a.id);b.state.textContent=a.status+(a.version?" · "+a.version:"");b.button.disabled=v.phase!=="idle"||!a.ready}
  options.onChange?.(v);
 }
 check.onclick=()=>api.refresh();back.onclick=()=>api.close();paint(api.view());
 return api;
}
return {catalog,entries,controller,mount};
});
