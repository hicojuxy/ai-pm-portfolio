/* UI checks added AFTER two logged evaluations, including case V19. */
function quotePolicy(router,suggest){
  const unsupported=/电邮|写信|邮寄|寄给|报告给|发到|转发|抄送|短信|提醒|同步到|导入店铺|转账|提交订单|替我订|帮我订|代我|给[^，。！？]{0,12}发|邮箱|@|https?:\/\/|\b(?:mail|forward|schedule|publish|message|edit|sell|purchase|contact)\b/i;
  function block(text){
    if(typeof text!=='string'||!text.trim()||text.length>320)return '请写下一个 1–320 字的问题。';
    return router.guard(text)|| (unsupported.test(text.normalize('NFKC'))?'只核对本次报价。无法外发、联系他人或操作店铺。':'');
  }
  function propose(q){
    const why=block(q);
    if(why)return {choice:'hold',why,blocked:true};
    return {...suggest.suggest(q),blocked:false};
  }
  return {block,propose};
}
if(typeof module!=='undefined')module.exports=quotePolicy(require('./router.js'),require('./suggest.js'));
if(typeof window!=='undefined')window.QuotePolicy=quotePolicy(window.QuoteRouter,window.QuoteSuggest);
