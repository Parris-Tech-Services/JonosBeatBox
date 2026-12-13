"use strict";
const {createRenderer,integrate,verify,loadAssets}=require("./integrate-production-art.cjs");
function rendererChecks(){
 let n=0;const eq=(ok,m)=>{if(!ok)throw Error(m);n++};
 const names=["kit","kick","snare","tomHigh","tomMid","floor","hat","crash","ride","forest"];
 let i=0,draws=[],depth=0;
 const imgs=names.map(key=>({key,complete:true,naturalWidth:960,naturalHeight:key==="forest"?540:640}));
 const data=Object.fromEntries(names.map(k=>[k,"x"])),r=createRenderer(data,()=>imgs[i++]);
 const ctx={globalAlpha:1,save(){depth++},restore(){depth--},fillRect(){},drawImage(img,...rect){draws.push({key:img.key,rect,alpha:this.globalAlpha})}};
 const families=[["kick"],["tomHigh","tomMid"],["floor"],["snare"],["hat","crash","ride"]];
 for(let f=0;f<5;f++){draws=[];let energy=[0,0,0,0,0];energy[f]=1;eq(r.draw(ctx,960,540,energy,{forest:true}),"draw failed");eq(draws.map(x=>x.key).join(",")===["forest","kit",...families[f]].join(","),"wrong family");eq(draws.slice(1).every(x=>x.rect.join(",")==="210,93,540,360"),"misaligned sprite");eq(draws.slice(2).every(x=>x.alpha===.66),"hit intensity");eq(depth===0,"unbalanced state")}
 draws=[];eq(r.draw(ctx,390,844,[1,1,1,1,1],{forest:true,reduced:true}),"reduced motion failed");eq(draws.length===2,"reduced motion drew hits");eq(draws[1].rect.every(Number.isFinite),"invalid compact geometry");eq(depth===0,"state leaked");
 draws=[];eq(r.draw(ctx,650,380,[0,0,0,0,0],{keepBackdrop:true}),"normal stage failed");eq(draws.length===1&&draws[0].key==="kit","normal stage drew extra layers");
 imgs[1].complete=false;draws=[];eq(!r.draw(ctx,960,540,[1],{}),"missing image did not fall back");eq(!draws.length,"partial render");
 eq(!r.draw(ctx,0,540,[],{}),"invalid size");return n;
}
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),root=path.resolve(__dirname,".."),data=loadAssets(root);console.log("Renderer mock checks:",rendererChecks());for(const page of ["index.html","beat-lab.html"]){const before=fs.readFileSync(path.join(root,page),"utf8"),after=integrate(page,before,data);for(const m of after.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1],{filename:page});console.log(verify(page,before,after,data));}
