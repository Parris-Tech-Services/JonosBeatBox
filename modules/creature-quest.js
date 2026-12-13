"use strict";
const CATALOG=[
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
    "need": 8,
    "credit": "Sanglorian (design and sprites); Levaine and Chairry-Art (front sprite); Smiley-Fakemon, DevilDman and Bonny John (other art)",
    "sha": "a8c126a720358a05c5d58f8bfb39e6e80bd6babc"
  },
  {
    "id": "nut",
    "name": "Nut",
    "element": "Metal",
    "world": "Neon City",
    "need": 16,
    "credit": "TacoBot (original design and sprites, CC0); Sanglorian (face sprite tweaks)",
    "sha": "f963b71856fdfb546dc2b43f2538f25aefa3dab5"
  },
  {
    "id": "agnite",
    "name": "Agnite",
    "element": "Fire",
    "world": "Volcano Stage",
    "need": 24,
    "credit": "Leo (design); aviculor (front and face sprites); Sanglorian (back sprite); extyrannomon, Levaine and Chairry-Art (other art/sprites)",
    "sha": "f7be8658da0e759744dd0f24f147e2d3b88167d7"
  },
  {
    "id": "rockat",
    "name": "Rockat",
    "element": "Earth",
    "world": "Rhythm Forest",
    "need": 40,
    "credit": "Leo (design and sprites)",
    "sha": "d6fa5404aa02341c12a4a320239e007b2bb89e7f"
  },
  {
    "id": "jemuar",
    "name": "Jemuar",
    "element": "Earth / Cosmic",
    "world": "Galaxy Arena",
    "need": 64,
    "credit": "Leo (design); tamashihoshi (sprites); Sanglorian (back sprite and name); extyrannomon (other art)",
    "sha": "30b25ca0bc4bd18c95543905d8f392578cbc1a43"
  }
];
function createQuest(catalog){
 const limit=1000000,clampInt=(n,max=limit)=>Number.isSafeInteger(n)?Math.min(max,Math.max(0,n)):0;
 const unlocked=(xp)=>catalog.filter(c=>c.need<=xp);
 function clean(raw){const xp=clampInt(raw?.xp),rounds=clampInt(raw?.rounds),best=clampInt(raw?.best,8),selected=unlocked(xp).some(c=>c.id===raw?.selected)?raw.selected:catalog[0].id;return {version:1,xp,rounds,best,selected}}
 function start(state,now,bpm=90){if(!Number.isFinite(now)||!Number.isFinite(bpm)||bpm<60||bpm>120)throw Error("Invalid practice clock");const period=60000/bpm,targets=Array.from({length:8},(_,i)=>now+1000+i*period);return {id:clean(state).rounds+1,targets,hit:Array(8).fill(false),last:-Infinity,window:180,end:targets[7]+180,period}}
 function tap(round,now){if(!Number.isFinite(now)||now<round.last+65||now>round.end||now<round.targets[0]-round.window)return false;round.last=now;let index=-1,best=round.window+1;round.targets.forEach((t,i)=>{const delta=Math.abs(t-now);if(!round.hit[i]&&delta<best&&delta<=round.window){index=i;best=delta}});if(index<0)return false;round.hit[index]=true;return true}
 function finish(state,round,now){const s=clean(state);if(!Number.isFinite(now)||now<round.end||round.id!==s.rounds+1||s.rounds>=limit)return s;const score=round.hit.filter(Boolean).length;return clean({...s,rounds:round.id,xp:Math.min(limit,s.xp+score),best:Math.max(s.best,score)})}
 function select(state,id){const s=clean(state);return unlocked(s.xp).some(c=>c.id===id)?{...s,selected:id}:s}
 return {clean,unlocked,start,tap,finish,select};
}
if(typeof module==="object"&&module.exports)module.exports={CATALOG,createQuest};
