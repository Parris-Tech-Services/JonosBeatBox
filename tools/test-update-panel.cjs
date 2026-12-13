const assert=require("node:assert/strict");
const {describe}=require("../modules/update-panel.js"),integrate=require("./integrate-update-panel.cjs"),fs=require("node:fs"),path=require("node:path");
const root=path.join(__dirname,".."),client=fs.readFileSync(path.join(root,"modules/update-panel.js"),"utf8"),actual=fs.readFileSync(path.join(root,"index.html"),"utf8");
const source="<!doctype html><html><head><style>body{margin:0}</style><style>button{font:inherit}</style></head><body><button id=\"app-version\"></button><canvas id=\"screen\"></canvas><button id=\"mic\"></button><details class=\"ux-settings\"><summary>Settings</summary></details><p class=\"help ux-foot\"></p><script>const sample = 1;</script></body></html>";
let count=0;const check=(s,fn)=>{fn();count++;console.log("PASS "+s)};
function run(describe,integrate,client,source,assert,check){
 const cases=[["queued","Checking for updates…"],["checking","Checking for updates…"],["available","Update available"],["ready","Update installed"],["current","Latest update is already installed"],["rollback","Previous version restored"],["error","Could not check or install update"],["unavailable","Update service unavailable"],["inactive","No stable update published yet"],["pinned","Selected version retained"]];
 for(const [state,title] of cases)check(state,()=>assert.equal(describe({state,installed:3,latest:3},3).title,title));
 check("never claim latest on mismatched release",()=>assert.notEqual(describe({state:"current",installed:2,latest:3},2).title,"Latest update is already installed"));
 check("busy and reload flags",()=>{assert.equal(describe({state:"available",installed:2,latest:3},2).busy,true);assert.equal(describe({state:"current",installed:3,latest:3},2).reload,true);assert.equal(describe({state:"current",installed:3,latest:3},3).reload,false)});
 check("unknown installed status",()=>assert.equal(describe({},null).info,"Installed release unknown"));
 const out=integrate(source,client);
 check("UI in settings",()=>{assert.ok(out.indexOf('id="update-panel"')>out.indexOf('<details class="ux-settings">'));assert.ok(out.indexOf('id="update-panel"')<out.indexOf('</details><p class="help ux-foot"'))});
 check("no duplicate application IDs",()=>{for(const id of ["update-panel","update-title","update-check-button","update-reload-button","app-version","screen","mic"])assert.equal((out.match(new RegExp('id="'+id+'"','g'))||[]).length,1)});
 check("scripts compile",()=>{for(const m of out.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))new Function(m[1])});
 check("preserves original detector and application script",()=>{const original=[...source.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]);const after=[...out.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]);assert.deepEqual(after.slice(0,original.length),original)});
 check("refuses repeat integration",()=>assert.throws(()=>integrate(out,client)));
}
run(describe,integrate,client,source,assert,check);
check("main contains current inline update client",()=>{assert.ok(actual.includes(client));assert.ok(actual.includes('id="update-check-button"'));assert.ok(actual.includes('id="sound-desk"'));assert.ok(actual.includes('id="ux-tap-proxy"'))});
check("main scripts compile and ids are unique",()=>{for(const m of actual.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(m[1]);const ids=[...actual.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length)});console.log(count+" checks passed");
