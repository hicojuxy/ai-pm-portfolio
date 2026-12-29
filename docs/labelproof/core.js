/* LabelProof – pure evidence checks shared by the browser and Dify code nodes. */
function labelProofCore() {
  'use strict';
  const keys=['capacity_ml','pack_count','color'];
  const names=['容量','件数','颜色'];
  const colors={blue:'蓝',orange:'橙',white:'白',black:'黑',green:'绿',red:'红',yellow:'黄',pink:'粉'};
  const norm=s=>String(s||'').normalize('NFKC').replace(/[‐‑‒–—]/g,'-');
  const english=s=>s.charAt(0).toUpperCase()+s.slice(1);
  function show(key,val,language='zh'){
    if(val==null)return '—';
    if(key==='color')return language==='zh'?colors[val]+'色':english(val);
    return String(val)+(key==='capacity_ml'?' mL':language==='zh'?' 件':' Pack');
  }
  function parse(input) {
    const lines=Array.isArray(input)?input:[{text:norm(input)}];
    const fields=Object.fromEntries(keys.map(key=>[key,{key,evidence:[],value:null,ambiguous:false,low:false}]));
    let caution=false;
    for(const line of lines){
      const text=norm(line.text).slice(0,4000);
      if(/(?:\b(?:not|without|except|excluding|total|approx|assorted|mixed|varies|refill|bonus|instead|excluding|sample|free|oz|navy|teal|grey|gray|purple|clear|brown)\b|[~≈]|赠|不含|非[红蓝白粉橙黑绿黄]|不适用|备选|无货|总量|合计|共计|随机|混色|偏色|约\d|毫克|盎司|紫色|透明|灰色|棕色|[\d.]\s*(?:-|~|至|\/|or|或)\s*\d)/i.test(text)) caution=true;
      if(/\b(?:cap|lid|straw|flavou?r|copper|navy|lavender|mint|cream|burgundy|silver|gold|assortment)\b|杯盖|瓶盖|吸管|非卖品|不含|(?:^|\s)非|[一二两三四五六七八九十]色可选/i.test(text))caution=true;
      function push(key,value,m) {
        if(value==null||value===0){caution=true;return;}
        const row={value,quote:m[0],source:text};
        if(line.box)row.box=line.box;
        if(typeof line.confidence==='number')row.confidence=line.confidence;
        fields[key].evidence.push(row);
      }
      function capture(key,regex,extract){
        for(const m of text.matchAll(regex))push(key,extract(m),m);
      }
      capture('capacity_ml',/(?:(?<![\d.,A-Za-z])|(?<=\dx))(\d{1,5}(?:\.\d{1,3})?)\s*-?\s*(m[lL]|millilit(?:er|re)s?|毫升|[lL]|lit(?:er|re)s?|升)(?:(?![a-z])|(?=x\d))/gi,m=>{
        const n=Number(m[1])*(/^(?:m|毫)/i.test(m[2])?1:1000);
        if(n<1||n>20000||Math.abs(n-Math.round(n))>1e-6){caution=true;return null;}
        return Math.round(n);
      });
      capture('pack_count',/(?<![A-Za-z\d.])(\d{1,2})\s*-?\s*(?:packs?|pcs?|pieces?|bottles?|count|件装?|只装?|瓶装?|个装?)(?![a-z])/gi,m=>Number(m[1]));
      capture('pack_count',/\b(?:pack|set|box)\s+of\s+(\d{1,2})(?![\d.])/gi,m=>Number(m[1]));
      capture('pack_count',/(单|双|一|二|两)(?:个|件|只|瓶)装/g,m=>/[一单]/.test(m[1])?1:2);
      capture('pack_count',/(?<![\d.\w])(\d{1,2})\s*[x×]\s*(?=\d+(?:\.\d+)?\s*(?:ml|l|毫升|升))/gi,m=>Number(m[1]));
      capture('pack_count',/(?:ml|l|毫升|升)\s*[x×]\s*(\d{1,2})(?![\d.])/gi,m=>Number(m[1]));
      for(const [name,zh] of Object.entries(colors)){
        capture('color',new RegExp('\\b'+name+'\\b|'+zh+'色','gi'),()=>name);
      }
    }
    for(const key of keys) {
      const f=fields[key],values=new Set(f.evidence.map(e=>e.value));
      f.ambiguous=values.size>1;
      if(values.size===1) f.value=f.evidence[0].value;
      f.low=f.evidence.some(e=>e.confidence!=null&&e.confidence<.80);
      f.ready=f.value!=null&&!f.low&&!f.ambiguous;
    }
    const facts=Object.fromEntries(keys.map(k=>[k,fields[k].value]));
    return {fields,facts,caution,ready:!caution&&keys.every(k=>fields[k].ready)};
  }
  function assess(label,title){
    const p=parse(label),t=parse(title);
    const rows=keys.map((key,i)=>{
      const a=p.fields[key],b=t.fields[key];
      let state='match',message='两侧规格相同';
      if(a.ambiguous||b.ambiguous){state='review';message='出现多个不同取值，请先确定变体';}
      else if(a.value==null||b.value==null){state='review';message=a.value==null?'包装缺少可识别依据':'标题没有明确写出这项规格';}
      else if(a.low||b.low){state='review';message='识别分数低于 0.80，请核对原图';}
      else if(a.value!==b.value){state='conflict';message='规格不一致，请核对来源';}
      else if(key==='capacity_ml'&&norm(a.evidence[0].quote).toLowerCase()!==norm(b.evidence[0].quote).toLowerCase())message='换算成毫升后相同';
      return {key,name:names[i],state,message,package:a,title:b};
    });
    const caution=p.caution||t.caution;
    const status=rows.some(r=>r.state==='conflict')?'conflict':
        caution||rows.some(r=>r.state==='review')?'review':'aligned';
    return {status,rows,caution,source:p,target:t};
  }
  function drafts(source,brand='') {
    if(!source.ready)return null;
    const {capacity_ml:vol,pack_count:n,color}=source.facts;
    const prefix=String(brand).trim().slice(0,32);
    if(prefix&&!/^[\p{L}\p{N} .&'-]+$/u.test(prefix))return null;
    const head=prefix?prefix+' ':'';
    return {en:head+'Water Bottle, '+vol+' mL, '+n+' Pack, '+english(color),
      zh:head+'水瓶，'+vol+' 毫升，'+n+' 件装，'+colors[color]+'色'};
  }
  return {keys,names,colors,show,parse,assess,drafts,version:'1.0'};
}
if(typeof window!=='undefined')window.LabelCore=labelProofCore();
if(typeof module!=='undefined')module.exports=labelProofCore();
