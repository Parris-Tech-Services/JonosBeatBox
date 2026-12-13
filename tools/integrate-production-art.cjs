"use strict";
const FILES={
  "welcome": "01-welcome-splash.webp",
  "home": "02-home-studio.webp",
  "kit": "03-master-kit.webp",
  "kick": "04-kick-hit.webp",
  "snare": "05-snare-hit.webp",
  "tomHigh": "06-high-tom-hit.webp",
  "tomMid": "07-mid-tom-hit.webp",
  "floor": "08-floor-tom-hit.webp",
  "hat": "09-hi-hat-hit.webp",
  "crash": "10-crash-hit.webp",
  "ride": "11-ride-hit.webp",
  "forest": "12-rhythm-forest-stage.webp"
};
function createRenderer(data,makeImage){
 const keys=["kit","kick","snare","tomHigh","tomMid","floor","hat","crash","ride","forest"],groups=[["kick"],["tomHigh","tomMid"],["floor"],["snare"],["hat","crash","ride"]],images={};
 for(const key of keys){if(data[key]){const image=makeImage();image.src="data:image/webp;base64,"+data[key];images[key]=image}}
 function ready(key){const img=images[key];return !!img&&img.complete&&img.naturalWidth===960&&img.naturalHeight===(key==="forest"?540:640)}
 function clamp(x){return Number.isFinite(x)?Math.max(0,Math.min(1,x)):0}
 function draw(ctx,w,h,energy,opts={}){
  if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0||!keys.slice(0,-1).every(ready)||(opts.forest&&!ready("forest")))return false;
  ctx.save();try{
   ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";
   let x,y,kw,kh;
   if(opts.forest){const s=Math.min(w/960,h/540),ox=(w-960*s)/2,oy=(h-540*s)/2;ctx.fillStyle="#080d18";ctx.fillRect(0,0,w,h);ctx.drawImage(images.forest,ox,oy,960*s,540*s);x=ox+210*s;y=oy+93*s;kw=540*s;kh=360*s}
   else{if(!opts.keepBackdrop){ctx.fillStyle="#101a2c";ctx.fillRect(0,0,w,h)}const s=Math.min(w*.9/960,h*.85/640);kw=960*s;kh=640*s;x=(w-kw)/2;y=h*.94-kh}
   ctx.drawImage(images.kit,x,y,kw,kh);
   if(!opts.reduced){for(let i=0;i<groups.length;i++){const v=clamp(energy?.[i]);if(v<.025)continue;ctx.globalAlpha=.66*v;for(const key of groups[i])ctx.drawImage(images[key],x,y,kw,kh)}}
   ctx.globalAlpha=1;const dim=1-clamp(opts.brightness??1);if(dim>0){ctx.globalAlpha=.82*dim;ctx.fillStyle="#080d18";ctx.fillRect(0,0,w,h)}
   return true;
  }finally{ctx.restore()}
 }
 return {draw,ready};
}
function integrate(page,source,data){
 const marker="/* BeatBox production artwork v1 */";
 if(source.includes(marker))return source;
 function once(a,b){if(source.split(a).length!==2)throw Error(page+": expected one anchor "+a.slice(0,100));source=source.replace(a,()=>b)}
 function need(key){const s=data[key];if(typeof s!=="string"||!/^UklGR[A-Za-z0-9+/=]+$/.test(s))throw Error("Invalid or missing WebP "+key);return s}
 const runtimeKeys=["kit","kick","snare","tomHigh","tomMid","floor","hat","crash","ride",...(page==="beat-lab.html"?["forest"]:[])];
 const payload=Object.fromEntries(runtimeKeys.map(k=>[k,need(k)]));
 const runtime="<script>"+marker+"\nif(typeof window!==\"undefined\"&&typeof Image!==\"undefined\")window.BeatBoxProductionArt=("+createRenderer.toString()+")("+JSON.stringify(payload)+",()=>new Image());\n</script>";
 if(page==="index.html"){
  const old=source.match(/<div id="invitation"><svg\b[\s\S]*?<\/svg>/g);if(!old||old.length!==1)throw Error("Home invitation anchor changed");
  once(old[0],'<div id="invitation"><div class="bb-production-welcome-art" aria-hidden="true"></div>');
  const css="\n"+marker+"\n#invitation{inset:0;justify-content:center;padding:32px 16px 12px;background:linear-gradient(90deg,#080d18e8 0%,#080d1890 45%,#080d184d 100%),url(data:image/webp;base64,"+need("home")+") center/cover no-repeat}.bb-production-welcome-art{width:min(70%,480px);aspect-ratio:16/6;max-height:45%;flex:none;background:url(data:image/webp;base64,"+need("welcome")+") center top/100% auto no-repeat;overflow:hidden}#invitation strong,#invitation span{background:#0b1324ed;padding:4px 12px;border-radius:8px;text-align:center}#invitation span{color:#e0ebff}@media(max-width:650px){.bb-production-welcome-art{width:min(95%,420px)}#invitation span{font-size:14px}}\n";
  const head=source.indexOf("</head>"),style=source.lastIndexOf("</style>",head);if(head<0||style<0)throw Error("Missing head stylesheet");source=source.slice(0,style)+css+source.slice(style);
  once("function drawStage(now){","function drawStage(now){\n  if(globalThis.BeatBoxProductionArt?.draw(ctx,W,H,[kitPulse.kick,kitPulse.tom,kitPulse.floor,kitPulse.snare,kitPulse.hats],{brightness:Number($(\"brightness\").value)/100,reduced:reduceMotion})){\n    for(const k of Object.keys(kitPulse))kitPulse[k]*=.9;\n    if($(\"mode\").value===\"drum-id\"){ctx.save();ctx.fillStyle=\"#eaf4ff\";ctx.textAlign=\"center\";ctx.font=\"bold 14px system-ui\";ctx.fillText(lastZone&&ZONES[lastZone]?ZONES[lastZone].n.toUpperCase()+\" · FAMILY ESTIMATE\":\"DRUM ID · FAMILY ESTIMATE\",W/2,24);ctx.restore()}\n    return;\n  }");
 }else if(page==="beat-lab.html"){
  once('STAGES=["Studio","Concert","Space Stage","Cyber Tunnel","Galaxy Arena"]','STAGES=["Studio","Concert","Space Stage","Cyber Tunnel","Galaxy Arena","Rhythm Forest"]');
  once('function createStage(){let energy=[0,0,0,0,0],','function createStage(){let artEnergy=[0,0,0,0,0],energy=[0,0,0,0,0],');
  once('if(i<0)return;energy[i]=1;','if(i<0)return;artEnergy[i]=1;energy[i]=1;');
  once('energy=energy.map(e=>e*Math.exp(-dt/900));','energy=energy.map(e=>e*Math.exp(-dt/900));artEnergy=reduced?[0,0,0,0,0]:artEnergy.map(e=>e*Math.exp(-dt/450));');
  const early='draw(ctx,w,h,theme=0,stage=1,reduced=false){if(!(w>0&&h>0))return;';
  once(early,early+'if(stage===5&&globalThis.BeatBoxProductionArt?.draw(ctx,w,h,artEnergy,{forest:true,reduced})){return;}');
  const hardware='// Hardware silhouettes, stands, drum shells and illuminated skins.';
  once(hardware,'if(stage!==5&&globalThis.BeatBoxProductionArt?.draw(ctx,w,h,artEnergy,{keepBackdrop:true,reduced})){ctx.globalAlpha=1;ctx.fillStyle="#eaf6ff";ctx.font="12px system-ui";ctx.textAlign="center";ctx.fillText(STAGES[stage]||STAGES[0],w/2,18);ctx.restore();return;}\n '+hardware);
  once('el("pg-stage").value=String(z)','el("pg-stage").value=String(z===0?5:z)');
  once('show("arcade");selectedMission=id;el("pg-game").value=m.game;','show("arcade");selectedMission=id;el("pg-stage").value=String(z===0?5:z);el("pg-game").value=m.game;');
 }else throw Error("Unrecognised page "+page);
 const first=source.indexOf("<script>");if(first<0)throw Error("Missing script");
 source=source.slice(0,first)+runtime+source.slice(first);
 if(source.length>1950000)throw Error(page+": conservative runtime payload cap exceeded");
 return source;
}
function verify(page,before,after,data){
 const check=(ok,m)=>{if(!ok)throw Error(page+": "+m)};
 const matches=(s,re)=>[...s.matchAll(re)].map(m=>m[0]).join("\n");
 check(integrate(page,after,data)===after,"not idempotent");
 for(const re of [/\bid="[^"]+"/g,/\bhref="[^"]+"/g,/<button\b[^>]*>/g,/<canvas\b[^>]*>/g])check(matches(before,re)===matches(after,re),"existing markup changed "+re);
 check(after.includes("BeatBoxProductionArt"),"runtime missing");
 check(after.length<1950000,"payload cap");
 check(!/https?:\/\//.test(after.slice(after.indexOf("<script>/* BeatBox production artwork v1 */"),after.indexOf("</script>",after.indexOf("<script>/* BeatBox production artwork v1 */")))),"external runtime URL");
 check(page==="index.html"?after.includes('FAMILY ESTIMATE'):after.includes('z===0?5:z')&&after.includes('artEnergy[i]=1'),"routing missing");
 return {page,characters:after.length,checks:9};
}
function loadAssets(root){const fs=require("node:fs"),path=require("node:path");return Object.fromEntries(Object.entries(FILES).map(([k,v])=>[k,fs.readFileSync(path.join(root,"assets/production-art",v)).toString("base64")]))}
module.exports={FILES,createRenderer,integrate,verify,loadAssets};
if(require.main===module){const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");const root=path.resolve(__dirname,".."),pages=process.argv.slice(2);if(!pages.length||pages.some(p=>!["index.html","beat-lab.html"].includes(p))||new Set(pages).size!==pages.length)throw Error("Specify claimed app page(s) explicitly");const data=loadAssets(root),pending=pages.map(page=>{const p=path.join(root,page),before=fs.readFileSync(p,"utf8"),after=integrate(page,before,data);for(const m of after.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1],{filename:page});console.log(verify(page,before,after,data));return {p,after}});for(const {p,after} of pending)fs.writeFileSync(p,after);}
