"use strict";
// Native Node: node tools/test-playground.cjs. Browser APIs are deterministic doubles.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const core=require("../modules/playground.js");
const html=fs.readFileSync(path.join(__dirname,"../beat-lab.html"),"utf8");
async function run(P,html,check){
 const eq=(a,b)=>{if(!Object.is(a,b))throw Error("Expected "+b+", got "+a)},ok=x=>{if(!x)throw Error("Assertion failed")};
 for(const game of P.GAMES)for(let level=1;level<=5;level++){
  const c=P.challenge(game,level,42),hits=c.events.map(e=>({ms:e.beat*500,lane:e.lane}));
  check("perfect and empty "+game+" L"+level,()=>{eq(P.judge(c,hits,120,true).stars,3);eq(P.judge(c,[],120).stars,0);ok(c.events.every(e=>e.beat<c.length))});
 }
 const wrong=P.challenge("echo",1),wrongHits=wrong.events.map(e=>({ms:e.beat*500,lane:P.LANES[(P.LANES.indexOf(e.lane)+1)%3]}));
 check("strict family score differs from timing only",()=>{eq(P.judge(wrong,wrongHits,120,true).matched,0);eq(P.judge(wrong,wrongHits,120,false).stars,3)});
 check("extras reduce score, duplicate hits do not match twice",()=>{const h=wrong.events.map(e=>({ms:e.beat*500,lane:e.lane}));const r=P.judge(wrong,[...h,...h],120,true);eq(r.matched,h.length);eq(r.extras,h.length);ok(r.score<100)});
 for(const genre of P.GENRES)for(let section=0;section<4;section++)check(genre+" "+section+" 3 densities",()=>{for(let d=0;d<3;d++){const events=P.bandBar(genre,section,0,d);ok(events.length>0&&events.every(e=>e.beat>=0&&e.beat<4&&e.note>=0&&e.note<=127))}});
 check("mute and solo routing",()=>{eq(P.audible("bass",{bass:true},""),false);eq(P.audible("keys",{},"bass"),false);eq(P.audible("bass",{},"bass"),true)});
 let progress=P.cleanProgress(null);
 for(let i=0;i<15;i++)check("adventure mission "+(i+1),()=>{ok(P.unlocked(progress,i));if(i<14)ok(!P.unlocked(progress,i+1));progress=P.record(progress,{matched:5,combo:5,stars:3},i,"echo");eq(progress.best[i],3)});
 check("boss can earn 20 beat combo and all worlds badge",()=>{const c=P.challenge("boss",5),h=c.events.map(e=>({ms:e.beat*500,lane:e.lane}));ok(P.judge(c,h,120).combo>=20);ok(P.badges(progress).find(x=>x[0]==="Drum Hero")[1]);eq(P.THEMES.length,5)});
 check("locked mission cannot be awarded out of order",()=>{const q=P.record(P.cleanProgress(null),{matched:5,combo:5,stars:3},5);eq(Object.keys(q.best).length,0)});
 const stage=P.createStage();for(let i=0;i<3000;i++){stage.hit(P.LANES[i%3]);stage.update(40,false)}
 check("bounded effects, reduced motion",()=>{ok(stage.stats().rings<=12&&stage.stats().particles<=64);stage.update(40,true);eq(stage.stats().rings,0);eq(stage.stats().particles,0)});
 // Minimal deterministic DOM/Canvas/Audio environment: exercise actual inline UI script.
 let now=0,nextId=1,frames=new Map(),timers=new Map(),timeouts=new Map(),scheduled=[],stopped=0,drawCalls=0,stored={},events={},micLevel=0,micTracks=0,originalStops=0;
 const grad={addColorStop(){}};const canvasCtx=new Proxy({}, {get:(o,k)=>o[k]||((k==="createLinearGradient"||k==="createRadialGradient")?()=>grad:(...args)=>{for(const n of args)if(typeof n==="number"&&!Number.isFinite(n))throw Error("Invalid canvas coordinate");drawCalls++}),set:(o,k,v)=>(o[k]=v,true)});
 class Element{constructor(tag="div"){this.tagName=tag.toUpperCase();this.children=[];this.dataset={};this.attributes={};this.style={};this.value="";this.checked=false;this.hidden=false;this.disabled=false;this.textContent="";this.className="";this.classList={toggle(){}};this.options=[];this.width=650;this.height=380;this.listeners={}}addEventListener(n,fn){(this.listeners[n]??=[]).push(fn)}append(...nodes){this.children.push(...nodes)}replaceChildren(...nodes){this.children=nodes}add(option){this.options.push(option);if(this.options.length===1)this.value=String(option.value)}setAttribute(k,v){this.attributes[k]=v}querySelectorAll(s){return this.children.filter(x=>x.tagName==="BUTTON")}getContext(){return canvasCtx}}
 const byId={};for(const m of html.matchAll(/<([a-z][\w-]*)\b([^>]*\bid="([^"]+)"[^>]*)>/gi)){const [,tag,attrs,id]=m,el=byId[id]=new Element(tag);el.value=attrs.match(/\bvalue="([^"]+)"/)?.[1]||"";el.checked=/\bchecked\b/.test(attrs);el.hidden=/\bhidden\b/.test(attrs)}
 for(const id of ["pg-game","pg-level","pg-genre","pg-density","pg-mode","pg-solo","pg-theme"]){const el=byId[id];const m=html.match(new RegExp('<select id="'+id+'">([\\s\\S]*?)<\\/select>'));for(const item of m[1].matchAll(/<option([^>]*)>([^<]+)<\/option>/g)){const v=item[1].match(/value="([^"]*)"/)?.[1]??item[2];el.add({value:v,text:item[2],disabled:/disabled/.test(item[1])});if(/selected/.test(item[1]))el.value=v}}
 const nav=[...html.matchAll(/<button data-tab="([^"]+)"/g)].map(m=>{const b=new Element("button");b.dataset.tab=m[1];return b}),pads=P.LANES.map(lane=>{const b=new Element("button");b.dataset.lane=lane;return b});
 const document={hidden:false,documentElement:new Element('html'),getElementById:id=>byId[id]||null,createElement:t=>new Element(t),querySelectorAll:s=>s.includes("pg-nav")?nav:s.includes("pg-pads")?pads:[],addEventListener:(n,f)=>(events[n]??=[]).push(f)};
 const localStorage={getItem:k=>stored[k]??null,setItem:(k,v)=>{stored[k]=v},removeItem:k=>{delete stored[k]}};
 const setInterval=(fn,ms)=>{const id=nextId++;timers.set(id,{fn,ms,next:now+ms});return id},clearInterval=id=>timers.delete(id);
 const setTimeout=(fn,ms)=>{const id=nextId++;timeouts.set(id,{fn,next:now+ms});return id},clearTimeout=id=>timeouts.delete(id);
 const requestAnimationFrame=fn=>{const id=nextId++;frames.set(id,fn);return id},cancelAnimationFrame=id=>frames.delete(id);
 const param=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}});
 class AC{constructor(){this.state="running";this.sampleRate=48000;this.destination={}}get currentTime(){return now/1000}resume(){return Promise.resolve()}close(){this.state="closed";return Promise.resolve()}createGain(){return {gain:param(),connect(){},disconnect(){}}}createDynamicsCompressor(){return {threshold:param(),ratio:param(),connect(){}}}createOscillator(){const o={frequency:param(),connect(){},disconnect(){},start:t=>scheduled.push({t,note:o.frequency.value}),stop:t=>{if(t===undefined){stopped++;o.onended?.()}}};return o}createMediaStreamSource(){return {connect(){}}}createAnalyser(){return {fftSize:1024,getFloatTimeDomainData:buf=>buf.fill(micLevel),getFloatFrequencyData:buf=>buf.fill(micLevel? -15:-120)}}}
 const track={stop(){micTracks--}};const navigator={mediaDevices:{async getUserMedia(){micTracks++;return {getTracks:()=>[track],getAudioTracks:()=>[track]}}}};
 const window={AudioContext:AC,localStorage,matchMedia:()=>({matches:false}),addEventListener:(n,f)=>(events[n]??=[]).push(f)};
 function advance(ms){const end=now+ms;while(now<end){now=Math.min(end,now+10);for(const [id,t] of [...timers])if(timers.has(id)&&t.next<=now){t.next+=t.ms;t.fn()}for(const [id,t] of [...timeouts])if(timeouts.has(id)&&t.next<=now){timeouts.delete(id);t.fn()}const f=[...frames.values()];frames.clear();f.forEach(cb=>cb(now))}}
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);eq(scripts.length,2);scripts.forEach(s=>new Function(s));
 const init=new Function("BeatBoxPlay","document","window","navigator","localStorage","performance","setInterval","clearInterval","setTimeout","clearTimeout","requestAnimationFrame","cancelAnimationFrame","Option","confirm","stop",scripts[1]);
 init(P,document,window,navigator,localStorage,{now:()=>now},setInterval,clearInterval,setTimeout,clearTimeout,requestAnimationFrame,cancelAnimationFrame,function(text,value){this.text=text;this.value=value},()=>true,()=>originalStops++);
 const api=window.__beatboxPlayground,el=id=>byId[id];const flush=async()=>{for(let i=0;i<5;i++)await Promise.resolve()};
 check("actual UI initialized and all five stages visible in selector",()=>{ok(api);eq(el("pg-stage").options.length,5);eq(el("pg-map").children.length,5);eq(el("pg-original")?.hidden??el("pg-old").hidden,false)});
 api.show("stage");api.hit("low");advance(80);check("stage hit draws and records local badge",()=>{ok(drawCalls>0);eq(api.progress().stage,1);ok(stored[P.PROGRESS_KEY])});
 el("pg-mic").onclick();await flush();advance(1700);check("fake mic calibrates",()=>{eq(micTracks,1);ok(el("pg-mic-state").textContent.includes("Listening"))});micLevel=.2;advance(50);micLevel=0;advance(60);check("fake onset produces current family feedback",()=>eq(el("pg-now").textContent,"SNARE"));
 api.show("arcade");check("switch stops mic and hides original sequencer",()=>{eq(micTracks,0);eq(el("pg-old").hidden,true);eq(api.state().view,"arcade")});
 el("pg-tempo").value="120";el("pg-game").value="echo";el("pg-level").value="1";const started=now;el("pg-start").onclick();await flush();const pat=P.challenge("echo",1,0),response=started+300+(pat.length+2)*500;advance(response-80-now);for(const e of pat.events){advance(response+e.beat*500-(e.beat===0?80:0)-now);api.hit(e.lane)}advance(response+pat.length*500+350-now);
 check("real arcade UI scores a perfect echo round with early first beat",()=>{ok(el("pg-score").textContent.includes("100%"));eq(api.progress().echo,1);eq(api.state().kind,null)});
 api.show("adventure");const first=el("pg-map").children[0].children[1];first.onclick();await flush();advance(100);check("adventure starts existing arcade",()=>eq(api.state().kind,"arcade"));api.halt();
 api.show("jam");el("pg-mode").value="jam";el("pg-tempo").value="120";el("pg-band").onclick();await flush();const before=scheduled.length;advance(8000);check("band schedules count-in and accompaniment",()=>{ok(scheduled.length>before+10);eq(api.state().kind,"band");ok(api.progress().jam>=1)});api.halt();const n=scheduled.length;advance(1000);check("stop cancels further band scheduling",()=>{eq(scheduled.length,n);ok(stopped>0)});
 el("pg-mode").value="leader";el("pg-band").onclick();await flush();advance(500);check("band leader waits for a hit",()=>eq(api.state().wait,true));api.hit("mid");advance(3000);check("hit launches band leader",()=>{eq(api.state().wait,false);ok(scheduled.length>n)});api.show("create");
 check("original sequencer preserved and no active playground session",()=>{eq(el("pg-old").hidden,false);eq(api.state().kind,null);eq(timers.size,0);ok(originalStops>0)});
}
let count=0;run(core,html,(name,fn)=>{fn();count++;console.log("PASS "+name)}).then(()=>console.log(count+" checks passed"),e=>{console.error(e);process.exitCode=1});
