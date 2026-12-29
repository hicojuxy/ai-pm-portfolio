/* Read a JSON request from stdin. No network, file path or external action in the tool surface. */
'use strict';
const fs=require('node:fs');
const app='../../docs/compare/';
const market=require(app+'offers.js'),calc=require(app+'calc.js'),policy=require(app+'policy.js');
try{
  const data=fs.readFileSync(0,'utf8');
  if(data.length>500000)throw Error('Payload too big');
  const {choice,snapshot,q,metric}=JSON.parse(data);
  const source=snapshot??market();
  if(choice==='drop'&&metric)source.settings.dropMetric=metric;
  const out=choice==='plan'?policy.propose(q):calc.compact(source,choice);
  process.stdout.write(JSON.stringify(out));
}catch(e){
  console.error(String(e.message).slice(0,120));
  process.exitCode=1;
}
