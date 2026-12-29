'use strict';
(() => {
  const {$,el,notify,pill,save,states}=window.LP;
  const {assess,show}=LabelCore;
  const examples=[["FJ-500-O","FJORA 500 mL, 1 Pack, Orange","FJORA Water Bottle, 750 mL, 2 Pack, Orange"],["FJ-750-B","FJORA 750 mL 2 PACK BLUE","FJORA 双只装水瓶，蓝色 0.75 L"],["FJ-350-W","350 ml, 1 PC, WHITE","Travel Bottle 350 mL, Pack of 1"],["MO-125-P","125 mL • 4 PACK • PINK","Mori 水瓶，125 毫升，粉色，2 件装"],["MO-900-R","900 ml 1 PACK RED","Mori 0.9L Red 1-Pack"],["MO-500-Y","500 ml 1 PACK YELLOW","Mori 1 Pack, Yellow, 500 mL or 650 mL"],["NU-400-K","400ml / 2pcs / Black","Nuri 2-Pack Black Bottle, 400 mL"],["NU-600-G","2 x 600 mL / GREEN","Nuri 2 x 600 ml Red Bottle"],["NU-100-B","Blue 1 PACK","Nuri 100 mL 1 piece, blue"],["RI-450-W","White 0.45 L 2 PACK","Rill Duo White 2 x 450 ml"],["RI-350-R","Red 2 pack 350 ml 700 ml total","Rill 2-Pack 350mL Red"],["RI-700-B","700 mL, 1 pack, BLUE","Rill 1 Pack 700ml Blue"]];
  let all=[],filter='all',name='';
  function parseCSV(source){
    const result=[];
    let row=[],value='',quoted=false,ended=false,start=true;
    const input=source.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
    if(source.includes('\u0000')||source.includes('\uFFFD'))throw Error('请保存为 UTF-8 CSV。');
    function field(){row.push(value);value='';ended=false;start=true;}
    function record(){
      field();
      if(row.some(v=>v.trim()!==''))result.push(row);
      if(result.length>501)throw Error('最多导入 500 条。请将文件分开后导入。');
      row=[];
    }
    for(let i=0;i<input.length;i++){
      const c=input[i];
      if(quoted){
        if(c!=='"')value+=c;
        else if(input[i+1]==='"'){value+='"';i++;}
        else{quoted=false;ended=true;}
      }else if(c===',')field();
      else if(c==='\n')record();
      else if(c==='"'&&start){quoted=true;start=false;}
      else if(ended||c==='"')throw Error('检查第 '+(result.length+1)+' 条记录中的双引号。');
      else{value+=c;start=false;}
    }
    if(quoted)throw Error('有一个引号没有闭合，已保留原表。');
    if(row.length||value!==''||ended)record();
    const headers=result.shift()||[];
    if(headers.length!==3||headers.map(s=>s.trim().toLowerCase()).join(',')!=='sku,label,title')throw Error('需要三列表头 sku、label、title，请使用本站模板。');
    if(!result.length)throw Error('没有可处理的数据行。');
    const seen=new Set();
    return result.map((vals,i)=>{
      if(vals.length!==3)throw Error('数据第 '+(i+1)+' 行不是三列。标题有逗号时请用双引号包裹。');
      const [sku,label,title]=vals.map(v=>v.trim());
      if(!sku||sku.length>80||label.length>1500||title.length>350)throw Error('请检查数据第 '+(i+1)+' 行。SKU 限 1–80 字符，包装限 1500，标题限 350。');
      if(seen.has(sku))throw Error('重复 SKU「'+sku+'」。请核实后再导入。');
      seen.add(sku);return [sku,label,title];
    });
  }
  function quote(s){
    s=String(s);
    const v=/^[\s\uFEFF]*[=+\-@＝＋－＠]/u.test(s)?"'"+s:s;
    return '"'+v.replaceAll('"','""')+'"';
  }
  function load(rows,caption){
    all=rows.map(([sku,label,title])=>({sku,label,title,result:assess(label,title)}));
    filter='all';name=caption;
    $('batchAlert').hidden=true;render();
  }
  function shown(){return all.filter(r=>filter==='all'||r.result.status===filter);}
  function render(){
    const chips=$('chips'),table=$('batchRows');
    chips.replaceChildren();table.replaceChildren();
    const rows=shown();
    for(const key of ['all','conflict','review','aligned']){
      const b=el(chips,'button',key==='all'?'全部商品':states[key]);
      b.dataset.filter=key;b.setAttribute('aria-pressed',String(filter===key));
      el(b,'strong',key==='all'?all.length:all.filter(r=>r.result.status===key).length);
      b.onclick=()=>{filter=key;render();chips.querySelector('[aria-pressed=true]').focus({preventScroll:true});};
    }
    $('batchName').textContent=name+'　·　'+rows.length+' 条';
    $('batchSave').disabled=rows.length===0;
    if(!rows.length)el(table,'p','本次没有此类商品。','fine');
    for(const row of rows){
      const {sku,label,title,result}=row;
      const d=el(table,'details');
      const main=el(d,'summary');
      el(main,'b',sku);el(main,'span',label||'（无包装文字）');el(main,'span',title||'（无标题）');pill(main,result.status);
      const body=el(d,'div',null,'more');
      for(const field of result.rows){
        const t=el(body,'div');
        const fmt=v=>v.ambiguous?'多值':show(field.key,v.value);
        const heading=el(t,'b',field.name+'　'+fmt(field.package)+' → '+fmt(field.title));
        heading.dataset.tone=field.state;
        el(t,'p',field.message);
      }
      if(result.caution)el(body,'div','包含其他规格或表述范围，请先人工核对。');
    }
  }
  $('batchFile').onchange=async e=>{
    const f=e.target.files[0];e.target.value='';if(!f)return;
    try{
      if(f.size>2*1024*1024)throw Error('文件不能超过 2 MB。');
      const parsed=parseCSV(new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer()));
      load(parsed,'本地导入');notify('已处理 '+parsed.length+' 个 SKU');
    }catch(err){
      $('batchAlert').hidden=false;
      $('batchAlert').textContent=(err instanceof TypeError?'文件编码无法识别，请另存为 UTF-8。':err.message)+' 先前的结果未改变。';
    }
  };
  $('batchReset').onclick=()=>load(examples,'模拟数据');
  $('batchSave').onclick=()=>{
    const columns=['sku','label','title','状态','容量','件数','颜色','其他提示'];
    const rows=shown().map(({sku,label,title,result:r})=>[sku,label,title,states[r.status],
        ...r.rows.map(v=>states[v.state]+' · '+v.message),r.caution?'表述范围待核对':'']);
    const file='\uFEFF'+[columns,...rows].map(row=>row.map(quote).join(',')).join('\r\n')+'\r\n';
    save('LabelProof-'+filter+'.csv',file,'text/csv;charset=utf-8');
  };
  load(examples,'模拟数据');
})();
