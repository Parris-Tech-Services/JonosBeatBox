#!/usr/bin/env node
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),crypto=require("node:crypto"),vm=require("node:vm");
function integrate(source,images){
 const names=["rhythm-forest","neon-city","space-dome","volcano-stage","galaxy-arena"];
 const marker="/* Illustrated adventure worlds v1 */";
 const css=marker+`\n#pg-map{grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}\n.pg-zone{padding:12px;gap:8px;border-radius:14px}\n.pg-zone h4{font-size:18px;line-height:1.3}\n#pg-map .pg-zone h4:before{content:"";display:block;width:100%;aspect-ratio:16/9;background-size:cover;background-position:center;border-radius:9px;margin-bottom:10px;border:1px solid var(--pg-line)}\n.pg-zone button{font-size:14px;min-height:44px;padding:8px 10px;white-space:normal}\n.world-summary{font-size:14px}\n@media(max-width:860px){#pg-map{grid-template-columns:repeat(2,minmax(0,1fr))}}\n@media(max-width:520px){#pg-map{grid-template-columns:minmax(0,1fr)}}\n`+names.map((n,i)=>{const b=images[n];if(!/^UklGR[A-Za-z0-9+/=]+$/.test(b))throw Error("Invalid WebP: "+n);return `#pg-map .pg-zone:nth-child(${i+1}) h4:before{background-image:url("data:image/webp;base64,${b}")}`}).join("\n")+"\n/* End illustrated adventure worlds v1 */\n";
 if(source.includes(marker)){const re=/\/\* Illustrated adventure worlds v1 \*\/[\s\S]*?\/\* End illustrated adventure worlds v1 \*\/\n/;if(!re.test(source))throw Error("Incomplete art block");return source.replace(re,()=>css)}
 const end=source.lastIndexOf("</style>");if(end<0)throw Error("Missing style");return source.slice(0,end)+css+source.slice(end)
}
const names=["rhythm-forest","neon-city","space-dome","volcano-stage","galaxy-arena"],expected=["a4d474c89e827246e3860830ff67708a0bf12d39","1f70431e18c018fd720b7223a03874442ca99066","f807c49cbc79929fa44ded29340b07d3fd3c4534","8455bfe90584b98196414b2f1d87ced0c29dee54","85b0bf4d3d571cea82dfb17cbdfbc0f80cfb4a45"];
const root=path.resolve(__dirname,".."),file=path.join(root,"beat-lab.html");
const images=Object.fromEntries(names.map((n,i)=>{const b=fs.readFileSync(path.join(root,"assets/world-art",n+".webp"));assert.equal(b.toString("ascii",0,4),"RIFF");assert.equal(b.toString("ascii",8,12),"WEBP");assert.equal(crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex"),expected[i]);return [n,b.toString("base64")]}));
const before=fs.readFileSync(file,"utf8"),after=integrate(before,images);
const scripts=s=>s.match(/<script\b[\s\S]*?<\/script>/g)||[];
assert.equal(JSON.stringify(scripts(before)),JSON.stringify(scripts(after)));
for(const s of scripts(after))new vm.Script(s.replace(/^<script[^>]*>/,"").replace(/<\/script>$/,""));
assert.equal(integrate(after,images),after);assert.ok(Buffer.byteLength(after)<2*1024*1024);
for(const n of names)assert.ok(after.includes(images[n]));
if(process.argv.includes("--write"))fs.writeFileSync(file,after);else assert.equal(after,before,"Run with --write to embed verified artwork");
console.log("PASS: five exact assets, offline embedding, idempotence, script syntax and update budget");
