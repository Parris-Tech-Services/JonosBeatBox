"use strict";
const fs=require("node:fs"),path=require("node:path");
async function run(lab,tutor,check){
 const ok=(x,m)=>{if(!x)throw Error(m||"assertion failed")},eq=(a,b)=>ok(Object.is(a,b),"expected "+b+", got "+a);
 const scripts=s=>[...s.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]),L=scripts(lab),T=scripts(tutor);
 check("all musical page scripts compile",()=>{eq(L.length,2);eq(T.length,1);[...L,...T].forEach(s=>new Function(s))});
 const part=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);if(i<0||j<=i)throw Error("Changed anchor "+a);return s.slice(i,j)};
 const core={exports:{}};new Function("module",L[1].slice(0,L[1].indexOf("function createBeatDetector")))(core);const P=core.exports;
 check("kit lanes preserved",()=>ok(["low","tom","mid","high"].every(x=>P.LANES.includes(x))));
 check("overlap maximises matched beats",()=>{const p={events:[{beat:0,lane:"low"},{beat:.5,lane:"low"}]},h=[{ms:-90,lane:"low"},{ms:70,lane:"low"}];eq(P.judge(p,h,200,true,100).matched,2);eq(P.judge(p,h.reverse(),200,true,100).matched,2)});
 check("strict simultaneous lanes",()=>{const p={events:[{beat:0,lane:"tom"},{beat:0,lane:"mid"}]},h=[{ms:3,lane:"mid"},{ms:-3,lane:"tom"}];eq(P.judge(p,h,120,true).matched,2);eq(P.judge(p,[h[0],h[0]],120,true).matched,1)});
 check("empty pattern safe",()=>eq(P.judge({events:[]},[],120).score,0));
 for(const g of P.GAMES)for(let l=1;l<=5;l++)check(g+" difficulty "+l,()=>{const p=P.challenge(g,l,18),h=p.events.map(e=>({ms:e.beat*500,lane:e.lane}));eq(P.judge(p,h,120,true).score,100);eq(P.judge(p,[],120,true).missed,h.length);eq(P.judge(p,[...h,...h],120,true).extras,h.length)});
 for(const g of P.GENRES)for(let s=0;s<4;s++)for(let b=0;b<4;b++)for(let d=0;d<3;d++)check(g+" section "+s+" bar "+b+" density "+d,()=>{const a=P.bandBar(g,s,b,d);ok(a.length&&a.every(e=>e.beat>=0&&e.beat<4&&e.duration>0&&e.beat+e.duration<=4.00001&&e.note>=0&&e.note<=127&&e.velocity>0&&e.velocity<=1));ok(a.some(e=>e.track==="bass"));ok(a.some(e=>e.track==="keys"));eq(JSON.stringify(a),JSON.stringify(P.bandBar(g,s,b,d)))});
 for(const g of P.GENRES)check(g+" distinct sections",()=>eq(new Set([1,2,3].map(s=>JSON.stringify([0,1,2,3].map(b=>P.bandBar(g,s,b,2))))).size,3));
 let now=0,notes=[],timers=new Map(),nextId=0;
 const controls=new Map(),el=id=>{if(!controls.has(id))controls.set(id,{value:"",checked:false,textContent:"",disabled:false,querySelectorAll:()=>[]});return controls.get(id)};
 for(const [id,v] of Object.entries({"pg-tempo":"120","pg-genre":"Funk","pg-density":"2","pg-mode":"jam","pg-theme":"0","pg-stage":"1"}))el(id).value=v;
 el("pg-guide").checked=true;
 const stage={hit(){},update(){},draw(){},stats:()=>({energy:P.LANES.map(()=>0)})};
 const f=part(L[1],"function bandDisplay(","function map()")+part(L[1],"function halt()","function stopMic()")+part(L[1],"function scheduleBand()","const padByLane")+part(L[1],"function hit(lane","P.STAGES.forEach");
 const api=new Function("P","el","clock","tone","setInterval","clearInterval","stage","document","requestAnimationFrame",[
 'let active=null,view="jam",selectedSection=0,generation=0,voices=new Set(),p={jam:0},raf=0,last=0;const sections=["Intro","Verse","Chorus","Bridge"],padByLane=new Map(),flashTimers=new Map(),canvas={width:650,height:380},context={},bpm=()=>+el("pg-tempo").value,msg=()=>{},cue=()=>{},save=()=>{},map=()=>{},audioReady=async()=>{};const flowBreak=()=>{},flowAccept=()=>{},flowJudgeRound=()=>{},flowNow=()=>clock()*1000,flowUpdate=()=>{},flow={tick:()=>({intensity:"off"})},cqStop=()=>{},cqDraw=()=>{},cqTick=()=>{},cqPaint=()=>{},cqHit=()=>{};let cal=null;',
 f,'return {startBand,halt,scheduleBand,paint,hit,state:()=>active};'
 ].join("\n"))(P,el,()=>now,(note,t,dur,vel,type)=>notes.push({note,t,dur,vel,type}),(fn)=>{timers.set(++nextId,fn);return nextId},id=>timers.delete(id),stage,{hidden:false,querySelectorAll:()=>[]},()=>1);
 const advance=ms=>{const until=now+ms/1000;while(now<until-1e-8){now=Math.min(until,now+.025);for(const f of timers.values())f();api.paint(now*1000)}};
 for(const mode of ["jam","follow","fill","leader"]){
  el("pg-mode").value=mode;await api.startBand();
  check(mode+" initial transport",()=>{eq(api.state().mode,mode);eq(api.state().wait,mode==="leader");ok(el("pg-band-state").textContent.includes(mode==="leader"?"Your turn":"Count-in"))});
  if(mode==="leader"){advance(250);api.hit("tom")}
  advance(2400);
  check(mode+" audio-clock display",()=>{ok(notes.length>4);ok(el("pg-band-state").textContent.startsWith("Playing"));ok(["1","2","3","4"].includes(el("pg-band-beat").textContent));eq(api.state().wait,false)});
  advance(8200);
  check(mode+" section or fill",()=>{if(mode==="fill"||mode==="leader"){eq(api.state().wait,true);ok(el("pg-band-state").textContent.includes("Your turn"));api.hit("low");advance(500);eq(api.state().wait,false)}else{ok(el("pg-band-title").textContent.includes(" · "));ok(api.state().visualChanges.length<=2)}});
  api.halt();const n=notes.length;advance(500);
  check(mode+" stop",()=>{eq(timers.size,0);eq(notes.length,n);eq(el("pg-band-state").textContent,"Ready when you are")});
 }
 let ms=0,stops=0,restTimers=new Map(),restId=0;el("practice-minutes").value="5";
 const pApi=new Function("$","performance","setInterval","clearInterval","stopMic",
 'let playing=false;'+part(T[0],"let practiceElapsed=0","function pause(){")+
 'function pause(){practicePause();playing=false}return {begin(){playing=true;practiceBegin()},pause,update:practiceUpdate,reset:practiceReset,time:practiceTime,playing:()=>playing,rest:()=>practiceRestUntil};'
 )(el,{now:()=>ms},fn=>{restTimers.set(++restId,fn);return restId},id=>restTimers.delete(id),()=>stops++);
 pApi.begin();ms=120000;pApi.pause();ms=180000;check("active time only",()=>eq(pApi.time(),120000));
 pApi.begin();ms=359999;pApi.update();check("no premature break",()=>eq(pApi.playing(),true));
 ms=360000;pApi.update();check("break pauses and releases mic",()=>{eq(pApi.playing(),false);eq(stops,1);eq(el("play").disabled,true);eq(restTimers.size,1);ok(el("practice-reminder").textContent.includes("60 seconds"))});
 ms=420000;pApi.update();check("rest never autostarts",()=>{eq(pApi.playing(),false);eq(el("play").disabled,false);eq(restTimers.size,0);eq(pApi.rest(),0)});
 pApi.reset();el("practice-minutes").value="0";pApi.begin();ms+=1000000;pApi.update();check("off mode uninterrupted",()=>eq(pApi.playing(),true));
 check("reset and honest safety wording",()=>{pApi.reset();eq(pApi.time(),0);ok(tutor.includes("does not measure sound levels"))});
}
if(require.main===module){const base=path.resolve(__dirname,"..");let n=0;run(fs.readFileSync(path.join(base,"beat-lab.html"),"utf8"),fs.readFileSync(path.join(base,"drum-tutor.html"),"utf8"),(name,fn)=>{fn();n++;console.log("PASS "+name)}).then(()=>console.log(n+" checks passed"),e=>{console.error(e);process.exitCode=1})}
module.exports=run;
