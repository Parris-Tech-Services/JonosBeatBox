// Run: node tools/test-studio-modules.cjs
const assert=require("node:assert/strict");
const music=require("../modules/music-core.js"),worlds=require("../modules/visual-worlds.js");
let checks=0;
function check(name,fn){fn();checks++;console.log("PASS "+name)}
function run(music,worlds,check,assert){
 const lessons=music.makeLessons();
 check("30 unique original lessons",()=>{assert.equal(lessons.length,30);assert.equal(new Set(lessons.map(x=>x.id)).size,30);lessons.forEach(x=>music.validatePattern(x))});
 check("import/export round trip",()=>assert.deepEqual(music.importBeat(music.exportBeat(lessons[8])),music.validatePattern(lessons[8])));
 check("reject unsafe format and oversized input",()=>{assert.throws(()=>music.importBeat('{"schema":2}'));assert.throws(()=>music.importBeat("x".repeat(65537)))});
 check("reject duplicate and invalid notes",()=>{assert.throws(()=>music.validatePattern({...lessons[0],events:[lessons[0].events[0],lessons[0].events[0]]}));assert.throws(()=>music.validatePattern({...lessons[0],bpm:0}))});
 check("triplet metronome and accent",()=>{const m=music.metronome({beats:3,subdivision:3,accent:[0,2]});assert.equal(m.events.length,9);assert.equal(m.events.filter(e=>e.accent).length,2)});
 check("tap tempo and invalid timestamps",()=>{assert.equal(music.tapTempo([0,500,1000,1500]),120);assert.equal(music.tapTempo([0,500,400]),null);assert.equal(music.tapTempo([0,500,3500]),null)});
 check("audio clock alignment",()=>{const c=music.createClock(10,120,-4);assert.equal(c.timeAt(0),12);assert.equal(c.beatAt(12.5),1)});
 check("loop boundaries",()=>{assert.equal(music.scheduledEvents(lessons[0],0,4,false).length,4);assert.equal(music.scheduledEvents(lessons[0],4,8,false).length,0);assert.equal(music.scheduledEvents(lessons[0],4,8,true).length,4)});
 check("timing misses and extras",()=>{const r=music.scoreTiming([0,500,1000],[20,490,1500]);assert.equal(r.matched,2);assert.equal(r.missed,1);assert.equal(r.extras,1);assert.equal(r.meanAbsoluteMs,15)});
 check("simultaneous targets count once",()=>assert.equal(music.scoreTiming([0,0,500],[0,500]).accuracy,100));
 check("call and response guide separation",()=>{const c=music.callResponse(lessons[0]);assert.equal(c.beats,8);assert.equal(c.respond[0].beat,4);assert.equal(c.guideDuringResponse,false)});
 check("history bounded and strips extra keys",()=>{let h=[];for(let i=0;i<210;i++)h=music.sessionHistory(h,{lesson:"First beat",duration:60,hits:4,accuracy:100,date:"2026-12-12",private:"discard"});assert.equal(h.length,200);assert.equal(h[0].private,undefined);assert.equal(music.progress(h).minutes,200)});
 check("all six original PCM sounds finite and bounded",()=>{for(const d of music.DRUMS){const a=music.synth(d,48000);assert.ok(a.length>0&&a.every(x=>Number.isFinite(x)&&Math.abs(x)<=.901));assert.ok(a.some(x=>Math.abs(x)>.01));assert.equal(a[0],0)}});
 check("deterministic PCM",()=>assert.deepEqual(music.synth("snare",8000),music.synth("snare",8000)));
 const ctx=new Proxy({}, {get:(o,k)=>o[k]||((...args)=>{for(const a of args)if(typeof a==="number")assert.ok(Number.isFinite(a))}),set:(o,k,v)=>(o[k]=v,true)});
 for(const lite of [true,false])for(const reducedMotion of [true,false])for(const m of worlds.MODES){
  check(m.id+" lite="+lite+" reduced="+reducedMotion,()=>{const w=worlds.create({lite,reducedMotion});w.select(m.id);for(let i=0;i<300;i++){w.update({dt:40,bands:Array(32).fill(i%4?.2:0),hit:i%4===0});w.render(ctx,1600,900)}const s=w.stats();assert.ok(s.sparks<=(lite?64:120)&&s.rings<=8);if(reducedMotion){assert.equal(s.sparks,0);assert.equal(s.rings,0);assert.equal(s.phase,0)}for(let i=0;i<100;i++)w.update({dt:40});assert.ok(w.stats().pulse<.00001);assert.equal(w.stats().sparks,0);w.reset();assert.equal(w.stats().pulse,0)});
 }
}
run(music,worlds,check,assert);
console.log(checks+" checks passed");
