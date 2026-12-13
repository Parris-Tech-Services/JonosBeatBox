function BeatBoxRewardsFactory(){
"use strict";
// Cosmetic eligibility is derived exclusively from validated lifetime XP and
// personal best. No consumable currency, purchase, random draw or core lock.
const MAX=1000000000;
const CATALOG=Object.freeze([
 {id:"classic",slot:"skin",label:"Classic kit",xp:0,best:0,preview:["#293b55","#b6c5d5","#e4edf5"]},
 {id:"copper",slot:"skin",label:"Copper kit",xp:100,best:0,preview:["#684632","#bd8255","#e8b883"]},
 {id:"jade",slot:"skin",label:"Jade kit",xp:400,best:10,preview:["#174b41","#5eb39c","#c0dfba"]},
 {id:"starlight-kit",slot:"skin",label:"Starlight kit",xp:1600,best:35,preview:["#32335b","#8d9ac7","#e2d6f6"]},
 {id:"aurora",slot:"palette",label:"Aurora",xp:0,best:0,preview:["#64d9bd","#a89cda","#dbca8e"]},
 {id:"sunset",slot:"palette",label:"Sunset",xp:200,best:0,preview:["#cf8e70","#c17999","#e3cb91"]},
 {id:"midnight",slot:"palette",label:"Midnight",xp:900,best:20,preview:["#749bc6","#a6a1d5","#c3d2df"]},
 {id:"wildflower",slot:"palette",label:"Wildflower",xp:2500,best:50,preview:["#9cbe84","#c3a0ce","#dec98f"]},
 {id:"soft-glow",slot:"effect",label:"Soft glow",xp:0,best:0,preview:["#6ca8a2","#99b8bc","#b7cad2"]},
 {id:"petal-trail",slot:"effect",label:"Petal trail",xp:300,best:5,preview:["#aebd87","#c8a0b3","#d5bc92"]},
 {id:"constellation",slot:"effect",label:"Constellation",xp:1200,best:20,preview:["#8ba3cc","#b7b2df","#d8cb9d"]},
 {id:"comet-trail",slot:"effect",label:"Comet trail",xp:3600,best:100,preview:["#9bb4c9","#bb9dc7","#e0bc9d"]},
 {id:"first-beat",slot:"badge",label:"First beat",xp:5,best:1,preview:["#729f9a","#9abdb1","#d2dbb6"]},
 {id:"groove-badge",slot:"badge",label:"Groove finder",xp:50,best:10,preview:["#638fbc","#95b5d1","#c7d9e2"]},
 {id:"flow-badge",slot:"badge",label:"Flow explorer",xp:100,best:20,preview:["#927eb9","#b8a7d8","#d6c8e8"]},
 {id:"legend-badge",slot:"badge",label:"Legendary drummer",xp:250,best:50,preview:["#aa8a59","#c5ab75","#e3d4a7"]},
 {id:"ultimate-badge",slot:"badge",label:"Ultimate groove",xp:500,best:100,preview:["#779fbe","#b2a0ca","#d7c3a1"]},
 {id:"original",slot:"environment",label:"Original world",xp:0,best:0,preview:["#263752","#708ca7","#b6c8d7"]},
 {id:"twilight",slot:"environment",label:"Twilight atmosphere",xp:600,best:10,preview:["#423b65","#8a80b3","#c1b2d4"]},
 {id:"golden-hour",slot:"environment",label:"Golden-hour atmosphere",xp:1800,best:35,preview:["#72564b","#b88d68","#e1c498"]},
 {id:"moonlit",slot:"environment",label:"Moonlit atmosphere",xp:4900,best:100,preview:["#233953","#7c98bc","#ccd8e4"]}
].map(item=>Object.freeze({...item,preview:Object.freeze(item.preview)})));
const SLOTS=Object.freeze(["skin","palette","effect","badge","environment"]),DEFAULTS=Object.freeze({skin:"classic",palette:"aurora",effect:"soft-glow",badge:null,environment:"original"});
const byId=new Map(CATALOG.map(item=>[item.id,item]));
const int=n=>Number.isSafeInteger(n)&&n>=0?Math.min(MAX,n):0;
function facts(progress){return {xp:int(progress?.xp),best:int(progress?.best)}}
function unlocked(id,progress){const item=byId.get(id),p=facts(progress);return !!item&&p.xp>=item.xp&&p.best>=item.best}
function clean(raw,progress){const out={...DEFAULTS};if(raw?.version===1&&raw.equipped&&typeof raw.equipped==="object"){for(const slot of SLOTS){const id=raw.equipped[slot];if(byId.get(id)?.slot===slot&&unlocked(id,progress))out[slot]=id}}return {version:1,equipped:out}}
function equip(raw,progress,slot,id){const state=clean(raw,progress);if(!SLOTS.includes(slot))return {ok:false,state,reason:"Unknown cosmetic category"};if(id===null&&slot==="badge"){state.equipped.badge=null;return {ok:true,state}}const item=byId.get(id);if(!item||item.slot!==slot)return {ok:false,state,reason:"Invalid cosmetic for this category"};if(!unlocked(id,progress))return {ok:false,state,reason:"Not unlocked yet"};state.equipped[slot]=id;return {ok:true,state}}
function reset(raw,progress,slot=null){const state=clean(raw,progress);if(slot===null)return clean(null,progress);if(SLOTS.includes(slot))state.equipped[slot]=DEFAULTS[slot];return state}
function list(raw,progress){const state=clean(raw,progress),p=facts(progress);return CATALOG.map(item=>({...item,unlocked:unlocked(item.id,p),equipped:state.equipped[item.slot]===item.id,xpRemaining:Math.max(0,item.xp-p.xp),streakRemaining:Math.max(0,item.best-p.best)}))}
function newlyUnlocked(before,after){return CATALOG.filter(item=>!unlocked(item.id,before)&&unlocked(item.id,after)).map(item=>item.id)}
// Serialisable fragment for the existing Flow save; callers merge rather than
// replace the host record. Unknown fields, XP, and legacy save keys untouched.
function withRewards(record,state){if(!record||typeof record!=="object"||Array.isArray(record))throw Error("Invalid Flow save");return {...record,rewards:clean(state,record)}}
return Object.freeze({CATALOG,SLOTS,DEFAULTS,clean,unlocked,equip,reset,list,newlyUnlocked,withRewards});
}
function BeatBoxWorldLayersFactory(){
"use strict";
// Transparent, deterministic foreground-free accents. Existing world artwork
// is the backdrop. One invocation per host frame, no timers or audio work.
const NAMES=Object.freeze(["Rhythm Forest","Neon City","Space Dome","Volcano Stage","Galaxy Arena"]);
const LAYERS=Object.freeze({
 1:Object.freeze(["City lights","Holographic signs","Street light trails","Skyline equaliser","Electric arches","Festival skyline"]),
 2:Object.freeze(["Distant stars","Planet orbits","Comet trails","Aurora ribbons","Orbital systems","Celestial crown"]),
 3:Object.freeze(["Glowing fissures","Rising embers","Lava streams","Volcanic plume","Molten terraces","Ember crown"]),
 4:Object.freeze(["Star clusters","Constellations","Cosmic rings","Nebula ribbons","Spiral galaxies","Celestial celebration"])
});
const BUDGET=Object.freeze({gentle:.55,dynamic:.8,spectacular:1});
const clamp=(v,a,b)=>Math.min(b,Math.max(a,Number.isFinite(v)?v:a));
const TAU=Math.PI*2;
function draw(ctx,w,h,state,now=0,reduced=false){
 if(!ctx||!Number.isFinite(w)||!Number.isFinite(h)||w<32||h<32||!state||!LAYERS[state.world]||!BUDGET[state.intensity])return 0;
 const world=state.world,energy=clamp(reduced&&Number.isFinite(state.tier)?state.tier:state.energy,0,6);
 if(energy===0)return 0;
 const strength=BUDGET[state.intensity],u=Math.min(w,h),t=reduced?0:Math.max(0,Number.isFinite(now)?now:0)*.0005,pulse=reduced?0:clamp(state.pulse,0,1);
 let count=0;
 const wave=(i=0)=>Math.sin(t+i),x=v=>v*w,y=v=>v*h;
 const colors={1:["#7bcde1","#bc93d6","#e6c19c"],2:["#9cc8df","#b7a9dc","#a8d3c7"],3:["#dba17e","#dfbd95","#d58d7d"],4:["#bda4dc","#8dc9d8","#e2cb9c"]}[world];
 function dot(px,py,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x(px),y(py),Math.max(.5,u*r),0,TAU);ctx.fill();count++}
 function line(points,c,width=.003){if(points.length<2)return;ctx.beginPath();ctx.moveTo(x(points[0][0]),y(points[0][1]));for(let i=1;i<points.length;i++)ctx.lineTo(x(points[i][0]),y(points[i][1]));ctx.lineWidth=Math.max(.6,u*width);ctx.strokeStyle=c;ctx.stroke();count++}
 function ring(px,py,rx,ry,angle,c,width=.002){ctx.beginPath();ctx.ellipse(x(px),y(py),Math.max(.5,u*rx),Math.max(.5,u*ry),angle,0,TAU);ctx.strokeStyle=c;ctx.lineWidth=Math.max(.6,u*width);ctx.stroke();count++}
 function rect(px,py,pw,ph,c){ctx.fillStyle=c;ctx.fillRect(x(px),y(py),x(pw),y(ph));count++}
 function curve(a,b,c,d,col,width=.003){ctx.beginPath();ctx.moveTo(x(a[0]),y(a[1]));ctx.bezierCurveTo(x(b[0]),y(b[1]),x(c[0]),y(c[1]),x(d[0]),y(d[1]));ctx.strokeStyle=col;ctx.lineWidth=Math.max(.6,u*width);ctx.stroke();count++}
 function glow(px,py,r,c){const g=ctx.createRadialGradient(x(px),y(py),0,x(px),y(py),u*r);g.addColorStop(0,c);g.addColorStop(1,c+"00");ctx.fillStyle=g;ctx.beginPath();ctx.arc(x(px),y(py),u*r,0,TAU);ctx.fill();count++}
 function stars(n,seed=0){for(let j=0;j<n;j++){const px=((j*73+seed*29+7)%101)/101,py=.025+((j*39+seed*19)%97)/97*.20;dot(px,py,.0025+(j%3)*.001,colors[j%3])}}
 function side(j){return j%2===0?.045+((j*17)%17)*.009:.82+((j*13)%13)*.009}
 function edge(j){return j%2===0?.05+((j*37)%15)*.009:.82+((j*29)%15)*.009}
 function city(k){
  if(k===1){for(let b=0;b<8;b++){const px=edge(b),py=.26+(b%4)*.085;for(let r=0;r<4;r++)for(let c=0;c<2;c++)rect(px+c*.016,py+r*.026,.008,.012,colors[(b+r)%3])}}
  if(k===2){for(let j=0;j<4;j++){const px=j%2?.84:.07,py=.32+Math.floor(j/2)*.20,dy=reduced?0:wave(j)*.005;line([[px,py+dy],[px+.075,py+dy],[px+.075,py+.045+dy],[px,py+.045+dy],[px,py+dy]],colors[j%3],.004);line([[px+.01,py+.016+dy],[px+.063,py+.016+dy]],colors[(j+1)%3]);line([[px+.01,py+.029+dy],[px+.045,py+.029+dy]],colors[(j+2)%3])}}
  if(k===3){for(let j=0;j<3;j++){curve([.01,.86+j*.035],[.16,.76+j*.02],[.04,.58+j*.025],[.19,.42+j*.025],colors[j%3],.005);curve([.99,.86+j*.035],[.84,.76+j*.02],[.96,.58+j*.025],[.81,.42+j*.025],colors[j%3],.005)}}
  if(k===4){for(let j=0;j<30;j++){const v=.012+.048*(.5+.5*(reduced?Math.sin(j*.8):Math.sin(j*.8+t*.8))),px=.04+j*.031;rect(px,.205-v,.013,v,colors[j%3])}line([[.035,.21],[.965,.21]],colors[0])}
  if(k===5){for(let j=0;j<3;j++){curve([.02,.24-j*.035],[.23,-.02-j*.03],[.77,-.02-j*.03],[.98,.24-j*.035],colors[j%3],.003);for(let n=0;n<4;n++)dot(.08+n*.035,.25+j*.045,.004,colors[j%3])}}
  if(k===6){for(let j=0;j<11;j++){const px=.06+j*.088,py=.065+.016*Math.cos(j);ring(px,py,.016,.010,0,colors[j%3]);dot(px,py,.004,colors[(j+1)%3]);if(j<10)line([[px+.012,py],[px+.076,.065+.016*Math.cos(j+1)]],colors[2],.0018)}}
 }
 function space(k){
  if(k===1)stars(34,2);
  if(k===2){for(let j=0;j<3;j++){const px=[.11,.5,.88][j],py=[.33,.11,.34][j],a=t*.3+j*2;glow(px,py,.043,colors[j]);dot(px,py,.017,colors[j]);ring(px,py,.057,.019,-.27,colors[(j+1)%3]);dot(px+Math.cos(a)*.057*u/w,py+Math.sin(a)*.019*u/h,.005,colors[2])}}
  if(k===3){for(let j=0;j<4;j++){const px=.16+j*.23+(reduced?0:.012*wave(j)),py=.035+j%2*.06;line([[px,py],[px-.04,py+.031],[px-.09,py+.056]],colors[j%3],.003);dot(px,py,.005,colors[0])}}
  if(k===4){for(let j=0;j<4;j++){const d=reduced?0:wave(j*.6)*.012;curve([.01,.12+j*.018],[.27,-.015+d],[.62,.24+d],[.99,.06+j*.018],colors[j%3],.007)}}
  if(k===5){for(let j=0;j<2;j++){const px=j?.88:.12,py=.49;for(let i=0;i<3;i++){ring(px,py,.045+i*.019,.028+i*.011,i*.55,colors[i]);const a=t*.22+i*2;dot(px+Math.cos(a)*(.045+i*.019)*u/w,py+Math.sin(a)*(.028+i*.011)*u/h,.005,colors[i])}}}
  if(k===6){for(let j=0;j<9;j++){const px=.13+j*.092,py=.035+.105*Math.pow((j-4)/4,2);dot(px,py,.006,colors[j%3]);ring(px,py,.013,.013,0,colors[(j+1)%3]);if(j<8)line([[px,py],[px+.092,.035+.105*Math.pow((j-3)/4,2)]],colors[2],.002)}}
 }
 function volcano(k){
  if(k===1){for(let j=0;j<6;j++){const px=edge(j),py=.48+(j%3)*.10,sign=j%2?1:-1;line([[px,py],[px+sign*.035,py+.025],[px+sign*.015,py+.065],[px+sign*.06,py+.11]],colors[j%3],.005);line([[px+sign*.015,py+.065],[px-sign*.025,py+.09]],colors[1],.003)}}
  if(k===2){for(let j=0;j<30;j++){const px=edge(j)+(reduced?0:.012*wave(j)),py=.18+((j*29)%69)/100+(reduced?0:wave(j*.67)*.018);dot(px,py,.0035+j%3*.001,colors[j%3])}}
  if(k===3){for(let j=0;j<3;j++){const c=colors[j%3];curve([.05+j*.018,.35],[.22,.49+j*.03],[.015,.67],[.16+j*.018,.88],c,.012);curve([.95-j*.018,.35],[.78,.49+j*.03],[.985,.67],[.84-j*.018,.88],c,.012)}}
  if(k===4){for(let j=0;j<6;j++){const px=.36+j*.055,py=.17-(j%3)*.047,d=reduced?0:wave(j)*.014;glow(px+d,py,.046,colors[j%3]);curve([px-.05,py+.03],[px-.07,py-.06],[px+.045,py-.07],[px+.055,py-.025],colors[j%3],.006)}}
  if(k===5){for(let j=0;j<6;j++){const px=edge(j),py=.56+(j%3)*.09;line([[px-.025,py],[px+.015,py-.034],[px+.055,py-.02],[px+.08,py+.015],[px+.024,py+.038],[px-.025,py]],colors[0],.004);dot(px+.018,py,.006,colors[1])}}
  if(k===6){for(let j=0;j<13;j++){const px=.16+j*.056,py=.06+.13*Math.pow((j-6)/6,2);glow(px,py,.026,colors[j%3]);dot(px,py,.005,colors[(j+1)%3]);line([[px,py+.012],[px-.007,py+.027]],colors[2],.002)}}
 }
 function galaxy(k){
  if(k===1)stars(40,4);
  if(k===2){for(let j=0;j<3;j++){const px=.09+j*.35,py=.08+j%2*.05,points=[[px,py],[px+.045,py-.03],[px+.09,py+.035],[px+.15,py-.005],[px+.18,py+.045]];line(points,colors[j%3],.002);for(const p of points)dot(p[0],p[1],.005,colors[(j+1)%3])}}
  if(k===3){for(let j=0;j<4;j++){const px=j%2?.88:.12,py=.36+Math.floor(j/2)*.25;ring(px,py,.055,.027,-.55+j*.25,colors[j%3]);ring(px,py,.085,.037,-.55+j*.25,colors[(j+1)%3])}}
  if(k===4){for(let j=0;j<5;j++){const d=reduced?0:wave(j)*.008;curve([.01,.025+j*.034],[.34,.24+d],[.60,-.025+d],[.99,.15+j*.009],colors[j%3],.009);if(j<3)glow(.20+j*.30,.10+j%2*.05,.048,colors[j%3])}}
  if(k===5){for(let j=0;j<2;j++){const px=j?.87:.13,py=.47,angle=t*.16+j;dot(px,py,.011,colors[2]);for(let arm=0;arm<2;arm++){const pts=[];for(let n=0;n<=18;n++){const r=.006+n*.004,a=angle+arm*Math.PI+n*.32;pts.push([px+Math.cos(a)*r*u/w,py+Math.sin(a)*r*u/h*.65])}line(pts,colors[arm],.004);for(let n=4;n<pts.length;n+=5)dot(pts[n][0],pts[n][1],.004,colors[arm])}}}
  if(k===6){for(let j=0;j<11;j++){const px=.08+j*.084,py=.04+.12*Math.pow((j-5)/5,2);const c=colors[j%3];ring(px,py,.018,.010,-.28,c);line([[px-.006,py],[px+.006,py]],colors[2]);line([[px,py-.011],[px,py+.011]],colors[2]);dot(px,py,.004,c)}}
 }
 ctx.save();
 try{
  // Never paint the central kit or lower central note/cue region. All paths
  // are clipped to top 24% or outer 23% of the stage, with no full-screen wash.
  ctx.beginPath();ctx.rect(0,0,w,h*.24);ctx.rect(0,h*.24,w*.23,h*.76);ctx.rect(w*.77,h*.24,w*.23,h*.76);ctx.clip();
  ctx.globalCompositeOperation="source-over";ctx.lineCap="round";ctx.lineJoin="round";
  for(let k=1;k<=6;k++){
   const amount=clamp(energy-k+1,0,1);if(amount<=0)continue;
   ctx.globalAlpha=amount*strength*.30;
   [null,city,space,volcano,galaxy][world](k);
  }
  // Local accepted-hit accent only; capped opacity and no motion in reduced
  // mode. The central scene and base art are never pulsed.
  if(!reduced&&pulse>0&&energy>=1){ctx.globalAlpha=.065*strength*pulse;line([[.025,.28],[.025,.36]],colors[0],.004);line([[.975,.28],[.975,.36]],colors[0],.004)}
 }finally{ctx.restore()}
 return count;
}
return Object.freeze({NAMES,LAYERS,draw});
}
function BeatBoxFlowFactory(){
"use strict";
const Rewards=BeatBoxRewardsFactory(),WorldLayers=BeatBoxWorldLayersFactory();
const KEY="beatbox-flow-v1", MAX=1000000000, TIERS=Object.freeze([0,5,10,20,35,50,100]), LABELS=Object.freeze(["Ready","Awakening","Groove","Flow","Supercharged","Legendary","Ultimate"]), WORLDS=Object.freeze(["Rhythm Forest","Neon City","Space Dome","Volcano Stage","Galaxy Arena"]), INTENSITIES=Object.freeze(["off","gentle","dynamic","spectacular"]);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), integer=v=>Number.isSafeInteger(v)?clamp(v,0,MAX):0;
function clean(v){const out={version:1,xp:integer(v?.xp),best:integer(v?.best),intensity:INTENSITIES.includes(v?.intensity)?v.intensity:"off",world:Number.isInteger(v?.world)&&v.world>=0&&v.world<WORLDS.length?v.world:0};out.rewards=Rewards.clean(v?.rewards,out);return out}
function load(storage){try{const v=JSON.parse(storage?.getItem(KEY)||"null");return clean(v?.version===1?v:null)}catch{return clean(null)}}
function tier(n){let k=0;while(k<TIERS.length-1&&n>=TIERS[k+1])k++;return k}
function level(xp){xp=integer(xp);const index=Math.floor(Math.sqrt(xp/100)),start=100*index*index,end=100*(index+1)*(index+1);return {level:index+1,start,end,progress:(xp-start)/(end-start)}}
function timeout(bpm){return Number.isFinite(bpm)&&bpm>=40&&bpm<=240?clamp(2.1*60000/bpm,900,2800):1600}
function create(storage){
 let saved=load(storage),pending=0,record=saved.best,sessionXp=0,streak=0,lastId=-1,lastTime=0,deadline=Infinity,pausedAt=null,from=0,to=0,since=0,lastFlush=0,prefsDirty=false,rewardsDirty=false,restoreFloor=null,milestone=0,hitAt=-Infinity;
 const valid=t=>Number.isFinite(t)&&t>=lastTime;
 const energy=(t,reduced=false)=>reduced?to:from+(to-from)*clamp((t-since)/900,0,1);
 function target(v,t){if(v===to)return;from=energy(t);to=v;since=t}
 function advance(t){if(!valid(t))return false;if(pausedAt!==null)return false;lastTime=t;if(t>=deadline){streak=0;deadline=Infinity;target(0,t)}return true}
 function flush(t=lastTime,force=false){
  if(!pending&&!prefsDirty&&!rewardsDirty&&!restoreFloor&&record<=saved.best)return true;
  if(!force&&t-lastFlush<1000)return true;
  try{if(!storage?.setItem)return false;const latest=load(storage),next=clean({version:1,xp:Math.min(MAX,Math.max(restoreFloor?.xp??0,latest.xp)+pending),best:Math.max(latest.best,record,restoreFloor?.best??0),intensity:prefsDirty?saved.intensity:latest.intensity,world:prefsDirty?saved.world:latest.world,rewards:rewardsDirty?saved.rewards:latest.rewards});storage.setItem(KEY,JSON.stringify(next));saved=next;pending=0;prefsDirty=rewardsDirty=false;restoreFloor=null;lastFlush=t;return true}catch{return false}
 }
 function hit({at,id,bpm=0,guided=false,eligible=true}={}){
  if(!eligible||saved.intensity==="off"||!Number.isSafeInteger(id)||id<=lastId||!advance(at))return false;
  lastId=id;const before=tier(streak);streak=Math.min(MAX,streak+1);record=Math.max(record,streak);
  const add=Math.min(5,MAX-Math.max(saved.xp,restoreFloor?.xp??0)-pending);pending+=add;sessionXp=Math.min(MAX,sessionXp+add);hitAt=at;
  const k=tier(streak);if(k>before)milestone++;target(k,at);deadline=guided?Infinity:at+timeout(bpm);flush(at);return true
 }
 function breakAt(at){if(!advance(at))return false;streak=0;deadline=Infinity;target(0,at);return true}
 function reset(at){if(pausedAt!==null)resume(at);if(!breakAt(at))return false;sessionXp=0;return true}
 function pause(at){if(pausedAt!==null||!advance(at))return false;pausedAt=at;return true}
 function resume(at){if(pausedAt===null||!valid(at)||at<pausedAt)return false;const elapsed=at-pausedAt;if(Number.isFinite(deadline))deadline+=elapsed;since+=elapsed;if(Number.isFinite(hitAt))hitAt+=elapsed;pausedAt=null;lastTime=at;return true}
 function prefs(value,world,at,persist=true){if(!INTENSITIES.includes(value)||!Number.isInteger(world)||world<0||world>=WORLDS.length||!valid(at))return false;if(pausedAt!==null)resume(at);if(value==="off"||saved.intensity==="off"||world!==saved.world)breakAt(at);saved={...saved,intensity:value,world};if(persist){prefsDirty=true;flush(at,true)}return true}
 function snapshot(at=lastTime,reduced=false){
  const t=pausedAt??Math.max(lastTime,Number.isFinite(at)?at:lastTime),k=tier(streak),next=TIERS[k+1]??null,xp=Math.min(MAX,Math.max(restoreFloor?.xp??0,saved.xp)+pending);
  return {streak,best:Math.max(record,saved.best),tier:k,label:LABELS[k],next,progress:next===null?1:(streak-TIERS[k])/(next-TIERS[k]),xp,sessionXp,level:level(xp),world:saved.world,intensity:saved.intensity,energy:saved.intensity==="off"?0:energy(t,reduced),pulse:reduced?0:clamp(1-(t-hitAt)/700,0,1),milestone,paused:pausedAt!==null,rewards:Rewards.clean(saved.rewards,{xp,best:Math.max(record,saved.best)})};
 }
 function equip(slot,id,at=lastTime){const p=snapshot(at),r=Rewards.equip(saved.rewards,p,slot,id);if(!r.ok)return false;saved={...saved,rewards:r.state};rewardsDirty=true;flush(at,true);return true}
 function resetRewards(at=lastTime){saved={...saved,rewards:Rewards.reset(saved.rewards,snapshot(at))};rewardsDirty=true;return flush(at,true)}
 function exportProgress(){const p=snapshot();return JSON.stringify({type:"beatbox-flow-backup",version:1,progress:clean({...saved,xp:p.xp,best:p.best})},null,2)}
 function importProgress(raw,at=lastTime){try{if(typeof raw!=="string"||raw.length>16000)return false;const b=JSON.parse(raw),v=b.progress;if(b.type!=="beatbox-flow-backup"||b.version!==1||v?.version!==1||!Number.isSafeInteger(v.xp)||v.xp<0||v.xp>MAX||!Number.isSafeInteger(v.best)||v.best<0||v.best>MAX)return false;const p=snapshot(at);restoreFloor={xp:Math.max(saved.xp,restoreFloor?.xp??0,v.xp-pending),best:Math.max(p.best,v.best)};record=restoreFloor.best;saved={...saved,rewards:Rewards.clean(v.rewards,{xp:Math.min(MAX,restoreFloor.xp+pending),best:restoreFloor.best})};rewardsDirty=true;flush(at,true);return true}catch{return false}}
 function discard(){saved=clean(null);pending=record=sessionXp=streak=milestone=from=to=0;deadline=Infinity;pausedAt=null;prefsDirty=rewardsDirty=false;restoreFloor=null;hitAt=-Infinity;since=lastTime}
 return {hit,breakAt,reset,pause,resume,prefs,flush,discard,equip,resetRewards,exportProgress,importProgress,tick(at,reduced){advance(at);flush(at);return snapshot(at,reduced)},snapshot};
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
function drawRewardDecor(ctx,w,h,s,reduced){
 const e=s.rewards?.equipped;if(!e)return;
 const find=id=>Rewards.CATALOG.find(i=>i.id===id);
 const env=find(e.environment),palette=find(e.palette),effect=find(e.effect),u=Math.min(w,h);
 ctx.save();try{
 // Optional appearance is static and local, never a full-screen tint.
 if(env&&env.id!=="original"){ctx.globalAlpha=.20;ctx.fillStyle=env.preview[0];for(const x of [0,w-u*.035])ctx.fillRect(x,0,u*.035,h);ctx.strokeStyle=env.preview[1];ctx.lineWidth=2;ctx.strokeRect(3,3,w-6,h-6)}
 if(palette&&palette.id!=="aurora"){ctx.globalAlpha=.24;for(let i=0;i<3;i++){ctx.fillStyle=palette.preview[i];ctx.fillRect(8+i*10,8,7,3);ctx.fillRect(w-15-i*10,8,7,3)}}
 if(effect&&effect.id!=="soft-glow"&&s.energy>0){
  ctx.globalAlpha=.19*Math.min(1,s.energy/2);ctx.strokeStyle=effect.preview[0];ctx.fillStyle=effect.preview[1];ctx.lineWidth=Math.max(1,u*.002);
  for(let i=0;i<6;i++){const x=(i%2?.93:.07)*w,y=(.20+Math.floor(i/2)*.19)*h,r=u*.010;ctx.beginPath();
   if(effect.id==="petal-trail"){ctx.ellipse(x,y,r,r*.45,.6,0,Math.PI*2);ctx.fill()}
   else if(effect.id==="constellation"){ctx.moveTo(x-r,y);ctx.lineTo(x+r,y);ctx.moveTo(x,y-r);ctx.lineTo(x,y+r);ctx.stroke()}
   else{ctx.moveTo(x-r*2,y+r);ctx.lineTo(x,y);ctx.stroke();ctx.beginPath();ctx.arc(x,y,r*.45,0,Math.PI*2);ctx.fill()}
  }
 }
 }finally{ctx.restore()}
}
function drawScene(ctx,w,h,s,now,reduced=false,art=null){
 if(!ctx||!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0||!s||s.intensity==="off")return;
 const world=clamp(s.world,0,4),energy=clamp(s.energy,0,6),intensity={gentle:.55,dynamic:.8,spectacular:1}[s.intensity]||0;
 const colors=[["#80caa0","#e3ce87","#a5c4b6"],["#62bdd8","#ba92d8","#daacdc"],["#9ac3dc","#c5b5e3","#8c9fca"],["#dca172","#de8c79","#d8bc8a"],["#b8a0df","#79c7df","#e2cb95"]][world];
 ctx.save();ctx.globalAlpha=1;ctx.fillStyle="#101a2b";ctx.fillRect(0,0,w,h);
 if(art?.complete&&art.naturalWidth>0&&art.naturalHeight>0){const scale=Math.max(w/art.naturalWidth,h/art.naturalHeight),iw=art.naturalWidth*scale,ih=art.naturalHeight*scale;ctx.drawImage(art,(w-iw)/2,(h-ih)/2,iw,ih);ctx.fillStyle="rgba(8,15,30,.26)";ctx.fillRect(0,0,w,h)}
 else{ctx.fillStyle=["#17382d","#182d46","#1a294a","#402b32","#292445"][world];ctx.fillRect(0,0,w,h);for(let i=0;i<7;i++){ctx.fillStyle=i%2?"#1c2d42":"#23384b";ctx.beginPath();ctx.moveTo(i*w/6-w*.12,h*.82);ctx.lineTo(i*w/6,h*(.28+(i%3)*.12));ctx.lineTo(i*w/6+w*.18,h*.82);ctx.closePath();ctx.fill()}}
 drawRewardDecor(ctx,w,h,s,reduced);
 if(world!==0){ctx.restore();WorldLayers.draw(ctx,w,h,{...s,energy,tier:Number.isFinite(s.tier)?s.tier:energy},now,reduced);return}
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
return Object.freeze({KEY,TIERS,LABELS,WORLDS,INTENSITIES,Rewards,clean,load,tier,level,timeout,create,createGuided,drawScene,artLoader});
}
if(typeof module==='object'&&module.exports)module.exports=BeatBoxFlowFactory();
