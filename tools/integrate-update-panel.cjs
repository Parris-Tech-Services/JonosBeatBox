#!/usr/bin/env node
"use strict";
// Generate a separate integration candidate; never overwrite the active app.
const fs=require("node:fs"),path=require("node:path");
function integrate(html,client){
 if(html.includes('id="update-panel"'))throw Error("Update panel already present");
 const replace=(a,b)=>{if(html.split(a).length!==2)throw Error("Expected one integration anchor: "+a);html=html.replace(a,()=>b)};
 replace("</style></head>",'.update-panel{margin-top:12px;padding:14px;border:1px solid var(--line);border-radius:12px;background:var(--panel)}.update-panel h3{margin:0 0 8px;color:var(--ink)}.update-panel p{margin:6px 0;color:var(--sub)}.update-panel .update-meta{font-size:12px}.update-panel .update-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}</style></head>');
 replace('</details><p class="help ux-foot"','<section id="update-panel" class="update-panel" aria-label="BeatBox updates"><h3>Software updates</h3><strong id="update-title" role="status" aria-live="polite">Ready to check for updates</strong><p id="update-detail">BeatBox checks automatically.</p><p class="update-meta"><span id="update-installed">Installed release unknown</span> · Last check: <span id="update-checked">Not checked yet</span></p><div class="update-actions"><button type="button" id="update-check-button">Check for updates</button><button type="button" id="update-reload-button" hidden>Reload BeatBox</button></div></section></details><p class="help ux-foot"');
 replace("</body></html>",'<script>'+client+'\nBeatBoxUpdate.mount(document,async(path,options)=>{if(!["/update-status.json","/update-check"].includes(path))throw Error("Unexpected update route");const r=await fetch(path,{...options,credentials:"same-origin",redirect:"error",signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error("Update service unavailable");return r.json()});</script></body></html>');
 return html;
}
if(require.main===module){const [input,output]=process.argv.slice(2);if(!input||!output||path.resolve(input)===path.resolve(output))throw Error("Provide distinct input/output paths");const client=fs.readFileSync(path.join(__dirname,"../modules/update-panel.js"),"utf8");const html=integrate(fs.readFileSync(input,"utf8"),client);for(const m of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))new Function(m[1]);fs.writeFileSync(output,html,{flag:"wx"})}
module.exports=integrate;
