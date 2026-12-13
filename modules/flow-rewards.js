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
if(typeof module==='object'&&module.exports)module.exports=BeatBoxRewardsFactory();
