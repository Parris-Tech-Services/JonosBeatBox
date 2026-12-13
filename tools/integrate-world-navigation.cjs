"use strict";
function transform(html){
 if(html.includes("/* world-navigation-v1 */"))return html;
 let s=html;
 function rep(a,b){if(s.split(a).length!==2)throw Error("Changed world navigation anchor: "+a.slice(0,100));s=s.replace(a,()=>b)}
 rep("</style></head>","/* world-navigation-v1 */\n#pg-world-context{color:var(--pg-mint);font-size:12px;letter-spacing:.09em;overflow-wrap:anywhere}#pg-world-context[hidden],#pg-world-back[hidden]{display:none!important}.pg-world-actions{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:6px;align-items:center}#pg-world-back{min-height:44px}#pg-stage-world-name{overflow-wrap:anywhere}.pg-zone .world-stage{font-weight:700;white-space:normal}@media(max-width:460px){.pg-head{flex-wrap:wrap}.pg-world-actions{justify-content:flex-start}}\n</style></head>");
 rep('<small>BEATBOX PLAYGROUND</small><h2 id="pg-title">','<small id="pg-world-context" hidden>ADVENTURE</small><small id="pg-generic-context">BEATBOX PLAYGROUND</small><h2 id="pg-title">');
 rep('<button id="pg-stop">Stop session</button></header>','<div class="pg-world-actions"><button id="pg-world-back" hidden>Back to five worlds</button><button id="pg-stop">Stop session</button></div></header>');
 rep('<span>LIVE PERFORMANCE</span><span>● STAGE</span>','<span>LIVE PERFORMANCE</span><span id="pg-stage-world-name">● STAGE</span>');
 rep('function map(){',`let worldVisit=null;
 function setWorldVisit(world,mission=null){
  if(!Number.isInteger(world)||world<0||world>=P.ZONES.length)return;
  if(mission!==null&&(!Number.isInteger(mission)||mission<0||mission>=15||Math.floor(mission/3)!==world))return;
  worldVisit={world,mission};
  const name=P.ZONES[world],m=mission===null?null:P.mission(mission);
  el("pg-title").textContent=name;
  el("pg-subtitle").textContent=m?"Mission "+(mission%3+1)+" of 3 · "+m.name+" · "+(m.game==="match"?"Lane Match":m.game==="boss"?"Boss Groove":"Echo Me"):"Free drumming · explore this world at your own pace.";
  el("pg-world-context").textContent="ADVENTURE · WORLD "+(world+1)+" OF "+P.ZONES.length;
  el("pg-world-context").hidden=false;el("pg-generic-context").hidden=true;el("pg-world-back").hidden=false;
  el("pg-stage-world-name").textContent=name+" · STAGE";canvas.setAttribute("aria-label",name+" drum stage");
  el("pg-return-map").hidden=true;
  el("pg-game").disabled=el("pg-level").disabled=mission!==null;
  el("pg-flow-world").disabled=el("pg-stage").disabled=true;
  el("pg-start").textContent=m?"Play "+m.name:"Start challenge";
  document.querySelectorAll("#pg-nav [data-tab]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.tab==="adventure")));
  el("pg-stage").value=String(world);flowPrefs(flow.snapshot().intensity,world);
 }
 function clearWorldVisit(){
  worldVisit=null;el("pg-world-context").hidden=true;el("pg-generic-context").hidden=false;el("pg-world-back").hidden=true;
  el("pg-stage-world-name").textContent="● STAGE";canvas.setAttribute("aria-label","Responsive neon drum kit");
  el("pg-game").disabled=el("pg-level").disabled=el("pg-flow-world").disabled=el("pg-stage").disabled=false;el("pg-start").textContent="Start challenge";
 }
 function map(){`);
 rep('b.onclick=()=>{show("arcade");selectedMission=id;el("pg-game").value=m.game;el("pg-level").value=String(m.level);startArcade()}','b.onclick=()=>{show("arcade");selectedMission=id;el("pg-game").value=m.game;el("pg-level").value=String(m.level);setWorldVisit(z,id);startArcade()}');
 rep('b.textContent="Play Flow stage";b.onclick=()=>{show("stage");el("pg-stage").value=String(z);flowPrefs(flow.snapshot().intensity==="off"?"gentle":flow.snapshot().intensity,z)}','b.textContent="Explore "+zone+" · Free play";b.setAttribute("aria-label","Explore "+zone+" free play");b.onclick=()=>{show("stage");setWorldVisit(z);flowPrefs(flow.snapshot().intensity==="off"?"gentle":flow.snapshot().intensity,z)}');
 rep('view=name;selectedMission=null;lastRound=null;','view=name;selectedMission=null;lastRound=null;clearWorldVisit();');
 rep('el("pg-return-map").hidden=selectedMission===null&&retry?.mission==null;','el("pg-return-map").hidden=true;const missionId=retry?.mission??selectedMission??worldVisit?.mission??null;if(missionId!==null)setWorldVisit(Math.floor(missionId/3),missionId);');
 rep('mission:retry?.mission??selectedMission,bpm:bpm()','mission:missionId,bpm:bpm()');
 rep('if(active.mission!==null&&flow.snapshot().intensity!=="off")flowPrefs(flow.snapshot().intensity,Math.floor(active.mission/3));','if(active.mission!==null)setWorldVisit(Math.floor(active.mission/3),active.mission);');
 rep('el("pg-return-map").hidden=s.mission===null;','el("pg-return-map").hidden=!!worldVisit||s.mission===null;');
 rep('el("pg-start").onclick=()=>{selectedMission=null;startArcade()};','el("pg-start").onclick=()=>{selectedMission=worldVisit?.mission??null;startArcade()};el("pg-world-back").onclick=()=>show("adventure");');
 rep('if(lastRound?.mission!=null){show("adventure");return}','if(worldVisit||lastRound?.mission!=null){show("adventure");return}');
 rep('const reduced=el("pg-reduce").checked,fs=flow.tick(flowNow(),reduced);flowUpdate(fs);stage.draw(context,canvas.width,canvas.height,+el("pg-theme").value,+el("pg-stage").value,reduced,fs.intensity==="off"?null:(ctx,w,h)=>Flow.drawScene(ctx,w,h,fs,flowNow(),reduced,flowArt(fs.world)));','const reduced=el("pg-reduce").checked,fs=flow.tick(flowNow(),reduced);flowUpdate(fs);const scene=worldVisit?{...fs,world:worldVisit.world,...(fs.intensity==="off"?{intensity:"gentle",energy:0,tier:0,pulse:0}:{})}:fs;stage.draw(context,canvas.width,canvas.height,+el("pg-theme").value,+el("pg-stage").value,reduced,scene.intensity==="off"?null:(ctx,w,h)=>Flow.drawScene(ctx,w,h,scene,flowNow(),reduced||fs.intensity==="off",flowArt(scene.world)));');
 rep('wait:!!active?.wait}),stage};','wait:!!active?.wait,world:worldVisit?.world??null,mission:worldVisit?.mission??null}),stage};');
 return s;
}
if(require.main===module){const fs=require("node:fs"),file=process.argv[2]||"beat-lab.html";const old=fs.readFileSync(file,"utf8"),next=transform(old);if(next!==old)fs.writeFileSync(file,next);console.log(next===old?"World navigation already integrated":"World navigation integrated into "+file)}
module.exports=transform;
