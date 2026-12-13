"use strict";
// Dependency-free, deterministic unit regression across actual shipped data and audio helpers.
// Run node tools/test-core-unit.cjs from any working directory. No DOM, device or network required.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
function run(M,T,D,P,html,check){
 const ok=(v,m)=>{if(!v)throw Error(m||"assertion failed")};
 const eq=(a,b)=>ok(Object.is(a,b),"expected "+b+", got "+a);
 const near=(a,b,t=1e-7)=>ok(Math.abs(a-b)<=t,"expected "+b+", got "+a);
 const rejects=fn=>{let caught=false;try{fn()}catch{caught=true}ok(caught,"expected rejection")};
 for(const lesson of M.makeLessons())check("lesson round trip "+lesson.id,()=>{
  const v=M.validatePattern(lesson),w=M.importBeat(M.exportBeat(lesson));eq(JSON.stringify(v),JSON.stringify(w));ok(w.events.every(e=>e.beat>=0&&e.beat<w.beats));
 });
 const original=M.makeLessons()[0];
 for(const [name,changes] of [["low tempo",{bpm:29}],["high tempo",{bpm:241}],["nonfinite tempo",{bpm:NaN}],["invalid beats",{beats:0}],["wrong events",{events:"bad"}],["duplicate hit",{events:[original.events[0],original.events[0]]}],["invalid velocity",{events:[{...original.events[0],velocity:2}]}],["invalid drum",{events:[{...original.events[0],drum:"unknown"}]}]])check("reject pattern "+name,()=>rejects(()=>M.validatePattern({...original,...changes})));
 for(const drum of M.DRUMS)for(const rate of [8000,44100,48000,96000])check("PCM "+drum+" "+rate,()=>{
  const a=M.synth(drum,rate),b=M.synth(drum,rate);eq(a[0],0);eq(a.length,b.length);ok(a.every((x,i)=>Number.isFinite(x)&&Math.abs(x)<=.901&&x===b[i]));ok(a.some(x=>Math.abs(x)>.01));ok(M.synth(drum,rate,0).every(x=>x===0));
 });
 for(const bpm of [60,90,120,160,180]){
  check("clock inverse "+bpm,()=>{const c=M.createClock(20,bpm,-4);for(const beat of [-4,0,.5,1,3.75,8,128])near(c.beatAt(c.timeAt(beat)),beat)});
  check("tempo measured "+bpm,()=>{const p=60000/bpm;near(T.estimate([p,p,p*2,p,p,p,p,p]).bpm,bpm,2)});
 }
 check("metronome subdivisions and accents",()=>{const m=M.metronome({beats:3,subdivision:4,accent:[0,2],bpm:90});eq(m.events.length,12);eq(m.events.filter(e=>e.accent).length,2);near(m.events[11].beat,2.75)});
 check("timing matching counts duplicate targets once",()=>{const r=M.scoreTiming([0,0,500,1000],[10,490,1400]);eq(r.expected,3);eq(r.matched,2);eq(r.missed,1);eq(r.extras,1);eq(r.meanAbsoluteMs,10)});
 check("stream tempo idle and reset",()=>{const t=T.create();for(let i=0;i<8;i++)t.hit(i*500);eq(t.read().bpm,120);eq(t.read(5600).bpm,0);t.reset();eq(t.read().bpm,0)});
 check("tempo rejects contradictory prior",()=>{const r=T.estimate(Array(8).fill(600),150);eq(r.bpm,100);eq(r.referenceUsed,false)});
 for(const method of ["flux","rms"]){
  check(method+" silence and clipping",()=>{const d=D({method}),b=new Float32Array(32);for(let i=0;i<60000;i+=10){const r=d(i,0,0,b);ok(!r.hit);ok(r.bands.every(v=>v===0))}const r=d(60000,.5,1,b);ok(r.ready&&r.clipped)});
  check(method+" clean synthetic 120 BPM",()=>{const d=D({method}),b=new Float32Array(32);let hits=0,estimate=0;for(let i=0;i<6000;i+=10){const dt=(i-2000)%500,x=i<2000?0:.15*Math.exp(-dt/25);b.fill(x);const r=d(i,x,x*2,b);if(r.hit)hits++;estimate=r.bpm}eq(hits,8);near(estimate,120,2)});
 }
 check("invalid detector mode rejected",()=>rejects(()=>D({method:"unknown"})));
 check("saved progress sanitises corrupt values",()=>{const p=P.cleanProgress({best:{0:3,1:9,2:"2",20:3},hits:Infinity,rounds:-3,jam:1e9,private:"discard"});eq(JSON.stringify(p.best),'{"0":3}');eq(p.hits,0);eq(p.rounds,0);eq(p.jam,100000);ok(!("private" in p))});
 check("progress does not mutate input",()=>{const p=P.cleanProgress(null),q=P.record(p,{matched:4,combo:4,stars:3},0);eq(p.hits,0);eq(q.hits,4);eq(q.best[0],3)});
 // Execute the actual Beat Creator persisted pattern/settings validator and restore function.
 // Extract named functions from the first inline script using unique adjacent anchors.
 const script=html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
 if(!script)throw Error("Missing Beat Creator script");
 const start=script.indexOf("function valid(p)"),middle=script.indexOf("function state()",start),rstart=script.indexOf("function restore(v)"),end=script.indexOf("function remember()",rstart);
 if(start<0||middle<=start||rstart<0||end<=rstart)throw Error("Creator validation anchors changed; review the test");
 let writes=0;const controls={tempo:{value:80},swing:{value:0}};
 const fixture=new Function("$","updateControls","draw","save","let pattern=Array.from({length:4},()=>Array(16).fill(0));"+script.slice(start,middle)+script.slice(rstart,end)+"return {valid,restore,pattern:()=>pattern};")(id=>controls[id],()=>{},()=>{},()=>writes++);
 const make=()=>({version:1,pattern:Array.from({length:4},()=>Array(16).fill(0)),tempo:120,swing:20});
 check("restore accepted settings and independent pattern copy",()=>{const x=make();x.pattern[1][4]=2;fixture.restore(x);eq(controls.tempo.value,120);eq(controls.swing.value,20);eq(fixture.pattern()[1][4],2);x.pattern[1][4]=0;eq(fixture.pattern()[1][4],2);eq(writes,1)});
 for(const [label,change] of [["schema",v=>v.version=2],["row count",v=>v.pattern.pop()],["column count",v=>v.pattern[0].pop()],["note value",v=>v.pattern[0][0]=3],["fractional note",v=>v.pattern[0][0]=.5],["tempo",v=>v.tempo=181],["nonfinite tempo",v=>v.tempo=Infinity],["swing",v=>v.swing=-1],["string swing",v=>v.swing="20"]])check("restore rejects "+label+" without mutation",()=>{const v=make(),before=JSON.stringify(fixture.pattern()),n=writes;change(v);rejects(()=>fixture.restore(v));eq(JSON.stringify(fixture.pattern()),before);eq(writes,n);eq(controls.tempo.value,120)});
}
if(require.main===module){
 const root=path.resolve(__dirname,"..");const load=p=>require(path.join(root,p));
 let passed=0,failed=0;run(load("modules/music-core.js"),load("modules/tempo-estimator.js"),load("audio-detector.js"),load("modules/playground.js"),fs.readFileSync(path.join(root,"beat-lab.html"),"utf8"),(name,fn)=>{try{fn();passed++;console.log("PASS "+name)}catch(e){failed++;console.error("FAIL "+name+": "+e.message)}});
 console.log(passed+" passed, "+failed+" failed");process.exitCode=failed?1:0;
}
module.exports=run;
