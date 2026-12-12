#!/usr/bin/env node
"use strict";
// Deterministic virtual acoustic drum kit. Original synthesized PCM, no network or recordings.
// node tools/drum-kit-emulator.cjs [output-directory]
// Requires Node 18+; writes WAV files usable as Chromium fake microphone inputs or speaker tests.
function drumCases(){
 const seq=(bpm,beats,kit)=>Array.from({length:beats},(_,i)=>({ms:2000+i*60000/bpm,drum:kit[i%kit.length],velocity:0.78}));
 const groove=(bpm)=>Array.from({length:16},(_,i)=>{const ms=2000+i*30000/bpm;return [{ms,drum:"hat",velocity:.45},...(i%4===0?[{ms,drum:"kick",velocity:.85}]:i%4===2?[{ms,drum:"snare",velocity:.8}]:[])]}).flat();
 return [
 {name:"silence",duration:7000,noise:0,events:[]},
 {name:"room-noise",duration:7000,noise:.025,events:[]},
 ...[60,90,120,160].map(bpm=>({name:"isolated-"+bpm,duration:2000+12*60000/bpm+500,noise:.006,bpm,events:seq(bpm,12,["kick","snare","high-tom","floor-tom"])})),
 {name:"rock-groove",duration:7000,noise:.009,events:groove(120)},
 {name:"fast-groove",duration:6500,noise:.009,events:groove(160)},
 {name:"cymbal-overlap",duration:6500,noise:.01,events:[{ms:2000,drum:"crash",velocity:.85},...seq(160,10,["snare","kick"]).map(e=>({...e,ms:e.ms+187.5}))]},
 {name:"soft-strikes",duration:7000,noise:.012,events:seq(120,8,["kick","snare"]).map(e=>({...e,velocity:.15}))},
 {name:"clipped",duration:4500,noise:.008,gain:4,events:seq(120,4,["kick","snare"])}
 ];
}
function renderKit(c,rate=48000){
 const n=Math.ceil(c.duration*rate/1000),samples=new Float32Array(n);
 let seed=20261212;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296*2-1};
 let low=0;
 for(let i=0;i<n;i++){low=.985*low+.015*random();samples[i]=c.noise*(.7*random()+2*low+.35*Math.sin(2*Math.PI*100*i/rate))}
 for(const e of c.events){
  const start=Math.round(e.ms*rate/1000),length=e.drum==="crash"?1.1:e.drum==="hat"?.14:e.drum==="kick"?.24:.3;
  let prev=0,phase=0;
  for(let j=0;j<length*rate&&start+j<n;j++){
   const t=j/rate,r=random(),hi=r-prev;prev=r;
   const hz=e.drum==="kick"?48+110*Math.exp(-t/.025):e.drum==="high-tom"?220:e.drum==="floor-tom"?95:175;
   phase+=2*Math.PI*hz/rate;
   let x;
   if(e.drum==="kick")x=.84*Math.sin(phase)*Math.exp(-t/.060)+.13*hi*Math.exp(-t/.006);
   else if(e.drum==="snare")x=.5*r*Math.exp(-t/.055)+.24*Math.sin(phase)*Math.exp(-t/.025);
   else if(e.drum==="hat"||e.drum==="crash")x=.42*hi*Math.exp(-t/(e.drum==="crash"?.26:.034));
   else x=.7*Math.sin(phase)*Math.exp(-t/.065)+.10*hi*Math.exp(-t/.012);
   samples[start+j]+=x*e.velocity*Math.min(1,t/.001);
  }
 }
 for(let i=0;i<n;i++)samples[i]=Math.max(-1,Math.min(1,samples[i]*(c.gain||1)));
 return samples;
}
function spectrum(samples,end,n=1024){
 const re=new Float64Array(n),im=new Float64Array(n);let sum=0,peak=0;
 for(let i=0;i<n;i++){const x=samples[end-n+i]||0;sum+=x*x;peak=Math.max(peak,Math.abs(x));re[i]=x*(.42-.5*Math.cos(2*Math.PI*i/n)+.08*Math.cos(4*Math.PI*i/n))}
 for(let i=1,j=0;i<n;i++){let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){const x=re[i];re[i]=re[j];re[j]=x}}
 for(let len=2;len<=n;len*=2){const angle=-2*Math.PI/len;for(let i=0;i<n;i+=len){for(let j=0;j<len/2;j++){const a=i+j,b=a+len/2,c=Math.cos(angle*j),s=Math.sin(angle*j),r=re[b]*c-im[b]*s,k=re[b]*s+im[b]*c;re[b]=re[a]-r;im[b]=im[a]-k;re[a]+=r;im[a]+=k}}}
 const bands=new Float32Array(32);
 for(let i=0;i<32;i++){const lo=Math.min(n/2-1,Math.floor(2*Math.pow(190,i/32))),hi=Math.min(n/2,Math.max(lo+1,Math.floor(2*Math.pow(190,(i+1)/32))));let s=0;for(let j=lo;j<hi;j++)s+=Math.hypot(re[j],im[j])/n;bands[i]=s/(hi-lo)}
 return {rms:Math.sqrt(sum/n),peak,bands};
}
function evaluateKit(c,samples,createDetector,hop=10,rate=48000){
 const detect=createDetector({method:"flux"}),hits=[];let maxQuiet=0,clippedFrames=0,bpm=0;
 const step=Math.round(rate*hop/1000);
 for(let end=1024;end<=samples.length;end+=step){const ms=end*1000/rate,f=spectrum(samples,end),out=detect(ms,f.rms,f.peak,f.bands,1);if(out.hit)hits.push(ms);if(ms<1900&&out.ready)maxQuiet=Math.max(maxQuiet,...out.bands);if(out.clipped)clippedFrames++;if(out.hit)bpm=out.bpm}
 const expected=[...new Set(c.events.map(e=>e.ms))].sort((a,b)=>a-b),remaining=hits.slice(),errors=[];
 for(const ms of expected){let best=-1;for(let i=0;i<remaining.length;i++)if(Math.abs(remaining[i]-ms)<=100&&(best<0||Math.abs(remaining[i]-ms)<Math.abs(remaining[best]-ms)))best=i;if(best>=0)errors.push(remaining.splice(best,1)[0]-ms)}
 return {case:c.name,hop,expected:expected.length,detected:hits.length,matched:errors.length,missed:expected.length-errors.length,falseHits:remaining.length,within12:errors.filter(x=>Math.abs(x)<=12).length,maxLatencyMs:errors.length?Math.round(Math.max(...errors.map(Math.abs))*10)/10:null,bpm,expectedBpm:c.bpm??null,clippedFrames,quietPeak:+maxQuiet.toFixed(3)};
}
function writeWav(file,samples,rate=48000){
 const fs=require("node:fs"),b=Buffer.alloc(44+samples.length*2);
 b.write("RIFF",0);b.writeUInt32LE(b.length-8,4);b.write("WAVEfmt ",8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write("data",36);b.writeUInt32LE(samples.length*2,40);
 for(let i=0;i<samples.length;i++)b.writeInt16LE(Math.round(samples[i]*32767),44+i*2);
 fs.writeFileSync(file,b);
}
if(require.main===module){
 const fs=require("node:fs"),path=require("node:path"),createDetector=require("../audio-detector.js"),dir=process.argv[2]||"drum-emulator-output";
 fs.mkdirSync(dir,{recursive:true});const results=[],manifest=[];
 for(const c of drumCases()){const pcm=renderKit(c);writeWav(path.join(dir,c.name+".wav"),pcm);manifest.push(c);for(const hop of [10,40])results.push(evaluateKit(c,pcm,createDetector,hop))}
 fs.writeFileSync(path.join(dir,"manifest.json"),JSON.stringify(manifest,null,2));fs.writeFileSync(path.join(dir,"results.json"),JSON.stringify(results,null,2));console.table(results);
}
module.exports={drumCases,renderKit,spectrum,evaluateKit,writeWav};
