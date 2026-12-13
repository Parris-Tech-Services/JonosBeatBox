"use strict";
const assert=require("node:assert/strict"),H=require("../modules/flow-hud.js");
let n=0;function check(v,m){assert.ok(v,m);n++}
const snap=(streak=0,extra={})=>{let tier=H.THRESHOLDS.filter(x=>x<=streak).length-1;const next=H.THRESHOLDS[tier+1]??null,xp=extra.xp??streak*5,i=Math.floor(Math.sqrt(xp/100)),start=100*i*i,end=100*(i+1)*(i+1);return {streak,best:streak,tier,next,progress:next===null?1:(streak-H.THRESHOLDS[tier])/(next-H.THRESHOLDS[tier]),xp,sessionXp:xp,level:{level:i+1,start,end,progress:(xp-start)/(end-start)},milestone:tier,intensity:"gentle",...extra}};
for(let hits=0;hits<=110;hits++){const s=snap(hits),m=H.model(s);check(m.streak===hits&&m.label===H.LABELS[s.tier],"tier label");check(m.tierPercent>=0&&m.tierPercent<=100,"tier bounded");check(m.levelPercent>=0&&m.levelPercent<=100,"level bounded");check(m.level===s.level.level,"level uses host engine");if(s.next)check(m.tierText.startsWith(String(s.next-hits)+" hits"),"remaining hits");}
check(H.model({streak:Infinity,xp:"bad",tier:99,level:{level:-1,progress:Infinity}}).streak===0,"bad snapshot safe");
check(H.model(snap(100)).tierPercent===100,"ultimate");
check(H.model(snap(20,{xp:1000000000})).levelText==="Maximum stored XP","max save");
const tr=H.tracker();check(tr.update(snap(0),0).notice==="","mount silent");
check(tr.update(snap(5),500).notice.includes("Awakening"),"first milestone");
check(tr.update(snap(6,{milestone:1}),600).notice.includes("Awakening"),"retain notice without repeat");
check(tr.update(snap(6,{milestone:1}),3000).notice==="","expires");
check(tr.update(snap(20),4000).notice.includes("Flow!")&&tr.update(snap(20),4001).notice.includes("Level 2"),"combined level and tier");
check(tr.update(snap(0,{xp:100,sessionXp:100,best:20,milestone:3}),4100).notice.includes("New personal best: 20"),"personal best once at break");
check(tr.update(snap(0,{xp:100,sessionXp:100,best:20,milestone:3}),7000).notice==="","best not repeated");
check(tr.update(snap(5,{xp:125,sessionXp:125,best:20,milestone:4}),7100).notice.includes("Awakening"),"new run milestone");
check(tr.update(snap(10,{xp:150,sessionXp:150,best:20,milestone:5,paused:true}),7200).notice==="","pause suppresses");
check(tr.update(snap(10,{xp:150,sessionXp:150,best:20,milestone:5}),8000).notice==="","resume no replay");
check(tr.update(snap(20,{xp:200,sessionXp:200,best:20,milestone:6}),8100,{active:false}).notice==="","hidden suppresses");
check(tr.update(snap(20,{xp:200,sessionXp:200,best:20,milestone:6}),8200).notice==="","hidden no replay");
check(tr.update(snap(0),8300).notice==="","privacy reset silent");
const already=H.tracker();check(already.update(snap(50),0).notice==="","mount existing progress silent");
class Node{constructor(tag){this.tag=tag;this.textContent="";this.value=0;this.dataset={};this.children=[];this.attrs={};this.hidden=false}append(...a){this.children.push(...a)}setAttribute(k,v){this.attrs[k]=v}remove(){this.removed=true}}
const doc={createElement:tag=>new Node(tag)},host=new Node("host");const ui=H.mount(host,doc),panel=ui.element;const walk=e=>[e,...e.children.flatMap(walk)];check(host.children.length===1&&panel.hidden,"mount hidden");
ui.update(snap(0),0);check(!panel.hidden,"enabled shown");
ui.update(snap(20),1000);const nodes=walk(panel);check(nodes.filter(e=>e.tag==="progress").length===2,"two real progress bars");check(nodes.filter(e=>e.attrs["aria-live"]).length===1,"one milestone live region");
check(nodes.some(e=>e.textContent==="20 · Flow"),"streak text");check(nodes.some(e=>e.textContent==="Level 2"),"level text");check(nodes.some(e=>e.textContent==="100 lifetime XP"),"lifetime text");
ui.update(snap(20,{paused:true}),1100);check(nodes.some(e=>e.textContent==="Paused · streak saved"),"pause copy");
ui.update(snap(20,{intensity:"off"}),1200);check(panel.hidden,"off hides");
ui.update(snap(20),1300,{active:false});check(panel.hidden,"inactive hides");
ui.destroy();check(panel.removed,"destroy");check(H.CSS.includes("forced-colors")&&H.CSS.includes("minmax(0,1fr)"),"responsive/accessibility CSS");
console.log(n+" Flow HUD checks passed");
