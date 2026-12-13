"use strict";
const {chromium,firefox}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,".."),source=fs.readFileSync(path.join(root,"modules/flow-world-layers.js"),"utf8").split("\nif(typeof module")[0];
const worlds=["neon-city","space-dome","volcano-stage","galaxy-arena"],art=worlds.map(name=>"data:image/webp;base64,"+fs.readFileSync(path.join(root,"assets/world-art",name+".webp")).toString("base64"));
async function run(engine){
 const browser=await engine.launch();try{
 const page=await browser.newPage({viewport:{width:1366,height:768},offline:true});
 const errors=[],requests=[];page.on("pageerror",e=>errors.push(e.message));page.on("request",r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
 await page.setContent('<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; img-src data:"><canvas id="stage"></canvas><script>'+source+';window.W=BeatBoxWorldLayersFactory();</script>');
 const report=await page.evaluate(async arts=>{
 const imgs=await Promise.all(arts.map(async uri=>{const im=new Image();im.src=uri;await im.decode();return im}));
 const canvas=document.getElementById("stage"),ctx=canvas.getContext("2d",{willReadFrequently:true});
 const get=()=>ctx.getImageData(0,0,canvas.width,canvas.height).data;
 function equal(a,b){return a.length===b.length&&a.every((v,i)=>v===b[i])}
 function difference(a,b){
  let changed=0,protectedChanged=0,strong=0,mean=0;const w=canvas.width,h=canvas.height;
  for(let i=0;i<a.length;i+=4){const px=(i/4)%w,py=Math.floor(i/4/w),delta=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);if(delta){changed++;if(px>w*.24&&px<w*.76&&py>h*.25)protectedChanged++}
   const lum=Math.abs((a[i]-b[i])*.2126+(a[i+1]-b[i+1])*.7152+(a[i+2]-b[i+2])*.0722)/255;mean+=lum;if(lum>.20)strong++}
  return {changed,protectedChanged,strongFraction:strong/(w*h),meanLuma:mean/(w*h)};
 }
 function base(world){const im=imgs[world-1],w=canvas.width,h=canvas.height,scale=Math.max(w/im.width,h/im.height);ctx.globalAlpha=1;ctx.fillStyle="#101a2b";ctx.fillRect(0,0,w,h);ctx.drawImage(im,(w-im.width*scale)/2,(h-im.height*scale)/2,im.width*scale,im.height*scale)}
 function frame(world,tier,intensity="spectacular",reduced=true,now=1000,pulse=1){base(world);const primitives=W.draw(ctx,canvas.width,canvas.height,{world,tier,energy:tier,intensity,pulse},now,reduced);return {pixels:get(),primitives}}
 const rows=[];
 for(const [w,h] of [[800,450],[390,300]]){canvas.width=w;canvas.height=h;
 for(let world=1;world<=4;world++){
 const start=frame(world,0);let previous=start.pixels,maxPrimitives=0;
 for(let tier=1;tier<=6;tier++){
 const current=frame(world,tier);maxPrimitives=Math.max(maxPrimitives,current.primitives);
 const d=difference(previous,current.pixels),fromBase=difference(start.pixels,current.pixels);
 if(d.changed<8||fromBase.protectedChanged!==0)throw Error("Missing layer or kit obscured "+JSON.stringify({world,tier,w,d,fromBase}));
 previous=current.pixels;
 }
 if(!equal(start.pixels,frame(world,0).pixels)||!equal(start.pixels,frame(world,6,"off").pixels))throw Error("Base reset differs");
 if(!equal(previous,frame(world,6,"spectacular",true,500000,0).pixels))throw Error("Reduced motion not static");
 const gentle=frame(world,6,"gentle").pixels;if(equal(gentle,previous))throw Error("Intensity not distinguishable");
 let worstStrong=0,worstMean=0,prior=frame(world,6,"spectacular",false,1000,0).pixels;
 // Alternating pulse stress: conservative frame-difference screen only.
 // This is not a WCAG flash-frequency or red-flash compliance measurement.
 for(let i=1;i<=30;i++){const next=frame(world,6,"spectacular",false,1000+i*33,i%2).pixels,d=difference(prior,next);worstStrong=Math.max(worstStrong,d.strongFraction);worstMean=Math.max(worstMean,d.meanLuma);if(d.protectedChanged)throw Error("Motion covers protected area");prior=next}
 if(worstStrong>.01||worstMean>.012)throw Error("Large frame change "+JSON.stringify({world,w,worstStrong,worstMean}));
 rows.push({world,viewport:w+"x"+h,states:7,maxPrimitives,worstStrong,worstMean});
 }}
 return rows;
 },art);
 assert.equal(report.length,8);assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);console.log(engine.name(),JSON.stringify(report));console.log(engine.name()+" 56 world-tier states, exact reset, static motion, protected kit and rapid-pulse screen passed");
 }finally{await browser.close()}
}
Promise.allSettled([run(chromium),run(firefox)]).then(results=>{for(const r of results)if(r.status==="rejected"){console.error(r.reason);process.exitCode=1}});
