"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const F=require("../modules/flow.js"),P=require("../modules/playground.js");
let count=0;
function check(ok,message){assert.ok(ok,message);count++}
const makeStore=()=>{const data={};return {data,getItem:k=>data[k]??null,setItem:(k,v)=>{data[k]=v},removeItem:k=>{delete data[k]}}};
const store=makeStore(),x=F.create(store);
check(x.snapshot().intensity==="off","opt-in default");
check(!x.hit({at:0,id:1}),"off does not award XP");
check(x.prefs("gentle",0,0),"enable");
for(let i=1;i<=100;i++){
 check(x.hit({at:i*500,id:i,bpm:120}),"accepted hit "+i);
 check(x.snapshot().tier===F.tier(i),"tier at "+i);
}
check(x.snapshot().xp===500&&x.snapshot().best===100&&x.snapshot().level.level===3,"XP/best/level");
check(!x.hit({at:50000,id:100}),"duplicate event");
check(!x.hit({at:49999,id:101}),"clock regression");
check(!x.hit({at:50001,id:101,eligible:false}),"ineligible event");
check(x.tick(52000).streak===0,"silence resets without another hit");
check(x.tick(52900).energy===0,"visual returns to exact zero");
check(x.snapshot().xp===500&&x.snapshot().best===100,"progress retained");
x.flush(52900,true);check(F.create(store).snapshot().xp===500,"reload");
check(x.hit({at:53000,id:101,bpm:60}),"rebuild");
check(x.pause(53100)&&x.resume(59000),"pause/resume");
check(x.tick(59001).streak===1,"paused gap does not count");
check(x.tick(62000).streak===0,"resumed inactivity eventually resets");
check(x.hit({at:63000,id:102,guided:true}),"guided hit");
check(x.tick(90000).streak===1,"guided rests do not time out");
x.breakAt(90001);check(x.snapshot().streak===0,"explicit miss");
check(x.hit({at:90002,id:103,guided:true}),"recover after miss");
x.reset(90003);check(x.snapshot().sessionXp===0&&x.snapshot().xp===515,"session reset preserves lifetime XP");
for(const bpm of [60,90,120,160]){const s=F.create(makeStore());s.prefs("gentle",0,0);for(let i=1;i<=24;i++)s.hit({at:i*60000/bpm,id:i,bpm});check(s.snapshot().streak===24,"steady tempo "+bpm)}
check(F.level(0).level===1&&F.level(100).level===2&&F.level(400).level===3,"level boundaries");
check(F.clean({xp:Infinity,best:-1,world:999,intensity:"x"}).xp===0,"invalid saves bounded");
const bad=makeStore();bad.setItem(F.KEY,"not JSON");check(F.create(bad).snapshot().xp===0,"corrupt save fallback");
const denied=F.create({getItem(){throw Error("denied")},setItem(){throw Error("denied")}});denied.prefs("gentle",0,0);denied.hit({at:100,id:1});check(denied.snapshot().xp===5&&!denied.flush(100,true),"blocked storage keeps in-memory progress");
const shared=makeStore(),one=F.create(shared);one.prefs("gentle",0,0);const two=F.create(shared);one.hit({at:100,id:1});two.hit({at:100,id:1});one.flush(100,true);two.flush(100,true);check(F.create(shared).snapshot().xp===10,"independent tab awards merge");
store.removeItem(F.KEY);x.discard();x.breakAt(91000);x.flush(91000,true);check(store.getItem(F.KEY)===null&&x.snapshot().xp===0,"privacy reset cannot recreate progress");
for(const game of P.GAMES)for(let l=1;l<=5;l++)for(const bpm of [60,90,120,160,200])for(const strict of [false,true])for(let variant=0;variant<3;variant++){
 const pat=P.challenge(game,l,42);
 const hits=pat.events.flatMap((e,i)=>variant===1&&i%3===0?[]:[{ms:e.beat*60000/bpm+(variant===2?(i%2?140:-140):0),lane:variant===2&&i%4===0?"high":e.lane}]);
 if(variant===2)hits.push({ms:123,lane:"low"});
 const win=Math.min(220,Math.max(100,60/bpm*330)),expected=P.judge(pat,hits,bpm,strict,win,true).trace,got=[],g=F.createGuided(pat,bpm,win,strict,P.judge);
 for(let t=-300;t<=pat.length*60000/bpm+500;t+=31)g.advance(t,hits.filter(h=>h.ms<=t),v=>got.push(v));
 check(JSON.stringify(got)===JSON.stringify(expected),"live matching agrees with final scoring: "+[game,l,bpm,strict,variant]);
 check(g.advance(1e6,hits,()=>{throw Error("replayed guided award")})===0,"no second settlement");
}
const fakeArt={complete:true,naturalWidth:800,naturalHeight:450};
function scene(world,energy,intensity="spectacular",reduced=true,now=2000){
 const calls=[],ctx=new Proxy({},{get:(o,k)=>o[k]??(k==="createRadialGradient"?()=>({addColorStop(){}}):(...args)=>{assert.ok(args.every(a=>typeof a!=="number"||Number.isFinite(a)),"finite coordinates");calls.push([k,...args])}),set:(o,k,v)=>{o[k]=v;calls.push([k,v]);return true}});
 F.drawScene(ctx,650,380,{world,energy,intensity,pulse:1},now,reduced,fakeArt);
 assert.ok(calls.length<1800,"bounded drawing workload");
 return JSON.stringify(calls);
}
for(let world=0;world<5;world++){
 const images=[];for(let tier=0;tier<=6;tier++)images.push(scene(world,tier));
 check(new Set(images).size===7,"seven distinct visual states in "+F.WORLDS[world]);
 check(images[0]===scene(world,0,"spectacular",true,9999),"reset matches base in "+F.WORLDS[world]);
 for(const intensity of ["gentle","dynamic","spectacular"])check(scene(world,6,intensity).length>images[0].length,"intensity "+intensity);
 check(scene(world,6,"spectacular",true,1)===scene(world,6,"spectacular",true,9000),"reduced motion static");
 check(scene(world,6,"off")==="[]","off draws nothing");
}
const raw=fs.readFileSync(path.join(__dirname,"../modules/flow.js"),"utf8"),factory=raw.slice(0,raw.indexOf("\nif(typeof module"));
for(const name of ["index.html","beat-lab.html"]){const html=fs.readFileSync(path.join(__dirname,"..",name),"utf8");check(html.includes(factory),"same shared engine in "+name);check(Buffer.byteLength(html)<2*1024*1024,"release size "+name)}

for(const bpm of [60,90,120,160]){
 const s=F.create(makeStore());s.prefs("gentle",0,0);
 const sub=60000/bpm/2, expected=Math.max(900,Math.min(2800,2.1*60000/bpm));
 for(let i=1;i<=12;i++)s.hit({at:i*sub,id:i,bpm});
 check(s.snapshot().streak===12,"subdivision streak "+bpm);
 check(s.tick(12*sub+expected-20).streak===12,"short gap retained "+bpm);
 check(s.tick(12*sub+expected+20).streak===0,"timeout boundary "+bpm);
 check(s.snapshot().xp===60,"no elapsed-time XP "+bpm);
}
const fallback=F.create(makeStore());fallback.prefs("gentle",0,0);fallback.hit({at:0,id:1});check(fallback.tick(1590).streak===1&&fallback.tick(1610).streak===0,"safe 1600 ms fallback");
console.log(count+" Flow deterministic checks passed");
