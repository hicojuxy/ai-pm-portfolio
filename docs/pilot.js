'use strict';
(() => {
  const $=s=>document.getElementById(s);
  const fields=[
    ['eligible','每月适用工单量',2000,0,10000000,'件',1],
    ['use','实际使用工具的比例',50,0,100,'%'],
    ['minutes','平均每件节省时间',1.5,-120,120,'分钟'],
    ['util','节省工时的实际利用率',80,0,100,'%'],
    ['hour','每小时人工价值',60,0,5000,'元'],
    ['auditRate','额外抽查率',20,0,100,'%'],
    ['auditTime','单次抽查用时',1,0,120,'分钟'],
    ['errorRate','工具引入的返工率',2,0,100,'%'],
    ['errorTime','单次返工用时',12,0,1440,'分钟'],
    ['fee','每件辅助工单运行费',0.08,0,1000,'元'],
    ['monthly','每月固定费用',500,0,100000000,'元']
  ];
  const presets=[...document.querySelectorAll('[data-case]')];
  const format=(x,places=2)=>x.toLocaleString('zh-CN',{minimumFractionDigits:places,maximumFractionDigits:places});
  const money=x=>(x<0?'−':'')+'¥'+format(Math.abs(x));
  function show() {
    const v={};
    for (const [key,name,,min,max] of fields) {
      const item=$('p-'+key);
      if(!item.validity.valid || !Number.isFinite(item.valueAsNumber)) {
        $('problem').textContent='请检查「'+name+'」，输入范围 '+min+' 至 '+max+(key==='eligible'?' 的整数。':'。');
        $('values').hidden=true; $('problem').hidden=false;
        $('mobileValue').textContent='检查输入';
        return;
      }
      v[key]=item.valueAsNumber;
    }
    $('problem').hidden=true; $('values').hidden=false;
    const n=v.eligible*v.use/100;
    const gross=v.minutes*(v.minutes<0?1:v.util/100)*v.hour/60;
    const audit=v.auditRate/100*v.auditTime*v.hour/60;
    const mistakes=v.errorRate/100*v.errorTime*v.hour/60;
    const contribution=gross-audit-mistakes-v.fee;
    const perEligible=contribution*v.use/100;
    const net=n*contribution-v.monthly;
    const writes={
      net:money(net), mobileValue:money(net), volume:'每月约 '+format(n,n%1?1:0)+' 件工单使用辅助工具',
      gross:money(n*gross),audit:money(-n*audit),mistakes:money(-n*mistakes),
      variable:money(-n*v.fee),fixed:money(-v.monthly),contribution:money(contribution),
      minimum:v.monthly===0?'0 件':perEligible>1e-10?format(Math.ceil(v.monthly/perEligible-1e-9),0)+' 件/月':'无法保本',
      insight:!v.use?'使用率为零，无法通过辅助处理分摊成本。':
        contribution<=1e-10?'每辅助一件工单都没有正的边际收益。先减返工或缩小试点范围。':
        net<-.005?'仍未覆盖每月固定费。建议先验证采用比例和时间利用率。':
        Math.abs(net)<=.005?'按现有假设收支相抵，需验证参数波动。':
        '按此假设可以覆盖成本。先核对真实的节省时间与返工率，再决定是否扩大。'
    };
    for(const [key,value] of Object.entries(writes)) $(key).textContent=value;
    $('net').classList.toggle('negative',net<-.005); $('insight').classList.toggle('good',net>.005);
  }
  function choose(preset) {
    for(const [key,,base] of fields) $('p-'+key).value=base;
    if (preset==='busy') $('p-util').value=50;
    if (preset==='error') $('p-errorRate').value=6;
    presets.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.case===preset)));
    show();
  }
  for (const [key,name,base,min,max,unit,step] of fields) {
    const line=document.createElement('div'), label=document.createElement('label');
    const input=document.createElement('input'), description=document.createElement('span');
    line.className='row';label.htmlFor='p-'+key;label.textContent=name;
    Object.assign(input,{id:'p-'+key,type:'number',min,max,step:step||'any',value:base,required:true});
    input.setAttribute('aria-label',name+'（'+unit+'）');
    description.textContent=unit;
    input.addEventListener('input',()=>{presets.forEach(b=>b.setAttribute('aria-pressed','false'));show();});
    line.append(label,input,description);$('inputs').append(line);
  }
  presets.forEach(b=>b.onclick=()=>choose(b.dataset.case));
  $('defaults').onclick=()=>choose('default');show();
})();
