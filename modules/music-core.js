/* BeatBox Music Core — dependency-free, original exercises and PCM.
 * Integrate through the existing app transport; no microphone, DOM or network access. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.BeatBoxMusic=api})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
const DRUMS=Object.freeze(["kick","snare","hat","high tom","floor tom","crash"]);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const event=(beat,drum,velocity=.75,hand="")=>({beat,drum,velocity,hand});
function lesson(id,name,level,bpm,beats,events,tip){return {id,name,level,bpm,beats,events:events.slice().sort((a,b)=>a.beat-b.beat),tip}}
function makeLessons(){
 const out=[],add=(...args)=>out.push(lesson(...args));
 const hands=(s,sub)=>[...s].map((h,i)=>event(i/sub,"snare",i%4===0?.86:.57,h));
 const hats=(n,sub)=>Array.from({length:n},(_,i)=>event(i/sub,"hat",i%2?.42:.65));
 const groove=(k,s,h=8)=>[...hats(h,h/4),...k.map(b=>event(b,"kick",.9)),...s.map(b=>event(b,"snare",.85))];
 add("01","Heartbeat",1,60,4,[0,1,2,3].map(b=>event(b,"kick")),"Find a steady pulse.");
 add("02","Snare steps",1,60,4,hands("RLRL",1),"Alternate hands gently.");
 add("03","First beat",1,65,4,groove([0,2],[1,3],4),"Kick, snare, kick, snare.");
 add("04","Hi-hat clock",1,70,4,hats(8,2),"Keep your eighth notes even.");
 add("05","Rest and return",1,65,4,[event(0,"snare"),event(2,"snare"),event(3,"snare")],"Count through the rest.");
 add("06","Rock groove",1,75,4,groove([0,2],[1,3]),"Play the backbeat.");
 add("07","Double kick",2,75,4,groove([0,2,2.5],[1,3]),"Add the extra kick without rushing.");
 add("08","Singles",2,75,4,hands("RLRLRLRL",2),"Relax your grip.");
 add("09","Doubles",2,70,4,hands("RRLLRRLL",2),"Give both strokes equal space.");
 add("10","Paradiddle",2,70,4,hands("RLRRLRLL",2),"Say the sticking out loud.");
 add("11","Tom travel",2,75,4,[event(0,"snare"),event(.5,"snare"),event(1,"high tom"),event(1.5,"high tom"),event(2,"floor tom"),event(2.5,"floor tom"),event(3,"kick"),event(3,"crash")],"Move smoothly around the kit.");
 add("12","Offbeat hats",2,80,4,[...hats(4,1).map(e=>({...e,beat:e.beat+.5})),event(0,"kick"),event(1,"snare"),event(2,"kick"),event(3,"snare")],"Feel the and of each beat.");
 add("13","Pop pocket",2,85,4,groove([0,1.5,2],[1,3]),"Keep the snare steady.");
 add("14","Half time",2,85,4,groove([0,1.5,3],[2]),"Feel a spacious backbeat.");
 add("15","Sixteenth singles",3,60,4,hands("RLRLRLRLRLRLRLRL",4),"Start slowly and keep it even.");
 add("16","Sixteenth doubles",3,60,4,hands("RRLLRRLLRRLLRRLL",4),"Two strokes per hand.");
 add("17","Paradiddle accents",3,65,4,hands("RLRRLRLLRLRRLRLL",4),"Accent the start of each group.");
 add("18","Triplet hands",3,60,4,hands("RLRLRLRLRLRL",3),"Count one-trip-let.");
 add("19","Triple feel",3,75,3,[event(0,"kick"),event(1,"snare"),event(2,"snare"),...hats(6,2)],"Count in three.");
 add("20","Six-eight",3,72,6,[event(0,"kick"),event(3,"snare"),...hats(6,1)],"Group six pulses into two threes.");
 add("21","Funk kick",3,85,4,groove([0,.75,1.5,2.5],[1,3]),"Let the kick dance around the backbeat.");
 add("22","Funk snare",3,85,4,[...groove([0,2.5],[1,3]),event(1.75,"snare",.35)],"The extra snare is a quiet ghost note.");
 add("23","Jazz-inspired ride",3,90,4,[...Array.from({length:4},(_,i)=>event(i,"hat",.6)),event(1+2/3,"hat",.4),event(3+2/3,"hat",.4),event(0,"kick",.4),event(2,"kick",.4)],"Keep the triplet skip relaxed; hi-hat represents ride.");
 add("24","Four on floor",3,100,4,groove([0,1,2,3],[1,3]),"Even kick pulses.");
 add("25","Open space",3,90,4,[event(0,"kick"),event(.5,"hat"),event(2.5,"snare"),event(3.5,"hat")],"Listen to the silence between notes.");
 add("26","Two-bar rock",4,90,8,[...groove([0,2],[1,3]),...groove([0,1.5,2.5],[1,3]).map(e=>({...e,beat:e.beat+4}))],"Keep your pulse across the bar line.");
 add("27","Groove and fill",4,85,8,[...groove([0,2],[1,3]),...hands("RLRLRLRL",2).map((e,i)=>({...e,beat:e.beat+4,drum:i<3?"snare":i<6?"high tom":"floor tom"}))],"Return to the groove on beat one.");
 add("28","Five-count pulse",4,70,5,[0,1,2,3,4].map((b)=>event(b,b===0||b===3?"kick":"snare")),"Count three plus two.");
 add("29","Quiet-loud",4,85,4,hands("RLRLRLRL",2).map((e,i)=>({...e,velocity:i%2?.35:.88})),"Alternate accents and quiet notes.");
 add("30","Final groove",4,95,8,[...groove([0,1.5,2.75],[1,3],16),...groove([0,2,2.5],[1,3],8).map(e=>({...e,beat:e.beat+4})),event(7.5,"crash")],"Enjoy the groove; speed is optional.");
 return out;
}
function validatePattern(p){
 if(!p||typeof p!=="object"||!Number.isFinite(p.bpm)||p.bpm<30||p.bpm>240||!Number.isInteger(p.beats)||p.beats<1||p.beats>32||!Array.isArray(p.events)||p.events.length>512)throw Error("Invalid pattern");
 const seen=new Set(),events=p.events.map(e=>{if(!e||!DRUMS.includes(e.drum)||!Number.isFinite(e.beat)||e.beat<0||e.beat>=p.beats||!Number.isFinite(e.velocity)||e.velocity<0||e.velocity>1||!["","R","L"].includes(e.hand||""))throw Error("Invalid strike");const key=e.beat+":"+e.drum;if(seen.has(key))throw Error("Duplicate strike");seen.add(key);return event(e.beat,e.drum,e.velocity,e.hand||"")});
 return {id:String(p.id||"custom").slice(0,64),name:String(p.name||"Untitled beat").slice(0,80),bpm:p.bpm,beats:p.beats,events:events.sort((a,b)=>a.beat-b.beat)};
}
function exportBeat(p){return JSON.stringify({schema:1,pattern:validatePattern(p)},null,2)}
function importBeat(s){if(typeof s!=="string"||s.length>65536)throw Error("Beat file too large");const v=JSON.parse(s);if(!v||v.schema!==1)throw Error("Unknown beat format");return validatePattern(v.pattern)}
function metronome({beats=4,subdivision=1,bpm=80,accent=[0],silentBars=0}={}){
 if(!Number.isInteger(beats)||beats<1||beats>12||![1,2,3,4].includes(subdivision)||!Number.isFinite(bpm)||bpm<30||bpm>240||!Number.isInteger(silentBars)||silentBars<0||silentBars>8||!Array.isArray(accent)||accent.some(x=>!Number.isInteger(x)||x<0||x>=beats))throw Error("Invalid metronome");
 return {beats,subdivision,bpm,accent:accent.slice(),silentBars,events:Array.from({length:beats*subdivision},(_,i)=>({beat:i/subdivision,accent:i%subdivision===0&&accent.includes(i/subdivision)}))};
}
function tapTempo(times){if(!Array.isArray(times)||times.length<3||times.some((v,i)=>!Number.isFinite(v)||(i&&v<=times[i-1])))return null;const gaps=[];for(let i=Math.max(1,times.length-8);i<times.length;i++){const d=times[i]-times[i-1];if(d>2000)gaps.length=0;else if(d>=250)gaps.push(d)}if(gaps.length<2)return null;gaps.sort((a,b)=>a-b);const med=(gaps[Math.floor((gaps.length-1)/2)]+gaps[Math.floor(gaps.length/2)])/2;return Math.round(60000/med)}
function scheduledEvents(pattern,from,to,loop=true){if(!Number.isFinite(from)||!Number.isFinite(to)||to<=from||to-from>256)return [];const out=[];for(let bar=Math.max(0,Math.floor(from/pattern.beats));bar<=Math.floor(to/pattern.beats);bar++){if(bar&&!loop)break;for(const e of pattern.events){const beat=bar*pattern.beats+e.beat;if(beat>=from&&beat<to)out.push({...e,beat})}}return out.sort((a,b)=>a.beat-b.beat)}
// A single AudioContext clock drives schedule and scoring. No rAF scheduling.
function createClock(audioTime,bpm,startBeat=-4){if(!Number.isFinite(audioTime)||!Number.isFinite(bpm)||bpm<30||bpm>240||!Number.isFinite(startBeat))throw Error("Invalid clock");const seconds=60/bpm;return {beatAt:t=>startBeat+(t-audioTime)/seconds,timeAt:b=>audioTime+(b-startBeat)*seconds}}
function scoreTiming(expected,actual,toleranceMs=120){if(!Array.isArray(expected)||!Array.isArray(actual)||expected.length>4096||actual.length>4096||!Number.isFinite(toleranceMs)||toleranceMs<0||toleranceMs>500||[...expected,...actual].some(t=>!Number.isFinite(t)))throw Error("Invalid timing input");const a=actual.slice().sort((x,y)=>x-y),errors=[];const targets=[...new Set(expected)].sort((x,y)=>x-y);let i=0,extras=0;for(const t of targets){while(i<a.length&&a[i]<t-toleranceMs){extras++;i++}if(i<a.length&&a[i]<=t+toleranceMs){errors.push(a[i++]-t)}}extras+=a.length-i;return {expected:targets.length,matched:errors.length,missed:targets.length-errors.length,extras,errors,accuracy:targets.length?Math.round(100*errors.length/targets.length):0,meanAbsoluteMs:errors.length?Math.round(errors.reduce((n,v)=>n+Math.abs(v),0)/errors.length):null}}
function callResponse(p){const v=validatePattern(p);return {beats:v.beats*2,listen:v.events,respond:v.events.map(e=>({...e,beat:e.beat+v.beats})),guideDuringResponse:false}}
function sessionHistory(old,entry){const clean=e=>e&&Number.isFinite(e.duration)&&e.duration>=0&&e.duration<=86400&&Number.isInteger(e.hits)&&e.hits>=0&&e.hits<=1000000&&typeof e.lesson==="string"&&e.lesson.length<=80&&Number.isFinite(e.accuracy)&&e.accuracy>=0&&e.accuracy<=100&&typeof e.date==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(e.date);if(!clean(entry))throw Error("Invalid session");return [...(Array.isArray(old)?old.slice(-199).filter(clean):[]),entry].map(e=>({lesson:e.lesson,duration:e.duration,hits:e.hits,accuracy:e.accuracy,date:e.date}))}
function progress(history){const h=Array.isArray(history)?history.slice(-200):[];return {sessions:h.length,minutes:Math.round(h.reduce((n,e)=>n+e.duration,0)/60),hits:h.reduce((n,e)=>n+e.hits,0),bestAccuracy:Math.max(0,...h.map(e=>e.accuracy))}}
function synth(drum,rate=44100,velocity=.75,seed=12345){if(!DRUMS.includes(drum)||!Number.isInteger(rate)||rate<8000||rate>96000||!Number.isFinite(velocity)||velocity<0||velocity>1)throw Error("Invalid sound");const dur=drum==="crash"?.65:drum==="hat"?.12:.28,a=new Float32Array(Math.ceil(rate*dur));let phase=0,prev=0;for(let i=0;i<a.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const n=seed/2147483648-1,t=i/rate,high=n-prev;prev=n;const hz=drum==="kick"?48+110*Math.exp(-t/.025):drum==="high tom"?220:drum==="floor tom"?95:180;phase+=2*Math.PI*hz/rate;const env=Math.min(1,t/.0015,(dur-t)/.01);let x;if(drum==="hat"||drum==="crash")x=high*.4*Math.exp(-t/(drum==="crash"?.17:.028));else if(drum==="snare")x=(n*.55+Math.sin(phase)*.25)*Math.exp(-t/.045);else x=Math.sin(phase)*.85*Math.exp(-t/.065)+high*.08*Math.exp(-t/.007);a[i]=clamp(x*velocity*env,-.9,.9)||0}a[0]=0;return a}
return Object.freeze({DRUMS,makeLessons,validatePattern,exportBeat,importBeat,metronome,tapTempo,scheduledEvents,createClock,scoreTiming,callResponse,sessionHistory,progress,synth});
});
