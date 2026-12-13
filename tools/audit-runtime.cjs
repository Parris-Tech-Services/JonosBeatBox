#!/usr/bin/env node
"use strict";
// Static release guard, not a substitute for a browser network trace.
const fs=require("node:fs"),path=require("node:path");
const assets=["index.html","drum-tutor.html","beat-lab.html","modules/music-core.js","modules/visual-worlds.js","modules/playground.js","modules/update-panel.js","modules/version-picker.js","audio-detector.js"];
const reviewedLocalAdapters=["BeatBoxUpdate.mount(document,async(path,options)=>{if(![\"/update-status.json\",\"/update-check\"].includes(path))throw Error(\"Unexpected update route\");const r=await fetch(path,{...options,credentials:\"same-origin\",redirect:\"error\",signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error(\"Update service unavailable\");return r.json()});","BeatBoxVersions.mount(document,async(p,o)=>{if(![\"/update-versions.json\",\"/update-version\"].includes(p))throw Error(\"Invalid route\");const r=await fetch(p,{...o,cache:\"no-store\",credentials:\"same-origin\",redirect:\"error\",signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error(\"Version service unavailable\");return r.json()});"];
function audit(name,source){
 // Exact reviewed same-origin adapters only; any altered or additional fetch remains flagged.
 if(name==="index.html")for(const adapter of reviewedLocalAdapters)if(source.split(adapter).length===2)source=source.replace(adapter,adapter.replace(/[^\n]/g," "));
 const rules=[
 ["remote resource",/<(?:script|link|img|iframe|audio|video|source|object|embed)\b[^>]*(?:src|href|data)\s*=\s*["'](?:https?:)?\/\//gi],
 ["CSS remote import or URL",/(?:@import\s*["'](?:https?:)?\/\/|url\(\s*["']?(?:https?:)?\/\/)/gi],
 ["network API",/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|RTCPeerConnection|WebTransport)\s*\(/g],
 ["recording API",/\bMediaRecorder\b/g],
 ["external form submission",/<form\b[^>]*action\s*=\s*["'](?:https?:)?\/\//gi],
 ["remote dynamic import",/\bimport\s*\(\s*["'](?:https?:)?\/\//g],
 ["embedded credentials",/\b(?:api[_-]?key|password|secret[_-]?key|access[_-]?token)\s*[:=]\s*["'][^"']{8,}["']/gi]
 ];const findings=[];
 for(const [label,re] of rules)for(const m of source.matchAll(re))findings.push({file:name,rule:label,line:source.slice(0,m.index).split("\n").length});
 return findings;
}
function run(root){let issues=[];for(const name of assets){const f=path.join(root,name);if(!fs.existsSync(f)){issues.push({file:name,rule:"required file missing"});continue}issues.push(...audit(name,fs.readFileSync(f,"utf8")))}return issues}
if(require.main===module){const root=process.argv[2]||path.resolve(__dirname,".."),issues=run(root);console.log(JSON.stringify({status:issues.length?"FAIL":"PASS",scope:"static application source only",assets,issues},null,2));process.exitCode=issues.length?1:0}
module.exports={audit,run,assets};
