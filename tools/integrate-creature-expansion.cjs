"use strict";
const {ROSTER,expansionFactory}=require("../modules/creature-expansion.js");
function integrate(source,catalog,data,factory){
 const marker="/* Creature Quest expanded roster v1 */";if(source.includes(marker))return integrateArena(source,data.arena);
 const replace=(a,b)=>{if(source.split(a).length!==2)throw Error("Changed expansion anchor "+a.slice(0,90));source=source.replace(a,()=>b)};
 const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
 if(!catalog.every(c=>typeof data[c.id]==="string"&&/^iVBORw0KGgo[A-Za-z0-9+/=]+$/.test(data[c.id])))throw Error("Missing verified PNG data");
 // Retain the existing tested timing and storage engine, replacing only catalog eligibility and family lookup.
 replace('chain=["rockitten","rockat","jemuar"]','chain=[]');
 replace('function available(state,flowXp,id){return ids.has(id)&&ids.get(id).need<=progress(state,flowXp)}','function available(state,flowXp,id){return CEX.unlocked(ids.get(id),progress(state,flowXp),cqMissions())}');
 replace('function evolution(state,flowXp){const current=selected(state,flowXp),i=chain.indexOf(current),next=i>=0&&i<chain.length-1?ids.get(chain[i+1]):null;return next?{id:next.id,name:next.name,remaining:Math.max(0,next.need-progress(state,flowXp)),ready:available(state,flowXp,next.id)}:null}','function evolution(state,flowXp){return CEX.next(ids.get(selected(state,flowXp)),progress(state,flowXp),cqMissions())}');
 const match=source.match(/\}\)\(\[\{"id":"rockitten"[\s\S]*?\]\),cqImages=\{[\s\S]*?\},cqCache=new Map\(\);/g);if(!match||match.length!==1)throw Error("Catalog anchor changed");
 replace(match[0],"} )("+JSON.stringify(catalog)+"),cqImages="+JSON.stringify(data)+",cqCache=new Map();\n"+marker+"\nconst CEX=("+factory.toString()+")("+JSON.stringify(catalog)+");function cqMissions(){return CEX.facts(p)}");
 const start=source.indexOf('<div class="cq-grid">'),end=source.indexOf('</div><label class="pg-row"><input id="cq-show-stage"',start);if(start<0||end<0)throw Error("Grid changed");
 const cards=catalog.map(c=>`<button id="cq-${c.id}" class="cq-card" type="button" aria-pressed="false" disabled><span class="cq-sprite" aria-hidden="true" style="background-image:url(data:image/png;base64,${data[c.id]})"></span><strong>${esc(c.name)}</strong><small>${esc(c.element)} · form ${c.stage}</small><small id="cq-${c.id}-status">${c.need} XP</small></button>`).join("");
 source=source.slice(0,start)+`<div class="pg-row"><label>Habitat <select id="cq-filter"><option value="all">All worlds</option>${["Rhythm Forest","Neon City","Space Dome","Volcano Stage","Galaxy Arena"].map(w=>`<option>${w}</option>`).join("")}</select></label><button type="button" id="cq-encounter">Musical encounter</button></div><p class="pg-note" id="cq-codex"></p><div class="cq-grid">${cards}`+source.slice(end);
 replace("1 / 6 discovered","1 / "+catalog.length+" discovered");
 const a=source.indexOf("<summary>Tuxemon artwork credits</summary>"),b=source.indexOf("</details></section>",a);if(a<0||b<0)throw Error("Credits changed");
 source=source.slice(0,a)+`<summary>Creature encyclopaedia and artwork credits</summary><p class="pg-note">All sheets unchanged; front frame cropped for display. Original Tuxemon creators credited individually; CC BY-SA 4.0 except original Nut/Bolt CC0. Independent BeatBox game, no endorsement. Musical XP and habitats are BeatBox-specific.</p><ul class="pg-note">${catalog.map(c=>`<li><strong>${esc(c.name)}</strong> · ${esc(c.habitat)} · ${esc(c.element)} · ${esc(c.description)} ${c.next?"Next form: "+esc(catalog.find(n=>n.id===c.next).name)+". ":""}Discovery: ${c.need} XP${c.mission?" or "+c.mission.done+" world missions":""}. Artwork: ${esc(c.credit)} (${esc(c.license)}). Source: ${esc(c.source)}.</li>`).join("")}</ul><p class="pg-note">Upstream revision 30b0514c9d451343e23980ba5baef4fd4d7545e9 · creativecommons.org/licenses/by-sa/4.0/ · full sources in assets/tuxemon/ATTRIBUTION.md.</p>`+source.slice(b);
 replace('signature=[selected,total,cqSave.showOnStage].join(":")','signature=[selected,total,cqSave.showOnStage,el("cq-filter").value,cqMissions().join(",")].join(":")');
 replace('b.disabled=!unlocked;b.setAttribute("aria-pressed",String(c.id===selected));el("cq-"+c.id+"-status").textContent=c.id===selected?"Companion":unlocked?"Discovered":Math.max(0,c.need-total)+" XP to go"','b.hidden=!CEX.visible(c,el("cq-filter").value||"all");b.disabled=!unlocked;b.setAttribute("aria-pressed",String(c.id===selected));el("cq-"+c.id+"-status").textContent=c.id===selected?"Companion":CEX.requirement(c,total,cqMissions())');
 replace('el("cq-show-stage").checked=cqSave.showOnStage;','el("cq-show-stage").checked=cqSave.showOnStage;const info=CQ.catalog.find(c=>c.id===selected);el("cq-codex").textContent=info.name+" · "+info.element+" · "+info.habitat+" · form "+info.stage+". "+info.description;');
 replace('function cqInit(){for(const c of CQ.catalog)','function cqInit(){el("cq-filter").onchange=()=>cqPaint(true);el("cq-encounter").onclick=()=>{show("arcade");el("pg-game").value="echo";el("pg-level").value="1";msg("Musical encounter · listen and copy, then return to Creature Quest. No progress is lost.")};for(const c of CQ.catalog)');
 if(source.length>1950000)throw Error("Expanded page exceeds conservative limit");return integrateArena(source,data.arena);
}
function integrateArena(source,arena){
 const marker="/* Creature Quest dedicated arena v1 */";if(source.includes(marker))return source;
 if(typeof arena!=="string"||!/^UklGR[A-Za-z0-9+/=]+$/.test(arena))throw Error("Missing dedicated arena");
 const anchor="function cqDraw(){";
 if(source.split(anchor).length!==2)throw Error("Creature draw anchor changed");
 const code=marker+"\nconst cqArenaImage=typeof Image==='function'?new Image():null;if(cqArenaImage)cqArenaImage.src='data:image/webp;base64,"+arena+"';\nfunction cqArenaBackdrop(ctx,w,h,fallback){if(view!=='creatures'||!cqArenaImage?.complete||cqArenaImage.naturalWidth!==960||cqArenaImage.naturalHeight!==540){if(typeof fallback==='function')fallback(ctx,w,h);return false}ctx.save();try{ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';const scale=Math.min(w/960,h/540),dw=960*scale,dh=540*scale;ctx.fillStyle='#10152e';ctx.fillRect(0,0,w,h);ctx.drawImage(cqArenaImage,(w-dw)/2,(h-dh)/2,dw,dh);return true}finally{ctx.restore()}}\n";
 source=source.replace(anchor,()=>code+anchor);
 // Preserve the existing stage renderer and Flow callback for all other activities.
 const draw=/stage\.draw\(context,canvas\.width,canvas\.height,(?:\(\{copper:1,jade:2,"starlight-kit":4\}\)\[fs\.rewards\?\.equipped\?\.skin\]\?\?)?\+el\("pg-theme"\)\.value,\+el\("pg-stage"\)\.value,reduced,([^\n]*?)\);cqDraw\(\);/g;
 const matches=[...source.matchAll(draw)];if(matches.length!==1)throw Error("Stage background callback changed; reconcile with app owner");
 const old=matches[0][0],fallback=matches[0][1];
 source=source.replace(old,()=>old.replace(fallback,"(ctx,w,h)=>cqArenaBackdrop(ctx,w,h,"+fallback+")"));
 if(source.length>1950000)throw Error("Arena exceeds conservative page limit");return source;
}
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),crypto=require("node:crypto");
function assets(root){const data=Object.fromEntries(ROSTER.map(c=>{const b=fs.readFileSync(path.join(root,"assets/tuxemon",c.id+"-sheet.png"));if(crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")!==c.sha||b.readUInt32BE(16)!==128||b.readUInt32BE(20)!==88)throw Error("Asset mismatch "+c.id);return [c.id,b.toString("base64")]}));const b=fs.readFileSync(path.join(root,"assets/production-art/creature-quest-arena.webp"));if(crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")!=="a2c4d2dfcf1886044d9821254fc7f0be602cbc08"||b.toString("ascii",8,12)!=="WEBP")throw Error("Arena asset mismatch");data.arena=b.toString("base64");return data}
module.exports={integrate,integrateArena,assets};
if(require.main===module){const root=path.resolve(__dirname,".."),p=path.join(root,"beat-lab.html"),before=fs.readFileSync(p,"utf8"),after=integrate(before,ROSTER,assets(root),expansionFactory);for(const m of after.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);if(Buffer.byteLength(after)>1950000)throw Error("Payload");if(process.argv.includes("--apply"))fs.writeFileSync(p,after);else console.log("Dry run only; pass --apply after app lease handover");console.log(Buffer.byteLength(after)+" bytes; "+ROSTER.length+" forms")}
