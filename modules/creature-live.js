"use strict";
const CREATURE_LIVE_CATALOG=[
  {
    "id": "rockitten",
    "name": "Rockitten",
    "element": "Earth",
    "world": "Rhythm Forest",
    "need": 0,
    "credit": "ShadowApex (design and sprites); Leo (face sprites); tamashihoshi (overland art)",
    "sha": "ba3ce58d55b8962bcb4a6ca333dbf2cde173f57c"
  },
  {
    "id": "lambert",
    "name": "Lambert",
    "element": "Wood",
    "world": "Rhythm Forest",
    "need": 40,
    "credit": "Sanglorian (design and sprites); Levaine and Chairry-Art (front sprite); Smiley-Fakemon, DevilDman and Bonny John (other art)",
    "sha": "a8c126a720358a05c5d58f8bfb39e6e80bd6babc"
  },
  {
    "id": "nut",
    "name": "Nut",
    "element": "Metal",
    "world": "Neon City",
    "need": 80,
    "credit": "TacoBot (original design and sprites, CC0); Sanglorian (face sprite tweaks)",
    "sha": "f963b71856fdfb546dc2b43f2538f25aefa3dab5"
  },
  {
    "id": "agnite",
    "name": "Agnite",
    "element": "Fire",
    "world": "Volcano Stage",
    "need": 120,
    "credit": "Leo (design); aviculor (front and face sprites); Sanglorian (back sprite); extyrannomon, Levaine and Chairry-Art (other art/sprites)",
    "sha": "f7be8658da0e759744dd0f24f147e2d3b88167d7"
  },
  {
    "id": "rockat",
    "name": "Rockat",
    "element": "Earth",
    "world": "Rhythm Forest",
    "need": 200,
    "credit": "Leo (design and sprites)",
    "sha": "d6fa5404aa02341c12a4a320239e007b2bb89e7f"
  },
  {
    "id": "jemuar",
    "name": "Jemuar",
    "element": "Earth / Cosmic",
    "world": "Galaxy Arena",
    "need": 320,
    "credit": "Leo (design); tamashihoshi (sprites); Sanglorian (back sprite and name); extyrannomon (other art)",
    "sha": "30b25ca0bc4bd18c95543905d8f392578cbc1a43"
  }
];
function CreatureLiveFactory(catalog){
 const KEY="beatbox-creature-quest-v1",MAX=1000000000,ids=new Map(catalog.map(c=>[c.id,c])),chain=["rockitten","rockat","jemuar"];
 const integer=(v,max=MAX)=>Number.isSafeInteger(v)&&v>=0?Math.min(v,max):0;
 function clean(raw){const r=raw?.version===1?raw:{};return {version:1,xp:integer(r.xp,1000000),rounds:integer(r.rounds,1000000),best:integer(r.best,8),selected:ids.has(r.selected)?r.selected:catalog[0].id,showOnStage:r.showOnStage===true}}
 function load(storage){try{return clean(JSON.parse(storage?.getItem(KEY)||"null"))}catch{return clean(null)}}
 function save(storage,state){try{if(!storage?.setItem)return false;storage.setItem(KEY,JSON.stringify(clean(state)));return true}catch{return false}}
 // Legacy preview is a creature-discovery floor, never a credit into Flow.
 function progress(state,flowXp){return Math.max(clean(state).xp*5,integer(flowXp))}
 function available(state,flowXp,id){return ids.has(id)&&ids.get(id).need<=progress(state,flowXp)}
 function selected(state,flowXp){const s=clean(state);return available(s,flowXp,s.selected)?s.selected:catalog[0].id}
 function select(state,flowXp,id){const s=clean(state);return available(s,flowXp,id)?{...s,selected:id}:s}
 function evolution(state,flowXp){const current=selected(state,flowXp),i=chain.indexOf(current),next=i>=0&&i<chain.length-1?ids.get(chain[i+1]):null;return next?{id:next.id,name:next.name,remaining:Math.max(0,next.need-progress(state,flowXp)),ready:available(state,flowXp,next.id)}:null}
 function start(now,bpm){if(!Number.isFinite(now)||!Number.isFinite(bpm)||bpm<50||bpm>160)throw Error("Invalid rhythm clock");const step=60000/bpm,targets=Array.from({length:8},(_,i)=>now+1200+i*step);return {targets,hit:Array(8).fill(false),settled:Array(8).fill(false),window:Math.min(180,step*.4),last:-Infinity,end:targets[7]+Math.min(180,step*.4)}}
 function tap(round,now){if(!round||!Number.isFinite(now)||now<round.last+65||now>round.end)return -1;const i=round.targets.findIndex((t,i)=>!round.hit[i]&&!round.settled[i]&&Math.abs(t-now)<=round.window);if(i<0)return -1;round.last=now;round.hit[i]=true;return i}
 function settle(round,now,onMiss){if(!round||!Number.isFinite(now))return false;for(let i=0;i<8;i++){if(!round.settled[i]&&now>round.targets[i]+round.window){round.settled[i]=true;if(!round.hit[i])onMiss(i)}}return now>round.end}
 function draw(ctx,img,w,h){if(!ctx||!img?.complete||img.naturalWidth!==128||img.naturalHeight!==88||!Number.isFinite(w)||!Number.isFinite(h)||w<100||h<100)return false;const size=Math.floor(Math.min(90,w*.15,h*.24));ctx.save();try{ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";ctx.imageSmoothingEnabled=false;ctx.drawImage(img,0,0,64,64,8,h-size-8,size,size);return true}finally{ctx.restore()}}
 return {KEY,catalog,clean,load,save,progress,available,selected,select,evolution,start,tap,settle,draw};
}
if(typeof module==="object"&&module.exports)module.exports={CreatureLiveFactory,CREATURE_LIVE_CATALOG};
