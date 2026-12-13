/* Version selector: local verified releases only. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.BeatBoxVersions=api})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
function model(data){
 const valid=n=>Number.isSafeInteger(n)&&n>0;
 const installed=Number.isSafeInteger(data?.installed)&&data.installed>=0?data.installed:null;
 const list=Array.isArray(data?.releases)?data.releases.filter(x=>valid(x?.sequence)).slice(0,40):[];
 const unique=[...new Map(list.map(x=>[x.sequence,x])).values()].sort((a,b)=>b.sequence-a.sequence);
 return {installed,pinned:valid(data?.pinned)?data.pinned:null,options:unique.map(x=>({value:String(x.sequence),label:(typeof x.version==="string"&&/^\d+\.\d+\.\d+$/.test(x.version)?"v"+x.version+" · ":"")+"Release "+x.sequence+(installed===x.sequence?" (installed)":"")})),result:data?.result??null};
}
function mount(doc,request,clock=globalThis){
 const el=id=>doc.getElementById(id),select=el("version-select"),apply=el("version-apply"),resume=el("version-resume"),status=el("version-status"),reload=el("version-reload");
 if(!select||!apply||!resume||!status||!reload)return;
 let state=model({}),lastRaw={},busy=false,initial=null,timer=null,token=0,disposed=false;
 const show=s=>{status.textContent=s};
 function paint(raw){lastRaw=raw;state=model(raw);if(initial===null)initial=state.installed;const previous=select.value;select.replaceChildren();for(const o of state.options){const op=doc.createElement("option");op.value=o.value;op.textContent=o.label;select.append(op)}select.value=state.options.some(o=>o.value===previous)?previous:String(state.installed??"");if(!select.value&&state.options.length)select.value=state.options[0].value;apply.disabled=busy||!state.options.length;resume.disabled=busy||state.installed===null;reload.hidden=state.installed===null||state.installed===initial;show(state.installed===null?"Version service unavailable":state.pinned?"Release "+state.installed+" · automatic updates paused (selected version)":"Release "+state.installed+" · following stable updates");}
 async function refresh(){try{const r=await request("/update-versions.json",{});if(!disposed)paint(r)}catch{if(!disposed){show("Version service unavailable · current release is unchanged");apply.disabled=resume.disabled=true}}}
 async function change(action){if(busy)return;if(action.startsWith("select:")&&!state.options.some(o=>o.value===action.slice(7)))return;const text=action==="resume"?"Return to the newest retained verified release and resume automatic updates?":"Switch to this retained release and pause automatic updates? Your local settings stay on this device.";if(!clock.confirm(text))return;
 const nonce=Array.from(clock.crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,"0")).join("");busy=true;apply.disabled=resume.disabled=true;show("Verifying and switching release…");const id=++token;
 try{await request("/update-version",{method:"POST",headers:{"X-BeatBox-Version":action+":"+nonce}});let attempts=0;async function poll(){if(disposed||id!==token)return;try{const raw=await request("/update-versions.json",{});if(disposed||id!==token)return;const r=raw.result;if(r?.nonce===nonce){busy=false;paint(raw);if(r.state==="done"){show("Version changed · reload BeatBox to use it");reload.hidden=false}else show("Version switch failed integrity checks");return}if(++attempts<60){timer=clock.setTimeout(poll,1000);return}}catch{}busy=false;paint(lastRaw);show("Unable to confirm switch · check again before reloading")}timer=clock.setTimeout(poll,500)}catch{busy=false;apply.disabled=!state.options.length;resume.disabled=state.installed===null;show("Could not request switch. Wait briefly and retry.")}}
 apply.onclick=()=>change("select:"+select.value);resume.onclick=()=>change("resume");reload.onclick=()=>{if(clock.confirm("Reload BeatBox now? This ends your current session."))clock.location.reload()};el("version-refresh").onclick=refresh;clock.addEventListener?.("pagehide",()=>{disposed=true;token++;clock.clearTimeout(timer)},{once:true});refresh();
}
return {model,mount};
});
