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
if(require.main===module){
 const fs=require("node:fs"),path=require("node:path"),root=path.join(__dirname,"..");
 const result=compare(require("./drum-kit-emulator.cjs"),{module:require("../audio-detector.js"),index:extract(fs.readFileSync(path.join(root,"index.html"),"utf8")),lab:extract(fs.readFileSync(path.join(root,"beat-lab.html"),"utf8"))});
 console.log(JSON.stringify(result,null,2));
 if(process.argv.includes("--strict")&&!result.gate)process.exitCode=1;
}
module.exports={extract,compare};
