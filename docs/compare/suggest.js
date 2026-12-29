/* Version 2, written after inspecting the first 32 questions. Human confirmation is always required. */
function assistedRouting(router){
  const labels={lowest:'到手单价',drop:'降价记录',audit:'排除原因',hold:'需澄清'};
  const outside=/销量|销售额|卖得|最热门|材质|质量|安全吗|评价|好评|翻译|比利润|利润率|净利润|汇率走势|点击率|转化率|退货|营业额|最畅销|畅销|哪种颜色|有多少颜色|改标题|帮我写|策略|成本结构|采购建议|适合谁|退换|\b(?:sells?|safety|material|profit|margin|best[- ]selling|sales|quality|reviews?|popular|revenue|predict|translate)\b/i;
  function suggest(q){
    const text=String(q||'').trim().normalize('NFKC');
    const guard=router.guard(text);
    const hold=why=>({choice:'hold',why});
    if(!text)return hold('请先写下要比较的内容。');
    if(guard)return hold(guard);
    if(outside.test(text))return hold('报价表没有支持这个问题的数据，换个问题试试。');
    const checks={
      drop:/降(?:价|额|了|得|幅)|跌|减了|下调|变动|变化|比(?:上|之|原|昨|前|过去)|涨|往下|变便宜|便宜了|相对|前后|上次|上轮|上一|上一期|历史|昨天|昨日|上周|之前|较前|[两二]次|曾经|\b(?:drop\w*|reduc\w*|fell|fallen|cut\w*|savings?|previous|before|earlier|since|yesterday|decreas\w*|last|declin\w*)\b/i,
      audit:/排除|没(?:有)?(?:资格|上|被|参加|进|算|纳入|入|参与)|剔除|不(?:能|可|符合|完整|入选|参与|算|够|全|同款)|缺(?:少|了|失|货|数据|项|运费)|异常|无效|漏掉|漏了|过期|原因|失效|复核|筛掉|还需|要补|有问题|待补|核实|淘汰|无库存|库存不足|下榜|被过滤|\b(?:why|skipp\w*|reject\w*|excluded?|exclusions?|reasons?|details|missing|invalid|stale|unavailable|incomplete|ignored|eligible|ineligible)\b/i,
      lowest:/便宜|最低|最省|省钱|最划算|划算|合算|排行|排序|比价|哪个低|单价|最终售价|价格排名|最少|价格低|少花|到手价|\b(?:cheap\w*|low(?:er|est)|rank\w*|sort|price\w*|inexpensive|costs?|least|affordable|best deal)\b/i
    };
    const tags=Object.entries(checks).filter(([key,re])=>re.test(text)).map(([key])=>key);
    if(tags.length>1&&/以及|同时|也想|顺便|再(?:看|查|列)|然后|并[且列查]|分别|还有|另外|还有谁|\band\b/i.test(text))
      return hold('这句话像是在问两个问题。请先选一个要核对的指标。');
    if(tags.includes('audit')&&tags.includes('drop'))return hold('查降价只看可比报价，查异常只看排除项。请先选一个。');
    if(tags.length){
      const choice=tags[0],term=text.match(checks[choice])[0];
      const why='识别到「'+term+'」，建议查看'+labels[choice]+'。请先确认。';
      return {choice,why};
    }
    const alt=router.classify(text);
    if(alt.choice!=='hold'&&alt.score>=.56&&alt.gap>=.16){
      return {choice:alt.choice,why:'与示例「'+alt.match+'」相近，请先确认工具。'};
    }
    return hold('没有足够线索。请选择到手单价、降价记录或排除原因。');
  }
  return {suggest,labels};
}
if(typeof module!=='undefined')module.exports=assistedRouting(require('./router.js'));
if(typeof window!=='undefined')window.QuoteSuggest=assistedRouting(window.QuoteRouter);
