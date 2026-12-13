#!/usr/bin/env node
"use strict";
const fs=require("node:fs"),path=require("node:path");
async function run(html){
 let count=0;const check=(v,m)=>{if(!v)throw Error(m);count++};
 const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);if(i<0||j<0)throw Error("Missing actual source anchor "+a);return html.slice(i,j)};
 const code=cut("function release()","function demo()")+cut("const autoStartMic=",'if(__params.get("frame")');
 function env(kind="success",externalHold=false){
  let requestCount=0,closes=0,trackStops=0,resumeResolve,permissionResolve,timers=[],els=new Map();
  const el=id=>{if(!els.has(id))els.set(id,{textContent:"",disabled:false});return els.get(id)};
  class AC{constructor(){this.state="running";this.sampleRate=48000}resume(){if(kind==="resume")return new Promise(r=>resumeResolve=r);return Promise.resolve()}close(){this.state="closed";closes++;return Promise.resolve()}createAnalyser(){return {fftSize:2048,frequencyBinCount:1024}}}
  const track={stop(){trackStops++}},stream={getTracks:()=>[track],getAudioTracks:()=>[track]};
  const nav={mediaDevices:{async getUserMedia(){requestCount++;if(kind==="pending")return new Promise(r=>permissionResolve=r);if(kind==="busy")throw Object.assign(Error("busy"),{name:"NotReadableError"});if(kind==="deny")throw Object.assign(Error("denied"),{name:"NotAllowedError"});return stream}}};
  const setup=`let externalHold=${JSON.stringify(externalHold)},micTimer=null,pendingAudio=null,bootTimer=null,bootGeneration=0,request=0,stream=null,analyser=null,micChain=null,frequency=null,wave=null,linearBands=null,bandRanges=[],micDetector=null,lastAudioHop=-1,micReady=false,micWasReady=false,clipUntil=0,audio=null,source="idle",selectedInput="",clipState=false,micError="",bands=[],peaks=[],level=0,pulse=0;const __params={get:()=>null};const flowBreak=()=>{},status=()=>{},listInputs=()=>{},buildMicChain=()=>({}),applyDesk=()=>{},makeBandRanges=()=>[],createBeatDetector=()=>{},sample=()=>{},clamp=()=>0;`;
  const api=Function("$","window","navigator","document","setTimeout","clearTimeout","setInterval","clearInterval","performance",setup+code+"\nreturn {stop,startMic,state:()=>source,request:()=>request};")(el,{AudioContext:AC},nav,{hidden:false},(fn,ms)=>(timers.push({fn,ms}),timers.length),()=>{},()=>1,()=>{},{now:()=>0});
  return {api,el,timers,get requests(){return requestCount},get closes(){return closes},get trackStops(){return trackStops},resolveResume:()=>resumeResolve(),resolvePermission:()=>permissionResolve(stream)};
 }
 const flush=async()=>{for(let i=0;i<10;i++)await Promise.resolve()};
 const a=env();check(a.timers[0].ms===80,"80ms autostart preserved");a.api.stop();await a.timers[0].fn();check(a.requests===0,"Stop before autostart cancels callback");
 const b=env("pending"),pending=b.timers[0].fn();await flush();check(b.requests===1&&b.timers.length===1,"one permission request only");b.api.stop();b.resolvePermission();await pending;check(b.trackStops===1&&b.api.state()==="idle"&&b.timers.length===1,"late permission disposed after stop");
 const c=env("resume"),waiting=c.timers[0].fn();await flush();c.api.stop();c.resolveResume();await waiting;check(c.requests===0&&c.closes===1,"Stop during suspended context prevents late permission");
 const d=env("busy");await d.timers[0].fn();check(d.requests===1&&d.timers[1].ms===2500,"busy input retries after bounded delay");await d.timers[1].fn();await d.timers[2].fn();check(d.requests===3&&d.timers.length===3,"three attempt cap");const e=env("busy");await e.timers[0].fn();e.api.stop();await e.timers[1].fn();check(e.requests===1,"Stop cancels scheduled busy retry");
 const f=env("deny");await f.timers[0].fn();check(f.requests===1&&f.timers.length===1,"permission refusal never retried");
 const g=env();await g.timers[0].fn();check(g.api.state()==="mic"&&g.requests===1&&g.timers.length===1,"successful automatic start no retries");g.api.stop();check(g.trackStops===1&&g.api.state()==="idle","successful capture releases on explicit Stop");
 const held=env("success",true);check(held.timers.length===0,"external session blocks automatic capture");check(await held.api.startMic(false)==="cancelled"&&held.requests===0,"external session blocks manual capture");
 return count;
}
if(require.main===module)run(fs.readFileSync(path.join(__dirname,"../index.html"),"utf8")).then(n=>console.log(n+" microphone startup checks passed"),e=>{console.error(e);process.exitCode=1});
module.exports=run;
