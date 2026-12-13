#!/usr/bin/env node
"use strict";
// Prepare audio clock transport; coordinate the current Studio file owner before applying.
const fs=require("node:fs"),path=require("node:path");
const marker="// BeatBox audio-clock transport v1";
const oldClock="const nowBeat=()=>playing?Math.min(hold,base+(performance.now()-startAt)*bpm/60000):base;";
const newClock="// BeatBox audio-clock transport v1\nlet runAudioClock=false;\nconst clockMs=()=>runAudioClock?audio.currentTime*1000:performance.now();\nconst nowBeat=()=>playing?Math.min(hold,base+(clockMs()-startAt)*bpm/60000):base;";
const scheduleCode="function schedule(){\n if(!playing||audio?.state!=='running')return;\n const guide=$('sound').checked,metro=$('metronome').checked,loop=$('loop').checked;\n const n=nowBeat(),end=Math.min(hold+1e-8,n+.12*bpm/60,loop?Infinity:beatCount()),from=Math.max(scheduled,n-.04*bpm/60);\n if(end<=from)return;\n const at=b=>audio.currentTime+Math.max(0,(b-n)*60/bpm);\n if(guide||metro)for(let b=Math.max(-4,Math.ceil(from));b<Math.min(0,end);b++)cue('click',at(b));\n if(guide)for(const e of between(events(),from,end,loop))cue(e.drum,at(e.beat));\n if(metro)for(let b=Math.max(0,Math.ceil(from));b<end;b++)cue('click',at(b));\n scheduled=end;\n}";
function integrate(s){
 if(s.includes(marker))return s;
 const replace=(a,b)=>{if(s.split(a).length!==2)throw Error("Expected exactly one anchor: "+a.slice(0,100));s=s.replace(a,b)};
 replace(oldClock,newClock);
 const old=s.match(/function schedule\(\)\{[\s\S]*?(?=\nfunction progressSummary\(\))/)?.[0];if(!old||!old.includes("scheduled=end"))throw Error("Schedule anchor changed");
 replace(old,scheduleCode);
 replace("startAt=performance.now();sessionStartedAt=startAt;","runAudioClock=audio?.state==='running'&&($('sound').checked||$('metronome').checked);startAt=clockMs();sessionStartedAt=performance.now();");
 replace("matched.add(hold);hits++;base=hold;startAt=performance.now();","matched.add(hold);hits++;base=hold;startAt=clockMs();");
 replace("$('sound').onchange=pause;","$('sound').onchange=pause;$('metronome').onchange=pause;");
 return s;
}
function selfTest(s){
 const t=integrate(s);if(integrate(t)!==t)throw Error("Not idempotent");
 const script=[...t.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)];for(const x of script)Function(x[1]);
 const a=t.indexOf(marker),b=t.indexOf("\nfunction nextHold",a);if(a<0||b<0)throw Error("Missing clock");
 const clock=t.slice(a,b), sched=t.slice(t.indexOf("function schedule()"),t.indexOf("function progressSummary()"));
 const setup=`let wall=0,base=-4,startAt=0,bpm=120,playing=true,hold=Infinity,scheduled=-4,audio={state:'running',currentTime:10};const performance={now:()=>wall};const controls={sound:{checked:false},metronome:{checked:true},loop:{checked:false}};const $=id=>controls[id],beatCount=()=>4,events=()=>[],between=()=>[],calls=[];const cue=(drum,time)=>calls.push({drum,time});`;
 const api=Function(setup+clock+"\n"+sched+`\nreturn {set:(v)=>{if('wall'in v)wall=v.wall;if('audio'in v)audio.currentTime=v.audio;if('useAudio'in v)runAudioClock=v.useAudio;if('base'in v)base=v.base;if('startAt'in v)startAt=v.startAt;if('hold'in v)hold=v.hold;if('scheduled'in v)scheduled=v.scheduled;if('state'in v)audio.state=v.state;},nowBeat,schedule,calls};`)();
 let n=0;const check=(ok,label)=>{if(!ok)throw Error(label);n++};
 api.set({useAudio:true,startAt:10000,wall:99999});check(api.nowBeat()===-4,"audio clock anchors independent of wall");
 api.schedule();check(api.calls.length===1&&api.calls[0].drum==="click"&&api.calls[0].time===10,"metronome-only count-in");
 api.schedule();check(api.calls.length===1,"no duplicate schedule");
 api.set({audio:10.45});api.schedule();check(Math.abs(api.calls[1].time-10.5)<1e-9,"next click scheduled on audio timeline");
 api.set({audio:11.45});api.schedule();check(api.calls.length===3&&Math.abs(api.calls[2].time-11.5)<1e-9,"skip stale clicks after delay");
 api.set({hold:0,audio:12.2});check(api.nowBeat()===0,"wait mode clamps position");
 api.schedule();const count=api.calls.length;api.schedule();check(api.calls.length===count,"hold does not duplicate cue");
 api.set({hold:Infinity,base:3.95,startAt:12200,scheduled:3.95});api.schedule();check(api.calls.length===count,"no metronome beyond nonloop end");
 api.set({useAudio:false,base:0,startAt:1000,wall:1500});check(api.nowBeat()===1,"silent wall clock fallback");
 api.set({state:"suspended"});api.schedule();check(api.calls.length===count,"suspended audio no scheduling");
 check(t.includes("sessionStartedAt=performance.now()"),"session duration uses real elapsed time");check(t.includes("$('metronome').onchange=pause"),"changing metronome stops transport");
 return {tests:n,inlineScripts:script.length};
}
if(require.main===module){const file=path.resolve(__dirname,"../drum-tutor.html"),source=fs.readFileSync(file,"utf8");console.log(selfTest(source));if(process.argv.includes("--write"))fs.writeFileSync(file,integrate(source))}
module.exports={integrate,selfTest};
