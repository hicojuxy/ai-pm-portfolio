'use strict';
const check=require('./rules.cjs');
function one(d){
  if(!d||Array.isArray(d)||typeof d!=='object')throw Error('需要对象。');
  for(const [name,max] of [['sku',80],['label',1500],['title',350]]){
    if(typeof d[name]!=='string'||d[name].length>max||!d[name].trim())throw Error('检查字段 '+name+'，长度要求 1–'+max+'。');
  }
  const v=check.assess(d.label,d.title);
  const fields=v.rows.map(r=>({field:r.key,state:r.state,reason:r.message,
    package_value:r.package.value,title_value:r.title.value,
    package_quotes:r.package.evidence.map(e=>e.quote),title_quotes:r.title.evidence.map(e=>e.quote)}));
  return {sku:d.sku,status:v.status,caution:v.caution,fields,
    note:'只比较三项文字规格。需要回看原包装，未执行上架。'};
}
function review(data){
  const rows=Array.isArray(data)?data:[data];
  if(rows.length===0||rows.length>100)throw Error('每批 1–100 条。');
  const results=rows.map(one);
  if(new Set(results.map(item=>item.sku.trim())).size!==results.length)throw Error('SKU 重复，请先核实变体。');
  const totals={aligned:0,review:0,conflict:0};
  for(const row of results)totals[row.status]++;
  return {totals,results};
}
module.exports=review;
if(require.main===module){
  try{
    const raw=require('node:fs').readFileSync(0,'utf8').replace(/^\uFEFF/,'');
    if(raw.length>300000)throw Error('输入过长。');
    process.stdout.write(JSON.stringify(review(JSON.parse(raw)))+'\n');
  }catch(e){console.error(e.name==='SyntaxError'?'需要 UTF-8 JSON。':e.message);process.exitCode=1;}
}
