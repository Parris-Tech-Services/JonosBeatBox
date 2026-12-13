"use strict";
const assert=require("node:assert/strict"),W=require("../modules/flow-world-layers.js");
let n=0;function check(v,m){assert.ok(v,m);n++}
function render(world,energy,intensity="spectacular",reduced=false,now=1000,pulse=.5,tier=energy){
 const calls=[],stack=[];const state={globalAlpha:1,globalCompositeOperation:"source-over"};
 const ctx=new Proxy(state,{get:(o,k)=>{if(k in o)return o[k];if(k==="save")return ()=>{stack.push({...o});calls.push(["save"])};if(k==="restore")return ()=>{Object.assign(o,stack.pop());calls.push(["restore"])};if(k==="createRadialGradient")return (...a)=>{check(a.every(Number.isFinite),"gradient finite");calls.push([k,...a]);return {addColorStop:(...v)=>calls.push(["stop",...v])}};return (...a)=>{check(a.every(v=>typeof v!=="number"||Number.isFinite(v)),"finite "+String(k));calls.push([k,...a])}},set:(o,k,v)=>{if(k==="globalAlpha")check(v>=0&&v<=.300001,"opacity cap");o[k]=v;calls.push(["set",k,typeof v==="object"?"gradient":v]);return true}});
 const count=W.draw(ctx,650,380,{world,energy,intensity,pulse,tier},now,reduced);
 check(stack.length===0&&ctx.globalAlpha===1,"context restored");check(count<=240,"bounded primitives");
 return {count,trace:JSON.stringify(calls)};
}
for(let world=1;world<=4;world++){
 check(W.LAYERS[world].length===6,"six named layers");
 const states=Array.from({length:7},(_,tier)=>render(world,tier,"spectacular",true));
 check(new Set(states.map(s=>s.trace)).size===7,"all seven distinct states");
 check(states[0].count===0&&states[0].trace==="[]","exact zero overlay");
 check(states.every((s,i)=>!i||s.count>states[i-1].count),"cumulative layers");
 check(render(world,0).trace===states[0].trace,"no reset residue");
 check(render(world,6,"off").trace==="[]","off");
 check(render(world,6,"spectacular",true,1,0).trace===render(world,6,"spectacular",true,99999,1).trace,"static reduced");
 check(render(world,4.2,"dynamic",true,1,1,4).trace===render(world,4,"dynamic",true,999,0,4).trace,"reduced uses exact tier");
 check(render(world,6,"gentle").trace!==render(world,6,"spectacular").trace,"intensity");
 check(render(world,5.5).trace!==render(world,5).trace,"fractional fade");
 check(render(world,6,"dynamic",false,2000).trace!==render(world,6,"dynamic",false,3000).trace,"slow motion");
 check(render(world,Infinity).trace==="[]","invalid energy");
}
check(render(0,6).trace==="[]","forest remains owned by other renderer");
check(render(99,6).trace==="[]","invalid world");
check(W.draw({},0,380,{world:1,energy:6,intensity:"dynamic"})===0,"zero viewport");
console.log(n+" world-layer assertions passed (including finite drawing parameters)");
