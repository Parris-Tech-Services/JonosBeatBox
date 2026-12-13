#!/usr/bin/env node
"use strict";
const fs=require("node:fs"),path=require("node:path");
function run(html,update,version){
 let n=0;const check=(name,fn)=>{if(!fn())throw Error(name);n++};
 const start=html.indexOf('<details class="ux-settings">'),end=html.indexOf('</details>',start);if(start<0||end<0)throw Error("Missing Settings");
 const body=html.slice(start,end);const groups=[...body.matchAll(/<section class="bb-setting-group" aria-label="([^"]+)">/g)];
 const expected={"Appearance":["brightness","modeSet","palette","colorA","colorB","pattern","pixels"],"Sound and rhythm":["gain","tempo","recal","open-desk","reset"],"Accessibility and display":["bb-motion","full","hide"],"Software updates and versions":["update-check-button","update-reload-button","version-select","version-apply","version-resume","version-refresh","version-reload"],"Explore other drum apps":["external-apps-root"],"Help and About":["open-about","open-data"]};
 check("six named groups in order",()=>JSON.stringify(groups.map(x=>x[1]))===JSON.stringify(Object.keys(expected)));
 for(let i=0;i<groups.length;i++){const block=body.slice(groups[i].index,groups[i+1]?.index??body.length);for(const id of expected[groups[i][1]])check(groups[i][1]+": "+id,()=>block.includes('id="'+id+'"'))}
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);check("unique IDs",()=>new Set(ids).size===ids.length);
 const defaults={gain:"1",brightness:"65",colorA:"#10c9ff",colorB:"#f065d5",tempo:"90",pixels:"8"};
 for(const [id,value] of Object.entries(defaults))check("default "+id,()=>new RegExp('<input[^>]*id="'+id+'"[^>]*value="'+value+'"').test(body));
 check("separate colour labels",()=>body.includes('<label>Colour A <input')&&body.includes('<label>Colour B <input'));
 check("one visible reset",()=>body.includes('id="ux-reset-proxy" type="button" hidden')&&body.includes('id="reset"'));
 check("update clients exact inline",()=>html.includes(update)&&html.includes(version));
 for(const [button,dialog] of [["open-about","about-dialog"],["open-data","local-data"],["open-desk","sound-desk"]])check("linked dialog "+button,()=>new RegExp('id="'+button+'"[^>]*aria-controls="'+dialog+'"').test(body)&&new RegExp('<dialog[^>]*id="'+dialog+'"').test(html));
 check("about opens real dialog",()=>html.includes('$("open-about")?.addEventListener("click",()=>aboutDialog?.showModal())'));
 check("privacy confirmation",()=>html.includes('if(!dataDialog.open||!confirmData.checked)return;')&&html.includes('"beatbox-motion-v1","beatbox-creature-quest-v1"];'));
 const fn=html.match(/function settings\(\)\{[^\n]*return o\}/)?.[0];if(!fn)throw Error("Settings function anchor missing");
 const controls=Object.fromEntries(["mode","gain","brightness","palette","colorA","colorB","tempo","pattern","pixels","gainValue","brightnessValue","tempoValue","pixelsValue","patternRow"].map(id=>[id,{value:defaults[id]||"",style:{}}]));let saved;
 const apply=Function("$","localStorage","ids",fn+";return settings;")(id=>controls[id],{setItem:(k,v)=>{saved=JSON.parse(v)}},["mode","gain","brightness","palette","colorA","colorB","tempo","pattern","pixels"]);
 controls.mode.value="custom";apply();check("custom controls visible",()=>controls.patternRow.hidden===false&&controls.patternRow.style.display==="flex");
 controls.mode.value="spectrum";apply();check("custom controls hidden when irrelevant",()=>controls.patternRow.hidden===true&&controls.patternRow.style.display==="none");
 controls.gain.value="2.5";apply();check("setting and output persisted",()=>saved.gain==="2.5"&&controls.gainValue.textContent==="2.5");
 check("brightness and tempo units",()=>controls.brightnessValue.textContent==="65%"&&controls.tempoValue.textContent==="90 BPM");
 const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)];for(const x of scripts)Function(x[1]);check("all inline scripts compile",()=>scripts.length>=4);
 return n;
}
if(require.main===module){const root=path.resolve(__dirname,"..");const n=run(...["index.html","modules/update-panel.js","modules/version-picker.js"].map(p=>fs.readFileSync(path.join(root,p),"utf8")));console.log(n+" settings contract checks passed")}
module.exports=run;
