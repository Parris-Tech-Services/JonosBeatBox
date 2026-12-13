"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const U=require("../modules/version-picker.js"),I=require("./integrate-version-picker.cjs"),update=require("./integrate-update-panel.cjs");
const root=path.join(__dirname,".."),read=p=>fs.readFileSync(path.join(root,p),"utf8");
async function run(U,I,base,client,check){
 const eq=(a,b)=>{if(!Object.is(a,b))throw Error("Expected "+b+", got "+a)},ok=x=>{if(!x)throw Error("Assertion failed")};
 const m=U.model({installed:3,pinned:2,releases:[{sequence:3,version:"1.0.2"},{sequence:2,version:"1.0.2"},{sequence:-1},{sequence:2,version:"1.0.2"}]});
 check("catalog sorts and deduplicates",()=>{eq(m.options.length,2);eq(m.options[0].value,"3");eq(m.options[1].value,"2")});
 check("semantic and sequence labels distinguish releases",()=>{ok(m.options[0].label.includes("v1.0.2 · Release 3"));ok(m.options[0].label.includes("(installed)"))});
 check("pinned and unknown state",()=>{eq(m.pinned,2);eq(U.model({}).installed,null);eq(U.model({releases:[{sequence:0}]}).options.length,0)});
 check("untrusted version string not displayed",()=>eq(U.model({releases:[{sequence:1,version:"<script>"}]}).options[0].label,"Release 1"));
 const out=I(base,client);check("panel integrated inside Settings",()=>{ok(out.indexOf('id="version-select"')>out.indexOf('id="update-panel"'));ok(out.indexOf('id="version-select"')<out.indexOf('</details><p class="help ux-foot"'))});
 check("preserve existing scripts",()=>{const a=[...base.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]),b=[...out.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]);eq(JSON.stringify(a),JSON.stringify(b.slice(0,a.length)));b.forEach(s=>new Function(s))});
 check("refuse duplicate integration",()=>{let threw=false;try{I(out,client)}catch{threw=true}ok(threw)});
 const els={};for(const id of ["version-select","version-apply","version-resume","version-status","version-reload","version-refresh"]){els[id]={value:"",children:[],textContent:"",disabled:false,hidden:true,replaceChildren(){this.children=[]},append(o){this.children.push(o)}}}
 const doc={getElementById:id=>els[id],createElement:()=>({value:"",textContent:""})};
 let raw={installed:3,pinned:null,releases:[{sequence:3,version:"1.0.2"},{sequence:2,version:"1.0.2"}]},posts=[],callbacks=[],confirm=true,reloads=0,fail=false,nonce="07".repeat(12);
 const clock={confirm:()=>confirm,crypto:{getRandomValues:a=>a.fill(7)},setTimeout:fn=>(callbacks.push(fn),callbacks.length),clearTimeout(){},location:{reload(){reloads++}},addEventListener(){}};
 const request=async(url,options)=>{if(fail)throw Error("offline");if(url==="/update-version"){posts.push(options.headers["X-BeatBox-Version"]);return {state:"queued"}}if(url==="/update-versions.json")return raw;throw Error("Unexpected route")};
 const flush=async()=>{for(let i=0;i<8;i++)await Promise.resolve()};
 U.mount(doc,request,clock);await flush();
 check("initial active release and latest policy",()=>{eq(els["version-select"].value,"3");ok(els["version-status"].textContent.includes("following stable"));eq(els["version-reload"].hidden,true)});
 els["version-select"].value="2";confirm=false;await els["version-apply"].onclick();check("cancelled selection makes no request",()=>eq(posts.length,0));confirm=true;await els["version-apply"].onclick();
 check("confirmed selection posts only action and nonce",()=>{eq(posts[0],"select:2:"+nonce);eq(els["version-apply"].disabled,true)});
 raw={...raw,installed:2,pinned:2,result:{nonce,state:"done"}};await callbacks.shift()();await flush();
 check("selected release confirmation and reload",()=>{ok(els["version-status"].textContent.includes("Version changed"));eq(els["version-reload"].hidden,false);eq(els["version-select"].value,"2")});
 els["version-reload"].onclick();check("reload requires confirmation",()=>eq(reloads,1));
 await els["version-resume"].onclick();check("resume uses fixed action",()=>eq(posts[1],"resume:"+nonce));raw={...raw,installed:3,pinned:null,result:{nonce,state:"done"}};await callbacks.shift()();await flush();
 fail=true;await els["version-refresh"].onclick();check("offline service does not claim success",()=>{ok(els["version-status"].textContent.includes("unavailable"));eq(els["version-apply"].disabled,true)});
}
let count=0;
const actual=read("index.html"),client=read("modules/version-picker.js");
assert.ok(actual.includes(client),"Main inline version client is stale or missing");assert.ok(actual.includes('id="version-select"'));
const fixture="<!doctype html><html><head><style>body{margin:0}</style><style>button{font:inherit}</style></head><body><button id=\"app-version\"></button><canvas id=\"screen\"></canvas><button id=\"mic\"></button><details class=\"ux-settings\"><summary>Settings</summary></details><p class=\"help ux-foot\"></p><script>const sample = 1;</script></body></html>";
run(U,I,update(fixture,read("modules/update-panel.js")),client,(name,fn)=>{fn();count++;console.log("PASS "+name)}).then(()=>console.log(count+" checks passed"),e=>{console.error(e);process.exitCode=1});
