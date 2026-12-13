function BeatBoxFlowHUDFactory(){
"use strict";
const LABELS=Object.freeze(["Ready","Awakening","Groove","Flow","Supercharged","Legendary","Ultimate"]),THRESHOLDS=Object.freeze([0,5,10,20,35,50,100]),MAX=1000000000;
const int=v=>Number.isSafeInteger(v)&&v>=0?Math.min(MAX,v):0;
const percent=v=>Number.isFinite(v)?Math.round(Math.min(1,Math.max(0,v))*100):0;
function model(s={}){
 const streak=int(s.streak),tier=Number.isInteger(s.tier)&&s.tier>=0&&s.tier<=6?s.tier:0,next=Number.isSafeInteger(s.next)&&s.next>streak?s.next:null;
 const xp=int(s.xp),sessionXp=int(s.sessionXp),best=Math.max(streak,int(s.best)),lv=s.level||{},level=Math.max(1,int(lv.level));
 const start=Number.isSafeInteger(lv.start)&&lv.start>=0?lv.start:0,end=Number.isSafeInteger(lv.end)&&lv.end>start?lv.end:100;
 const remaining=xp>=MAX?0:Math.max(0,end-xp);
 return {visible:["gentle","dynamic","spectacular"].includes(s.intensity),paused:!!s.paused,streak,tier,label:LABELS[tier],next,
  tierPercent:tier===6?100:percent(s.progress),tierText:tier===6?"Ultimate energy · keep playing":next===null?"Play to build your streak":(next-streak)+" hits to "+LABELS[Math.min(6,tier+1)],
  xp,sessionXp,best,level,levelPercent:xp>=MAX?100:percent(lv.progress),levelText:xp>=MAX?"Maximum stored XP":remaining+" XP to level "+(level+1),milestone:int(s.milestone)};
}
// No timers, no event subscriptions and no independent game/scoring state.
// Host supplies monotonic frame time; a first mount never replays past rewards.
function tracker(){
 let prev=null,startingBest=0,earnedBest=false,notice="",expires=0,lastNow=0;
 function clear(){notice="";expires=0}
 function update(snapshot,now=0,{active=true}={}){
  const m=model(snapshot),at=Number.isFinite(now)?Math.max(lastNow,now):lastNow;lastNow=at;
  const reset=prev&&(m.milestone<prev.milestone||m.xp<prev.xp||m.sessionXp<prev.sessionXp);
  if(!prev||reset||!m.visible||!active||m.paused){startingBest=m.best;earnedBest=false;clear();prev=m;return {...m,notice}}
  if(!prev.visible||prev.paused){startingBest=m.best;earnedBest=false;clear();prev=m;return {...m,notice}}
  if(prev.streak===0&&m.streak>0){startingBest=prev.best;earnedBest=false}
  if(m.streak>0&&m.best>startingBest)earnedBest=true;
  const messages=[];
  if(m.milestone>prev.milestone&&m.tier>0)messages.push(m.label+"! "+m.streak+" in a row.");
  if(m.level>prev.level)messages.push("Level "+m.level+" reached!");
  // The best number updates immediately, but celebrate only once at the end
  // of a record-breaking run, rather than announcing every individual hit.
  if(prev.streak>0&&m.streak===0){if(earnedBest)messages.push("New personal best: "+m.best+"!");startingBest=m.best;earnedBest=false}
  if(messages.length){notice=messages.join(" ");expires=at+2400}else if(at>=expires)clear();
  prev=m;return {...m,notice};
 }
 return {update,reset(){prev=null;startingBest=0;earnedBest=false;lastNow=0;clear()}};
}
const CSS=`.bb-flow-panel{box-sizing:border-box;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px 14px;border:1px solid #526780;border-radius:12px;padding:10px;background:#101d32;color:#f1f5ff;min-width:0;max-width:100%;font:inherit;font-size:14px;line-height:1.35}.bb-flow-panel[hidden]{display:none!important}.bb-flow-panel *{box-sizing:border-box;min-width:0}.bb-flow-panel .bb-flow-metric{display:grid;gap:3px;align-content:start}.bb-flow-panel .bb-flow-label{font-size:12px;color:#d5e3f3}.bb-flow-panel .bb-flow-number{font-size:clamp(19px,2.3vw,29px);font-weight:750;line-height:1.15;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}.bb-flow-panel .bb-flow-meter{width:100%;height:11px;accent-color:#76d8bd}.bb-flow-panel .bb-flow-secondary{color:#d5e3f3;font-size:12px;overflow-wrap:anywhere}.bb-flow-panel .bb-flow-meta{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:6px 14px;font-variant-numeric:tabular-nums}.bb-flow-panel .bb-flow-notice{grid-column:1/-1;min-height:1.4em;font-weight:650;color:#e9d2a0;overflow-wrap:anywhere}.bb-flow-panel[data-tier="6"]{border-color:#c7b1d9}@media(max-width:460px){.bb-flow-panel{grid-template-columns:minmax(0,1fr);gap:7px}.bb-flow-panel .bb-flow-number{font-size:20px}}@media(forced-colors:active){.bb-flow-panel{border-color:CanvasText;color:CanvasText;background:Canvas}.bb-flow-panel .bb-flow-secondary,.bb-flow-panel .bb-flow-label,.bb-flow-panel .bb-flow-notice{color:CanvasText}}`;
function mount(host,doc=host?.ownerDocument){
 if(!host||!doc||typeof doc.createElement!=="function")throw Error("Flow HUD requires a host element");
 const tr=tracker(),make=(tag,cls,txt)=>{const e=doc.createElement(tag);e.className=cls;if(txt!==undefined)e.textContent=txt;return e};
 const panel=make("section","bb-flow-panel");panel.hidden=true;panel.setAttribute("aria-label","Flow progress");
 const a=make("div","bb-flow-metric"),b=make("div","bb-flow-metric"),streak=make("strong","bb-flow-number"),level=make("strong","bb-flow-number"),tierBar=make("progress","bb-flow-meter"),levelBar=make("progress","bb-flow-meter"),tierText=make("span","bb-flow-secondary"),levelText=make("span","bb-flow-secondary"),meta=make("div","bb-flow-meta"),best=make("span",""),session=make("span",""),lifetime=make("span",""),notice=make("div","bb-flow-notice");
 tierBar.max=levelBar.max=100;tierBar.setAttribute("aria-label","Progress to next streak tier");levelBar.setAttribute("aria-label","Progress to next player level");
 // Only milestones are announced; neither numeric metric is a live region.
 notice.setAttribute("role","status");notice.setAttribute("aria-live","polite");notice.setAttribute("aria-atomic","true");
 a.append(make("span","bb-flow-label","Current streak"),streak,tierBar,tierText);b.append(make("span","bb-flow-label","Player level"),level,levelBar,levelText);meta.append(best,session,lifetime);panel.append(a,b,meta,notice);host.append(panel);
 const txt=(e,v)=>{if(e.textContent!==v)e.textContent=v},val=(e,v)=>{if(e.value!==v)e.value=v};
 return {element:panel,update(snapshot,now,options={}){
  const m=tr.update(snapshot,now,options),visible=m.visible&&options.active!==false;
  if(panel.hidden===visible)panel.hidden=!visible;
  if(!visible){txt(notice,"");return m}
  if(panel.dataset.tier!==String(m.tier))panel.dataset.tier=String(m.tier);
  txt(streak,m.streak+" · "+m.label);txt(level,"Level "+m.level);val(tierBar,m.tierPercent);val(levelBar,m.levelPercent);
  txt(tierText,m.paused?"Paused · streak saved":m.tierText);txt(levelText,m.levelText);txt(best,"Best streak "+m.best);txt(session,m.sessionXp+" session XP");txt(lifetime,m.xp+" lifetime XP");txt(notice,m.notice);return m;
 },reset(){tr.reset();txt(notice,"")},destroy(){tr.reset();panel.remove()}};
}
return Object.freeze({CSS,LABELS,THRESHOLDS,model,tracker,mount});
}
if(typeof module==='object'&&module.exports)module.exports=BeatBoxFlowHUDFactory();
