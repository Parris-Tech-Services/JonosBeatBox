#!/usr/bin/env node
"use strict";
const fs=require("node:fs"),path=require("node:path");
function integrate(s){
 const marker="/* BeatBox grouped settings v1 */";if(s.includes(marker))return s;
 const start=s.indexOf('<details class="ux-settings">'),end=s.indexOf('</details><p class="help ux-foot"',start);if(start<0||end<0)throw Error("Settings anchors changed");
 const original=s.slice(start,end),prefix=original.slice(0,original.indexOf("</summary>")+10),panel=original.slice(prefix.length),update=panel.indexOf('<section id="update-panel"');if(update<0)throw Error("Missing updates");
 const controls=panel.slice(0,update),updates=panel.slice(update);
 const get=(re)=>{const m=controls.match(re);if(!m)throw Error("Missing "+re);return m[0]};
 const label=id=>get(new RegExp('<label>[^<]*(?:<[^>]+>[^<]*)*?<(?:(?:input|select))[^>]*id="'+id+'"[^>]*>[\\s\\S]*?</label>'));
 // Restrict each extraction to one label; never span adjacent labels.
 const labels=[...controls.matchAll(/<label>[\s\S]*?<\/label>/g)].map(m=>m[0]);
 const find=id=>{const a=labels.filter(x=>x.includes('id="'+id+'"'));if(a.length!==1)throw Error("Missing label "+id);return a[0]};
 const button=id=>get(new RegExp('<button\\b[^>]*\\bid="'+id+'"[^>]*>[\\s\\S]*?</button>'));
 const presets=get(/<div class="ux-palette"[\s\S]*?<\/div>/),pattern=get(/<div class="controls" id="patternRow"[\s\S]*?<\/div>/);
 const group=(title,body)=>'<section class="bb-setting-group" aria-label="'+title+'"><h3>'+title+'</h3>'+body+'</section>';
 const row=(...items)=>'<div class="controls">'+items.join("")+'</div>';
 const appearance=group("Appearance",row(find("brightness"),find("modeSet"),find("palette"),find("colorA"))+presets+pattern);
 const sound=group("Sound and rhythm",row(find("gain"),button("recal"),button("open-desk"))+row(find("tempo"),button("tap"),button("ux-reset-proxy"),button("reset")));
 const access=group("Accessibility and display",row(button("full"),button("hide"))+'<p>BeatBox follows your system’s reduced-motion preference. Use Tab to move between controls and Enter or Space to activate a focused button.</p>');
 const help=group("Help and About",'<p>Play with your microphone, or use Tap a beat / Space without one. Microphone sound stays on this device. Recalibrate in a quiet room if hits are detected during silence.</p><button type="button" class="bb-about-link">About BeatBox</button>');
 // Use existing About button rather than adding new behaviour.
 const helpSafe=help.replace('<button type="button" class="bb-about-link">About BeatBox</button>','<p>For version and privacy details, select the version badge at the top of the screen.</p>');
 const grouped=prefix+appearance+sound+access+group("Software updates and versions",updates)+helpSafe;
 const beforeIds=[...original.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]).sort(),afterIds=[...grouped.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]).sort();if(JSON.stringify(beforeIds)!==JSON.stringify(afterIds))throw Error("Settings IDs changed");
 const elements=x=>[...x.matchAll(/<(?:label|button|input|select|option|output)\b[^>]*>/g)].map(m=>m[0]).sort();if(JSON.stringify(elements(original))!==JSON.stringify(elements(grouped)))throw Error("Settings controls changed");
 s=s.slice(0,start)+grouped+s.slice(end);
 const css='\n'+marker+'\n.bb-setting-group{padding:16px 0;border-top:1px solid var(--line);min-width:0}.bb-setting-group h3{font-size:18px;margin:0 0 12px;color:var(--ink)}.bb-setting-group p{font-size:14px;line-height:1.5;color:var(--sub);margin:8px 0}.bb-setting-group .controls{gap:12px;flex-wrap:wrap;margin:8px 0}.bb-setting-group .update-panel{margin:8px 0}.bb-setting-group .controls label{min-width:0;flex-wrap:wrap}.bb-setting-group .controls select{max-width:100%}@media(max-width:650px){.bb-setting-group{padding:12px 0}.bb-setting-group .controls{gap:8px}}\n';
 const at=s.lastIndexOf("</style>");return s.slice(0,at)+css+s.slice(at)
}
function verify(before,after){
 let n=0;const check=(v,m)=>{if(!v)throw Error(m);n++};const scripts=s=>[...s.matchAll(/<script\b[^>]*>[\s\S]*?<\/script>/g)].map(x=>x[0]);check(JSON.stringify(scripts(before))===JSON.stringify(scripts(after)),"scripts changed");const ids=s=>[...s.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]).sort();check(JSON.stringify(ids(before))===JSON.stringify(ids(after)),"IDs changed");check(integrate(after)===after,"not idempotent");for(const name of ["Appearance","Sound and rhythm","Accessibility and display","Software updates and versions","Help and About"])check(after.includes('class="bb-setting-group" aria-label="'+name+'"'),"missing "+name);check(after.includes('id="patternRow" hidden'),"custom settings visibility changed");check(after.includes('id="version-apply" disabled'),"version guard changed");return n;
}
if(require.main===module){const file=path.resolve(__dirname,"../index.html"),before=fs.readFileSync(file,"utf8"),after=integrate(before);console.log(verify(before,after)+" checks passed");if(process.argv.includes("--write"))fs.writeFileSync(file,after)}
module.exports={integrate,verify};
