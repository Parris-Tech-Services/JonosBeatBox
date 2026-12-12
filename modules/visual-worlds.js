/* BeatBox Worlds — Canvas2D only, no independent loop, no audio capture.
 * Feed calibrated detector output and validated onset events. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.BeatBoxWorlds=api})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
const MODES=Object.freeze([{id:"galaxy",name:"Galaxy Pulse"},{id:"tunnel",name:"Neon Tunnel"},{id:"starburst",name:"Starburst"},{id:"drumstage",name:"Virtual Drum Stage"}]);
const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,Number.isFinite(v)?v:0));
function create({lite=true,reducedMotion=false}={}){
 let mode="galaxy",pulse=0,phase=0,rings=[],sparks=[],zones=[0,0,0],seed=845,band=Array(32).fill(0);
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const stars=Array.from({length:lite?64:112},()=>[random(),random(),.4+random()*.6]);
 function select(id){if(!MODES.some(m=>m.id===id))throw Error("Unknown world");mode=id;reset()}
 function reset(){pulse=0;phase=0;rings=[];sparks=[];zones=[0,0,0];band.fill(0)}
 function update({bands=[],hit=false,dt=40}={}){
  dt=clamp(dt,0,100);pulse*=Math.exp(-dt/190);zones=zones.map(v=>v*Math.exp(-dt/170));
  for(let i=0;i<32;i++)band[i]=clamp(bands[i]);const energy=[0,0,0];for(let i=0;i<32;i++)energy[i<8?0:i<20?1:2]+=band[i]/(i<8?8:12);
  if(hit){pulse=1;const z=energy.indexOf(Math.max(...energy));if(Math.max(...energy)>0)zones[z]=1;else zones=zones.map(()=>.65);
   if(!reducedMotion&&mode==="galaxy"){rings.push({age:0,hue:175+random()*120});if(rings.length>8)rings.shift()}
   if(!reducedMotion&&mode==="starburst"){for(let i=0;i<(lite?9:16);i++){const a=random()*TAU; sparks.push({x:0,y:0,vx:Math.cos(a)*(.14+random()*.3),vy:Math.sin(a)*(.14+random()*.3),age:0,hue:165+random()*145})}if(sparks.length>(lite?64:120))sparks.splice(0,sparks.length-(lite?64:120))}
  }
  if(!reducedMotion)phase=(phase+dt*(.00008+pulse*.00035))%1;
  rings=rings.filter(r=>(r.age+=dt)<1100);sparks=sparks.filter(p=>{p.age+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;return p.age<1000});
 }
 function render(ctx,w,h,{brightness=.75}={}){
  if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)return;
  const b=clamp(brightness,.1,1),cx=w/2,cy=h/2,r=Math.min(w,h)*.35;
  const stroke=(color,width=1)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()};
  const circle=(x,y,rad,color,width)=>{ctx.beginPath();ctx.arc(x,y,Math.max(0,rad),0,TAU);stroke(color,width)};
  const tint=(hue,alpha=1)=>"hsla("+hue+",85%,"+(20+40*b)+"%,"+clamp(alpha)+")";
  ctx.save();ctx.fillStyle="#080f20";ctx.fillRect(0,0,w,h);ctx.lineCap="round";
  if(mode==="galaxy"||mode==="starburst"){for(const [x,y,a] of stars){ctx.fillStyle="rgba(177,210,255,"+(.12+a*.26)+")";ctx.fillRect(x*w,y*h,a*2,a*2)}}
  if(mode==="galaxy"){
   for(let j=0;j<4;j++)circle(cx,cy,r*(.45+j*.18),tint(180+j*32,.25),2);
   for(let i=0;i<32;i++){const a=i*TAU/32,rr=r*.76,len=r*.28*band[i];ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr);ctx.lineTo(cx+Math.cos(a)*(rr+len),cy+Math.sin(a)*(rr+len));stroke(tint(175+i*4,.5+band[i]*.45),Math.max(2,r*.018))}
   for(const p of rings)circle(cx,cy,r*(.25+p.age/1100*1.35),tint(p.hue,(1-p.age/1100)*.55),3);
   circle(cx,cy,r*.25,tint(190,.4+pulse*.45),4);
  }else if(mode==="tunnel"){
   const count=lite?12:18;
   for(let i=0;i<count;i++){const p=(i/count+phase)%1,s=.08+.94*p,ww=w*.47*s,hh=h*.47*s;ctx.beginPath();for(let k=0;k<6;k++){const a=k*TAU/6+Math.PI/6,x=cx+Math.cos(a)*ww,y=cy+Math.sin(a)*hh;k?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.closePath();stroke(tint(170+p*135,.16+p*.35+pulse*.12),2)}
   circle(cx,cy,r*.08,tint(190,.5+pulse*.3),3);
  }else if(mode==="starburst"){
   circle(cx,cy,r*.14,tint(190,.4+pulse*.4),3);
   for(const p of sparks){const f=1-p.age/1000;ctx.fillStyle=tint(p.hue,f*.8);ctx.beginPath();ctx.arc(cx+p.x,cy+p.y,Math.max(1,3*f),0,TAU);ctx.fill()}
  }else{
   const s=Math.min(w/650,h/430),x=v=>cx+v*s,y=v=>cy+v*s;
   const pieces=[[-165,-70,57,15,2,"HI-HAT",49],[165,-91,70,17,2,"CRASH",36],[-72,-30,52,40,1,"HIGH TOM",267],[72,-30,52,40,1,"MID TOM",193],[-142,48,60,38,1,"SNARE",326],[146,48,62,43,0,"FLOOR TOM",267],[0,94,76,76,0,"KICK",189]];
   for(const [px,py,rx,ry,z,label,hue] of pieces){const v=zones[z];ctx.fillStyle="#17273e";ctx.beginPath();ctx.ellipse(x(px),y(py),rx*s,ry*s,0,0,TAU);ctx.fill();stroke(tint(hue,.55+v*.4),Math.max(2,(3+v*3)*s));ctx.fillStyle="#e9f1ff";ctx.font=Math.max(9,12*s)+"px system-ui";ctx.textAlign="center";ctx.fillText(label,x(px),y(py)+4)}
   ctx.fillStyle="#b3c6df";ctx.font="12px system-ui";ctx.textAlign="center";ctx.fillText("Approximate low / mid / high energy — not individual drum identification",cx,h-15);
  }
  ctx.restore();
 }
 return {select,reset,update,render,stats:()=>({mode,pulse,rings:rings.length,sparks:sparks.length,phase:Math.abs(phase)<1e-9?0:phase,zones:zones.slice()})};
}
return Object.freeze({MODES,create});
});
