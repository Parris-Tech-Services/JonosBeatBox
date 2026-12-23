#!/usr/bin/env node
"use strict";
const fs=require("node:fs"),path=require("node:path");
function run(html){
 let n=0;const check=(v,label)=>{if(!v)throw Error(label);n++};
 const expected=["spectrum","matrix","pulse","wave","rainbow","custom","rhythm","galaxy","tunnel","starburst","stage","drum-id","creatures"];
 const select=html.match(/<select id="mode">([\s\S]*?)<\/select>/)?.[1];if(!select)throw Error("Effect selector missing");
 const options=[...select.matchAll(/<option value="([^"]+)">([^<]+)<\/option>/g)].map(x=>({value:x[1],textContent:x[2]}));check(JSON.stringify(options.map(o=>o.value))===JSON.stringify(expected),"12 original effects and Creature Quest retained");
 for(const name of expected)check(html.includes('.ux-modes button[data-value="'+name+'"]::before{background-image:'),"Missing preview "+name);
 const nodes=new Map();function element(tag){return {tag,hidden:false,dataset:{},attrs:{},children:[],append(...items){for(const i of items){const k=this.children.indexOf(i);if(k>=0)this.children.splice(k,1);this.children.push(i)}},setAttribute(k,v){this.attrs[k]=v}}}
 const el=id=>{if(!nodes.has(id))nodes.set(id,element("fixture"));return nodes.get(id)};
 const mode=el("mode");mode.options=options;mode.value="spectrum";let events=0;mode.dispatchEvent=()=>events++;
 const a=html.indexOf("const descriptions="),b=html.indexOf("function setTheme(",a);if(a<0||b<0)throw Error("Browser code anchors changed");
 const api=Function("mode","document","el","localStorage","Event",html.slice(a,b)+"\nsync();return {buttons,groups,headings};")(mode,{createElement:element},el,{getItem:()=>null,setItem(){}},function Event(){});
 check(api.buttons.length===13&&api.groups.length===3,"13 buttons and three families");
 check(api.buttons.every(x=>x.children[0]?.textContent&&x.children[0].textContent!=="Visual effect"),"Every effect described");
 for(let i=0;i<expected.length;i++){api.buttons[i].onclick();check(mode.value===expected[i]&&api.buttons[i].attrs["aria-pressed"]==="true"&&api.buttons.filter(x=>x.attrs["aria-pressed"]==="true").length===1,"Select "+expected[i]);}
 check(events===13,"All selections dispatch actual input");
 api.buttons[11].onclick();const set=el("modeSet");set.value="classic";set.onchange();check(api.buttons.filter(x=>!x.hidden).length===8&&mode.value==="spectrum"&&api.headings[2].hidden,"Classic mode filters and falls back");
 set.value="all";set.onchange();check(api.buttons.every(x=>!x.hidden)&&!api.headings[2].hidden,"All effects restored");
 check(html.includes('@media(forced-colors:active){.ux-modes button::before{display:none}}'),"Forced-colours preview fallback");
 check(html.includes('id="patternRow" hidden')&&html.includes('$("patternRow").hidden=$("mode").value!=="custom"'),"Custom settings wired");
 return n;
}
if(require.main===module)console.log(run(fs.readFileSync(path.join(__dirname,"../index.html"),"utf8"))+" effect checks passed");
module.exports=run;
