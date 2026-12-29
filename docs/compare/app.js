'use strict';
(() => {
  const {el,$,text,labels,propose}=Desk;
  const engines=[['A','字符近邻'],['B','Qwen3 · 0.6B'],['C','规则与近邻']];
  let data;
  function mode(key){
    const first=key==='first';
    data=first?window.QUOTE_EVAL:window.QUOTE_MORE;
    document.querySelectorAll('[data-set]').forEach(a=>a.setAttribute('aria-pressed',String(a.dataset.set===key)));
    text('explain',first?'A 和 B 首轮使用同一批题。C 是看过这组结果之后再写的，31 道正确只能作为开发回归。':
      '先固定 C，再用 24 道新题分别测三个方案。C 的 19 道正确中包含正确的澄清。仍有 1 道超范围误选，4 道应查未查。');
    const parent=$('scores');parent.replaceChildren();
    for(const [k,name] of engines){
      const group=el(parent,'div'),score=data.summary[k];
      el(group,'b',name);
      el(group,'strong',score.hits+' / '+data.rows.length);
      el(group,'p','选错 '+score.wrong.length+'　漏查 '+score.missed.length+'　超范围 '+score.excess.length);
    }
    $('pick').replaceChildren();
    for(const r of data.rows)el($('pick'),'option',r.id+'　'+r.q.slice(0,28)+(r.q.length>28?'…':'')).value=r.id;
    $('pick').value=first?'Q12':'V19';inspect();
  }
  function selected(){return data.rows.find(r=>r.id===$('pick').value);}
  function inspect(){
    const r=selected();text('question',r.q);
    text('gold','预设判断　'+labels[r.expected]);
    const parent=$('answers');parent.replaceChildren();
    for(const [key,title] of engines){
      const ok=r[key]===r.expected;
      const group=el(parent,'div',null,ok?'hit':'miss');el(group,'b',title);
      el(group,'h4',labels[r[key]]+' · '+(ok?'正确':'不符'));
      if(key==='A')el(group,'p','最近示例「'+r.match+'」　相似度 '+r.score.toFixed(3));
      if(key==='B')el(group,'p','原始输出 '+r.rawB+'　/　'+r.elapsed_ms+' ms');
      if(key==='C')el(group,'p',QuoteSuggest.suggest(r.q).why);
      if(r.guard)el(group,'p','命中外部动作限制');
    }
    const message=r.id==='V19'?'实测误选。第二轮之后，正式入口增加外发相关拦截。点下方按钮试同一句话。':
      r.id==='Q12'?'「降幅」要比较前后两次价格。默认样例的最低现价和最大降额对应两家不同的店。':
      r.expected==='hold'?'该任务需要澄清，或不在当前报价表能支持的范围内。':
      r.B!==r.expected?'模型建议与预设任务不符。正式产品由用户确认工具后再计算。':'核对工具选择后，还要单独检查规格和金额规则。';
    text('why',message);
  }
  function route(){
    const lab=location.hash==='#review';
    $('desk').hidden=lab;$('review').hidden=!lab;
    document.querySelectorAll('nav a').forEach(a=>{if(a.hash===(lab?'#review':'#desk'))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
    window.scrollTo(0,0);
  }
  $('pick').onchange=inspect;
  document.querySelectorAll('[data-set]').forEach(b=>b.onclick=()=>mode(b.dataset.set));
  $('again').onclick=()=>{location.hash='desk';$('ask').value=selected().q;propose();};
  window.addEventListener('hashchange',route);
  mode('first');route();
})();
