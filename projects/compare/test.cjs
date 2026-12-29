'use strict';
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const site='../../docs/compare/';
const example=require(site+'offers.js');
const {tools,compact,validate}=require(site+'calc.js');
const {propose}=require(site+'policy.js');
let checks=0;
function check(value,expected){assert.deepEqual(value,expected);checks++;}
function group(name,fn){fn();console.log(name,'OK',checks);}
group('Default case',()=>{
  const m=example(),a=tools(m,'lowest'),d=tools(m,'drop'),e=compact(m,'audit');
  check([a.eligible,d.drops,e.excluded],[4,3,8]);
  check(a.winnerIds,['A02']);check(d.winnerIds,['A01']);
  check(a.picks.map(v=>v.unit),[7344,7644,7650,8568]);
  check(d.picks.map(v=>v.delta),[1440,702,288]);check(d.withoutHistory,1);
  check(e.items.map(x=>x.reasons.join(',')),['多件装','缺少运费','超出时效','缺货','容量不同','型号不同','颜色不同','规格未经确认']);
  check(m,example());
});
group('Changing a single assumption',()=>{
  const m=example(),first=()=>tools(m,'lowest').picks[0];
  m.settings.member=true;check(first().unit,7020);check(first().offer.id,'A03');
  m.settings.allowPacks=true;check(first().unit,6480);check(first().money,12960);
  m.settings.hours=48;check(first().offer.id,'A07');
  m.offers[5].freight=0;check(first().unit,5976);
  m.offers[5].freight=null;check(first().unit,6300);
  m.settings.hours=12;m.settings.eur=9;m.settings.usd=8.80;check(first().offer.id,'A04');
  m.target.color='蓝色';check(first().offer.id,'A11');
  m.target.ml=260;check(tools(m,'lowest').eligible,0);
  check(tools(m,'drop').result,'暂无可比历史');
});
group('Ties, missing history, locked coupon and exact cents',()=>{
  const m=example();m.offers=[m.offers[3]];
  const o=m.offers[0];o.age=24;o.price=.30;o.freight=.02;o.coupon=.03;
  m.settings.member=true;
  check(tools(m,'lowest').picks[0].unit,29);
  check(tools(m,'drop').withoutHistory,1);o.previous=.02;check(tools(m,'drop').withoutHistory,1);
  o.previous=.3;check(tools(m,'drop').drops,0);
  m.offers.push({...o,id:'A16',pack:2,price:.59});
  m.settings.allowPacks=true;
  check(tools(m,'lowest').winnerIds,['A04','A16']);
  m.offers[1].price=.58;
  check(tools(m,'lowest').winnerIds,['A16']);
  check(tools(m,'lowest').picks[0].unit,29);
  o.age++;check(tools(m,'lowest').rejected,1);
  m.offers[1].stock=false;m.offers[1].freight=null;
  check(tools(m,'audit').picks[1].reasons,['缺货','缺少运费']);
});
group('Malformed input',()=>{
  for(const patch of [{price:-1},{freight:'0'},{age:1.4},{pack:0},{coupon:9000},{id:'A02'},
    {id:'a02'},{previous:2.333},{verified:'true'},{model:''},{currency:'AAA'},{stock:0},{price:Infinity}]){
    const m=example();Object.assign(m.offers[0],patch);assert.throws(()=>validate(m));checks++;
  }
  for(const s of [{hours:49},{usd:0},{eur:.005},{allowPacks:1}]){
    const m=example();Object.assign(m.settings,s);assert.throws(()=>validate(m));checks++;
  }
  const m=example();assert.throws(()=>tools(m,'buy'));checks++;
  m.offers=[];assert.throws(()=>validate(m));checks++;
});
group('Tools and archived executions',()=>{
  for(const [q,c] of [['哪家到手便宜？','lowest'],['谁的降幅最大？','drop'],['哪些被排除了？','audit'],
    ['帮我买下最低价的','hold'],['把最低价电邮给小李','hold'],['可以帮我发给同事吗','hold']])
    check(propose(q).choice,c);
  const traces=require('./eval/mcp-traces.json');
  check(traces.filter(r=>r.execution).length,3);
  for(const r of traces.filter(x=>x.execution))check(r.execution.response,compact(example(),r.confirmed));
  check(traces.find(r=>r.id==='V19').state,'blocked');
});
group('Amount and percentage are distinct questions',()=>{
  const m=example();
  const a=m.offers[3];
  m.offers=[{...a,id:'A',price:85,previous:100,freight:0},{...a,id:'B',price:40,previous:50,freight:0}];
  check(tools(m,'drop').winnerIds,['A']);
  m.settings.dropMetric='percent';check(tools(m,'drop').winnerIds,['B']);
  check(compact(m,'drop').items.map(r=>r.decrease_percent),[20,15]);
  m.offers[0].price=80;check(tools(m,'drop').winnerIds,['A','B']);
  m.settings.dropMetric='other';assert.throws(()=>validate(m));checks++;
});
console.log(checks,'checks passed');
