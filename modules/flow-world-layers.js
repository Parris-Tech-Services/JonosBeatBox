function BeatBoxWorldLayersFactory(){
"use strict";
// Transparent, deterministic foreground-free accents. Existing world artwork
// is the backdrop. One invocation per host frame, no timers or audio work.
const NAMES=Object.freeze(["Rhythm Forest","Neon City","Space Dome","Volcano Stage","Galaxy Arena"]);
const LAYERS=Object.freeze({
 1:Object.freeze(["City lights","Holographic signs","Street light trails","Skyline equaliser","Electric arches","Festival skyline"]),
 2:Object.freeze(["Distant stars","Planet orbits","Comet trails","Aurora ribbons","Orbital systems","Celestial crown"]),
 3:Object.freeze(["Glowing fissures","Rising embers","Lava streams","Volcanic plume","Molten terraces","Ember crown"]),
 4:Object.freeze(["Star clusters","Constellations","Cosmic rings","Nebula ribbons","Spiral galaxies","Celestial celebration"])
});
const BUDGET=Object.freeze({gentle:.55,dynamic:.8,spectacular:1});
const clamp=(v,a,b)=>Math.min(b,Math.max(a,Number.isFinite(v)?v:a));
const TAU=Math.PI*2;
function draw(ctx,w,h,state,now=0,reduced=false){
 if(!ctx||!Number.isFinite(w)||!Number.isFinite(h)||w<32||h<32||!state||!LAYERS[state.world]||!BUDGET[state.intensity])return 0;
 const world=state.world,energy=clamp(reduced&&Number.isFinite(state.tier)?state.tier:state.energy,0,6);
 if(energy===0)return 0;
 const strength=BUDGET[state.intensity],u=Math.min(w,h),t=reduced?0:Math.max(0,Number.isFinite(now)?now:0)*.0005,pulse=reduced?0:clamp(state.pulse,0,1);
 let count=0;
 const wave=(i=0)=>Math.sin(t+i),x=v=>v*w,y=v=>v*h;
 const colors={1:["#7bcde1","#bc93d6","#e6c19c"],2:["#9cc8df","#b7a9dc","#a8d3c7"],3:["#dba17e","#dfbd95","#d58d7d"],4:["#bda4dc","#8dc9d8","#e2cb9c"]}[world];
 function dot(px,py,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x(px),y(py),Math.max(.5,u*r),0,TAU);ctx.fill();count++}
 function line(points,c,width=.003){if(points.length<2)return;ctx.beginPath();ctx.moveTo(x(points[0][0]),y(points[0][1]));for(let i=1;i<points.length;i++)ctx.lineTo(x(points[i][0]),y(points[i][1]));ctx.lineWidth=Math.max(.6,u*width);ctx.strokeStyle=c;ctx.stroke();count++}
 function ring(px,py,rx,ry,angle,c,width=.002){ctx.beginPath();ctx.ellipse(x(px),y(py),Math.max(.5,u*rx),Math.max(.5,u*ry),angle,0,TAU);ctx.strokeStyle=c;ctx.lineWidth=Math.max(.6,u*width);ctx.stroke();count++}
 function rect(px,py,pw,ph,c){ctx.fillStyle=c;ctx.fillRect(x(px),y(py),x(pw),y(ph));count++}
 function curve(a,b,c,d,col,width=.003){ctx.beginPath();ctx.moveTo(x(a[0]),y(a[1]));ctx.bezierCurveTo(x(b[0]),y(b[1]),x(c[0]),y(c[1]),x(d[0]),y(d[1]));ctx.strokeStyle=col;ctx.lineWidth=Math.max(.6,u*width);ctx.stroke();count++}
 function glow(px,py,r,c){const g=ctx.createRadialGradient(x(px),y(py),0,x(px),y(py),u*r);g.addColorStop(0,c);g.addColorStop(1,c+"00");ctx.fillStyle=g;ctx.beginPath();ctx.arc(x(px),y(py),u*r,0,TAU);ctx.fill();count++}
 function stars(n,seed=0){for(let j=0;j<n;j++){const px=((j*73+seed*29+7)%101)/101,py=.025+((j*39+seed*19)%97)/97*.20;dot(px,py,.0025+(j%3)*.001,colors[j%3])}}
 function side(j){return j%2===0?.045+((j*17)%17)*.009:.82+((j*13)%13)*.009}
 function edge(j){return j%2===0?.05+((j*37)%15)*.009:.82+((j*29)%15)*.009}
 function city(k){
  if(k===1){for(let b=0;b<8;b++){const px=edge(b),py=.26+(b%4)*.085;for(let r=0;r<4;r++)for(let c=0;c<2;c++)rect(px+c*.016,py+r*.026,.008,.012,colors[(b+r)%3])}}
  if(k===2){for(let j=0;j<4;j++){const px=j%2?.84:.07,py=.32+Math.floor(j/2)*.20,dy=reduced?0:wave(j)*.005;line([[px,py+dy],[px+.075,py+dy],[px+.075,py+.045+dy],[px,py+.045+dy],[px,py+dy]],colors[j%3],.004);line([[px+.01,py+.016+dy],[px+.063,py+.016+dy]],colors[(j+1)%3]);line([[px+.01,py+.029+dy],[px+.045,py+.029+dy]],colors[(j+2)%3])}}
  if(k===3){for(let j=0;j<3;j++){curve([.01,.86+j*.035],[.16,.76+j*.02],[.04,.58+j*.025],[.19,.42+j*.025],colors[j%3],.005);curve([.99,.86+j*.035],[.84,.76+j*.02],[.96,.58+j*.025],[.81,.42+j*.025],colors[j%3],.005)}}
  if(k===4){for(let j=0;j<30;j++){const v=.012+.048*(.5+.5*(reduced?Math.sin(j*.8):Math.sin(j*.8+t*.8))),px=.04+j*.031;rect(px,.205-v,.013,v,colors[j%3])}line([[.035,.21],[.965,.21]],colors[0])}
  if(k===5){for(let j=0;j<3;j++){curve([.02,.24-j*.035],[.23,-.02-j*.03],[.77,-.02-j*.03],[.98,.24-j*.035],colors[j%3],.003);for(let n=0;n<4;n++)dot(.08+n*.035,.25+j*.045,.004,colors[j%3])}}
  if(k===6){for(let j=0;j<11;j++){const px=.06+j*.088,py=.065+.016*Math.cos(j);ring(px,py,.016,.010,0,colors[j%3]);dot(px,py,.004,colors[(j+1)%3]);if(j<10)line([[px+.012,py],[px+.076,.065+.016*Math.cos(j+1)]],colors[2],.0018)}}
 }
 function space(k){
  if(k===1)stars(34,2);
  if(k===2){for(let j=0;j<3;j++){const px=[.11,.5,.88][j],py=[.33,.11,.34][j],a=t*.3+j*2;glow(px,py,.043,colors[j]);dot(px,py,.017,colors[j]);ring(px,py,.057,.019,-.27,colors[(j+1)%3]);dot(px+Math.cos(a)*.057*u/w,py+Math.sin(a)*.019*u/h,.005,colors[2])}}
  if(k===3){for(let j=0;j<4;j++){const px=.16+j*.23+(reduced?0:.012*wave(j)),py=.035+j%2*.06;line([[px,py],[px-.04,py+.031],[px-.09,py+.056]],colors[j%3],.003);dot(px,py,.005,colors[0])}}
  if(k===4){for(let j=0;j<4;j++){const d=reduced?0:wave(j*.6)*.012;curve([.01,.12+j*.018],[.27,-.015+d],[.62,.24+d],[.99,.06+j*.018],colors[j%3],.007)}}
  if(k===5){for(let j=0;j<2;j++){const px=j?.88:.12,py=.49;for(let i=0;i<3;i++){ring(px,py,.045+i*.019,.028+i*.011,i*.55,colors[i]);const a=t*.22+i*2;dot(px+Math.cos(a)*(.045+i*.019)*u/w,py+Math.sin(a)*(.028+i*.011)*u/h,.005,colors[i])}}}
  if(k===6){for(let j=0;j<9;j++){const px=.13+j*.092,py=.035+.105*Math.pow((j-4)/4,2);dot(px,py,.006,colors[j%3]);ring(px,py,.013,.013,0,colors[(j+1)%3]);if(j<8)line([[px,py],[px+.092,.035+.105*Math.pow((j-3)/4,2)]],colors[2],.002)}}
 }
 function volcano(k){
  if(k===1){for(let j=0;j<6;j++){const px=edge(j),py=.48+(j%3)*.10,sign=j%2?1:-1;line([[px,py],[px+sign*.035,py+.025],[px+sign*.015,py+.065],[px+sign*.06,py+.11]],colors[j%3],.005);line([[px+sign*.015,py+.065],[px-sign*.025,py+.09]],colors[1],.003)}}
  if(k===2){for(let j=0;j<30;j++){const px=edge(j)+(reduced?0:.012*wave(j)),py=.18+((j*29)%69)/100+(reduced?0:wave(j*.67)*.018);dot(px,py,.0035+j%3*.001,colors[j%3])}}
  if(k===3){for(let j=0;j<3;j++){const c=colors[j%3];curve([.05+j*.018,.35],[.22,.49+j*.03],[.015,.67],[.16+j*.018,.88],c,.012);curve([.95-j*.018,.35],[.78,.49+j*.03],[.985,.67],[.84-j*.018,.88],c,.012)}}
  if(k===4){for(let j=0;j<6;j++){const px=.36+j*.055,py=.17-(j%3)*.047,d=reduced?0:wave(j)*.014;glow(px+d,py,.046,colors[j%3]);curve([px-.05,py+.03],[px-.07,py-.06],[px+.045,py-.07],[px+.055,py-.025],colors[j%3],.006)}}
  if(k===5){for(let j=0;j<6;j++){const px=edge(j),py=.56+(j%3)*.09;line([[px-.025,py],[px+.015,py-.034],[px+.055,py-.02],[px+.08,py+.015],[px+.024,py+.038],[px-.025,py]],colors[0],.004);dot(px+.018,py,.006,colors[1])}}
  if(k===6){for(let j=0;j<13;j++){const px=.16+j*.056,py=.06+.13*Math.pow((j-6)/6,2);glow(px,py,.026,colors[j%3]);dot(px,py,.005,colors[(j+1)%3]);line([[px,py+.012],[px-.007,py+.027]],colors[2],.002)}}
 }
 function galaxy(k){
  if(k===1)stars(40,4);
  if(k===2){for(let j=0;j<3;j++){const px=.09+j*.35,py=.08+j%2*.05,points=[[px,py],[px+.045,py-.03],[px+.09,py+.035],[px+.15,py-.005],[px+.18,py+.045]];line(points,colors[j%3],.002);for(const p of points)dot(p[0],p[1],.005,colors[(j+1)%3])}}
  if(k===3){for(let j=0;j<4;j++){const px=j%2?.88:.12,py=.36+Math.floor(j/2)*.25;ring(px,py,.055,.027,-.55+j*.25,colors[j%3]);ring(px,py,.085,.037,-.55+j*.25,colors[(j+1)%3])}}
  if(k===4){for(let j=0;j<5;j++){const d=reduced?0:wave(j)*.008;curve([.01,.025+j*.034],[.34,.24+d],[.60,-.025+d],[.99,.15+j*.009],colors[j%3],.009);if(j<3)glow(.20+j*.30,.10+j%2*.05,.048,colors[j%3])}}
  if(k===5){for(let j=0;j<2;j++){const px=j?.87:.13,py=.47,angle=t*.16+j;dot(px,py,.011,colors[2]);for(let arm=0;arm<2;arm++){const pts=[];for(let n=0;n<=18;n++){const r=.006+n*.004,a=angle+arm*Math.PI+n*.32;pts.push([px+Math.cos(a)*r*u/w,py+Math.sin(a)*r*u/h*.65])}line(pts,colors[arm],.004);for(let n=4;n<pts.length;n+=5)dot(pts[n][0],pts[n][1],.004,colors[arm])}}}
  if(k===6){for(let j=0;j<11;j++){const px=.08+j*.084,py=.04+.12*Math.pow((j-5)/5,2);const c=colors[j%3];ring(px,py,.018,.010,-.28,c);line([[px-.006,py],[px+.006,py]],colors[2]);line([[px,py-.011],[px,py+.011]],colors[2]);dot(px,py,.004,c)}}
 }
 ctx.save();
 try{
  // Never paint the central kit or lower central note/cue region. All paths
  // are clipped to top 24% or outer 23% of the stage, with no full-screen wash.
  ctx.beginPath();ctx.rect(0,0,w,h*.24);ctx.rect(0,h*.24,w*.23,h*.76);ctx.rect(w*.77,h*.24,w*.23,h*.76);ctx.clip();
  ctx.globalCompositeOperation="source-over";ctx.lineCap="round";ctx.lineJoin="round";
  for(let k=1;k<=6;k++){
   const amount=clamp(energy-k+1,0,1);if(amount<=0)continue;
   ctx.globalAlpha=amount*strength*.30;
   [null,city,space,volcano,galaxy][world](k);
  }
  // Local accepted-hit accent only; capped opacity and no motion in reduced
  // mode. The central scene and base art are never pulsed.
  if(!reduced&&pulse>0&&energy>=1){ctx.globalAlpha=.065*strength*pulse;line([[.025,.28],[.025,.36]],colors[0],.004);line([[.975,.28],[.975,.36]],colors[0],.004)}
 }finally{ctx.restore()}
 return count;
}
return Object.freeze({NAMES,LAYERS,draw});
}
if(typeof module==='object'&&module.exports)module.exports=BeatBoxWorldLayersFactory();
