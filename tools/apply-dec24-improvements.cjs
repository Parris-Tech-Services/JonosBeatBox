"use strict";
function replaceOne(s,old,next){if(!s.includes(old)||s.indexOf(old)!==s.lastIndexOf(old))throw Error("Expected exactly one anchor: "+old.slice(0,120));return s.replace(old,next)}
function patchIndex(s){
 if(s.includes("BeatBox sensitivity shortcuts v1"))return s;
 const R=(a,b)=>s=replaceOne(s,a,b);
 R('id="gain" type="range" min="0.5"','id="gain" type="range" min="0.1"');
 R('<button id="recal" title="Measure the quiet room again">Recalibrate</button>','<button id="recal" title="Measure the quiet room again">Recalibrate</button><label>Microphone response <select id="bb-input-profile"><option value="standard">Noise rejection</option><option value="responsive">Responsive (quiet room)</option></select></label><span class="help">↑ / ↓ sensitivity · R recalibrate</span>');
 R('const defaults=Object.fromEntries(ids.map(id=>[id,$(id).value]));','if($("bb-input-profile"))ids.push("bb-input-profile");\nconst defaults=Object.fromEntries(ids.map(id=>[id,$(id).value]));');
 R('function process(now, level, peak, input, sensitivity = 1) {','function process(now, level, peak, input, sensitivity = 1, profile = "standard") {');
 R('const threshold = Math.max(0.025, noise * 2.6) / Math.sqrt(Math.min(4, Math.max(0.25, sensitivity)));','const responsive = profile === "responsive";\n    const threshold = (responsive ? Math.max(0.015, noise * 0.65) : Math.max(0.025, noise * 2.6)) / Math.sqrt(Math.min(4, Math.max(0.1, sensitivity)));');
 R('output.bands[index] = open ? Math.min(1, signal / (threshold * 4)) : 0;','output.bands[index] = responsive ? (calibrating ? 0 : Math.min(1, Math.max(0, value - floor[index] * 1.1) / Math.max(.015, threshold * 1.5))) : (open ? Math.min(1, signal / (threshold * 4)) : 0);');
 R('const result=micDetector(audioNow,rms,peak,linearBands,gain);','const result=micDetector(audioNow,rms,peak,linearBands,gain,$("bb-input-profile")?.value);');
 R('document.addEventListener("keydown",e=>{\n  if(e.repeat||e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey)return;',`/* BeatBox sensitivity shortcuts v1 */
let bbSensitivityTimer;
function bbSensitivityNotice(message){
  let toast=$("bb-sensitivity-toast");
  if(!toast){toast=document.createElement("div");toast.id="bb-sensitivity-toast";toast.setAttribute("role","status");toast.setAttribute("aria-live","polite");toast.style.cssText="position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:99999;padding:12px 20px;background:#142438;color:#65f5e1;border:1px solid #65f5e1;border-radius:12px;font:bold 20px system-ui;pointer-events:none";document.body.appendChild(toast)}
  toast.textContent=message;toast.hidden=false;clearTimeout(bbSensitivityTimer);bbSensitivityTimer=setTimeout(()=>toast.hidden=true,2000);
}
document.addEventListener("keydown",e=>{
  if(e.repeat||e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey)return;
  if(!externalHold&&!e.target.isContentEditable&&!/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)&&!document.querySelector("dialog[open]")){
    if(e.key==="ArrowUp"||e.key==="ArrowDown"){e.preventDefault();const gain=$("gain");if(e.key==="ArrowUp")gain.stepUp();else gain.stepDown();gain.dispatchEvent(new Event("input",{bubbles:true}));bbSensitivityNotice("Sensitivity: "+Number(gain.value).toFixed(1));return}
    if(e.key.toLowerCase()==="r"){e.preventDefault();$("recal").click();bbSensitivityNotice("Recalibrating — stay quiet");return}
  }`);
 // Avoid duplicate canvas and invitation welcome while reduced-motion is active.
 R('else if(reduceMotion){ctx.fillStyle="#f1f5ff";','else if(reduceMotion){const invitation=$("invitation");if(invitation)invitation.hidden=true;ctx.fillStyle="#f1f5ff";');
 return s;
}
function patchQuest(s){
 if(s.includes("Creature companion rhythms v1"))return patchWild(s);
 const R=(a,b)=>s=replaceOne(s,a,b);
 R('<button id="cq-cancel" type="button" disabled>Stop practice</button>','<button id="cq-companion-rhythm" type="button">Play companion rhythm</button><button id="cq-cancel" type="button" disabled>Stop practice</button>');
 R('<p id="cq-status" role="status">Choose a companion and start a rhythm.</p>','<p id="cq-status" role="status">Choose a companion and start a rhythm.</p><p id="cq-rhythm-help" class="pg-note">Learn a companion’s musical pattern: hit the numbered beat, rest on the dash.</p>');
 R('function start(now,bpm){if(!Number.isFinite(now)||!Number.isFinite(bpm)||bpm<50||bpm>160)throw Error("Invalid rhythm clock");const step=60000/bpm,targets=Array.from({length:8},(_,i)=>now+1200+i*step);return {targets,hit:Array(8).fill(false),settled:Array(8).fill(false),window:Math.min(180,step*.4),last:-Infinity,end:targets[7]+Math.min(180,step*.4)}}',
 'function start(now,bpm,pattern=Array(8).fill(1)){if(!Number.isFinite(now)||!Number.isFinite(bpm)||bpm<50||bpm>160||!Array.isArray(pattern)||pattern.length!==8||!pattern.every(v=>v===0||v===1)||!pattern.includes(1))throw Error("Invalid rhythm clock or pattern");const step=60000/bpm,targets=Array.from({length:8},(_,i)=>now+1200+i*step);return {targets,pattern:pattern.slice(),hit:Array(8).fill(false),settled:pattern.map(v=>v===0),extra:0,restHits:Array(8).fill(false),window:Math.min(180,step*.4),last:-Infinity,end:targets[7]+Math.min(180,step*.4)}}');
 R('if(i<0)return -1;round.last=now;round.hit[i]=true;return i}', 'if(i<0){const rest=round.targets.findIndex((t,j)=>round.pattern[j]===0&&!round.restHits[j]&&Math.abs(t-now)<=round.window);if(rest>=0){round.restHits[rest]=true;round.extra++;round.last=now}return -1}round.last=now;round.hit[i]=true;return i}');
 R('showOnStage:r.showOnStage===true}}','showOnStage:r.showOnStage===true,...(Array.isArray(r.learned)?{learned:[...new Set(r.learned.filter(id=>ids.has(id)))].slice(0,catalog.length)}:{})}}');
 R('let cqSave=CQ.load(flowStorage),cqRound=null,cqPainted="",cqLastResult="";',`/* Creature companion rhythms v1 — original BeatBox motifs, not Tuxemon canon. */
const cqMotifs=Object.freeze({rockitten:"10101010",lambert:"10001000",nut:"11001100",agnite:"11011101",tweesher:"10110010",chloragon:"10010100",cardiling:"11101110",merlicun:"10011010",wrougon:"11010110",noctula:"10010001",eyenemy:"10101100",cairfrey:"11000011",chillimp:"10001100",selket:"11100010",anoleaf:"10100110",hydrone:"10110100"});
function cqPattern(family){return Array.from(cqMotifs[family]||"10101010",Number)}
let cqSave=CQ.load(flowStorage),cqRound=null,cqPainted="",cqLastResult="";`);
 R('el("cq-start").disabled=false;el("cq-cancel").disabled=true;for(let i=0;i<8;i++){const b=el("cq-beat-"+i);b.classList.toggle("cq-current",false);b.classList.toggle("cq-hit",false)}','el("cq-start").disabled=false;el("cq-companion-rhythm").disabled=false;el("cq-cancel").disabled=true;for(let i=0;i<8;i++){const b=el("cq-beat-"+i);b.textContent=String(i+1);b.classList.toggle("cq-current",false);b.classList.toggle("cq-hit",false)}');
 R('function cqStart(){if(view!=="creatures"||cal||cqRound)return;if(flow.snapshot().intensity==="off")flowPrefs("gentle",flow.snapshot().world);flowBreak();cqRound=CQ.start(flowNow(),bpm());el("cq-start").disabled=true;el("cq-cancel").disabled=false;el("cq-status").textContent="Get ready… play a drum when a beat is outlined."}',
 'function cqStart(encounter=false){if(view!=="creatures"||cal||cqRound)return;if(flow.snapshot().intensity==="off")flowPrefs("gentle",flow.snapshot().world);flowBreak();const c=CQ.catalog.find(c=>c.id===CQ.selected(cqSave,cqXP()));cqRound=CQ.start(flowNow(),bpm(),encounter?cqPattern(c.family):Array(8).fill(1));cqRound.companion=encounter?c.id:null;for(let i=0;i<8;i++)el("cq-beat-"+i).textContent=cqRound.pattern[i]?String(i+1):"—";el("cq-start").disabled=true;el("cq-companion-rhythm").disabled=true;el("cq-cancel").disabled=false;el("cq-status").textContent=encounter?c.name+"’s rhythm · hit numbers, rest on dashes. Get ready…":"Get ready… play a drum when a beat is outlined."}');
 R('const score=q.hit.filter(Boolean).length;cqLastResult=score+" of 8 in time · "+(score*5)+" Flow XP matched.";cqStop(cqLastResult);flowBreak();cqPaint(true)',
 'const score=q.hit.filter(Boolean).length,total=q.pattern.filter(Boolean).length;if(q.companion&&score===total&&q.extra===0){cqSave={...cqSave,learned:[...new Set([...(cqSave.learned||[]),q.companion])]};cqStore()}cqLastResult=score+" of "+total+" in time · "+(score*5)+" Flow XP matched."+(q.companion?(q.extra?" · "+q.extra+" extra on rests. Try again!":score===total?" · Rhythm learned!":" · Try again whenever you like."):"");cqStop(cqLastResult);flowBreak();cqPaint(true)');
 R('el("cq-start").onclick=cqStart;','el("cq-start").onclick=()=>cqStart(false);el("cq-companion-rhythm").onclick=()=>cqStart(true);');
 R('el("cq-codex").textContent=info.name+" · "+info.element+" · "+info.habitat+" · form "+info.stage+". "+info.description;','el("cq-codex").textContent=info.name+" · "+info.element+" · "+info.habitat+" · form "+info.stage+". "+info.description+(cqSave.learned?.includes(info.id)?" · Rhythm learned!":"");');
 // Keep cached collection repaint in sync with learned flags by cqPaint(true) at completion.
 return patchWild(s);
}
function patchWild(s){
 if(s.includes("Creature wild encounters v1"))return s;
 const R=(a,b)=>{if(!s.includes(a)||s.indexOf(a)!==s.lastIndexOf(a))throw Error("Anchor: "+a.slice(0,80));s=s.replace(a,b)};
 R('<button id="cq-companion-rhythm" type="button">Play companion rhythm</button>','<button id="cq-companion-rhythm" type="button">Play companion rhythm</button><button id="cq-wild" type="button">Meet a wild creature</button>');
 R('Learn a companion’s musical pattern: hit the numbered beat, rest on the dash.','Learn a companion’s musical pattern or befriend a wild starter in the selected habitat. Hit numbers, rest on dashes; a clean round earns friendship.');
 R('...(Array.isArray(r.learned)?{learned:[...new Set(r.learned.filter(id=>ids.has(id)))].slice(0,catalog.length)}:{})','...(Array.isArray(r.learned)?{learned:[...new Set(r.learned.filter(id=>ids.has(id)))].slice(0,catalog.length)}:{}),...(Array.isArray(r.befriended)?{befriended:[...new Set(r.befriended.filter(id=>ids.get(id)?.stage===1))].slice(0,catalog.length)}:{})');
 R('function available(state,flowXp,id){return CEX.unlocked(ids.get(id),progress(state,flowXp),cqMissions())}','function available(state,flowXp,id){return (ids.get(id)?.stage===1&&Array.isArray(state?.befriended)&&state.befriended.includes(id))||CEX.unlocked(ids.get(id),progress(state,flowXp),cqMissions())}');
 R('if(i<0){const rest=round.targets.findIndex((t,j)=>round.pattern[j]===0&&!round.restHits[j]&&Math.abs(t-now)<=round.window);if(rest>=0){round.restHits[rest]=true;round.extra++;round.last=now}return -1}','if(i<0){if(now>=round.targets[0]-round.window){round.extra++;round.last=now}return -1}');
 R('function cqPattern(family){return Array.from(cqMotifs[family]||"10101010",Number)}','function cqPattern(family){return Array.from(cqMotifs[family]||"10101010",Number)}\n/* Creature wild encounters v1 */\nfunction cqWildCandidate(){const filter=el("cq-filter").value||"all";return CQ.catalog.find(c=>c.stage===1&&CEX.visible(c,filter)&&!CQ.available(cqSave,cqXP(),c.id))||null}');
 R('signature=[selected,total,cqSave.showOnStage,el("cq-filter").value,cqMissions().join(",")].join(":");','signature=[selected,total,cqSave.showOnStage,el("cq-filter").value,cqMissions().join(","),cqSave.befriended?.join(","),cqSave.learned?.join(",")].join(":");');
 R('c.id===selected?"Companion":CEX.requirement(c,total,cqMissions())','c.id===selected?"Companion":cqSave.befriended?.includes(c.id)?"Befriended":CEX.requirement(c,total,cqMissions())');
 R('el("cq-companion-rhythm").disabled=false;el("cq-cancel").disabled=true;','el("cq-companion-rhythm").disabled=false;el("cq-wild").disabled=false;el("cq-cancel").disabled=true;');
 R('function cqStart(encounter=false){if(view!=="creatures"||cal||cqRound)return;if(flow.snapshot().intensity==="off")flowPrefs("gentle",flow.snapshot().world);flowBreak();const c=CQ.catalog.find(c=>c.id===CQ.selected(cqSave,cqXP()));','function cqStart(encounter=false,wild=null){if(view!=="creatures"||cal||cqRound)return;if(wild&&wild!==cqWildCandidate())return;if(flow.snapshot().intensity==="off")flowPrefs("gentle",flow.snapshot().world);flowBreak();const c=wild||CQ.catalog.find(c=>c.id===CQ.selected(cqSave,cqXP()));');
 R('cqRound.companion=encounter?c.id:null;','cqRound.companion=encounter?c.id:null;cqRound.wild=wild?.id||null;');
 R('el("cq-companion-rhythm").disabled=true;el("cq-cancel").disabled=false;el("cq-status").textContent=encounter?c.name+"’s rhythm','el("cq-companion-rhythm").disabled=true;el("cq-wild").disabled=true;el("cq-cancel").disabled=false;el("cq-status").textContent=encounter?(wild?"Wild ":"")+c.name+"’s rhythm');
 R('cqSave={...cqSave,learned:[...new Set([...(cqSave.learned||[]),q.companion])]};cqStore()','cqSave={...cqSave,learned:[...new Set([...(cqSave.learned||[]),q.companion])],...(q.wild?{befriended:[...new Set([...(cqSave.befriended||[]),q.wild])]}:{})};cqStore()');
 R('q.extra?" · "+q.extra+" extra on rests. Try again!":score===total?" · Rhythm learned!"','q.extra?" · "+q.extra+" extra hits. Try again!":score===total?(q.wild?" · Befriended "+CQ.catalog.find(c=>c.id===q.wild).name+"!":" · Rhythm learned!")');
 R('const id=CQ.selected(cqSave,cqXP()),name=CQ.catalog.find(c=>c.id===id).name;const text="Companion: "+name;','const wild=view==="creatures"?cqRound?.wild:null,id=wild||CQ.selected(cqSave,cqXP()),name=CQ.catalog.find(c=>c.id===id).name;const text=(wild?"Wild encounter: ":"Companion: ")+name;');
 R('el("cq-companion-rhythm").onclick=()=>cqStart(true);','el("cq-companion-rhythm").onclick=()=>cqStart(true);el("cq-wild").onclick=()=>{const c=cqWildCandidate();if(c)cqStart(true,c);else el("cq-status").textContent="All starters in this habitat are discovered! Try another habitat or a companion rhythm."};');
 return s;
}
module.exports={patchIndex,patchQuest,patchWild};
if(require.main===module){const fs=require("node:fs"),vm=require("node:vm");for(const [p,patch] of [["index.html",patchIndex],["beat-lab.html",patchQuest]]){const s=fs.readFileSync(p,"utf8"),out=patch(s);for(const m of out.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);if(process.argv.includes("--apply"))fs.writeFileSync(p,out);else if(s!==out)throw Error(p+" not integrated");}console.log("Sensitivity and companion rhythm integration validated");}
