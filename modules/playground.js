/* Original BeatBox playground: deterministic games, music, progress and Canvas2D stage. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.BeatBoxPlay=api})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
const LANES=["low","mid","high"],GAMES=["echo","match","memory","reflex","boss"],GENRES=["Rock","Funk","Pop","Electronic","March"],ZONES=["Rhythm Forest","Neon City","Space Dome","Volcano Stage","Galaxy Arena"],STAGES=["Studio","Concert","Space Stage","Cyber Tunnel","Galaxy Arena"];
const THEMES=[["#56f0df","#af91ff","#ffce76"],["#ff835b","#ff456e","#ffd28a"],["#81f59b","#62b5ff","#d0ff86"],["#ff80d5","#75cfff","#fff283"],["#e2f4ff","#b9b5ff","#ffe6a0"]];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,Number.isFinite(n)?n:a));
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function challenge(game,level=1,seed=123){
 if(!GAMES.includes(game))throw Error("Unknown game");
 level=Math.round(clamp(level,1,5));const rand=rng(seed),n=game==="boss"?8+level*3:game==="memory"?3+level:game==="reflex"?4:game==="match"?4+level:4+Math.floor(level/2),out=[];let beat=0;
 for(let i=0;i<n;i++){const lane=game==="echo"?LANES[[0,1,0,2,1,0,2,1][i%8]]:LANES[Math.floor(rand()*3)];out.push({beat,lane});beat+=game==="reflex"?(1+Math.floor(rand()*3)):game==="boss"?.5:game==="memory"?1:level>=3&&i%3===1?.5:1}
 return {game,level,events:out,length:Math.ceil(beat+1),listen:game!=="reflex"&&game!=="match"};
}
function judge(pattern,hits,bpm,strict=false,windowMs=160){
 const targets=pattern.events.map(e=>({ms:e.beat*60000/bpm,lane:e.lane})),used=new Set(),errors=[],signed=[];let combo=0,best=0,wrong=0;
 for(const e of targets){let bestIndex=-1,delta=Infinity;hits.forEach((h,i)=>{if(used.has(i)||strict&&h.lane!==e.lane)return;const d=Math.abs(h.ms-e.ms);if(d<=windowMs&&d<delta){delta=d;bestIndex=i}});if(bestIndex>=0){used.add(bestIndex);errors.push(delta);signed.push(hits[bestIndex].ms-e.ms);best=Math.max(best,++combo)}else combo=0}
 wrong=hits.length-used.size;const score=Math.max(0,Math.round(100*(used.size-.25*wrong)/targets.length));return {matched:used.size,total:targets.length,extras:wrong,combo:best,score,stars:score>=90?3:score>=70?2:score>=45?1:0,mean:errors.length?Math.round(errors.reduce((a,b)=>a+b,0)/errors.length):null,early:signed.filter(n=>n< -35).length,late:signed.filter(n=>n>35).length,onTime:signed.filter(n=>Math.abs(n)<=35).length,missed:targets.length-used.size};
}
function coaching(r){if(!r.matched)return "Try a slower tempo and follow the cue. Every round is practice.";if(r.missed>0)return "Focus on the next cue. Try a slower tempo if you like.";if(r.extras>0)return "Try one hit for each cue.";if(r.early>r.late&&r.early>r.onTime)return "Try waiting a little longer for the cue.";if(r.late>r.early&&r.late>r.onTime)return "Try meeting the cue a little sooner.";return "Nice groove! Repeat it or try the next challenge."}
const WORLD_STORIES=["Find a steady beat among the trees.","Light up the city with a groove.","Find your rhythm among the stars.","Build a powerful rhythm, one beat at a time.","Bring all your skills to the final stage."];
function worldProgress(p,z){const done=[0,1,2].filter(i=>!!p.best[z*3+i]).length;return {done,total:3,stars:[0,1,2].reduce((s,i)=>s+(p.best[z*3+i]||0),0),story:WORLD_STORIES[z]||""}}
const PROGRESS_KEY="beatbox-playground-v1";
function cleanProgress(x){const best={};for(let i=0;i<15;i++){const n=x?.best?.[i];if(Number.isInteger(n)&&n>=1&&n<=3)best[i]=n}return {best,hits:Math.round(clamp(x?.hits,0,1000000)),rounds:Math.round(clamp(x?.rounds,0,100000)),bestCombo:Math.round(clamp(x?.bestCombo,0,1000)),jam:Math.round(clamp(x?.jam,0,100000)),stage:Math.round(clamp(x?.stage,0,100000)),echo:Math.round(clamp(x?.echo,0,100000)),tempo:Math.round(clamp(x?.tempo,0,100000))}}
function unlocked(p,id){return Number.isInteger(id)&&id>=0&&id<15&&(id===0||!!p.best[id-1])}
function record(p,result,id=null,game="echo"){p=cleanProgress(p);p.rounds++;p.hits+=result.matched;p.bestCombo=Math.max(p.bestCombo,result.combo);if(game==="echo"&&result.stars)p.echo++;if(id!==null&&unlocked(p,id)&&result.stars)p.best[id]=Math.max(p.best[id]||0,result.stars);return cleanProgress(p)}
function badges(p){return [["First Beat",p.hits>=1],["10 Clean Hits",p.hits>=10],["20 Beat Combo",p.bestCombo>=20],["Rhythm Echo",p.echo>=1],["Groove Explorer",p.rounds>=5],["Stage Star",p.stage>=1],["Band Starter",p.jam>=1],["Tempo Tapper",p.tempo>=1],["Drum Hero",Object.keys(p.best).length===15]]}
function mission(id){if(!Number.isInteger(id)||id<0||id>=15)throw Error("Invalid mission");return {zone:ZONES[Math.floor(id/3)],name:["Warm up","Groove challenge","Rhythm echo"][id%3],game:["match","boss","echo"][id%3],level:Math.floor(id/3)+1}}
const CHORDS={Rock:[48,55,57,53],Funk:[45,45,50,52],Pop:[48,55,57,53],Electronic:[45,53,48,55],March:[48,53,55,48]};
function bandBar(genre,section,bar,density=1){if(!GENRES.includes(genre)||!Number.isInteger(section)||section<0||section>3||!Number.isInteger(bar)||bar<0)throw Error("Invalid band bar");density=Math.round(clamp(density,0,2));const roots=CHORDS[genre],root=roots[(bar+section)%4],minor=genre==="Funk"||genre==="Electronic"||root===57,third=minor?3:4;const out=[],put=(track,beat,note,duration,velocity)=>out.push({track,beat,note,duration,velocity});
 const bass=genre==="Funk"?[0,.75,1.5,2.5,3.5]:genre==="Electronic"?[0,1,2,3]:genre==="March"?[0,2]:[0,1.5,2,3];for(const [i,b] of bass.entries())if(density||i%2===0)put("bass",b,root-12+(i%3===2?7:0),.42,.7);
 const keys=section===0?[0]:genre==="Funk"?[.5,1.5,2.5,3.5]:[0,2];for(const b of keys)for(const n of [0,third,7])put("keys",b,root+12+n,section===0?2:.7,.32);
 const lead=genre==="March"?[0,1,2,3]:[.5,1.5,2.5,3.5];if(section!==0||density===2)for(const [i,b] of lead.entries())if(density===2||i%2===0)put("lead",b,root+12+[7,12,third,7][i],.24,.43);
 return out.sort((a,b)=>a.beat-b.beat);
}
function audible(track,mutes,solo){return !mutes[track]&&(!solo||solo===track)}
const DAY_THEMES=[
 ["#00564e","#503196","#854100"],["#962338","#854100","#682670"],
 ["#145434","#175278","#665400"],["#732b8c","#922250","#164598"],
 ["#1c4292","#59238a","#00544f"]
];
function createStage(){let energy=[0,0,0],rings=[],particles=[],phase=0,seed=rng(77);return {
 hit(lane){const i=LANES.indexOf(lane);if(i<0)return;energy[i]=1;rings.push({i,age:0});if(rings.length>12)rings.shift();for(let n=0;n<8;n++){const a=seed()*Math.PI*2;particles.push({i,age:0,x:Math.cos(a),y:Math.sin(a)})}if(particles.length>64)particles.splice(0,particles.length-64)},
 update(dt,reduced){dt=clamp(dt,0,100);energy=energy.map(e=>e*Math.exp(-dt/180));phase=(phase+(reduced?0:dt*.00012))%1;rings=rings.filter(r=>(r.age+=dt)<600);particles=particles.filter(r=>(r.age+=dt)<450);if(reduced){rings=[];particles=[]}},
 stats(){return {rings:rings.length,particles:particles.length,energy:energy.slice()}},
 draw(ctx,w,h,theme=0,stage=1,reduced=false,light=false){if(!(w>0&&h>0))return;const colors=light?DAY_THEMES[theme]||DAY_THEMES[0]:THEMES[theme]||THEMES[0],s=Math.min(w/650,h/380)*(reduced?1:1+Math.max(...energy)*.018),cx=w/2,cy=h*.52,x=v=>cx+v*s,y=v=>cy+v*s;const glow=(i,a)=>{ctx.strokeStyle=colors[i];ctx.globalAlpha=a};ctx.save();ctx.fillStyle="#080d21";ctx.fillRect(0,0,w,h);
 const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,light?["#deeffd","#eee7ff","#d8f6f5","#ffe9de","#f7e3ff"][stage]:["#16243c","#21183d","#101f3c","#25152f","#1c183d"][stage]||"#121532");g.addColorStop(.6,light?"#ffffff":"#10172b");g.addColorStop(1,light?"#d3e2ef":"#080b17");ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 // Stage backdrop, bounded light washes, no full-screen flashes.
 for(let i=0;i<5;i++){const p=(i+1)/6,sw=reduced?0:Math.sin((phase+i*.23)*Math.PI*2)*w*.05;ctx.globalAlpha=.06+energy[i%3]*.045;ctx.fillStyle=colors[i%3];ctx.beginPath();ctx.moveTo(w*p,0);ctx.lineTo(w*p-w*.16+sw,h*.88);ctx.lineTo(w*p+w*.16+sw,h*.88);ctx.closePath();ctx.fill()}
 ctx.globalAlpha=1;ctx.lineWidth=1;for(let i=0;i<9;i++){ctx.strokeStyle=light?"#a1b4c8":"#28344e";ctx.beginPath();ctx.moveTo(w/2+(i-4)*w*.055,h*.69);ctx.lineTo(w/2+(i-4)*w*.25,h);ctx.stroke()}
 for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(0,h*.7+i*i*h*.009);ctx.lineTo(w,h*.7+i*i*h*.009);ctx.stroke()}
 if(stage>=2){for(let i=0;i<48;i++){ctx.fillStyle=i%3===0?colors[2]:"#849dc2";ctx.globalAlpha=.38;ctx.fillRect(((i*197)%997)/997*w,((i*73)%401)/401*h*.47,2,2)}}if(stage===3||stage===4){for(let i=0;i<5;i++){ctx.globalAlpha=.15;ctx.strokeStyle=colors[i%3];ctx.strokeRect(w*(.09+i*.055),h*(.04+i*.06),w*(.82-i*.11),h*(.62-i*.08))}}
 ctx.globalAlpha=1;
 // Stage-specific silhouette and floor glow. The lit areas are bounded, never full-screen flashes.
 if(stage===0){ctx.fillStyle=light?"#bdcedf":"#192338";ctx.fillRect(w*.08,h*.2,w*.12,h*.42);ctx.fillRect(w*.8,h*.2,w*.12,h*.42)}else if(stage===1||stage===4){for(let i=0;i<16;i++){const px=(i+.5)*w/16;ctx.fillStyle=light?"#aec4dc":"#18243b";ctx.beginPath();ctx.arc(px,h*.83+((i*7)%3)*5,8,0,Math.PI*2);ctx.fill()}}else if(stage===2){ctx.globalAlpha=.28;ctx.strokeStyle=colors[2];ctx.beginPath();ctx.ellipse(w*.8,h*.18,w*.09,h*.06,-.3,0,Math.PI*2);ctx.stroke()}ctx.globalAlpha=.08+energy[0]*.17;ctx.fillStyle=colors[0];ctx.beginPath();ctx.ellipse(cx,h*.86,w*.25,h*.09,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
 // Lightweight concert atmosphere: static gradients, small speaker cones and a soft floor haze.
 const haze=ctx.createLinearGradient(0,h*.58,0,h*.93);haze.addColorStop(0,"rgba(100,120,180,0)");haze.addColorStop(.65,"rgba(116,147,202,.09)");haze.addColorStop(1,"rgba(90,100,140,0)");ctx.fillStyle=haze;ctx.fillRect(0,h*.58,w,h*.35);
 if(stage!==2){for(const side of [-1,1]){const px=cx+side*w*.38,py=h*.46,sw=Math.min(w*.075,48),sh=h*.24;ctx.fillStyle="#0c1322";ctx.fillRect(px-sw/2,py-sh/2,sw,sh);ctx.strokeStyle="#354863";ctx.strokeRect(px-sw/2,py-sh/2,sw,sh);for(let j=0;j<2;j++){ctx.beginPath();ctx.arc(px,py+(j-.5)*sh*.48,sw*.33,0,Math.PI*2);ctx.fillStyle="#18283b";ctx.fill();ctx.strokeStyle=colors[0];ctx.globalAlpha=.23+energy[0]*.38;ctx.stroke();ctx.globalAlpha=1}}}
 // Hardware silhouettes, stands, drum shells and illuminated skins.
 const kit=[[-168,-86,55,15,2,"HI-HAT"],[165,-103,67,16,2,"CRASH"],[-65,-32,45,34,1,"TOM"],[61,-32,45,34,1,"TOM"],[-135,45,56,32,1,"SNARE"],[140,45,54,40,0,"FLOOR TOM"],[0,90,68,65,0,"KICK"]];
 for(const [px,py,rx,ry,i,label] of kit){const e=energy[i];ctx.globalAlpha=1;ctx.strokeStyle=light?"#475e7a":"#6f86a5";ctx.lineWidth=3*s;ctx.beginPath();ctx.moveTo(x(px),y(py));ctx.lineTo(x(px),y(py+ry+54));ctx.lineTo(x(px-22),y(py+ry+68));ctx.moveTo(x(px),y(py+ry+54));ctx.lineTo(x(px+22),y(py+ry+68));ctx.stroke();
 ctx.fillStyle=light?"#a9bed6":"#142138";ctx.beginPath();ctx.ellipse(x(px),y(py+8),rx*s,ry*s,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#425a79";ctx.stroke();const skin=ctx.createLinearGradient(x(px),y(py-ry),x(px),y(py+ry));skin.addColorStop(0,light?"#ffffff":"#3a5069");skin.addColorStop(1,light?"#e7eef9":"#19263d");ctx.fillStyle=skin;ctx.beginPath();ctx.ellipse(x(px),y(py),rx*s,ry*s,0,0,Math.PI*2);ctx.fill();glow(i,light?1:.55+e*.45);ctx.lineWidth=(2+e*4)*s;ctx.stroke();ctx.globalAlpha=light?(e>.3?1:.04):.08+e*.32;ctx.fillStyle=colors[i];ctx.fill();ctx.globalAlpha=1;ctx.fillStyle=light?(e>.3?"#fff":"#101e33"):"#eaf6ff";ctx.textAlign="center";ctx.font=light?"bold "+Math.max(12,13*s)+"px system-ui":Math.max(9,11*s)+"px system-ui";ctx.fillText(label,x(px),y(py)+4)}
 const spots=[[0,90],[-135,45],[165,-103]];if(!reduced){for(const r of rings){const a=1-r.age/600,spot=spots[r.i];ctx.beginPath();ctx.ellipse(x(spot[0]),y(spot[1]),(32+r.age*.15)*s,(17+r.age*.09)*s,0,0,Math.PI*2);glow(r.i,a*.75);ctx.lineWidth=2;ctx.stroke()}for(const p of particles){const spot=spots[p.i];ctx.globalAlpha=(1-p.age/450)*.8;ctx.fillStyle=colors[p.i];ctx.fillRect(x(spot[0]+p.x*p.age*.25),y(spot[1]+p.y*p.age*.18),3,3)}}
 ctx.globalAlpha=1;ctx.fillStyle=light?"#243955":"#a8bedb";ctx.font="12px system-ui";ctx.textAlign="center";ctx.fillText(STAGES[stage]||STAGES[0],cx,18);ctx.restore();
 }};
}
return {LANES,GAMES,GENRES,ZONES,STAGES,THEMES,challenge,judge,coaching,worldProgress,cleanProgress,unlocked,record,badges,mission,bandBar,audible,createStage,PROGRESS_KEY};
});