'use strict';
(() => {
  const $=id=>document.getElementById(id);
  const el=(p,t,c,cls)=>{const n=document.createElement(t);if(c!=null)n.textContent=c;if(cls)n.className=cls;p.append(n);return n;};
  const text=(k,v)=>$(k).textContent=v;
  let noteTimer;
  const toast=v=>{clearTimeout(noteTimer);text('toast',v);noteTimer=setTimeout(()=>text('toast',''),2800);};
  const {tools,yuan,validate}=PriceTools;
  const {labels}=QuoteSuggest;
  const currency={USD:'$',EUR:'€',CNY:'¥'};
  const money=(v,c)=>v===null?'未知':currency[c]+v.toFixed(2);
  let m=exampleMarket(),choice='lowest',source='模拟报价',pending=null,snap,firstVersion=0;
  const metricFor=q=>/降幅|百分比|比例|跌幅|%|percent|relative/i.test(q)?'percent':'amount';
  const sample=()=>source==='模拟报价'&&m.settings.usd===7.2&&m.settings.eur===7.8;
  function clearPlan(){
    pending=null;
    $('confirm').hidden=true;
    $('plan').dataset.tone='ready';
    text('planHead','先选工具，再算金额');
    text('planBody','浏览器使用本地规则推荐工具。你也可以直接点击下面的三种查询。不会替你购买、改价或通知他人。');
  }
  function propose(){
    const q=$('ask').value;
    const v=QuotePolicy.propose(q);
    const support=v.choice!=='hold';
    pending=support?v.choice:null;
    $('plan').dataset.tone=v.blocked?'blocked':'ready';
    text('planHead',v.blocked?'未执行请求':support?'建议工具 · '+labels[pending]+(pending==='drop'?(metricFor(q)==='percent'?' · 按降幅':' · 按降额'):''):'需要澄清');
    text('planBody',v.why+' 当前结果未变。');
    $('confirm').hidden=!support;
  }
  function perform(k,fromAsk=false){
    const awaiting=pending;
    if(k==='drop'&&fromAsk)m.settings.dropMetric=metricFor($('ask').value);
    choice=k;
    clearPlan();render();
    if(fromAsk){
      text('planHead',awaiting===k?'已确认 · '+labels[k]:'手动选择 · '+labels[k]);
      text('planBody',snap.caption+'。'+snap.result+'。已用本次报价和当前比较条件重新计算。');
      if(window.innerWidth<841)$('price').scrollIntoView({block:'center'});
    }
  }
  $('askForm').onsubmit=e=>{e.preventDefault();propose();};
  $('ask').oninput=clearPlan;
  $('examples').onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    $('ask').value=b.textContent;propose();
  };
  $('confirm').onclick=()=>{if(pending)perform(pending,true);};
  document.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>perform(b.dataset.choice,Boolean(pending)));
  document.querySelectorAll('[data-metric]').forEach(b=>b.onclick=()=>{m.settings.dropMetric=b.dataset.metric;clearPlan();render();});
  function fields(v){
    const names={lowest:['渠道','整包标价','运费','件数','每瓶到手'],drop:['渠道','上次每瓶','当前每瓶','降幅','每瓶降额'],audit:['渠道','整包标价','规格','采集时距','排除原因']}[choice];
    const table=$('tableHead');table.replaceChildren();
    names.forEach(s=>el(table,'span',s));el(table,'span');
    const list=$('records');list.replaceChildren();
    if(!v.picks.length)el(list,'p','这里暂时没有记录。可以调整条件或补充报价。','empty');
    for(const r of v.picks){
      const o=r.offer;
      const row=el(list,'details',null,'record');
      row.dataset.id=o.id;
      const winner=v.winnerIds.includes(o.id);
      row.classList.toggle('top',winner);
      const head=el(row,'summary'),title=el(head,'div');
      el(title,'b',o.seller);el(title,'small',o.id+' · '+o.currency);
      const label=money(o.price,o.currency);
      const str=choice==='lowest'?[label,money(o.freight,o.currency),o.pack+' 件',yuan(r.unit)]:
        choice==='drop'?[yuan(r.previous),yuan(r.unit),r.previous>0?(100*r.delta/r.previous).toFixed(2)+'%':'—',yuan(r.delta)]:
        [label,o.ml+' mL × '+o.pack,o.age+' 小时',r.reasons.join('、')];
      str.forEach((s,i)=>{
        const key=choice==='drop'&&m.settings.dropMetric==='percent'?2:3;
        const cell=el(head,'span',s,i===key?(choice==='audit'?'issue':'key'):'cell');
        cell.dataset.title=names[i+1];
      });
      const calc=el(row,'div',null,'calc'),body=el(calc,'div');
      if(r.accepted){
        const formula='（'+label+' + '+money(o.freight,o.currency)+' − '+money(r.discount/100,o.currency)+'） × '+r.rate.toFixed(2)+' ÷ '+o.pack+' = '+yuan(r.unit)+' / 瓶';
        el(body,'b',formula);
        const tip=r.previous===null?'缺少可比的上次标价。':
          '按相同条件，上次每瓶 '+yuan(r.previous)+'。'+(r.delta>0?'降了 '+yuan(r.delta):r.delta<0?'涨了 '+yuan(-r.delta):'两次持平')+'。';
        el(body,'p','本次整包需付 '+yuan(r.money)+'。'+tip);
        if(o.coupon)el(body,'p','本渠道会员券 '+money(o.coupon,o.currency)+(m.settings.member?' 已计入。':' 未启用。'));
      }else{
        el(body,'b',o.model+' · '+o.color+' · '+o.ml+' mL × '+o.pack+' 件');
        el(body,'p','未进入排名。'+r.reasons.join('、')+'。');
        if(o.freight===null)el(body,'p','运费空白不能当作免运费。核实后可编辑本条。');
      }
      const adjust=el(calc,'button','编辑报价','bare');
      adjust.onclick=()=>edit(o.id);
    }
  }
  function render(){
    snap=tools(m,choice);const v=snap,s=m.settings,t=m.target;
    text('dataset',source+'　/　'+v.count+' 条记录');
    text('model',t.model);text('sku',t.ml+' mL · '+t.color+' · '+(s.allowPacks?'折合单瓶':'单件装'));
    $('bottle').hidden=source!=='模拟报价';
    const percent=s.dropMetric==='percent';
    $('metricRow').hidden=choice!=='drop';
    document.querySelectorAll('[data-metric]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.metric===(s.dropMetric||'amount'))));
    text('summaryTitle',{lowest:'最低含运费单价',drop:percent?'最大相对降幅':'最大单瓶降额',audit:'当前比较范围'}[choice]);
    text('price',v.result);text('winner',v.caption);
    let insight=v.eligible+' 条可比，'+v.rejected+' 条排除。点击下方报价可展开原始金额和计算依据。';
    if(choice==='lowest'&&v.picks.length){
      const first=v.picks[0];
      if(first.offer.pack>1)insight='需购买整包 '+first.offer.pack+' 件，合计 '+yuan(first.money)+'。单瓶均价不等于实际结账金额。';
      else if(sample()&&first.offer.id==='A02')insight='海岬 $8.90 加运费后是 ¥85.68。澄河 $10.20 包邮，反而少付 ¥12.24。';
      else if(sample()&&first.offer.id==='A03')insight='会员券减 €0.80，枫桥每瓶从 ¥76.44 降至 ¥70.20，低于澄河的 ¥73.44。';
    }
    if(choice==='drop')insight='同一条件下重算上次标价。'+v.eligible+' 条可比中有 '+v.withoutHistory+' 条缺少可比历史，'+v.drops+' 条下降。';
    if(choice==='audit')insight='共 '+v.count+' 条，'+v.eligible+' 条进入比较。缺少运费的报价单独列出，不按包邮处理。';
    text('insight',insight);
    for(const key of ['member','allowPacks'])$(key).checked=s[key];
    $('hours').value=String(s.hours);
    text('editRates','汇率假设　$ '+s.usd.toFixed(2)+'　€ '+s.eur.toFixed(2)+'　编辑');
    text('countLowest',v.eligible);text('countDrop',v.drops);text('countAudit',v.rejected);
    document.querySelectorAll('[data-choice]').forEach(b=>b.setAttribute('aria-pressed',String(choice===b.dataset.choice)));
    fields(v);
    text('ledgerNote',choice==='audit'?'同一条报价可能有多种原因，每条只统计一次。点击展开可核对来源条件。':choice==='drop'?
      (percent?'按降幅降序，降幅等于单瓶降额除以上次单价。':'按单瓶降额降序排列。')+'上次标价按本次条件重算。点击展开查看明细。':
      '按含运费的每瓶价格排序。点击一行查看公式和整包实付。金额假定已含税，示例汇率为演示参数。');
  }
  for(const id of ['member','allowPacks','hours'])$(id).onchange=()=>{
    m.settings[id]=id==='hours'?Number($(id).value):$(id).checked;
    clearPlan();render();
  };
  function replace(next,name){
    validate(next);m=next;source=name;firstVersion++;clearPlan();render();
    if($('manager').open)listing();
  }
  $('reset').onclick=()=>{
    if(source!=='模拟报价'&&!confirm('重置后将替换本次的本地报价。继续吗？'))return;
    $('ask').value='';choice='lowest';replace(exampleMarket(),'模拟报价');toast('已恢复示例');
  };
  function download(name,obj){
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)+'\n'],{type:'application/json'}));
    a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  }
  $('save').onclick=()=>download('PriceDesk-'+choice+'.json',{schema:'price-desk/review-1',source,
    snapshot:m,mode:labels[choice],report:PriceTools.compact(m,choice),evidence:snap.rows});
  $('snapshot').onclick=()=>download('PriceDesk-snapshot.json',m);
  $('load').onchange=async e=>{
    const f=e.target.files[0];e.target.value='';if(!f)return;
    const version=firstVersion;
    try{
      if(f.size>500000)throw Error('文件超过 500 KB。');
      const raw=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer()));
      const next=raw.snapshot||raw;
      validate(next);
      if(!confirm('将用文件中的 '+next.offers.length+' 条记录替换本次报价和比较条件。继续吗？'))return;
      if(firstVersion!==version)throw Error('报价已更新，请重新选择文件。');
      replace(next,'导入报价');text('importStatus','已导入 '+m.offers.length+' 条。没有上传。');
    }catch(err){text('importStatus',(err instanceof SyntaxError||err instanceof TypeError?'请检查文件结构及字符编码。':err.message)+' 原记录未改变。');}
  };
  $('evidence').onchange=async e=>{
    const f=e.target.files[0];e.target.value='';if(!f)return;
    try{
      if(m.offers.length>=200)throw Error('已达 200 条上限，请先整理报价。');
      if(f.size>500000)throw Error('文件超过 500 KB。');
      const r=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer()));
      if(!r||r.schema!=='labelproof/v1'||r.checked!==true)throw Error('请在对版里逐项确认包装，再导出核对单。');
      const source=r.manual??r.original_ocr;
      if(!(typeof source==='string'||Array.isArray(source)))throw Error('缺少识别记录。');
      const parsed=LabelCore.parse(source),v=parsed.facts;
      if(!parsed.ready||(r.sku==='MORI-I21'&&v.pack_count!==1))throw Error('包装仍有缺项、歧义或待校正的读数。');
      text('importStatus','只提取了已确认的包装三项。请独立填写型号、渠道和报价。');
      edit(null,{ml:v.capacity_ml,pack:v.pack_count,color:LabelCore.show('color',v.color),model:''});
    }catch(err){text('importStatus',(err instanceof SyntaxError||err instanceof TypeError?'请检查核对单格式。':err.message)+' 未添加报价。');}
  };
  function listing(){
    const box=$('listing');box.replaceChildren();
    for(const o of m.offers){
      const row=el(box,'div'),info=el(row,'div');
      el(info,'b',o.id+'　'+o.seller);
      el(info,'small',o.model+' · '+o.ml+' mL × '+o.pack+' · '+o.color+'　'+money(o.price,o.currency));
      const b=el(row,'button','编辑','bare');b.onclick=()=>edit(o.id);
    }
    $('add').disabled=m.offers.length>=200;
  }
  $('manage').onclick=()=>{text('importStatus','');listing();$('manager').showModal();};
  document.querySelectorAll('dialog .close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
  const editor=$('editor'),form=$('editForm');
  function field(key,name,val,opt={}){
    const group=el($('inputs'),'label',name),node=el(group,opt.options?'select':'input');
    node.name=key;node.id='field-'+key;
    if(opt.options)for(const [key,val] of Object.entries(opt.options))el(node,'option',val).value=key;
    else if(opt.max!=null){node.type='number';node.min=opt.min??0;node.max=opt.max;node.step=opt.whole?'1':'0.01';}
    else {node.type='text';node.maxLength=opt.limit||48;node.autocomplete='off';}
    node.value=val==null?'':String(val);node.required=!opt.optional;node.dataset.bool=String(typeof val==='boolean');
  }
  function getFields(){
    return Object.fromEntries(Array.from($('inputs').querySelectorAll('input,select')).map(n=>[n.name,
       n.dataset.bool==='true'?n.value==='true':n.type==='number'?(n.value===''?null:Number(n.value)):n.value.trim()]));
  }
  function targetFields(v){
    field('model','品牌与型号',v.model);
    field('ml','单瓶容量（毫升）',v.ml,{min:1,max:20000,whole:true});
    field('color','颜色',v.color,{limit:14});
  }
  function open(title,hint,apply){
    text('editName',title);text('editHint',hint);text('validation','');
    $('remove').hidden=true;
    form.onsubmit=e=>{
      e.preventDefault();
      try{
        const draft=structuredClone(m);
        const type=apply(draft,getFields());
        replace(draft,type||'本次编辑');editor.close();
        if($('manager').open)text('importStatus','保存成功，排名已重算。');else toast('已保存并重算');
      }catch(err){text('validation',err.message);}
    };
    editor.showModal();
  }
  $('editRates').onclick=()=>{
    $('inputs').replaceChildren();
    field('usd','1 美元折合人民币',m.settings.usd,{min:.01,max:100});
    field('eur','1 欧元折合人民币',m.settings.eur,{min:.01,max:100});
    open('设置比较汇率','固定演示参数，不请求实时汇率。输入两位以内小数。',(d,v)=>{Object.assign(d.settings,v);return source;});
  };
  $('editTarget').onclick=()=>{
    $('inputs').replaceChildren();targetFields(m.target);
    open('设置比较对象','按同一型号、容量与颜色核对。默认比较单件，支持另行打开多件折算。',(d,v)=>{Object.assign(d.target,v);});
  };
  $('add').onclick=()=>edit();
  function edit(id,prefill={}){
    const before=m.offers.find(v=>v.id===id);
    let newId=1;while(m.offers.some(o=>o.id.toUpperCase()==='S'+newId))newId++;
    const v=before||{...m.target,...prefill,id:'S'+newId,seller:'',currency:'CNY',price:null,freight:null,coupon:0,age:0,previous:null,stock:true,verified:false};
    $('inputs').replaceChildren();
    field('seller','渠道名称',v.seller,{limit:32});
    field('currency','原币种',v.currency,{options:{CNY:'人民币',USD:'美元',EUR:'欧元'}});
    targetFields(v);field('pack','一包件数',v.pack,{min:1,max:99,whole:true});
    field('price','整包标价（含税）',v.price,{min:.01,max:100000});
    field('freight','运费（未知留空，包邮填 0）',v.freight,{max:100000,optional:true});
    field('coupon','会员整包抵扣',v.coupon,{max:100000});
    field('previous','上次整包标价（选填）',v.previous,{min:.01,max:100000,optional:true});
    field('age','采集距今（整小时）',v.age,{max:8760,whole:true});
    field('stock','库存',v.stock,{options:{true:'在库',false:'缺货'}});
    field('verified','规格核实状态',v.verified,{options:{false:'待核实',true:'已核实同一商品资料'}});
    open(before?'编辑报价 · '+id:'新增报价 · '+v.id,'所有金额使用该渠道所选币种。请按同一目的地和含税口径填写。未核实规格的报价不会入榜。',(draft,values)=>{
      const next={id:v.id,...values};
      if(before)draft.offers[draft.offers.findIndex(o=>o.id===id)]=next;else draft.offers.push(next);
    });
    $('remove').hidden=!before||m.offers.length<=1;
    $('remove').onclick=()=>{
      if(!before||!confirm('从本页移除 '+id+'？'))return;
      const d=structuredClone(m);d.offers=d.offers.filter(o=>o.id!==id);replace(d,'本次编辑');editor.close();
    };
  }
  window.Desk={el,$,text,propose,labels};
  render();
})();
