const {renderKit}=require('./drum-kit-emulator.cjs');
const assert=require('node:assert/strict');
const read=file=>require('fs').readFileSync(file,'utf8');
const functions=file=>{
 const html=read(file);
 return html.match(/function drumFamily[\s\S]*?\n}/)[0]+'\n'+html.match(/function goertzel[^\n]+/)[0];
};
const code=functions('index.html');
assert.equal(code,functions('beat-lab.html'));
const classify=Function(code+';return drumFamily')();
assert.equal(classify(new Float32Array(2048),48000),null);
const errors={};let count=0;
for(const [drum,label] of Object.entries({kick:'low','high-tom':'tom','floor-tom':'floor',snare:'mid',hat:'high',crash:'high'}))
 for(const rate of [44100,48000])
 for(const velocity of [.2,.6,.95]){
  const pcm=renderKit({duration:150,noise:.006,events:[{ms:60,drum,velocity}]},rate);
  for(const delay of [24,29,34,39,44,49]){
   const end=Math.round((60+delay)*rate/1000);
   const got=classify(pcm.subarray(end-2048,end),rate);
   count++;
   if(got!==label){const key=drum+' -> '+got;errors[key]=(errors[key]||0)+1}
  }
 }
console.log(count,'synthetic attack windows',errors);
assert.deepEqual(errors,{});
