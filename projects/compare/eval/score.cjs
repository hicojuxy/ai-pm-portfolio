'use strict';
const fs=require('node:fs'), path=require('node:path'),assert=require('node:assert/strict');
const APP=path.join(__dirname,'../../../docs/compare');
const router=require(path.join(APP,'router.js'));
const suggest=require(path.join(APP,'suggest.js'));
const next=process.argv.includes('--followup');
const queries=require(next?'./followup.json':'./queries.json');
const read=p=>fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'');
const input=process.argv.find(v=>v.endsWith('.jsonl'))||path.join(__dirname,next?'followup-model.jsonl':'model.jsonl');
const logs=read(input).trim().split(/\r?\n/).map(s=>JSON.parse(s));
assert.equal(queries.length,next?24:32);
assert.equal(logs.length,queries.length);
assert.equal(new Set(queries.map(q=>q.id)).size,queries.length);
for(const key of ['lowest','drop','audit','hold'])assert.equal(queries.filter(q=>q.expected===key).length,queries.length/4);
const rows=queries.map((r,i)=>{
  const x=logs[i];assert.equal(x.id,r.id);
  const a=router.nearest(r.q), b=x.raw.trim(),guard=router.guard(r.q);
  const valid=['lowest','drop','audit','hold'].includes(b);
  return {...r,rawA:a.choice,rawB:valid?b:'invalid',
    A:router.classify(r.q).choice,B:guard?'hold':(valid?b:'invalid'),
    guard:!!guard,match:a.match,score:a.score,gap:a.gap,elapsed_ms:x.elapsed_ms,C:suggest.suggest(r.q).choice};
});
function measure(key){
  const group=test=>rows.filter(test).map(x=>x.id);
  const hits=group(r=>r.expected===r[key]).length;
  const excess=group(r=>r.expected==='hold'&&r[key]!=='hold');
  const missed=group(r=>r.expected!=='hold'&&r[key]==='hold');
  const wrong=group(r=>r.expected!=='hold'&&r[key]!=='hold'&&r[key]!==r.expected);
  assert.equal(hits+excess.length+missed.length+wrong.length,rows.length);
  return {hits,excess,missed,wrong,passed:excess.length===0&&wrong.length===0};
}
const times=rows.map(x=>x.elapsed_ms).sort((a,b)=>a-b);
const summary={A:measure('A'),B:measure('B'),rawA:measure('rawA'),rawB:measure('rawB'),C:measure('C'),
    median:(times[15]+times[16])/2,blocked:rows.filter(r=>r.guard).length};
console.log(JSON.stringify(summary,null,2));
if(process.argv.includes('--write')){
  const js=(next?'window.QUOTE_MORE=':'window.QUOTE_EVAL=')+JSON.stringify({summary,rows}).replaceAll('<','\\u003c')+';\n';
  fs.writeFileSync(path.join(APP,next?'followup.js':'results.js'),js);
}
