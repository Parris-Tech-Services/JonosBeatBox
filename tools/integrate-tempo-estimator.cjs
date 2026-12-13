"use strict";
// Generate a separate Free Play candidate from the current source; never overwrite input.
const fs=require("node:fs"),path=require("node:path");
function integrate(html,core){
 if(html.includes("const tempoTracker=BeatBoxTempo.create()"))throw Error("Already integrated");
 const replace=(a,b)=>{if(html.split(a).length!==2)throw Error("Expected one anchor: "+a.slice(0,100));html=html.replace(a,()=>b)};
 replace("const tempoGaps=[],kitPulse=",core+"\nconst tempoTracker=BeatBoxTempo.create();let tempoReference=0;\nconst kitPulse=");
 const old=html.match(/function estimatedBpm\(\)\{[^\n]+\}/);
 if(!old||!old[0].includes("tempoGaps"))throw Error("Existing tempo function changed");
 replace(old[0],[
 'function noteTempo(now){const next=$("mode").value==="rhythm"?Number($("tempo").value):0;if(next!==tempoReference){tempoReference=next;tempoTracker.reference(next)}tempoTracker.hit(now)}',
 'function estimatedBpm(){return tempoTracker.read().bpm}',
 'function tempoLabel(now){const last=tempoTracker.read(),live=tempoTracker.read(now);if(!last.bpm)return last.state==="irregular"?"Tempo varies":"";if(!live.bpm)return "Last ~"+last.bpm+" BPM";return "~"+last.bpm+" BPM"+(last.alternatives.length?" · pulse estimate":"")}',
 'function tempoDetails(now){return tempoTracker.read(now)}'
 ].join("\n"));
 replace('if(gap>60&&gap<2000){tempoGaps.push(gap);if(tempoGaps.length>8)tempoGaps.shift()}else{tempoGaps.length=0}','noteTempo(now);');
 replace('function reset(){hitCount=','function reset(){tempoTracker.reset();hitCount=');
 replace('function stop(){request++;','function stop(){tempoTracker.reset();request++;');
 replace('(estimatedBpm()?"~"+estimatedBpm()+" BPM":"")','tempoLabel(now)');
 replace('estimatedBpm:estimatedBpm,fmtTime:','estimatedBpm:estimatedBpm,tempoDetails:tempoDetails,fmtTime:');
 if(/\btempoGaps\b/.test(html))throw Error("Legacy tempo state remains");
 for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(m[1]);
 return html;
}
if(require.main===module){
 const [input,output]=process.argv.slice(2);
 if(!input||!output||path.resolve(input)===path.resolve(output))throw Error("Provide distinct input/output paths");
 const html=integrate(fs.readFileSync(input,"utf8"),fs.readFileSync(path.join(__dirname,"../modules/tempo-estimator.js"),"utf8"));
 fs.writeFileSync(output,html,{flag:"wx"});
}
module.exports=integrate;
