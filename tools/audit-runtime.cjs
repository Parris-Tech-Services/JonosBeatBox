#!/usr/bin/env node
"use strict";
// Conservative static release guard; real-browser network trace and licence review remain separate.
const fs=require("node:fs"),path=require("node:path");
const assets=["index.html","drum-tutor.html","beat-lab.html","modules/music-core.js","modules/visual-worlds.js","modules/playground.js","modules/update-panel.js","modules/version-picker.js","audio-detector.js","assets/beatbox-icon.svg"];
const reviewedLocalAdapters=["BeatBoxUpdate.mount(document,async(path,options)=>{if(![\"/update-status.json\",\"/update-check\"].includes(path))throw Error(\"Unexpected update route\");const r=await fetch(path,{...options,credentials:\"same-origin\",redirect:\"error\",signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error(\"Update service unavailable\");return r.json()});","BeatBoxVersions.mount(document,async(p,o)=>{if(![\"/update-versions.json\",\"/update-version\"].includes(p))throw Error(\"Invalid route\");const r=await fetch(p,{...o,cache:\"no-store\",credentials:\"same-origin\",redirect:\"error\",signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error(\"Version service unavailable\");return r.json()});"," async function call(action,body){\n  if(!tokenValid||location.origin!==\"http://127.0.0.1:8765\")throw Error(\"Local launcher not installed\");\n  const route=\"/external-app/\"+action;if(![\"/external-app/status\",\"/external-app/open\",\"/external-app/close\"].includes(route))throw Error(\"Unexpected external app route\");\n  const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),7000);\n  try{const r=await fetch(route,{method:\"POST\",headers:{\"Content-Type\":\"application/json\",\"X-BeatBox-External\":externalToken},body:JSON.stringify(body),cache:\"no-store\",credentials:\"same-origin\",redirect:\"error\",signal:ac.signal});if(!r.ok)throw Error(\"Launcher unavailable\");return await r.json()}finally{clearTimeout(timer)}\n }"];
function audit(name,source){
 if(name==="index.html")for(const adapter of reviewedLocalAdapters)if(source.split(adapter).length===2)source=source.replace(adapter,adapter.replace(/[^\n]/g," "));
 const rules=[
 ["remote resource attribute",/<[a-z][^<>]*?\s(?:src|href|data|poster|action|formaction|background|cite|xlink:href|ping)\s*=\s*(?:["'`]\s*)?(?:https?:)?\/\//gi],
 ["remote source set",/\bsrcset\s*=\s*(?:"[^"]*(?:https?:)?\/\/|'[^']*(?:https?:)?\/\/|[^\s>]*(?:https?:)?\/\/)/gi],
 ["remote CSS import or URL",/(?:@import\s*["']?\s*(?:https?:)?\/\/|url\(\s*["']?\s*(?:https?:)?\/\/)/gi],
 ["network API",/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|RTCPeerConnection|webkitRTCPeerConnection|WebTransport|importScripts)\s*(?:\(|\?\.\s*\()/g],
 ["computed network API",/\[\s*["'](?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|RTCPeerConnection|WebTransport|importScripts)["']\s*\]/g],
 ["network API alias",/(?:=\s*|:\s*)\s*(?:(?:window|globalThis|self|navigator)\s*\.\s*)?(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|RTCPeerConnection|WebTransport|importScripts)\b(?!\s*\()/g],
 ["recording API",/\b(?:MediaRecorder|webkitMediaRecorder)\b/g],
 ["remote import",/\b(?:import\s*\(\s*["'`]\s*|(?:import|export)\s+[^;\n]*?\bfrom\s*["']\s*|import\s*["']\s*)(?:https?:)?\/\//g],
 ["worker or service worker",/\b(?:new\s+(?:Shared)?Worker\s*\(|serviceWorker\s*\.\s*register\s*\()/g],
 ["base URL override",/<base\b[^>]*\bhref\s*=/gi],
 ["meta refresh",/<meta\b[^>]*\bhttp-equiv\s*=\s*["']?refresh\b/gi],
 ["dynamic remote URL assignment",/\.\s*(?:src|href|action|location)\s*=\s*["'`]\s*(?:https?:)?\/\//g],
 ["embedded credentials",/\b(?:api[_-]?key|password|secret[_-]?key|access[_-]?token)\s*["']?\s*[:=]\s*["'][^"']{8,}["']/gi],
 ["private key or token signature",/-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----|\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AKIA[A-Z0-9]{16})\b/g]
 ];
 const findings=[];
 for(const [label,re] of rules)for(const m of source.matchAll(re))findings.push({file:name,rule:label,line:source.slice(0,m.index).split("\n").length});
 return findings;
}
function selfTest(){
 const positives=[
 '<script src=https://example.invalid/a.js></script>','<img src=" //example.invalid/a.png">','<img srcset="local.png 1x, https://example.invalid/a.png 2x">','<video poster="//example.invalid/x">','<form action=https://example.invalid>','<a ping="//example.invalid">x</a>','<svg><use xlink:href="//example.invalid/x"/></svg>','@import "//example.invalid/a.css";','url( https://example.invalid/x )','fetch("/arbitrary")','new WebSocket("wss://example.invalid")','window["fetch"]("/arbitrary")','const send = window.fetch;','new MediaRecorder(stream)','import x from "https://example.invalid/a.js"','import(`//example.invalid/a.js`)','new Worker("worker.js")','navigator.serviceWorker.register("worker.js")','<base href="/">','<meta http-equiv=refresh content="0">','img.src="https://example.invalid/a"','const x={"api_key":"fixture-not-a-secret"}','-----BEGIN PRIVATE KEY-----',reviewedLocalAdapters[0]+reviewedLocalAdapters[0],reviewedLocalAdapters[0].replace("redirect:\"error\"","redirect:\"follow\""),reviewedLocalAdapters[1]+'\nfetch("/extra")',reviewedLocalAdapters[2].replace('redirect:"error"','redirect:"follow"'),reviewedLocalAdapters[2].replace('"/external-app/close"','"/arbitrary"'),reviewedLocalAdapters[2]+reviewedLocalAdapters[2]
 ];
 const negatives=['<a href="index.html">Home</a>','<svg xmlns="http://www.w3.org/2000/svg"></svg>','navigator.mediaDevices.getUserMedia({audio:true})','localStorage.setItem("beatbox", "{}")','const a=new AudioContext();','url(data:image/png;base64,AA)','<img src="assets/icon.png">',...reviewedLocalAdapters];
 let n=0;
 for(const s of positives){if(!audit("index.html",s).length)throw Error("positive fixture "+n+" missed");n++}
 for(const s of negatives){if(audit("index.html",s).length)throw Error("negative fixture "+n+" flagged");n++}
 if(!audit("beat-lab.html",reviewedLocalAdapters[0]).length)throw Error("wrong-page adapter accepted");n++;
 if(audit("index.html","\n\nfetch('/x')")[0]?.line!==3)throw Error("incorrect line number");n++;
 return n;
}
function run(root){let issues=[];for(const name of assets){const f=path.join(root,name);try{if(!fs.lstatSync(f).isFile())throw Error("not a regular file");issues.push(...audit(name,fs.readFileSync(f,"utf8")))}catch{issues.push({file:name,rule:"required regular file missing or unreadable"})}}return issues}
if(require.main===module){if(process.argv[2]==="--self-test"){const n=selfTest();console.log(n+"/"+n+" static audit fixtures passed")}else{const root=process.argv[2]||path.resolve(__dirname,".."),issues=run(root);console.log(JSON.stringify({status:issues.length?"FAIL":"PASS",scope:"static application source only; not a full secret, asset provenance or browser network audit",assets,issues},null,2));process.exitCode=issues.length?1:0}}
module.exports={audit,run,assets,selfTest};
