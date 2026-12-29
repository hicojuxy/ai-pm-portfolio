'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path');
const review=require('../skills/labelproof-review/scripts/review.cjs');
const rules=require('../skills/labelproof-review/scripts/rules.cjs');
const read=name=>fs.readFileSync(path.resolve(__dirname,name),'utf8').replaceAll('\r\n','\n');
assert.equal(read('../skills/labelproof-review/scripts/rules.cjs'),read('../../../docs/labelproof/core.js'));
const sample={sku:'FJ-500-O',label:'FJORA 500 mL, 1 Pack, Orange',title:'FJORA Water Bottle, 750 mL, 2 Pack, Orange'};
const result=review(sample).results[0];
assert.equal(result.status,'conflict');
assert.deepEqual(result.fields.map(f=>f.state),['conflict','conflict','match']);
assert.deepEqual(result.fields[1].package_quotes,['1 Pack']);
const cases=[
 ['0.5L 1 pack orange','500毫升 单瓶装 橙色','aligned'],
 ['蓝色 2 件装 750毫升','Blue 0.75 L, pack of 2','aligned'],
 ['2x500ml, pink','500 ml x2 pink','aligned'],
 ['black 1L 2 pcs','黑色 2 件装 1000ml','aligned'],
 ['Blue 0.8 L or 1L 1 pack','blue 0.8L 1 pack','review'],
 ['Blue 0.8L','Blue 0.8L 1 pack','review'],
 ['Blue 0.8L 1 pack','blue 0.8L 1 pack total','review'],
 ['Blue 0.8L 1 pack','Blue 0.8L 1 pack, red lid','review'],
 ['BLUE 1 Pack 20 oz','BLUE 1 Pack 20 oz','review'],
 ['Red 750 mL 3 PACK','Red 750 mL single','review'],
 ['RED 500 mL 1 PACK','WHITE 500 mL 1 PACK','conflict'],
 ['0.5 L white 1 pack','500 mL 2 Pack WHITE','conflict'],
 ['Orange 2 Pack 500 mL','橙色 1 升，2 件装','conflict'],
];
for(const [label,title,expected] of cases){
  assert.equal(review({sku:'test',label,title}).results[0].status,expected,label);
}
assert.equal(rules.parse([{text:sample.label,confidence:.7999}]).ready,false);
assert.equal(rules.parse([{text:sample.label,confidence:.8}]).ready,true);
assert.equal(rules.drafts(rules.parse('1 Pack Orange')),null);
assert.equal(rules.drafts(rules.parse(sample.label)).zh,'水瓶，500 毫升，1 件装，橙色');
for(const input of [[],[sample,sample],Array(101).fill(sample),{...sample,title:' '},{...sample,sku:'0'.repeat(81)},null]){
  assert.throws(()=>review(input));
}
console.log('3-field example,',cases.length,'comparisons, threshold, draft and rejection checks OK');
console.log(JSON.stringify(result,null,2));
