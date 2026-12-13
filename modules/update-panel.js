/* Local-only update panel. No repository requests from the browser. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.BeatBoxUpdate=api})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
function describe(s,initial){
 const n=Number.isSafeInteger(s?.installed)?s.installed:null,l=Number.isSafeInteger(s?.latest)?s.latest:null;
 const info=n===null?"Installed release unknown":"Installed release "+n;
 const changed=n!==null&&initial!==null&&initial!==undefined&&n!==initial;
 const time=Number.isFinite(s?.checked_at)&&s.checked_at>0?new Date(s.checked_at*1000).toLocaleString():"Not checked yet";
 let title="Ready to check for updates",detail="The automatic updater runs in the background.",busy=false,reload=changed;
 switch(s?.state){
 case "queued":case "checking":title="Checking for updates…";detail="Looking for a verified release.";busy=true;break;
 case "available":title="Update available";detail="Release "+l+" is being downloaded and verified.";busy=true;break;
 case "ready":title="Update installed";detail="Release "+n+" is on disk. Reload BeatBox to use it.";reload=true;break;
 case "current":if(n!==null&&l===n){title="Latest update is already installed";detail="Checked against the stable channel. "+(changed?"Reload to use the new version.":"You can keep playing.")}break;
 case "rollback":title="Previous version restored";detail="The rejected release will not be reinstalled automatically.";reload=true;break;
 case "error":title="Could not check or install update";detail="Your current version is safe. Check your internet connection and try again.";break;
 case "unavailable":title="Update service unavailable";detail="BeatBox still works offline. Ask an adult if this persists.";break;
 case "pinned":title="Selected version retained";detail="Automatic updates are paused. Choose Follow latest release to resume.";break;
 case "inactive":title="No stable update published yet";detail="Keep using the installed version.";break;
 }
 return {title,detail,info,time,busy,reload};
}
function mount(doc,request,clock=globalThis){
 const el=id=>doc.getElementById(id),button=el("update-check-button"),reload=el("update-reload-button"),panel=el("update-panel");
 if(!button||!reload||!panel)return;
 let initial=null,timer=null,attempt=0,disposed=false,generation=0,lastSuccessful=0,lastInstalled=null,loading=false;
 function paint(s){if(Number.isSafeInteger(s?.installed)){lastInstalled=s.installed;if(initial===null)initial=s.installed}if(Number.isFinite(s?.checked_at)&&s.checked_at>lastSuccessful&&["current","ready","rollback","inactive","pinned"].includes(s.state))lastSuccessful=s.checked_at;const v=describe({...s,installed:Number.isSafeInteger(s?.installed)?s.installed:lastInstalled,checked_at:lastSuccessful},initial);el("update-title").textContent=v.title;el("update-detail").textContent=v.detail;el("update-installed").textContent=v.info;el("update-checked").textContent=v.time;button.disabled=v.busy;button.textContent=v.busy?"Checking…":"Check for updates";reload.hidden=!v.reload;return v}
 async function refresh(poll=false,token=generation){
  if(disposed||token!==generation||loading)return;
  loading=true;
  try{const s=await request("/update-status.json",{cache:"no-store"});if(disposed||token!==generation)return;const v=paint(s);if(v.busy&&attempt++<90)timer=clock.setTimeout(()=>refresh(true,token),2000);else if(v.busy){paint({...s,state:"error"})}}
  catch{if(!disposed&&token===generation){if(poll&&attempt++<90)timer=clock.setTimeout(()=>refresh(true,token),2000);else paint({state:"unavailable"})}}
  finally{if(token===generation)loading=false}
 }
 button.onclick=async()=>{clock.clearTimeout(timer);attempt=0;const token=++generation;loading=false;paint({state:"checking",installed:lastInstalled});try{await request("/update-check",{method:"POST",headers:{"X-BeatBox-Update":"1"}});if(!disposed&&token===generation)timer=clock.setTimeout(()=>refresh(true,token),500)}catch{if(!disposed&&token===generation)paint({state:"unavailable"})}};
 reload.onclick=()=>{if(clock.confirm("Reload BeatBox now? This ends the current practice session."))clock.location.reload()};
 const details=panel.closest("details");if(details)details.addEventListener("toggle",()=>{if(details.open&&!button.disabled)refresh()});
 clock.addEventListener?.("pagehide",()=>{disposed=true;generation++;clock.clearTimeout(timer)},{once:true});
 refresh();
 return {refresh,paint};
}
return {describe,mount};
});
