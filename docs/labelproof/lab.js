'use strict';
(() => {
  const {el,$}=LP;
  const {images,text,prompts}=window.LP_RESULTS;
  const labels={strict:'严格结构',unwrapped:'去除围栏'};
  const short={simple:'常规',missing:'缺项',tricky:'易混'};
  const human={capacity_ml:'容量',color:'颜色',pack_count:'件数'};
  const issues={filled:'无依据填值',missed:'缺失',wrong:'取值错误'};
  const fmt=f=>LabelCore.keys.map(k=>LabelCore.show(k,f[k])).join(' · ');
  let mode='strict';
  function score(id,a,b,n,x,y){
    const target=$(id);target.replaceChildren();
    for(const [name,v] of [[x,a],[y,b]]){
      const item=el(target,'div');el(item,'small',name);el(item,'b',v);item.append('/'+n);
      if(name===x)el(target,'span','→');
    }
  }
  function paint(){
    const r=text[mode];
    score('modelScore',r.A.exact,r.B.exact,r.A.n,'A','B');
    $('interpretation').textContent=mode==='strict'?
      '同时满足格式和三项取值。A 的 36 条原始输出都没通过结构检查，不能据此推断所有规格都读错。':
      '事后只移除外层 Markdown 代码围栏。B 新增 3 条全对，也错回 1 条。B 的有效结构中仍有 13 个字段在本应留空时填了值。';
    document.querySelectorAll('#metric button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
    const v=text.rows.find(i=>i.id===$('pickCase').value);
    $('testInput').textContent=v.text;
    $('gold').textContent='预设标签　'+fmt(v.expected)+'　（— 表示应留空）';
    const parent=$('modelResults');parent.replaceChildren();
    for(const key of ['A','B']){
      const run=v[key],s=run[mode];
      const group=el(parent,'div');
      el(group,'b','提示词 '+key+'　'+(s.exact?'三项全对':!s.valid?'结构不符':'取值不符'),s.exact?'yes':'no');
      el(group,'pre',run.raw);
      let explain=!s.valid?'输出结构或字段类型不合要求，不计为正确。':s.exact?'三项取值均与标签一致。':
        Object.entries(s.problems).map(([k,v])=>human[k]+' · '+issues[v]).join('，');
      el(group,'p',explain);
      el(group,'p',labels[mode]+'　/　'+run.tokens+' 个输出 token　/　'+run.elapsed_ms+' ms','fine');
    }
  }
  for(const v of text.rows){
    const option=el($('pickCase'),'option',v.id+' · '+short[v.group]+'　'+v.text.slice(0,23));
    option.value=v.id;
  }
  $('pickCase').value='T13';
  $('pickCase').onchange=paint;
  $('metric').onclick=e=>{const b=e.target.closest('button');if(b){mode=b.dataset.mode;paint();}};
  $('prompts').textContent='A\n'+prompts.A+'\n\nB\n'+prompts.B;
  score('imageScore',images.summary.whole.exact,images.summary.assisted.exact,images.rows.length,'整图','加重试');
  $('badPhoto').onclick=()=>{location.hash='i21';};
  for(const r of images.rows){
    const item=el($('imageRows'),'div');
    const status=t=>t.exact?'全对':t.false_ready?'误读未拦住':'待核对';
    el(item,'b',r.id+'　'+status(r.whole)+' → '+status(r.assisted),r.assisted.exact?'yes':'no');
    el(item,'p','标签 '+fmt(r.expected));
    el(item,'p','读取 '+fmt(r.assisted.facts));
  }
  paint();
})();
