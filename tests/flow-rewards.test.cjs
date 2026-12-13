"use strict";
const assert=require("node:assert/strict"),R=require("../modules/flow-rewards.js");
let n=0;function check(ok,label){assert.ok(ok,label);n++}
const empty={xp:0,best:0},all={xp:1000000,best:1000},ids=R.CATALOG.map(x=>x.id);
check(new Set(ids).size===ids.length,"unique identifiers");
check(R.SLOTS.length===5,"five cosmetic categories");
for(const item of R.CATALOG){
 check(item.preview.length===3&&item.preview.every(c=>/^#[0-9a-f]{6}$/i.test(c)),item.id+" preview");
 check(R.unlocked(item.id,{xp:item.xp,best:item.best}),item.id+" exact boundary");
 if(item.xp)check(!R.unlocked(item.id,{xp:item.xp-1,best:item.best}),item.id+" XP below");
 if(item.best)check(!R.unlocked(item.id,{xp:item.xp,best:item.best-1}),item.id+" streak below");
 const state=R.equip(null,all,item.slot,item.id);
 check(state.ok&&state.state.equipped[item.slot]===item.id,item.id+" equip");
 check(R.clean(JSON.parse(JSON.stringify(state.state)),all).equipped[item.slot]===item.id,item.id+" reload");
 check(R.reset(state.state,all,item.slot).equipped[item.slot]===R.DEFAULTS[item.slot],item.id+" scoped reset");
 if(item.xp||item.best){check(!R.equip(null,empty,item.slot,item.id).ok,item.id+" cannot equip locked");check(R.clean(state.state,empty).equipped[item.slot]===R.DEFAULTS[item.slot],item.id+" fallback after progress reset")}
 check(!R.equip(null,all,item.slot==="skin"?"palette":"skin",item.id).ok,item.id+" wrong category");
}
const initial=R.clean(null,empty);
check(JSON.stringify(initial.equipped)===JSON.stringify(R.DEFAULTS),"fresh defaults");
check(R.list(initial,empty).filter(x=>x.unlocked).length===4,"all core cosmetics available");
check(R.list(initial,all).every(x=>x.unlocked),"all cosmetic rewards attainable");
const a=R.equip(initial,all,"skin","jade").state,b=R.equip(a,all,"palette","midnight").state;
check(b.equipped.skin==="jade"&&b.equipped.palette==="midnight","independent slots");
check(R.reset(b,all,"skin").equipped.palette==="midnight","reset scope");
check(R.equip(null,all,"badge",null).ok,"optional badge removal");
check(R.newlyUnlocked(empty,{xp:5,best:1}).join(",")==="first-beat","first milestone");
check(R.newlyUnlocked(all,all).length===0,"no repeat awards");
check(R.newlyUnlocked(all,empty).length===0,"no unlock when resetting");
check(!R.unlocked("unknown",all),"unknown ID");
check(!R.equip(null,all,"__proto__","classic").ok,"prototype property rejected");
check(R.clean({version:2,equipped:{skin:"jade"}},all).equipped.skin==="classic","unknown schema");
check(R.clean({version:1,equipped:{skin:"midnight",palette:99,badge:"missing"}},all).equipped.skin==="classic","corrupt values");
check(!R.unlocked("jade",{xp:"900",best:100}),"numeric strings rejected");
check(!R.unlocked("jade",{xp:Infinity,best:100}),"infinite XP rejected");
const save={version:1,xp:1234,best:50,intensity:"gentle",world:3,unrelated:{keep:true}};
const next=R.withRewards(save,b);
check(next.xp===save.xp&&next.best===save.best&&next.world===save.world&&next.unrelated===save.unrelated,"host record preserved");
check(!("rewards" in save)&&next.rewards.equipped.skin==="jade","no mutation");
check(R.withRewards(next,R.reset(next.rewards,next)).xp===save.xp,"cosmetic reset never erases XP");
console.log(n+" cosmetic reward checks passed");
