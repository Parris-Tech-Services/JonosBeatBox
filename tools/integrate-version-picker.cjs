"use strict";
const fs=require("node:fs"),path=require("node:path");
function integrate(html,client){
 if(html.includes('id="version-select"'))throw Error("Already integrated");
 const anchor='</section></details><p class="help ux-foot"';
 if(html.split(anchor).length!==2||!html.includes('id="update-panel"'))throw Error("Integrate update panel first");
 const section='<div class="update-panel" aria-label="Switch BeatBox version"><h3>Choose a BeatBox version</h3><p id="version-status" role="status" aria-live="polite">Checking retained releases…</p><label>Installed versions <select id="version-select"></select></label><p>Choose an older release to pause automatic updates. Resume updates to follow the newest verified release. These are app versions only, not Linux versions.</p><div class="update-actions"><button type="button" id="version-apply" disabled>Switch version</button><button type="button" id="version-resume" disabled>Follow latest release</button><button type="button" id="version-refresh">Refresh list</button><button type="button" id="version-reload" hidden>Reload BeatBox</button></div></div>';
 return html.replace(anchor,()=>'</section>'+section+'</details><p class="help ux-foot"').replace("</body></html>",()=>'<script>'+client+'\nBeatBoxVersions.mount(document,async(p,o)=>{if(!["/update-versions.json","/update-version"].includes(p))throw Error("Invalid route");const r=await fetch(p,{...o,cache:"no-store",credentials:"same-origin",redirect:"error",signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error("Version service unavailable");return r.json()});</script></body></html>');
}
if(require.main===module){const [input,output]=process.argv.slice(2);if(!input||!output||path.resolve(input)===path.resolve(output))throw Error("Distinct input/output required");const html=integrate(fs.readFileSync(input,"utf8"),fs.readFileSync(path.join(__dirname,"../modules/version-picker.js"),"utf8"));for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(m[1]);fs.writeFileSync(output,html,{flag:"wx"})}
module.exports=integrate;
