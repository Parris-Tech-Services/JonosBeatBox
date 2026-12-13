"use strict";
// Actual shipped tutor lesson/clock/visual/click code; controlled clock and simulated canvas/audio.
const fs=require("node:fs"),path=require("node:path");
function run(tutor,check){
 const ok=(x,msg)=>{if(!x)throw Error(msg||"assertion failed")},eq=(a,b)=>ok(Object.is(a,b),"expected "+b+", got "+a);
 const script=tutor.match(/<script>([\s\S]*?)<\/script>/)[1];
 const part=(a,b)=>{const i=script.indexOf(a),j=script.indexOf(b,i+1);if(i<0||j<=i)throw Error("Changed anchor "+a);return script.slice(i,j)};
 const controls={pattern:{value:"0"},loop:{checked:false},sound:{checked:false},metronome:{checked:true},view:{value:"lanes"},position:{},hits:{},'goal-fill':{style:{}},'goal-note':{},grid:{querySelectorAll:()=>[]}};
 let calls=[],labels=[],segments=0;
 const ctx=new Proxy({fillText(s){labels.push(s)},moveTo(){segments++}}, {get:(o,k)=>o[k]||(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
 const api=new Function("document","canvas","ctx","cue","devicePixelRatio",part("const $=id","let lastPaintStep=")+
 "let b=0,bpm=80,playing=true,scheduled=0,hold=Infinity,audio={state:'running',currentTime:10},hits=0,lastPaintStep=null,lastPaintPlaying=null,micLastZone='',micPulse={};const nowBeat=()=>b,events=()=>patterns[Number($('pattern').value)][1];"+
 part("function schedule()","function progressSummary()")+part("function draw()","function tap(")+
 "return {patterns,lessonMeta,drums,between,nearest,beatCount,draw,schedule,set:(beat,tempo)=>{b=beat;bpm=tempo;scheduled=beat}};")({getElementById:id=>controls[id],documentElement:{dataset:{theme:"dark"}}},{clientWidth:800,clientHeight:360},ctx,(drum,time)=>calls.push({drum,time}),1);
 check("30 distinct named lessons",()=>{eq(api.patterns.length,30);eq(api.lessonMeta.length,30);eq(new Set(api.patterns.map(p=>p[0])).size,30)});
 for(let i=0;i<api.patterns.length;i++)check("actual exercise "+api.patterns[i][0],()=>{controls.pattern.value=String(i);const [name,events]=api.patterns[i],meta=api.lessonMeta[i];ok(events.length>0&&meta.tip.length>0);ok(meta.bpm>=40&&meta.bpm<=160);eq(api.beatCount(),meta.beats);ok(events.every(e=>Number.isFinite(e.beat)&&e.beat>=0&&e.beat<meta.beats&&api.drums.includes(e.drum)&&["","R","L"].includes(e.hand)));eq(new Set(events.map(e=>e.beat+":"+e.drum)).size,events.length);eq(api.between(events,0,meta.beats,false).length,events.length);eq(api.between(events,meta.beats,meta.beats*2,true).length,events.length);eq(api.between(events,meta.beats,meta.beats*2,false).length,0)});
 for(const [name,hands] of [["Singles","RLRLRLRL"],["Doubles","RRLLRRLL"],["Paradiddle","RLRRLRLL"]])check(name+" sticking",()=>eq(api.patterns.find(p=>p[0]===name)[1].map(e=>e.hand).join(""),hands));
 check("rock groove contains kick/snare/hat",()=>{const e=api.patterns.find(p=>p[0]==="Rock groove")[1];for(const d of ["kick","snare","hat"])ok(e.some(v=>v.drum===d))});
 controls.pattern.value="0";
 for(const bpm of [40,80,120,160])check("optional metronome and visual beat "+bpm,()=>{calls=[];labels=[];segments=0;controls.metronome.checked=true;api.set(.98,bpm);api.schedule();eq(calls.length,1);eq(calls[0].drum,"click");ok(Math.abs(calls[0].time-(10+.02*60/bpm))<1e-8);api.set(1,bpm);api.draw();ok(labels.includes("PLAY HERE")&&segments>0);eq(controls.position.textContent,"Bar 1 · beat 2");calls=[];controls.metronome.checked=false;api.set(.98,bpm);api.schedule();eq(calls.length,0)});
 check("guide cue independent of metronome",()=>{calls=[];controls.sound.checked=true;controls.metronome.checked=false;api.set(.98,80);api.schedule();eq(calls.length,1);eq(calls[0].drum,"kick")});
 check("staff and lane visual render",()=>{for(const view of ["staff","lanes"]){controls.view.value=view;labels=[];api.set(0,80);api.draw();ok(labels.includes("PLAY HERE"))}});
 check("tempo slider and visual metronome controls present",()=>{ok(/id="tempo"[^>]*min="40"[^>]*max="160"/.test(tutor));ok(tutor.includes('id="metronome"')&&tutor.includes('id="position"')&&tutor.includes('id="waitMode"'))});
}
if(require.main===module){let n=0;run(fs.readFileSync(path.resolve(__dirname,"../drum-tutor.html"),"utf8"),(name,fn)=>{fn();n++;console.log("PASS "+name)});console.log(n+" checks passed")}
module.exports=run;
