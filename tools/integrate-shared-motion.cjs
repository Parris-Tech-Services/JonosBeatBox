#!/usr/bin/env node
"use strict";
const fs=require("node:fs"),path=require("node:path");
const marker="/* BeatBox shared motion preference v1 */",css="\n/* BeatBox shared motion preference v1 */\nhtml[data-bb-motion=reduce] *,html[data-bb-motion=reduce] *::before,html[data-bb-motion=reduce] *::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}.bb-motion-control{display:inline-flex;align-items:center;gap:8px;min-height:44px;flex-wrap:wrap;font-size:14px}.bb-motion-control input{width:20px;height:20px}.bb-motion-note{font-size:14px}\n";
function installMotion(win,doc,id,onChange){
 const key="beatbox-motion-v1",box=doc.getElementById(id),note=doc.getElementById("bb-motion-note");
 if(!box||!note)throw Error("Motion control missing");
 let local=false,media=null;
 try{local=win.localStorage.getItem(key)==="reduce"}catch{}
 try{media=win.matchMedia("(prefers-reduced-motion: reduce)")}catch{}
 function apply(){const os=!!media?.matches,reduce=os||local;box.checked=reduce;box.disabled=os;note.textContent=os?"On · system setting":local?"On · calmer visuals":"Off · full visual effects";doc.documentElement.dataset.bbMotion=reduce?"reduce":"full";onChange(reduce)}
 box.addEventListener("change",()=>{if(media?.matches){apply();return}local=box.checked;try{if(local)win.localStorage.setItem(key,"reduce");else win.localStorage.removeItem(key)}catch{}apply()});
 if(media?.addEventListener)media.addEventListener("change",apply);else if(media?.addListener)media.addListener(apply);
 win.addEventListener("storage",e=>{if(e.key===key||e.key===null){try{local=win.localStorage.getItem(key)==="reduce"}catch{}apply()}});
 apply();
}
function control(id){return `<label class="bb-motion-control"><input id="${id}" type="checkbox" aria-describedby="bb-motion-note"> Reduced motion</label><span class="bb-motion-note" id="bb-motion-note"></span>`}
function integrate(page,s){
 if(s.includes(marker))return s;
 const replace=(a,b)=>{if(s.split(a).length!==2)throw Error(page+": anchor missing or duplicate "+a.slice(0,100));s=s.replace(a,b)};
 let callback="()=>{}",controlId="bb-motion";
 if(page==="index.html"){
  replace('<h3>Accessibility and display</h3><div class="controls">','<h3>Accessibility and display</h3><div class="controls">'+control(controlId));
  replace('BeatBox follows your system’s reduced-motion preference.','Reduced motion keeps the visualiser calm and follows your system’s accessibility preference.');
  replace('"beatbox-progress-v1","beatbox-playground-v1","jono-beat-lab-v1"];','"beatbox-progress-v1","beatbox-playground-v1","jono-beat-lab-v1","beatbox-motion-v1"];');
  replace('const reduceMotion=(()=>{try{return !!(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches)}catch(e){return false}})();','let reduceMotion=(()=>{let os=false,local=false;try{os=!!(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches)}catch{}try{local=localStorage.getItem("beatbox-motion-v1")==="reduce"}catch{}return os||local})();');
  replace('function allowFlash(now){','function applyReducedMotion(value){reduceMotion=!!value;if(reduceMotion){parts.length=0;zoneFlash=0;blendStart=0;for(const name of Object.keys(kitPulse))kitPulse[name]=0}}\nfunction allowFlash(now){');
  replace('if(lastMode&&canvas.width&&blendCtx){','if(!reduceMotion&&lastMode&&canvas.width&&blendCtx){');
  replace('lastMode=modeNow;blendStart=now}','lastMode=modeNow;blendStart=reduceMotion?0:now}');
  replace('if(m==="spectrum"||m==="rainbow"){','if(reduceMotion){ctx.fillStyle="#f1f5ff";ctx.textAlign="center";ctx.font="bold "+Math.max(18,Math.min(36,W/18))+"px system-ui";const label=lastZone&&ZONES[lastZone]?"Likely "+ZONES[lastZone].n:"Ready to play";ctx.fillText(label,cx,cy);ctx.font="16px system-ui";ctx.fillStyle="#b4c4d9";ctx.fillText("Reduced motion · "+(m==="rhythm"?"Beat "+(1+Math.floor(Math.max(0,now-epoch)/(60000/Number($("tempo").value)))%4):"Tap or play your drums"),cx,cy+36);ctx.textAlign="left"}else if(m==="spectrum"||m==="rainbow"){');
  replace('if(m==="stage"||m==="drum-id"){drawJuice(dt,now)}else{drawJuice(dt,now);drawKit(dt);}updateDeskMeters(now);','if(!reduceMotion){if(m==="stage"||m==="drum-id"){drawJuice(dt,now)}else{drawJuice(dt,now);drawKit(dt);}}updateDeskMeters(now);');
  callback="value=>applyReducedMotion(value)";
 }else if(page==="drum-tutor.html"){
  replace('<button id="theme" aria-pressed="false">Light mode</button>','<button id="theme" aria-pressed="false">Light mode</button>'+control(controlId));
  replace('b=nowBeat(),left=Math.min(100,w*.24)','b=nowBeat(),displayBeat=document.documentElement?.dataset?.bbMotion==="reduce"?Math.floor(b*4)/4:b,left=Math.min(100,w*.24)');
  replace('origin+(k-b)*scale','origin+(k-displayBeat)*scale');
  replace('origin+(e.beat-b)*scale','origin+(e.beat-displayBeat)*scale');
  replace('if(micLastZone&&micPulse[micLastZone]>.02)','if(document.documentElement?.dataset?.bbMotion!=="reduce"&&micLastZone&&micPulse[micLastZone]>.02)');
  replace('micPulse[micLastZone]=1;tap(zone);','if(document.documentElement?.dataset?.bbMotion!=="reduce")micPulse[micLastZone]=1;tap(zone);');
  callback="value=>{if(value)for(const name of Object.keys(micPulse))micPulse[name]=0;draw()}";
 }else if(page==="beat-lab.html"){
  controlId="pg-reduce";
  replace('<label><input id="pg-reduce" type="checkbox"> Reduced motion</label>',control(controlId));
 }else throw Error("Unknown page");
 const at=s.lastIndexOf("</style>");if(at<0)throw Error("Missing stylesheet");s=s.slice(0,at)+css+s.slice(at);
 const end=s.lastIndexOf("</script>");if(end<0)throw Error("Missing script end");
 return s.slice(0,end)+`\n;(${installMotion.toString()})(window,document,${JSON.stringify(controlId)},${callback});\n`+s.slice(end);
}
function selfTest(){
 let n=0;const check=(ok,name)=>{if(!ok)throw Error(name);n++};
 function fixture(os=false,initial=null,blocked=false){
  const box={checked:false,disabled:false,addEventListener:(n,f)=>box.change=f},note={},media={matches:os,addEventListener:(n,f)=>media.change=f},data={},values=[],listeners={};let saved=initial;
  const doc={getElementById:id=>id==="motion"?box:note,documentElement:{dataset:data}};
  const win={localStorage:{getItem(){if(blocked)throw Error("blocked");return saved},setItem(k,v){if(blocked)throw Error("blocked");saved=v},removeItem(){if(blocked)throw Error("blocked");saved=null}},matchMedia:()=>media,addEventListener:(n,f)=>listeners[n]=f};
  installMotion(win,doc,"motion",v=>values.push(v));return {box,note,media,data,values,storage:()=>saved,setSaved:v=>saved=v,listeners};
 }
 const a=fixture();check(a.data.bbMotion==="full"&&!a.box.checked,"default full motion");a.box.checked=true;a.box.change();check(a.storage()==="reduce"&&a.values.at(-1)===true,"local preference saved");a.media.matches=true;a.media.change();check(a.box.disabled&&a.box.checked,"OS preference dominates");a.box.checked=false;a.box.change();check(a.box.checked&&a.storage()==="reduce","cannot override OS");a.media.matches=false;a.media.change();check(!a.box.disabled&&a.box.checked,"local preference survives OS change");a.box.checked=false;a.box.change();check(a.storage()===null&&a.data.bbMotion==="full","turn off");a.setSaved("reduce");a.listeners.storage({key:"beatbox-motion-v1"});check(a.box.checked,"cross-page storage update");a.setSaved(null);a.listeners.storage({key:null});check(!a.box.checked,"storage reset");const b=fixture(true);check(b.box.checked&&b.box.disabled&&b.storage()===null,"OS not written to local storage");const c=fixture(false,"reduce");check(c.box.checked,"saved preference loaded");const d=fixture(false,null,true);d.box.checked=true;d.box.change();check(d.data.bbMotion==="reduce","blocked storage still works in session");return n;
}
function verify(page,before,out){if(integrate(page,out)!==out)throw Error("Not idempotent");const ids=[...out.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);if(new Set(ids).size!==ids.length)throw Error("Duplicate IDs");const scripts=s=>[...s.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);if(scripts(before).length!==scripts(out).length)throw Error("Script count changed");scripts(out).forEach(s=>Function(s));return {page,checks:4}}
if(require.main===module){const pages=process.argv.slice(2).filter(x=>x!=="--write");console.log(selfTest()+" motion fixtures passed");for(const page of pages){if(!["index.html","drum-tutor.html","beat-lab.html"].includes(page))throw Error("Unknown page");const file=path.join(__dirname,"..",page),source=fs.readFileSync(file,"utf8"),out=integrate(page,source);console.log(verify(page,source,out));if(process.argv.includes("--write"))fs.writeFileSync(file,out)}}
module.exports={integrate,selfTest,verify};
