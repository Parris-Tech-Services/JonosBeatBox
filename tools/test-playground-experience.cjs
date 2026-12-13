"use strict";
// Deterministic model and actual inline sequencer regression; no browser claimed.
// Run: node tools/test-playground-experience.cjs
const fs=require("node:fs"),path=require("node:path");
async function run(P,html,check){
 const eq=(a,b)=>{if(!Object.is(a,b))throw Error("Expected "+b+", got "+a)},ok=x=>{if(!x)throw Error("Assertion failed")};
 for(const game of P.GAMES)for(let level=1;level<=5;level++)check(game+" L"+level+" signed timing",()=>{
  const p=P.challenge(game,level,8),targets=p.events.map(e=>({ms:e.beat*600,lane:e.lane})),early=targets.map(e=>({...e,ms:e.ms-50})),late=targets.map(e=>({...e,ms:e.ms+50}));
  const r=P.judge(p,targets,100,true,100),a=P.judge(p,early,100,true,100),b=P.judge(p,late,100,true,100),miss=P.judge(p,[],100,true,100);
  eq(r.onTime,p.events.length);eq(r.early,0);eq(r.late,0);eq(a.early,p.events.length);eq(b.late,p.events.length);eq(miss.missed,p.events.length);ok(P.coaching(a).includes("longer"));ok(P.coaching(b).includes("sooner"));ok(P.coaching(miss).includes("slower"));
 });
 let progress=P.cleanProgress(null);
 for(let z=0;z<5;z++)check(P.ZONES[z]+" progress",()=>{eq(P.worldProgress(progress,z).done,0);for(let i=0;i<3;i++){const id=z*3+i;ok(P.unlocked(progress,id));progress=P.record(progress,{matched:4,combo:4,stars:2},id);eq(P.worldProgress(progress,z).done,i+1)}eq(P.worldProgress(progress,z).stars,6);ok(P.worldProgress(progress,z).story.length>10)});
 check("five distinct original offline illustrations",()=>{const images=[...html.matchAll(/background-image:url\("data:image\/svg\+xml,([^"]+)"\)/g)].map(m=>decodeURIComponent(m[1]));eq(images.length,5);eq(new Set(images).size,5);ok(images.every(s=>s.startsWith("<svg")&&!/<(?:image|script|foreignObject)\b/i.test(s)))});
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);eq(scripts.length,2);scripts.forEach(s=>new Function(s));
 let focused=null,store={},events={},sounds=0,downloaded=null;
 class E{constructor(tag="div"){this.tagName=tag.toUpperCase();this.children=[];this.dataset={};this.attrs={};this.value="";this.hidden=false;this.disabled=false;this.textContent="";this.className="";this.style={setProperty(){}};this.classList={toggle(){},remove(){}}}append(...a){this.children.push(...a)}setAttribute(k,v){this.attrs[k]=v}focus(){focused=this}click(){this.onclick?.()}}
 const ids={};for(const m of html.matchAll(/<([a-z][\w-]*)\b([^>]*\bid="([^"]+)"[^>]*)>/gi)){const [,tag,attrs,id]=m,el=ids[id]=new E(tag);el.value=attrs.match(/\bvalue="([^"]+)"/)?.[1]||""}
 const document={getElementById:id=>ids[id],createElement:t=>new E(t),addEventListener:(n,f)=>(events[n]??=[]).push(f)};
 const storage={getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=v}};
 const param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(){}});
 const node=()=>({type:"",frequency:param(),gain:param(),connect(){return this},disconnect(){},start(){sounds++},stop(){}});
 class AC{constructor(){this.sampleRate=48000;this.currentTime=0;this.destination={}}resume(){return Promise.resolve()}createGain(){return node()}createOscillator(){return node()}createBufferSource(){return node()}createBiquadFilter(){return node()}createBuffer(){return {getChannelData:()=>new Float32Array(11000)}}}
 class TestBlob{constructor(parts){this.parts=parts}async text(){return this.parts.join("")}}
 const win={AudioContext:AC,addEventListener(){}},url={createObjectURL(blob){downloaded=blob;return "blob:local"},revokeObjectURL(){}};
 const init=new Function("document","window","localStorage","performance","setInterval","clearInterval","requestAnimationFrame","cancelAnimationFrame","URL","Blob","setTimeout",scripts[0]+"\nreturn {state,cells,stop};");
 const api=init(document,win,storage,{now:()=>0},()=>1,()=>{},()=>1,()=>{},url,TestBlob,fn=>fn());
 const cell=api.cells[0][1];const flush=async()=>{for(let i=0;i<8;i++)await Promise.resolve()};
 check("64 labelled grid steps",()=>{eq(api.cells.length,4);eq(api.cells.flat().length,64);ok(cell.attrs["aria-label"].includes("Kick step 2"))});
 cell.onclick();await flush();check("note and persistence",()=>{eq(api.state().pattern[0][1],1);eq(cell.attrs["aria-pressed"],"true");eq(JSON.parse(store["jono-beat-lab-v1"]).pattern[0][1],1)});
 cell.onclick();await flush();check("accent",()=>{eq(api.state().pattern[0][1],2);ok(cell.attrs["aria-label"].includes("accent"))});
 cell.onclick();check("clear note",()=>eq(api.state().pattern[0][1],0));
 ids.undo.onclick();check("undo",()=>eq(api.state().pattern[0][1],2));
 cell.onkeydown({key:"ArrowRight",preventDefault(){}});check("arrow next step",()=>eq(focused,api.cells[0][2]));
 cell.onkeydown({key:"ArrowDown",preventDefault(){}});check("arrow next lane",()=>eq(focused,api.cells[1][1]));
 api.cells[0][0].onkeydown({key:"ArrowLeft",preventDefault(){}});check("arrow wraps",()=>eq(focused,api.cells[0][15]));
 ids.export.onclick();check("pattern export",()=>ok(downloaded));const exported=JSON.parse(await downloaded.text());eq(exported.pattern[0][1],2);
 ids.import.files=[{size:500,text:async()=>JSON.stringify({...exported,tempo:135})}];await ids.import.onchange();check("pattern import",()=>{eq(api.state().tempo,135);eq(api.state().pattern[0][1],2)});
 ids.import.files=[{size:500,text:async()=>JSON.stringify({...exported,pattern:[[]]})}];await ids.import.onchange();check("invalid import preserves pattern",()=>{eq(api.state().tempo,135);eq(api.state().pattern[0][1],2)});
 ids["pg-old"].hidden=true;const before=sounds;events.keydown[0]({key:"4",code:"Digit4",target:new E("body"),preventDefault(){}});await flush();check("hidden sequencer ignores pad shortcut",()=>eq(sounds,before));
 ids["pg-old"].hidden=false;events.keydown[0]({key:"4",code:"Digit4",target:new E("body"),preventDefault(){}});await flush();check("visible sequencer plays keyboard pad",()=>eq(sounds,before+1));
}
if(require.main===module){const P=require("../modules/playground.js"),html=fs.readFileSync(path.join(__dirname,"../beat-lab.html"),"utf8");let count=0;run(P,html,(name,fn)=>{fn();count++;console.log("PASS "+name)}).then(()=>console.log(count+" checks passed"),e=>{console.error(e);process.exitCode=1})}
module.exports=run;
