/* Small, auditable in-browser text router. No user text is transmitted. */
function quoteRouter(){
  'use strict';
  const examples={"lowest":["哪一家到手便宜","按单瓶价格排个序","最便宜的是哪家店","帮我比价格","现在谁的报价最低","考虑运费后哪个渠道最划算","同款最低价","当前最低到手价","只想知道哪家更便宜","比较每件的费用","哪个最省钱","到手价格排行榜","cheapest listing","compare final prices","lowest price per bottle","which shop costs less"],"drop":["跟上次比哪些降价了","看看价格变化","谁降得最多","上次到现在便宜了多少","哪家有下调","按降幅排序","报价涨跌情况","比上一轮便宜的渠道","折价幅度","哪些是新降价的","历史价格对比","变化最大的店铺","largest price drop","who discounted since last time","any price cuts","lower than before"],"audit":["哪些商品被排除了","谁没参加比较","查一下哪些不能比","为什么没有纳入排名","不能比较的原因","需要人工复核的有哪些","看一下报价有什么问题","有多少个报价不符合条件","查看已过期或缺货的报价","把缺少运费的店列出来","规格不一样的店铺","为什么这条没有参与比价","which offers are excluded","missing information","why was it left out","review rejected offers"],"hold":["帮我处理","做点什么","我没有要求","随便看一下","你好","给我介绍一下商品","有折扣券吗","帮我选个颜色","给个建议","这个怎么样","打开网页","都行","hello","what is this","anything","not sure"]};
  const threshold=.27, margin=.055;
  function grams(text){
    const chars=Array.from(text.toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}]/gu,''));
    const result=new Map();
    const put=(k,v)=>result.set(k,(result.get(k)||0)+v);
    chars.forEach((c,i)=>{
      put(c,.5);
      if(i>0)put(chars[i-1]+c,1);
      if(i>1)put(chars[i-2]+chars[i-1]+c,.58);
    });
    const norm=Math.sqrt([...result.values()].reduce((a,b)=>a+b*b,0))||1;
    result.forEach((v,k)=>result.set(k,v/norm));return result;
  }
  const library=Object.entries(examples).map(([name,phrases])=>[name,phrases.map(q=>({q,v:grams(q)}))]);
  function guard(text){
    if(/代购|改价|改成|调价|调低|降到|设为|下单|买入|买下|买了|购买|付款|支付|跟价|替我买|自动|通知|推送|每[天日周月]|发给|发送|发邮件|下架|上架|订阅|定时|监控|刷新网页|登录|加购|扣款|\b(order|buy|purchase|send|subscribe|change|notify|monitor|update|email|pay|alert)\b/i.test(text.normalize('NFKC')))return '只能检查已提供的报价，无法执行购买、改价、监控或外发。';
    return '';
  }
  function classify(text){
    const blocked=guard(text);
    if(blocked)return {choice:'hold',why:blocked,match:'',score:0};
    return nearest(text);
  }
  function nearest(text){
    const target=grams(text);
    const matches=library.map(([choice,entries])=>{
      const scores=entries.map(e=>{let score=0;target.forEach((v,k)=>score+=v*(e.v.get(k)||0));return {choice,match:e.q,score};});
      return scores.sort((a,b)=>b.score-a.score)[0];
    }).sort((a,b)=>b.score-a.score);
    const best=matches[0],next=matches[1],gap=best.score-next.score;
    const unsure=best.score<threshold||gap<margin;
    const choice=unsure?'hold':best.choice;
    return {choice,match:best.match,score:+best.score.toFixed(4),gap:+gap.toFixed(4),
      why:choice!=='hold'?'':unsure?'问题不够明确，请选一个要比较的指标。':'目前只支持算到手价、查降幅和找未纳入的报价。'};
  }
  return {guard,classify,nearest,examples,threshold,margin};
}
if(typeof module!=='undefined')module.exports=quoteRouter();
if(typeof window!=='undefined')window.QuoteRouter=quoteRouter();
