#!/usr/bin/env node
"use strict";
// Embed reviewed local artwork in the self-contained app. Do not change the updater allowlist.
const fs=require("node:fs"),path=require("node:path");
const names=["app","free-play","practice","create","arcade","jam-along","adventure","settings","help"];
const counts={"drum-tutor.html":7,"beat-lab.html":8,"index.html":9};
function integrate(page,s,icons){
 const marker="/* Generated BeatBox illustrations v1 */";
 if(s.includes(marker))return s;
 const img=(name,cls="bb-art")=>{const b=icons[name];if(!b||!/^UklGR[A-Za-z0-9+/=]+$/.test(b))throw Error("Invalid WebP "+name);return `<img class="${cls}" data-bb-art="${name}" src="data:image/webp;base64,${b}" width="256" height="256" alt="" aria-hidden="true" decoding="async">`};
 const replace=(a,b)=>{if(s.split(a).length!==2)throw Error(page+": expected exactly one "+a.slice(0,80));s=s.replace(a,b)};
 const re=(pattern,repl)=>{const a=s.match(pattern);if(!a)throw Error(page+": missing "+pattern);replace(a[0],repl(a[0],...a.slice(1)))};
 let css=`\n${marker}\n.bb-art{display:inline-block;object-fit:contain;flex:none;width:36px;height:36px;vertical-align:middle;pointer-events:none}.bb-brand-art{width:44px;height:44px;margin-right:8px}header h1:before{content:none!important}header h1 a{display:inline-flex;align-items:center;gap:0}\n`;
 if(page==="drum-tutor.html"){
  replace('<h1><a href="index.html">JONO\'S BEATBOX</a></h1>','<h1><a href="index.html">'+img("app","bb-art bb-brand-art")+'JONO\'S BEATBOX</a></h1>');
  replace('<a class="nav" href="index.html">Free Play</a>','<a class="nav" href="index.html">'+img("free-play")+'Free Play</a>');
  replace('<a class="nav" href="beat-lab.html">Playground</a>','<a class="nav" href="beat-lab.html">'+img("arcade")+'Playground</a>');
  replace('aria-pressed="true">Drum Tutor</button>','aria-pressed="true">'+img("practice")+'Drum Tutor</button>');
  replace('aria-pressed="false">Beat Creator</button>','aria-pressed="false">'+img("create")+'Beat Creator</button>');
  replace('<section class="hero"><div>','<section class="hero"><div class="bb-hero-art">'+img("practice","bb-art bb-practice-art")+img("create","bb-art bb-create-art")+'</div><div class="bb-hero-copy">');
  css+=`header .nav,header #tutor,header #creator{display:inline-flex;gap:6px;align-items:center}header .nav .bb-art,header button .bb-art{width:30px;height:30px}.bb-hero-art{flex:none}.bb-hero-art .bb-art{width:80px;height:80px}.bb-create-art{display:none}body:has(#creator[aria-pressed=true]) .bb-create-art{display:inline-block}body:has(#creator[aria-pressed=true]) .bb-practice-art{display:none}.bb-hero-copy{flex:1;min-width:0}header h1:after{margin-left:52px}@media(max-width:760px){.bb-hero-art .bb-art{width:60px;height:60px}header .nav,header #tutor,header #creator{padding:6px 9px}}\n`;
 }else if(page==="beat-lab.html"){
  replace('<span class="pg-logo" aria-hidden="true">◉</span>',img("app","bb-art bb-brand-art"));
  for(const [tab,name] of [["create","create"],["arcade","arcade"],["jam","jam-along"],["adventure","adventure"],["stage","free-play"]]){
   re(new RegExp(`(<button data-tab="${tab}"[^>]*>)<span class="pg-card-icon"><svg[\\s\\S]*?<\\/svg><\\/span>`),(_,start)=>start+img(name,"bb-art bb-card-art"));
  }
  const nav='<nav class="pg-top-nav" aria-label="BeatBox studios"><a href="index.html">Free Play</a><a href="drum-tutor.html">Drum Studio</a>';
  replace(nav,'<nav class="pg-top-nav" aria-label="BeatBox studios"><a href="index.html">'+img("free-play")+'Free Play</a><a href="drum-tutor.html">'+img("practice")+'Drum Studio</a>');
  css+=`#pg-nav .bb-card-art{width:60px;height:60px;flex-basis:60px}#pg-nav button{min-height:82px;gap:8px}#pg-nav button>span{min-width:0;overflow-wrap:anywhere}.pg-top-nav a{display:inline-flex;align-items:center;gap:5px}.pg-top-nav .bb-art{width:25px;height:25px}@media(max-width:1000px){#pg-nav .bb-card-art{width:44px;height:44px;flex-basis:44px}#pg-nav button{min-height:70px}}@media(max-width:760px){#pg-nav .bb-card-art{width:48px;height:48px;flex-basis:48px}#pg-nav button{min-height:68px}}\n`;
 }else if(page==="index.html"){
  replace('<h1><a href="index.html">JONO\'S BEATBOX</a></h1>','<h1><a href="index.html">'+img("app","bb-art bb-brand-art")+'JONO\'S BEATBOX</a></h1>');
  for(const [href,name] of [["#mic","free-play"],["drum-tutor.html","practice"],["beat-lab.html?activity=arcade","arcade"],["beat-lab.html?activity=jam","jam-along"],["beat-lab.html?activity=adventure","adventure"],["beat-lab.html","create"]]){
   const escaped=href.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
   re(new RegExp(`(<a href="${escaped}">)<svg[\\s\\S]*?<\\/svg>(?=<span>)`),(_,start)=>start+img(name,"bb-art bb-card-art"));
  }
  replace('<summary>Settings &amp; help</summary>','<summary>'+img("settings")+'Settings &amp; help '+img("help")+'</summary>');
  css+=`.activities .bb-card-art{width:64px;height:64px;flex-basis:64px}.activities a{gap:10px;padding:8px 12px}.activities a>span{min-width:0}.ux-settings summary .bb-art{width:28px;height:28px;margin:0 6px 0 0}.ux-settings summary .bb-art:last-child{margin-left:8px}header small{margin-left:52px}@media(max-width:800px){.activities .bb-card-art{width:44px;height:44px;flex-basis:44px}.activities a{gap:6px;padding:8px}}\n`;
 }else throw Error("Unrecognised page "+page);
 const end=s.lastIndexOf("</style>");if(end<0)throw Error("No stylesheet");
 return s.slice(0,end)+css+s.slice(end);
}
function verify(page,before,after,icons){
 const eq=(a,b,m)=>{if(a!==b)throw Error(page+": "+m)};
 eq((before.match(/<script\b[\s\S]*?<\/script>/g)||[]).join("\n"),(after.match(/<script\b[\s\S]*?<\/script>/g)||[]).join("\n"),"script changed");
 eq((before.match(/\bid="[^"]+"/g)||[]).join("\n"),(after.match(/\bid="[^"]+"/g)||[]).join("\n"),"IDs changed");
 eq((before.match(/\bhref="[^"]+"/g)||[]).join("\n"),(after.match(/\bhref="[^"]+"/g)||[]).join("\n"),"links changed");
 eq((before.match(/<button\b[^>]*>/g)||[]).join("\n"),(after.match(/<button\b[^>]*>/g)||[]).join("\n"),"buttons changed");
 eq(integrate(page,after,icons),after,"not idempotent");
 const matches=[...after.matchAll(/<img class="[^"]+" data-bb-art="([^"]+)" src="data:image\/webp;base64,([^"]+)" width="256" height="256" alt="" aria-hidden="true" decoding="async">/g)];
 eq(matches.length,counts[page],"wrong image count");
 for(const m of matches)eq(m[2],icons[m[1]],"incorrect embedded asset "+m[1]);
 if(after.length>1000000)throw Error("HTML size exceeds conservative limit");
 return {page,images:matches.length,characters:after.length,checks:7+matches.length};
}
if(require.main===module){const root=path.resolve(__dirname,"..");const pages=process.argv.slice(2);if(!pages.length)throw Error("Specify claimed HTML files explicitly");const icons=Object.fromEntries(names.map(n=>[n,fs.readFileSync(path.join(root,"assets/generated-icons",n+".webp")).toString("base64")]));const pending=pages.map(page=>{if(!Object.hasOwn(counts,page))throw Error("Unexpected page "+page);const file=path.join(root,page),before=fs.readFileSync(file,"utf8"),after=integrate(page,before,icons);console.log(verify(page,before,after,icons));return {file,after}});for(const x of pending)fs.writeFileSync(x.file,x.after)}
module.exports={integrate,verify};
