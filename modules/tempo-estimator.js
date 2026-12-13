/* Offline pulse estimator. A hit stream cannot uniquely identify musical meter. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.BeatBoxTempo=api})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
const MIN=60,MAX=180;
const NONE=()=>({bpm:0,state:"insufficient",alternatives:[],support:0,errorMs:null,referenceUsed:false});
const median=a=>{const b=a.slice().sort((x,y)=>x-y),m=b.length>>1;return b.length%2?b[m]:(b[m-1]+b[m])/2};
const GRID=[.25,.5,.75,1,1.5,2,3,4],PENALTY=[.24,.095,.19,0,.16,.10,.20,.26];
function estimate(input,reference=0){
 if(!Array.isArray(input))return NONE();
 const gaps=input.slice(-16).filter(x=>Number.isFinite(x)&&x>=60&&x<=2000);
 if(gaps.length<3)return NONE();
 const candidates=[];
 for(let bpm=MIN;bpm<=MAX;bpm++){
  const period=60000/bpm,limit=Math.max(25,Math.min(65,period*.11));let fit=0,loss=0,direct=0,regular=0;const errors=[];
  for(const gap of gaps){let best=0,delta=Infinity;for(let j=0;j<GRID.length;j++){const d=Math.abs(gap-period*GRID[j]);if(d<delta){delta=d;best=j}}
   if(delta<=limit){fit++;errors.push(delta);loss+=.26*(delta/limit)+PENALTY[best];if(best===3)direct++;if(best===1||best===3||best===5)regular++}else loss+=1;
  }
  const support=fit/gaps.length,error=errors.length?median(errors):Infinity;
  if(support>=.75&&regular/gaps.length>=.5&&loss/gaps.length<=.36)candidates.push({bpm,support,error,loss:loss/gaps.length,direct});
 }
 if(!candidates.length)return {...NONE(),state:"irregular"};
 candidates.sort((a,b)=>a.loss-b.loss||b.direct-a.direct||a.error-b.error||a.bpm-b.bpm);
 let best=candidates[0],used=false;
 // A deliberate practice tempo is a prior only within the same octave family.
 if(Number.isFinite(reference)&&reference>=MIN&&reference<=MAX&&[.5,1,2].some(r=>Math.abs(reference-best.bpm*r)<=Math.max(4,reference*.06))){
  const near=candidates.filter(c=>Math.abs(c.bpm-reference)<=Math.max(3,reference*.045)&&c.loss<=best.loss+.16&&c.support>=best.support-.13);
  if(near.length){near.sort((a,b)=>a.loss-b.loss);best=near[0];used=true}
 }
 const alternatives=[];
 for(const ratio of [.5,2]){
  const target=best.bpm*ratio;if(target<MIN-1||target>MAX+1)continue;
  const near=candidates.filter(c=>Math.abs(c.bpm-target)<=Math.max(2,target*.035)&&c.support>=best.support-.13&&c.loss<=best.loss+.25);
  if(near.length){near.sort((a,b)=>a.loss-b.loss);alternatives.push(near[0].bpm)}
 }
 return {bpm:best.bpm,state:alternatives.length?"ambiguous":"estimated",alternatives:alternatives.sort((a,b)=>a-b),support:+best.support.toFixed(2),errorMs:Math.round(best.error),referenceUsed:used};
}
function create(){
 let last=null,gaps=[],result=NONE(),prior=0;
 return {
  hit(ms){if(!Number.isFinite(ms)||last!==null&&ms<=last)return this.read();if(last!==null){const gap=ms-last;if(gap<60)return this.read();if(gap>2000){gaps=[];result=NONE()}else{gaps.push(gap);gaps=gaps.slice(-16);result=estimate(gaps,prior)}}last=ms;return this.read()},
  read(now){if(Number.isFinite(now)&&last!==null&&now-last>2000)return NONE();return {...result,alternatives:result.alternatives.slice()}},
  reference(bpm){prior=Number.isFinite(bpm)?bpm:0;result=estimate(gaps,prior);return this.read()},
  reset(){last=null;gaps=[];result=NONE();return this.read()}
 };
}
return {estimate,create};
});