#!/usr/bin/env node
"use strict";
async function run(U,V){
 const assert=(x,n)=>{if(!x)throw Error(n);count++};let count=0;
 function fixture(ids){let queue=[],listeners={},posts=[],reloads=0;const elements=Object.fromEntries(ids.map(id=>[id,{value:"",hidden:true,disabled:false,textContent:"",children:[],replaceChildren(){this.children=[]},append(x){this.children.push(x)},closest(){return null}}]));return {elements,queue,listeners,posts,get reloads(){return reloads},doc:{getElementById:id=>elements[id],createElement:()=>({})},clock:{setTimeout(f){queue.push(f);return queue.length},clearTimeout(){},addEventListener(n,f){listeners[n]=f},confirm:()=>true,crypto:{getRandomValues:x=>x.fill(7)},location:{reload(){reloads++}}}}}
 const flush=async()=>{for(let i=0;i<12;i++)await Promise.resolve()};
 const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}};
 const f=fixture(["version-select","version-apply","version-resume","version-status","version-reload","version-refresh"]),e=f.elements,nonce="07".repeat(12);
 const initial={installed:3,pinned:null,releases:[{sequence:3,version:"1.0.3"},{sequence:2,version:"1.0.2"}]};let raw=initial,late=null,fail=false;
 V.mount(f.doc,async(url,o)=>{if(url==="/update-version"){f.posts.push(o.headers["X-BeatBox-Version"]);return {state:"queued"}}if(late){const x=late;late=null;return x.promise}if(fail){fail=false;throw Error("temporary")}return raw},f.clock);await flush();
 assert(e["version-select"].value==="3","initial retained");
 const d=deferred();late=d;const refreshing=e["version-refresh"].onclick();e["version-select"].value="2";await e["version-apply"].onclick();
 assert(f.posts[0]==="select:2:"+nonce&&e["version-refresh"].disabled,"switch locks refresh");
 await e["version-refresh"].onclick();d.resolve(initial);await refreshing;assert(e["version-status"].textContent.includes("Verifying"),"stale refresh ignored");
 fail=true;await f.queue.shift()();assert(e["version-apply"].disabled&&f.queue.length===1,"transient failure retried");
 raw={...initial,installed:2,pinned:2,result:{nonce,state:"done"}};await f.queue.shift()();assert(e["version-status"].textContent.includes("Version changed")&&!e["version-reload"].hidden&&!e["version-refresh"].disabled,"confirmed result");
 const d1=deferred(),d2=deferred();late=d1;const r1=e["version-refresh"].onclick();late=d2;const r2=e["version-refresh"].onclick();d2.resolve(raw);await r2;d1.resolve(initial);await r1;assert(e["version-status"].textContent.includes("Release 2"),"out-of-order refresh ignored");
 const g=fixture(["update-panel","update-title","update-detail","update-installed","update-checked","update-check-button","update-reload-button"]),h=g.elements;let current={state:"current",installed:3,latest:3,checked_at:1000},offline=false;
 const mount=U.mount(g.doc,async(url)=>{if(url==="/update-check")return {state:"queued"};if(offline)throw Error("offline");return current},g.clock);await flush();
 const time=h["update-checked"].textContent;assert(time!=="Not checked yet","successful check timestamp");offline=true;await mount.refresh();assert(h["update-installed"].textContent==="Installed release 3"&&h["update-checked"].textContent===time,"offline retains known state");
 offline=false;await h["update-check-button"].onclick();offline=true;await g.queue.shift()();assert(h["update-check-button"].disabled&&g.queue.length===1,"update polling retries");
 offline=false;current={state:"ready",installed:4,latest:4,checked_at:2000};await g.queue.shift()();assert(h["update-title"].textContent==="Update installed"&&!h["update-reload-button"].hidden,"update confirmed");
 assert(h["update-checked"].textContent!==time,"successful time advances");
 return count;
}
if(require.main===module)run(require("../modules/update-panel.js"),require("../modules/version-picker.js")).then(n=>console.log(n+" update UI race checks passed"),e=>{console.error(e);process.exitCode=1});
module.exports=run;
