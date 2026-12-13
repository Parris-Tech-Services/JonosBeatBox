const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
for(const id of ['open-desk','sound-desk','desk-strips','desk-close','desk-reset'])assert.ok(html.includes(`id="${id}"`),`missing ${id}`);
for(const token of ['buildMicChain','createDynamicsCompressor','createBiquadFilter','deskBusGain','deskMasterGain','highpass','lowshelf','peaking','highshelf','StereoPanner','data-meter','data-fader','data-toggle'])assert.ok(html.includes(token),'missing '+token);
assert.ok(html.includes('deskControl(')&&html.includes('data-desk="${key}"'),'expected mic processing controls');
console.log('Sound desk structure: PASS');
