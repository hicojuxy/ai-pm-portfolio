/* Currency fields have two decimals. Work in hundredths and compare rational amounts before rounding. */
function priceTools(){
  'use strict';
  const cents=n=>Math.round(n*100);
  const num=(n,min,max,places=2)=>Number.isFinite(n)&&n>=min&&n<=max&&Math.abs(Math.round(n*10**places)-n*10**places)<1e-6;
  const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
  const word=(s,len)=>typeof s==='string'&&s.length<=len&&s.trim().length&&!/[\x00-\x1F]/.test(s);
  const check=(ok,msg)=>{if(!ok)throw new Error(msg)};
  const norm=s=>s.normalize('NFKC').trim().replace(/\s+/g,' ').toUpperCase();
  const yuan=amount=>'¥'+(amount/100).toFixed(2);
  function validate(m){
    const {target:t,settings:s,offers:o}=m;
    check(t&&word(t.model,48)&&word(t.color,14)&&integer(t.ml,1,20000)&&t.pack===1,'目标是单瓶，需填写型号、颜色及整数毫升数。');
    check(s&&num(s.usd,.01,100)&&num(s.eur,.01,100)&&[12,24,48,72].includes(s.hours)
      &&typeof s.member==='boolean'&&typeof s.allowPacks==='boolean','请检查演示汇率、小数位、时效和优惠条件。');
    check(s.dropMetric===undefined||['amount','percent'].includes(s.dropMetric),'请指定降额或降幅口径。');
    check(Array.isArray(o)&&o.length>=1&&o.length<=200,'每次支持 1–200 条报价。');
    const ids=new Set();
    o.forEach((v,i)=>{
      const hint='第 '+(i+1)+' 条';
      check(v&&word(v.id,20)&&/^[A-Za-z0-9_-]+$/.test(v.id)&&!ids.has(norm(v.id)),hint+'报价编号无效或重复。');
      ids.add(norm(v.id));
      check(word(v.seller,32)&&word(v.model,48)&&word(v.color,14)&&integer(v.ml,1,20000)&&integer(v.pack,1,99),hint+'请核对渠道、型号、颜色、单瓶容量及包装件数。');
      check(['CNY','USD','EUR'].includes(v.currency)&&num(v.price,.01,100000)
        &&(v.previous===null||num(v.previous,.01,100000))&&(v.freight===null||num(v.freight,0,100000))
        &&num(v.coupon,0,100000)&&v.coupon<=v.price,hint+'请检查货币、金额和会员券。金额最多两位小数，券不能高于当前标价。');
      check(integer(v.age,0,8760)&&typeof v.stock==='boolean'&&typeof v.verified==='boolean',hint+'缺少采集时距、库存或规格确认状态。');
    });
    return true;
  }
  function inspect(v,m){
    const {target:t,settings:s}=m;
    const reasons=[];
    if(!v.verified)reasons.push('规格未经确认');
    if(norm(v.model)!==norm(t.model))reasons.push('型号不同');
    if(v.ml!==t.ml)reasons.push('容量不同');
    if(norm(v.color)!==norm(t.color))reasons.push('颜色不同');
    if(!s.allowPacks&&v.pack!==1)reasons.push('多件装');
    if(!v.stock)reasons.push('缺货');
    if(v.age>s.hours)reasons.push('超出时效');
    if(v.freight===null)reasons.push('缺少运费');
    const accepted=reasons.length===0;
    if(!accepted)return {offer:v,accepted,reasons,unit:null,previous:null,delta:null};
    const rate={CNY:1,USD:s.usd,EUR:s.eur}[v.currency];
    const discount=s.member?cents(v.coupon):0;
    const shipping=cents(v.freight);
    // Keep exact hundredths of CNY fen until display. A checkout buys one complete pack.
    const total=(cents(v.price)+shipping-discount)*cents(rate);
    const previous=v.previous==null||discount>cents(v.previous)?null:(cents(v.previous)+shipping-discount)*cents(rate);
    const denom=100*v.pack;
    const money=Math.round(total/100);
    const unit=Math.round(total/denom);
    const old=previous===null?null:Math.round(previous/denom);
    const delta=old===null?null:old-unit;
    return {offer:v,accepted,reasons,unit,previous:old,delta,rate,shipping,discount,money,total,denom};
  }
  function tools(m,choice){
    validate(m);
    check(['lowest','drop','audit'].includes(choice),'请选择核对工具，未执行其他动作。');
    const rows=m.offers.map(v=>inspect(v,m));
    const accepted=rows.filter(r=>r.accepted),excluded=rows.filter(r=>!r.accepted);
    const tie=(a,b)=>a.offer.id.localeCompare(b.offer.id,'en');
    const priceSort=(a,b)=>(a.total*b.denom-b.total*a.denom)||tie(a,b);
    const withoutHistory=accepted.filter(r=>r.previous===null);
    const percent=m.settings.dropMetric==='percent';
    const deltaSort=(a,b)=>percent?b.delta*a.previous-a.delta*b.previous:b.delta-a.delta;
    const down=accepted.filter(r=>r.delta!==null&&r.delta>0).sort((a,b)=>deltaSort(a,b)||tie(a,b));
    const rank=accepted.slice().sort(priceSort);
    const picks={lowest:rank,drop:down,audit:excluded}[choice];
    const first=picks[0];
    let winners=[];
    if(choice==='lowest'&&first)winners=rank.filter(r=>r.total*first.denom===first.total*r.denom);
    if(choice==='drop'&&first)winners=down.filter(r=>deltaSort(r,first)===0);
    const winnerIds=winners.map(r=>r.offer.id);
    const names=winners.map(r=>r.offer.seller).join('、');
    const result=choice==='audit'?excluded.length+' 条未纳入':
      !first?choice==='lowest'?'暂无可比报价':accepted.length===withoutHistory.length?'暂无可比历史':'未发现降价':
      (choice==='drop'?(percent?'降幅 '+(100*first.delta/first.previous).toFixed(2)+'%':'每瓶降 '+yuan(first.delta)):yuan(first.unit)+' / 瓶');
    const caption=choice==='audit'?excluded.length?'查看未纳入的原因':'当前全部可比':
      !first?choice==='lowest'?'先核实资料或调整筛选条件':'只比较有上次标价的记录':
      names+(winners.length>1?' · 并列':'');
    return {choice,result,caption,rows,picks,winnerIds,count:rows.length,
      eligible:accepted.length,rejected:excluded.length,withoutHistory:withoutHistory.length,drops:down.length};
  }
  function compact(m,choice){
    const v=tools(m,choice);
    const ratio=choice==='drop'&&m.settings.dropMetric==='percent';
    return {choice:v.choice,summary:v.result,channels:v.caption,snapshot_size:v.count,eligible:v.eligible,
      ...(ratio?{drop_metric:'percent'}:{}),
      no_prior:v.withoutHistory,drops:v.drops,excluded:v.rejected,
      items:v.picks.map(r=>({id:r.offer.id,seller:r.offer.seller,reasons:r.reasons,
         ...(ratio?{decrease_percent:+(100*r.delta/r.previous).toFixed(2)}:{}),
         landed:r.accepted?yuan(r.money):null,unit:r.accepted?yuan(r.unit):null,
         prior:r.previous===null?null:yuan(r.previous),saving:r.delta===null?null:yuan(r.delta)})),
      scope:'模拟报价或本次录入。已给金额假定含税，上一轮标价按相同运费、券和汇率重算。未访问店铺。'};
  }
  return {validate,tools,compact,inspect,yuan};
}
if(typeof window!=='undefined')window.PriceTools=priceTools();
if(typeof module!=='undefined')module.exports=priceTools();
