#!/usr/bin/env node
"use strict";
// Candidate UX transformer. Apply only by app:index lease owner.
// Usage: node tools/polish-free-play.cjs index.html /tmp/beatbox-preview.html
function polishFreePlay(html){
 const replace=(a,b)=>{if(html.split(a).length!==2)throw Error("Expected exactly one anchor: "+a.slice(0,90));html=html.replace(a,b)};
 if(html.includes("beatbox-remix-v1"))throw Error("Already polished");
 const css=`
/* beatbox-remix-v1: lightweight music arcade */
:root{--page:#080d18;--panel:#111b2c;--ink:#f1f5ff;--sub:#a6b5ca;--line:#34445c;--mint:#63ead1;--violet:#b6a0ff;--chip:#1e2c43;color-scheme:dark;background:var(--page);color:var(--ink)}
html[data-theme=light]{--page:#eaf0f8;--panel:#fff;--ink:#142238;--sub:#50627a;--line:#c1cfdf;--mint:#006b60;--violet:#6541b5;--chip:#e7eef9;color-scheme:light}
body{background:var(--page);color:var(--ink)}header{padding:12px 24px;border-color:var(--line);gap:10px}header h1{font-size:24px;letter-spacing:-.045em}header h1:before{content:'◉';display:inline-grid;place-items:center;width:36px;height:36px;border-radius:11px;margin-right:10px;background:linear-gradient(135deg,#0b857b,#6b45c7);color:white;font-size:23px;vertical-align:middle}header small{display:block;margin-left:46px;font-size:10px;letter-spacing:.13em;text-transform:uppercase}small,#status,.help,.controls label{color:var(--sub)}button,select,.ux-nav a{font:inherit;font-weight:650;background:var(--panel);border:1px solid var(--line);color:var(--ink);border-radius:10px;padding:9px 12px}button:hover,.ux-nav a:hover,button:focus-visible{border-color:var(--mint);background:var(--chip)}button.primary{background:#087b70;border-color:#087b70;color:white}button:focus-visible,select:focus-visible,input:focus-visible,a:focus-visible,summary:focus-visible{outline:3px solid var(--violet);outline-offset:2px}.ux-nav{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.ux-nav a{text-decoration:none}.ux-nav .active{color:var(--mint);border-color:var(--mint)}main{padding:12px 24px;gap:10px}.ux-intro{display:flex;align-items:center;justify-content:space-between;gap:8px}.ux-intro strong{font-size:clamp(22px,3vw,32px);letter-spacing:-.045em}.ux-intro small{font-size:11px;letter-spacing:.13em;text-transform:uppercase;color:var(--mint);font-weight:800}.ux-modes{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:7px}.ux-modes button{text-align:left;padding:8px 10px;min-height:47px;font-size:13px}.ux-modes button span{display:block;color:var(--sub);font-size:10px;font-weight:500;margin-top:3px}.ux-modes button[aria-pressed=true]{border-color:var(--mint);background:var(--chip);color:var(--mint)}.ux-palette{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.ux-palette button{font-size:11px;padding:7px 10px}.stage{border:1px solid var(--line);border-radius:18px;background:#101a2c;min-height:290px}.overlay{top:12px;left:12px;right:12px;gap:7px;color:#eaf4ff;font-size:12px}.overlay span:not(:empty){background:#162238;border:1px solid #384b61;padding:6px 10px;border-radius:9px;font-weight:650}.ux-panel{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:10px 12px;gap:10px}.ux-panel label{font-size:12px;font-weight:650}input[type=range]{accent-color:var(--mint)}.ux-settings{color:var(--sub);font-size:12px;border:1px solid var(--line);border-radius:12px;background:var(--panel);padding:8px 12px}.ux-settings summary{cursor:pointer;font-weight:700}.ux-settings .controls{padding-top:8px}.ux-foot{font-size:11px}.hide .ux-intro,.hide .ux-modes,.hide .ux-palette,.hide .ux-settings{display:none}.hide main{padding:0}.hide .stage{border:0;border-radius:0}#show{z-index:10}@media(max-width:800px){header,main{padding:10px 12px}.ux-modes{grid-template-columns:repeat(2,minmax(0,1fr))}.ux-intro{flex-wrap:wrap}.stage{min-height:330px}}@media(min-width:801px) and (max-height:800px){header{padding:9px 20px}main{padding:8px 20px;gap:7px}.ux-modes button{min-height:42px}.ux-intro strong{font-size:26px}.stage{min-height:250px}}
`;
 replace("</style>",css+"</style>");
 replace(`<header><div><h1>JONO'S BEATBOX</h1><small>Made for the love of drums · Christmas edition</small></div>`,`<header><div><h1>JONO'S BEATBOX</h1><small>Music arcade · your kit, your pace</small></div><nav class="ux-nav" aria-label="Studio"><a class="active" href="index.html" aria-current="page">Free Play</a><a href="drum-tutor.html">Drum Studio</a><button type="button" id="ux-theme" aria-pressed="false">Light mode</button></nav>`);
 replace('<main><section class="stage"','<main><div class="ux-intro"><div><small>FREE PLAY / VISUAL STAGE</small><br><strong>Make some noise.</strong></div><div class="ux-palette" aria-label="Colour presets"><button type="button" data-ux-palette="ocean">Ocean</button><button type="button" data-ux-palette="fire">Sunset</button><button type="button" data-ux-palette="aurora">Aurora</button><button type="button" data-ux-palette="rainbow">Rainbow</button></div></div><div id="ux-modes" class="ux-modes" aria-label="Choose visual effect"></div><section class="stage"');
 replace('<div class="controls"><label>Effect <select','<div class="controls ux-panel"><label>Effect <select');
 replace('<label>Colour <select id="palette">','<button id="ux-tap-proxy" type="button">Tap / hit</button><button id="ux-reset-proxy" type="button">Reset score</button></div><details class="ux-settings"><summary>Sound &amp; visual settings</summary><div class="controls"><label>Colour <select id="palette">');
 replace('<p class="help" id="status"','</details><p class="help ux-foot" id="status"');
 replace('ctx.fillStyle="#090e1c";ctx.fillRect(0,0,W,H);','ctx.fillStyle="#101a2c";ctx.fillRect(0,0,W,H);');
 replace('ctx.fillRect(24+i*w,H-26-h,Math.max(1,w-gap),h);if(m==="spectrum")','{const x=24+i*w,y=H-26-h,bw=Math.max(1,w-gap);if(ctx.roundRect){ctx.beginPath();ctx.roundRect(x,y,bw,h,Math.min(6,bw/2,h/2));ctx.fill()}else ctx.fillRect(x,y,bw,h)}if(m==="spectrum")');
 const ux=`
<script>
(function(){
 const el=id=>document.getElementById(id),mode=el('mode'),theme=el('ux-theme');
 const descriptions=['Colour bars','Pixel lights','Bass rings','Sound waves','Colour flow','Make a pattern','Follow the beat'];
 const buttons=Array.from(mode.options,(o,i)=>{const b=document.createElement('button');b.type='button';b.textContent=o.textContent;const sub=document.createElement('span');sub.textContent=descriptions[i]||'Visual effect';b.append(sub);b.dataset.value=o.value;b.onclick=()=>{mode.value=o.value;mode.dispatchEvent(new Event('input',{bubbles:true}));sync()};el('ux-modes').append(b);return b});
 function sync(){buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.value===mode.value)))}
 function setTheme(t){document.documentElement.dataset.theme=t;theme.textContent=t==='light'?'Dark mode':'Light mode';theme.setAttribute('aria-pressed',String(t==='light'));try{localStorage.setItem('beatbox-theme-v1',t)}catch{}}
 let saved='dark';try{saved=localStorage.getItem('beatbox-theme-v1')==='light'?'light':'dark'}catch{}setTheme(saved);
 theme.onclick=()=>setTheme(document.documentElement.dataset.theme==='light'?'dark':'light');
 const set=(id,value)=>{el(id).value=value;el(id).dispatchEvent(new Event('input',{bubbles:true}))};
 document.querySelectorAll('[data-ux-palette]').forEach(b=>b.onclick=()=>{const p=b.dataset.uxPalette;if(p==='aurora'){set('colorA','#13d9bb');set('colorB','#a78bfa');set('palette','custom')}else set('palette',p)});
 el('ux-tap-proxy').onclick=()=>el('tap').click();el('ux-reset-proxy').onclick=()=>el('reset').click();
 mode.addEventListener('input',sync);document.addEventListener('keydown',()=>requestAnimationFrame(sync));sync();
})();
</script>`;
 replace("</body></html>",ux+"</body></html>");
 return html;
}
if(require.main===module){const fs=require("node:fs"),path=require("node:path"),a=process.argv[2],b=process.argv[3];if(!a||!b||path.resolve(a)===path.resolve(b))throw Error("Supply distinct input and output paths");const result=polishFreePlay(fs.readFileSync(a,"utf8"));for(const m of result.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))new Function(m[1]);fs.writeFileSync(b,result,{flag:"wx"});console.log("Candidate generated; run browser and audio tests before deployment.");}
module.exports=polishFreePlay;
