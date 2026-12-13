"use strict";
// Independent synthetic PCM timing regression. No actual browser capture.
// node tools/test-onset-calibration.cjs [--strict]
function extract(html){
 const start=html.indexOf("function createBeatDetector("),end=html.indexOf("\n  return process;\n}",start);
 if(start<0||end<0)throw Error("Inline detector missing or changed");
 return new Function(html.slice(start,end+"\n  return process;\n}".length)+"\nreturn createBeatDetector")();
}
function compare(kit,detectors){
 const rows=[];
 const configs=[["module-flux-10",detectors.module,"flux",10,1024],["playground-flux-25",detectors.lab,"flux",25,1024],["free-play-rms-32",detectors.index,"rms",32,2048],["free-play-rms-40",detectors.index,"rms",40,2048]];
 const rate=48000;
 for(const c of kit.drumCases()){
  const samples=kit.renderKit(c,rate),expected=[...new Set(c.events.map(e=>e.ms))].sort((a,b)=>a-b);
  for(const [name,factory,method,hop,window] of configs){
   const detect=factory({method}),hits=[];let clipped=0,quiet=0;
   const step=Math.round(rate*hop/1000);
   for(let end=window;end<=samples.length;end+=step){
    const ms=end*1000/rate,f=kit.spectrum(samples,end,window),r=detect(ms,f.rms,f.peak,f.bands,1);
    if(r.hit)hits.push(ms);if(r.clipped)clipped++;if(r.ready&&ms<1900)quiet=Math.max(quiet,...r.bands);
   }
   const unused=hits.slice(),errors=[];
   for(const target of expected){let best=-1;for(let n=0;n<unused.length;n++){if(Math.abs(unused[n]-target)<=100&&(best<0||Math.abs(unused[n]-target)<Math.abs(unused[best]-target)))best=n}if(best>=0)errors.push(unused.splice(best,1)[0]-target)}
   const abs=errors.map(Math.abs).sort((a,b)=>a-b),round=x=>Math.round(x*10)/10;
   rows.push({profile:name,case:c.name,expected:expected.length,matched:errors.length,missed:expected.length-errors.length,extras:unused.length,within12:abs.filter(x=>x<=12).length,medianMs:abs.length?round(abs[Math.floor((abs.length-1)/2)]):null,p95Ms:abs.length?round(abs[Math.ceil(abs.length*.95)-1]):null,maxMs:abs.length?round(abs.at(-1)):null,clippedFrames:clipped,quietPeak:round(quiet)});
  }
 }
 const summary=configs.map(([profile])=>{
  const r=rows.filter(x=>x.profile===profile),isolated=r.filter(x=>x.case.startsWith("isolated-")),sum=(rs,k)=>rs.reduce((a,x)=>a+x[k],0);
  return {profile,expected:sum(r,"expected"),matched:sum(r,"matched"),extras:sum(r,"extras"),within12:sum(r,"within12"),isolatedExpected:sum(isolated,"expected"),isolatedMatched:sum(isolated,"matched"),isolatedWithin12:sum(isolated,"within12"),quietExtras:sum(r.filter(x=>["silence","room-noise"].includes(x.case)),"extras")};
 });
 return {rows,summary,gate:summary.every(r=>r.isolatedMatched===r.isolatedExpected&&r.isolatedWithin12===r.isolatedExpected&&r.quietExtras===0)};
}

function compareExperimental(kit,baseline,candidate){
 const cases=kit.drumCases();
 cases.push({name:"holdout-eighths-145",duration:6500,noise:.017,events:Array.from({length:18},(_,i)=>({ms:2053+i*30000/145,drum:["hat","kick","snare","high-tom"][i%4],velocity:.28+(i%4)*.12}))},{name:"holdout-noisy-room",duration:9000,noise:.045,events:[]},{name:"holdout-fast-roll",duration:6500,noise:.009,events:Array.from({length:24},(_,i)=>({ms:2043+i*125,drum:"snare",velocity:.48}))});
 const rows=[];
 for(const c of cases){
  const pcm=kit.renderKit(c),expected=[...new Set(c.events.map(e=>e.ms))].sort((a,b)=>a-b),states=[["existing",baseline],["experimental",candidate]].map(([name,create])=>({name,detect:create({method:"rms"}),hits:[]}));
  for(let end=1024;end<=pcm.length;end+=480){const ms=end/48,f=kit.spectrum(pcm,end);for(const x of states)if(x.detect(ms,f.rms,f.peak,f.bands,2).hit)x.hits.push(ms)}
  for(const x of states){const remaining=x.hits.slice(),errors=[];for(const ms of expected){let best=-1;for(let i=0;i<remaining.length;i++)if(Math.abs(remaining[i]-ms)<=100&&(best<0||Math.abs(remaining[i]-ms)<Math.abs(remaining[best]-ms)))best=i;if(best>=0)errors.push(remaining.splice(best,1)[0]-ms)}rows.push({profile:x.name,case:c.name,expected:expected.length,matched:errors.length,extras:remaining.length,within12:errors.filter(x=>Math.abs(x)<=12).length})}
 }
 const summary=["existing","experimental"].map(profile=>{const r=rows.filter(x=>x.profile===profile),sum=k=>r.reduce((a,x)=>a+x[k],0);return {profile,expected:sum("expected"),matched:sum("matched"),extras:sum("extras"),within12:sum("within12")}});
 return {rows,summary,gate:summary[1].matched===summary[1].expected&&summary[1].within12===summary[1].expected&&summary[1].extras===0};
}

if(require.main===module){
 const fs=require("node:fs"),path=require("node:path"),root=path.join(__dirname,"..");
 const result=compare(require("./drum-kit-emulator.cjs"),{module:require("../audio-detector.js"),index:extract(fs.readFileSync(path.join(root,"index.html"),"utf8")),lab:extract(fs.readFileSync(path.join(root,"beat-lab.html"),"utf8"))});
 const experimental=compareExperimental(require("./drum-kit-emulator.cjs"),require("../audio-detector.js"),require("../modules/onset-experimental.js"));
 console.log(JSON.stringify({current:result,experimental},null,2));
 if(process.argv.includes("--candidate-strict")&&!experimental.gate)process.exitCode=1;
 if(process.argv.includes("--strict")&&!result.gate)process.exitCode=1;
}
module.exports={extract,compare,compareExperimental};
