function BeatBoxFlowFactory(){
"use strict";
const KEY="beatbox-flow-v1", MAX=1000000000, TIERS=Object.freeze([0,5,10,20,35,50,100]), LABELS=Object.freeze(["Ready","Awakening","Groove","Flow","Supercharged","Legendary","Ultimate"]), WORLDS=Object.freeze(["Rhythm Forest","Neon City","Space Dome","Volcano Stage","Galaxy Arena"]), INTENSITIES=Object.freeze(["off","gentle","dynamic","spectacular"]);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), integer=v=>Number.isSafeInteger(v)?clamp(v,0,MAX):0;
function clean(v){return {version:1,xp:integer(v?.xp),best:integer(v?.best),intensity:INTENSITIES.includes(v?.intensity)?v.intensity:"off",world:Number.isInteger(v?.world)&&v.world>=0&&v.world<WORLDS.length?v.world:0}}
function load(storage){try{const v=JSON.parse(storage?.getItem(KEY)||"null");return clean(v?.version===1?v:null)}catch{return clean(null)}}
function tier(n){let k=0;while(k<TIERS.length-1&&n>=TIERS[k+1])k++;return k}
function level(xp){xp=integer(xp);const index=Math.floor(Math.sqrt(xp/100)),start=100*index*index,end=100*(index+1)*(index+1);return {level:index+1,start,end,progress:(xp-start)/(end-start)}}
function timeout(bpm){return Number.isFinite(bpm)&&bpm>=40&&bpm<=240?clamp(2.1*60000/bpm,900,2800):1600}
function create(storage){
 let saved=load(storage),pending=0,record=saved.best,sessionXp=0,streak=0,lastId=-1,lastTime=0,deadline=Infinity,pausedAt=null,from=0,to=0,since=0,lastFlush=0,prefsDirty=false,milestone=0,hitAt=-Infinity;
 const valid=t=>Number.isFinite(t)&&t>=lastTime;
 const energy=(t,reduced=false)=>reduced?to:from+(to-from)*clamp((t-since)/900,0,1);
 function target(v,t){if(v===to)return;from=energy(t);to=v;since=t}
 function advance(t){if(!valid(t))return false;if(pausedAt!==null)return false;lastTime=t;if(t>=deadline){streak=0;deadline=Infinity;target(0,t)}return true}
 function flush(t=lastTime,force=false){
  if(!pending&&!prefsDirty&&record<=saved.best)return true;
  if(!force&&t-lastFlush<1000)return true;
  try{if(!storage?.setItem)return false;const latest=load(storage),next=clean({version:1,xp:Math.min(MAX,latest.xp+pending),best:Math.max(latest.best,record),intensity:prefsDirty?saved.intensity:latest.intensity,world:prefsDirty?saved.world:latest.world});storage.setItem(KEY,JSON.stringify(next));saved=next;pending=0;prefsDirty=false;lastFlush=t;return true}catch{return false}
 }
 function hit({at,id,bpm=0,guided=false,eligible=true}={}){
  if(!eligible||saved.intensity==="off"||!Number.isSafeInteger(id)||id<=lastId||!advance(at))return false;
  lastId=id;const before=tier(streak);streak=Math.min(MAX,streak+1);record=Math.max(record,streak);
  const add=Math.min(5,MAX-saved.xp-pending);pending+=add;sessionXp=Math.min(MAX,sessionXp+add);hitAt=at;
  const k=tier(streak);if(k>before)milestone++;target(k,at);deadline=guided?Infinity:at+timeout(bpm);flush(at);return true
 }
 function breakAt(at){if(!advance(at))return false;streak=0;deadline=Infinity;target(0,at);return true}
 function reset(at){if(pausedAt!==null)resume(at);if(!breakAt(at))return false;sessionXp=0;return true}
 function pause(at){if(pausedAt!==null||!advance(at))return false;pausedAt=at;return true}
 function resume(at){if(pausedAt===null||!valid(at)||at<pausedAt)return false;const elapsed=at-pausedAt;if(Number.isFinite(deadline))deadline+=elapsed;since+=elapsed;if(Number.isFinite(hitAt))hitAt+=elapsed;pausedAt=null;lastTime=at;return true}
 function prefs(value,world,at){if(!INTENSITIES.includes(value)||!Number.isInteger(world)||world<0||world>=WORLDS.length||!valid(at))return false;if(pausedAt!==null)resume(at);if(value==="off"||saved.intensity==="off"||world!==saved.world)breakAt(at);saved={...saved,intensity:value,world};prefsDirty=true;flush(at,true);return true}
 function snapshot(at=lastTime,reduced=false){
  const t=pausedAt??Math.max(lastTime,Number.isFinite(at)?at:lastTime),k=tier(streak),next=TIERS[k+1]??null,xp=Math.min(MAX,saved.xp+pending);
  return {streak,best:Math.max(record,saved.best),tier:k,label:LABELS[k],next,progress:next===null?1:(streak-TIERS[k])/(next-TIERS[k]),xp,sessionXp,level:level(xp),world:saved.world,intensity:saved.intensity,energy:saved.intensity==="off"?0:energy(t,reduced),pulse:reduced?0:clamp(1-(t-hitAt)/700,0,1),milestone,paused:pausedAt!==null};
 }
 function discard(){saved=clean(null);pending=record=sessionXp=streak=milestone=from=to=0;deadline=Infinity;pausedAt=null;prefsDirty=false;hitAt=-Infinity;since=lastTime}
 return {hit,breakAt,reset,pause,resume,prefs,flush,discard,tick(at,reduced){advance(at);flush(at);return snapshot(at,reduced)},snapshot};
}
// Independent timing-window components. No input can match targets in two
// distinct groups, so running the existing optimal matcher on each closed group
// gives the same accepted target sequence as judging the full round.
function createGuided(pattern,bpm,windowMs,strict,judge){
 if(!Number.isFinite(bpm)||bpm<=0||!Number.isFinite(windowMs)||windowMs<0||typeof judge!=="function")throw Error("Invalid guided config");
 const events=pattern.events.map((e,i)=>({...e,i,ms:e.beat*60000/bpm})).sort((a,b)=>a.ms-b.ms||a.i-b.i);
 const groups=[];for(const e of events){const g=groups.at(-1);if(!g||e.ms-windowMs>g.end){groups.push({start:e.ms-windowMs,end:e.ms+windowMs,events:[e]})}else{g.events.push(e);g.end=e.ms+windowMs}}
 let cursor=0;
 return {advance(ms,hits,emit){if(!Number.isFinite(ms))return 0;let n=0;while(cursor<groups.length&&ms>groups[cursor].end){const g=groups[cursor++],input=hits.filter(h=>Number.isFinite(h.ms)&&h.ms>=g.start&&h.ms<=g.end),r=judge({...pattern,events:g.events},input,bpm,strict,windowMs,true);for(const match of r.trace){emit(match);n++}}return n},pending:()=>groups.length-cursor};
}
// Original procedural accents. No independent animation loop, no high-contrast
// full-screen pulses. The existing illustrated background remains unchanged.
function drawScene(ctx,w,h,s,now,reduced=false,art=null){
 if(!ctx||!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0||!s||s.intensity==="off")return;
 const world=clamp(s.world,0,4),energy=clamp(s.energy,0,6),intensity={gentle:.55,dynamic:.8,spectacular:1}[s.intensity]||0;
 const colors=[["#80caa0","#e3ce87","#a5c4b6"],["#62bdd8","#ba92d8","#daacdc"],["#9ac3dc","#c5b5e3","#8c9fca"],["#dca172","#de8c79","#d8bc8a"],["#b8a0df","#79c7df","#e2cb95"]][world];
 ctx.save();ctx.globalAlpha=1;ctx.fillStyle="#101a2b";ctx.fillRect(0,0,w,h);
 if(art?.complete&&art.naturalWidth>0&&art.naturalHeight>0){const scale=Math.max(w/art.naturalWidth,h/art.naturalHeight),iw=art.naturalWidth*scale,ih=art.naturalHeight*scale;ctx.drawImage(art,(w-iw)/2,(h-ih)/2,iw,ih);ctx.fillStyle="rgba(8,15,30,.26)";ctx.fillRect(0,0,w,h)}
 else{ctx.fillStyle=["#17382d","#182d46","#1a294a","#402b32","#292445"][world];ctx.fillRect(0,0,w,h);for(let i=0;i<7;i++){ctx.fillStyle=i%2?"#1c2d42":"#23384b";ctx.beginPath();ctx.moveTo(i*w/6-w*.12,h*.82);ctx.lineTo(i*w/6,h*(.28+(i%3)*.12));ctx.lineTo(i*w/6+w*.18,h*.82);ctx.closePath();ctx.fill()}}
 const time=reduced?0:now*.00035,unit=Math.min(w,h),phase=reduced?0:time;
 // Each tier adds a fixed additional layer; fades use continuous alpha.
 const alpha=i=>clamp(energy-i+1,0,1)*intensity*.32;
 const dot=(x,y,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,Math.max(.5,r),0,Math.PI*2);ctx.fill()};
 const line=(x,y,x2,y2,c,width=1)=>{ctx.strokeStyle=c;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke()};
 for(let i=1;i<=6;i++){
  if(alpha(i)<=0)continue;ctx.globalAlpha=alpha(i);
  const count=world===1?i*3:Math.min(22,4+i*3);
  for(let j=0;j<count;j++){
   const x=((j*73+i*29)%101)/101*w,y=((j*39+i*19)%97)/97*h*.72,edge=x<w*.29||x>w*.71;
   if(!edge&&y>h*.25)continue;
   const drift=reduced?0:Math.sin(phase+j*.71+i)*unit*.012,c=colors[(i+j)%3],r=unit*(.003+i*.00075);
   if(world===0){dot(x+drift,y,r,c);if(i>=3&&j%3===0){for(let k=0;k<5;k++)dot(x+Math.cos(k*1.256)*r*2,y+Math.sin(k*1.256)*r*2,r*.8,c)}if(i>=4&&j%4===0)line(x,y,x+drift*2,y+unit*.04,c,2)}
   else if(world===1){ctx.fillStyle=c;ctx.fillRect(x,y,unit*.012,unit*(.014+i*.003));if(i>=3&&j%3===0)line(x,y,x+unit*.055,y-unit*.015,c,2);if(i>=5&&j%4===0)ctx.strokeRect(x,y,unit*.05,unit*.035)}
   else if(world===2){dot(x+drift,y,r,c);if(i>=3&&j%5===0){ctx.strokeStyle=c;ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(x,y,unit*.055,unit*.019,-.25,0,Math.PI*2);ctx.stroke();dot(x+Math.cos(phase+j)*unit*.05,y+Math.sin(phase+j)*unit*.017,r*2,c)}if(i>=5&&j%5===0)line(x,y,x-unit*.08,y+unit*.045,c,2)}
   else if(world===3){dot(x+drift,y+unit*.018*Math.sin(phase+j),r,c);if(i>=3&&j%3===0)line(x,y,x+unit*.035,y+unit*.065,c,2+i*.25)}
   else {dot(x,y,r,c);if(i>=3&&j%3===0)line(x,y,x+unit*.05,y+unit*.025,c);if(i>=5&&j%5===0){ctx.strokeStyle=c;ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(x,y,unit*.08,unit*.028,phase*.2,0,Math.PI*2);ctx.stroke()}}
  }
  // Low-alpha border accents respond gently to accepted events, never brightness
  // or flash frequency proportional to combo. Reduced motion has no beat pulse.
  if(i>=4){ctx.globalAlpha=alpha(i)*.55;ctx.strokeStyle=colors[i%3];ctx.lineWidth=2;ctx.strokeRect(unit*.013*i,unit*.013*i,w-unit*.026*i,h-unit*.026*i)}
 }
 if(energy>0&&!reduced){ctx.globalAlpha=.08*intensity*s.pulse;ctx.strokeStyle=colors[1];ctx.lineWidth=Math.max(1,unit*.004);ctx.strokeRect(4,4,w-8,h-8)}
 ctx.globalAlpha=1;ctx.restore();
}
function artLoader(uri){const cache=new Map();return id=>{if(!cache.has(id)&&typeof Image==="function"){const src=uri(id);if(typeof src==="string"&&(/^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(src)||src.startsWith("/assets/production-art/"))){const img=new Image();img.src=src;cache.set(id,img)}}return cache.get(id)||null}}
return Object.freeze({KEY,TIERS,LABELS,WORLDS,INTENSITIES,clean,load,tier,level,timeout,create,createGuided,drawScene,artLoader});
}
if(typeof module==='object'&&module.exports)module.exports=BeatBoxFlowFactory();
