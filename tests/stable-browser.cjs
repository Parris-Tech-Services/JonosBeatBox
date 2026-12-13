// Exercise the exact three published pages without modifying the checkout.
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const manifest=JSON.parse(fs.readFileSync(process.argv[2]||path.join(root,'updates/stable.json'),'utf8'));
const pages=['beat-lab.html','drum-tutor.html','index.html'];
assert.equal(manifest.schema,1);
assert.match(manifest.commit,/^[a-f0-9]{40}$/);
assert.deepEqual(Object.keys(manifest.files).sort(),pages);
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'beatbox-payload-'));
try{
 for(const name of pages){
  const bytes=execFileSync('git',['show',manifest.commit+':'+name],{cwd:root,maxBuffer:2*1024*1024});
  assert.equal(bytes.length,manifest.files[name].size,name+' size');
  assert.equal(createHash('sha256').update(bytes).digest('hex'),manifest.files[name].sha256,name+' digest');
  fs.writeFileSync(path.join(tmp,name),bytes);
 }
 console.log('Verified three payload hashes for sequence',manifest.sequence,manifest.commit);
 fs.mkdirSync(path.join(tmp,'tests'));
 for(const test of ['browser-privacy.cjs','browser-mic-state.cjs']){
  const file=path.join(tmp,'tests',test);
  fs.copyFileSync(path.join(__dirname,test),file);
  execFileSync(process.execPath,[file],{cwd:tmp,stdio:'inherit',timeout:90000,
   env:{...process.env,NODE_PATH:require.resolve.paths('playwright').join(path.delimiter)}});
 }
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
