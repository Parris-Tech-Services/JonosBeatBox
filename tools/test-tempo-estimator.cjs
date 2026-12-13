"use strict";
const T=require("../modules/tempo-estimator.js");
function run(T,check){
 const ok=(v,m)=>{if(!v)throw Error(m||"assertion failed")};
 const near=(a,b,t=3)=>ok(Math.abs(a-b)<=t,"Expected "+b+", got "+a);
 for(const bpm of [60,75,90,105,120,140,160,180]){
  const p=60000/bpm;
  check("steady "+bpm,()=>near(T.estimate(Array(8).fill(p)).bpm,bpm,1));
  check("jitter "+bpm,()=>near(T.estimate([-.018,.026,-.031,.015,0,-.022,.03,.012].map(x=>p*(1+x))).bpm,bpm,3));
  check("missed beat "+bpm,()=>near(T.estimate([p,p,2*p,p,p,p,2*p,p]).bpm,bpm,2));
  check("mixed subdivisions with practice reference "+bpm,()=>near(T.estimate([p,p/2,p/2,p,1.5*p,p/2,p,p/2],bpm).bpm,bpm,3));
 }
 check("120/60 ambiguity disclosed",()=>{const r=T.estimate(Array(8).fill(500));ok(r.bpm===120&&r.alternatives.includes(60)&&r.state==="ambiguous")});
 check("subdivided 120 with reference",()=>{const r=T.estimate(Array(8).fill(250),120);near(r.bpm,120,1);ok(r.referenceUsed)});
 check("reference does not override conflicting rhythm",()=>{const r=T.estimate(Array(8).fill(600),153);near(r.bpm,100,1);ok(!r.referenceUsed)});
 check("single extra hit tolerated",()=>near(T.estimate([500,500,500,117,383,500,500,500,500]).bpm,120,3));
 check("irregular input refuses confident result",()=>{const r=T.estimate([73,114,181,294,472,761,1229,1973]);ok(r.bpm===0&&r.state==="irregular",JSON.stringify(r))});
 check("invalid data",()=>ok(!T.estimate([NaN,Infinity,-1,2,500]).bpm));
 check("bounded streaming state and silence",()=>{const s=T.create();for(let i=0;i<100;i++)s.hit(i*500);near(s.read(49500).bpm,120,1);ok(s.read(51600).bpm===0);s.hit(52000);ok(s.read().bpm===0)});
 check("bounce and nonmonotonic timestamp ignored",()=>{const s=T.create();for(let i=0;i<8;i++){s.hit(i*500);s.hit(i*500+10);s.hit(i*500-1)}near(s.read().bpm,120,1);s.reset();ok(!s.read().bpm)});
 check("reference can change an ambiguous interpretation",()=>{const s=T.create();for(let i=0;i<8;i++)s.hit(i*500);near(s.reference(60).bpm,60,1);ok(s.read().referenceUsed);near(s.reference(0).bpm,120,1)});
 check("caller cannot mutate alternatives",()=>{const s=T.create();for(let i=0;i<8;i++)s.hit(i*500);s.read().alternatives.length=0;ok(s.read().alternatives.length>0)});
}
if(require.main===module){let n=0;run(T,(name,fn)=>{fn();n++;console.log("PASS "+name)});console.log(n+" checks passed")}
module.exports=run;
