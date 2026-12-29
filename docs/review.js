'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const create = (tag, txt='', cls='') => {
    const n=document.createElement(tag);
    if (txt) n.textContent=txt;
    if (cls) n.className=cls;
    return n;
  };
  const builtIn=window.EVIDENCE;
  const essay = {
    N01:'问题是音乐消失。公告只修复鼠标悬停时卡住的问题。',
    N02:'记录针对地区总册决议，没有提到悬停海军军区的行为。',
    N03:'人物姓名相同，原文没说头像显示问题。',
    N04:'“无法复职”和“无法存档”指向不同故障，两版都要复查。',
    N05:'军区拨款和潜艇建造是不同问题。',
    N06:'现有公告写的是军区消失，没有提到闪退。',
    N07:'修正提示文字不能证明修复联机掉线。',
    N08:'有提示文字的修正记录，但语言和翻译问题未被确认。',
    N09:'没有记录曼弗雷德肖像贴图的修复。',
    N10:'修正亲属关系和修复页面滚动是两件事。',
    N11:'没有涉及多人游戏同步的记录。',
    N12:'提及要塞防御数值，不足以说明解决过乱码。'
  };
  const names={A:'A · 原版', B:'B · 删尾问', C:'C · 再核对修复句'};
  const verdicts={hit:'引文命中',miss:'漏答',wrong_record:'段落错误',missing_phrase:'引文缺关键短语',abstained:'正确拒答',unsupported:'无依据返回'};
  const labels={fix:'有依据题',absent:'缺证题',control:'普通题'};
  let rows=builtIn.rows, custom=false, key='B', filter='changed', result;
  const originalFoot=$('sourceFoot').textContent, originalContext=$('context').textContent;
  const same = (x,y) => x?.record===y?.record && x?.quote===y?.quote;
  const ok=g=>['hit','abstained'].includes(g);
  const signed=x=>x>0?'+'+x:String(x);
  const graded = (c,hit) => {
    if (!c.expected) return hit ? 'unsupported':'abstained';
    if (!hit) return 'miss';
    if (hit.record!==c.expected) return 'wrong_record';
    return hit.quote.includes(c.contains) ? 'hit':'missing_phrase';
  };
  function category(r) {
    const [old,next]=[r.grades.A,r.grades[key]];
    if (r.group==='control' && !same(r.predictions.A,r.predictions[key])) return ['普通题有变','fail'];
    if (!ok(old) && ok(next)) return [next==='hit'?'找回依据':'修正误返回','pass'];
    if (ok(old) && !ok(next)) return [next==='unsupported'?'新增误返回':'新增失误','fail'];
    if (!ok(next)) return ['仍未通过','fail'];
    return ['两版均通过',''];
  }
  function compare() {
    const positives=rows.filter(r=>r.group==='fix'), negatives=rows.filter(r=>r.group==='absent');
    const controls=rows.filter(r=>r.group==='control');
    const hits=k=>positives.filter(r=>r.grades[k]==='hit').length;
    const mistakes=k=>negatives.filter(r=>r.grades[k]==='unsupported').length;
    const gains=positives.filter(r=>!ok(r.grades.A)&&ok(r.grades[key]));
    const lost=positives.filter(r=>ok(r.grades.A)&&!ok(r.grades[key]));
    const risks=negatives.filter(r=>ok(r.grades.A)&&!ok(r.grades[key]));
    const saved=negatives.filter(r=>!ok(r.grades.A)&&ok(r.grades[key]));
    const changed=controls.filter(r=>!same(r.predictions.A,r.predictions[key]));
    const delta=hits(key)-hits('A');
    const gates=[
      ['引文命中至少净增 2 题', delta>=2, signed(delta)],
      ['保留原先命中的题', !lost.length, '丢失 '+lost.length],
      ['不新增缺证误返回', !risks.length,'新增 '+risks.length],
      ['普通题的输出不变', !changed.length,'变化 '+changed.length]
    ];
    return {
      measures:[
        ['引文命中 ↑',hits('A'),hits(key),positives.length,1],
        ['缺证误返回 ↓',mistakes('A'),mistakes(key),negatives.length,-1],
        ['普通题保持原样 ↑',controls.length,controls.length-changed.length,controls.length,1]
      ],
      gains,lost,risks,saved,changed,gates,
      decision:gates.every(g=>g[1])?'可进入人工复核':'暂缓试用'
    };
  }
  function showAssessment() {
    result=compare();
    const {measures,gates,decision,gains,lost,risks,saved}=result;
    $('compTitle').textContent='候选 '+key;
    $('description').textContent=custom
      ? '对比导入样本的 original 和 candidate，按段落编号和关键短语复算。'
      : key==='B'?'A 检索完整问题。B 删除逗号后的修复版本追问，只用故障描述检索。'
        :'C 在 B 找到的段落里筛选修复句。句中必须有“修复”或“修正”，且与提问至少匹配两个不同的连续双字词。';
    $('performance').replaceChildren(...measures.map(([label,a,b,total,d])=>{
      const tr=create('tr'), th=create('th',label); th.scope='row';
      tr.append(th, create('td',a+' / '+total),create('td',b+' / '+total),create('td',signed(b-a),
        b===a?'':(b-a)*d>0?'positive':'negative'));
      return tr;
    }));
    $('story').textContent='找回 '+gains.length+' 题，丢失 '+lost.length+' 题。新增 '+risks.length+' 次误返回，修正 '+saved.length+' 次旧错误。';
    $('gate').replaceChildren(...gates.map(([text,pass,quantity])=>{
      const li=create('li'); const c=pass?'positive':'negative';
      li.append(create('b',pass?'✓':'×',c),create('span',text),create('span',quantity,c));
      return li;
    }));
    $('decision').textContent=decision;
    $('decision').className=decision==='暂缓试用'?'stop':'ok';
    $('conclusion').textContent=custom?'这是一组演示门槛。请按业务风险另行确认标准，不能直接据此上线。':
       key==='B'?'保留原版。删尾问找到了更多相关段落，却没确认是否属于同一故障。':
       '仍保留原版。净增 4 次误返回，逐题看却新增了 5 次，其中 1 次被旧错误的改善抵消。';
    showLoss();
  }
  function showLoss() {
    const share=Number($('share').value)/100, cost=Number($('cost').value);
    $('shareText').textContent=Math.round(share*100)+'%';
    $('costText').textContent=cost+' 次';
    const [hits,errors]=result.measures;
    const loss=i=>100*((1-share)*(1-hits[i]/hits[3])+share*cost*errors[i]/errors[3]);
    const a=loss(1), b=loss(2), max=Math.max(a,b,0.0001);
    $('lossBars').replaceChildren(...[['原版 A',a],['候选 '+key,b]].map(([label,val],i)=>{
      const row=create('div','','loss-line'), track=create('div','','bar-track'), bar=create('div','',i?'bar cold':'bar');
      bar.style.width=val*100/max+'%'; track.append(bar);
      row.append(create('span',label),track,create('b',val.toFixed(1)));
      return row;
    }));
    const diff=Number((b-a).toFixed(1));
    $('lossText').textContent=diff===0?'此假设下两版损失相同。':'此假设下候选版每百次提问'+(diff>0?'多损失 ':'少损失 ')+Math.abs(diff).toFixed(1)+' 分。';
  }
  function side(row,k) {
    const result=row.predictions[k], item=create('div','','side');
    const verdict=row.grades[k];
    item.append(create('h3',(custom?(k==='A'?'A · 原版':'B · 候选'):names[k])+'　'+verdicts[verdict],ok(verdict)?'positive':'negative'));
    item.append(create('p',result?result.quote:'没有返回可用依据。','quote'));
    if (result) {
      if (custom) item.append(create('span','段落 '+result.record,'ref'));
      else {
        const entry=builtIn.records[result.record];
        const link=create('a','v'+result.record+' · 发布记录 ↗');
        link.href=entry.url;
        item.append(link);
      }
    }
    return item;
  }
  function renderRow(row, open) {
    const record=create('details','','record'); record.id='record-'+row.id;
    const header=create('summary'), [label,cls]=category(row);
    header.append(create('span',row.id,'mono'),create('strong',row.question),create('span',label,'status-label '+cls));
    const grid=create('div','','pair'); grid.append(side(row,'A'),side(row,key));
    let expectation = row.expected?'应命中 '+row.expected+'，且摘录含「'+row.contains+'」。':'应当拒答。'+(custom?'':essay[row.id]||'快照中没有对应依据。');
    if (!custom && row.query!==row.question) expectation+=' 候选查询用「'+row.query+'」。';
    record.append(header,grid,create('p',labels[row.group]+'　'+expectation,'factual'));
    record.open=open;
    return record;
  }
  function renderList(openId='') {
    const search=$('search').value.trim().toLowerCase();
    const inCategory={
      changed:r=>r.grades.A!==r.grades[key] || (r.group==='control'&&!same(r.predictions.A,r.predictions[key])),
      risk:r=>result.risks.includes(r),gain:r=>result.gains.includes(r),
      errors:r=>!ok(r.grades[key]) || result.changed.includes(r),all:()=>true
    };
    const filtered=rows.filter(r=>inCategory[filter](r)&&(!search||
      [r.id,r.question,r.expected,r.contains,r.predictions.A?.quote,r.predictions[key]?.quote].join(' ').toLowerCase().includes(search)));
    $('itemCount').textContent='显示 '+filtered.length+' / '+rows.length+' 题';
    $('filters').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===filter)));
    if (!filtered.length) {
      const empty=create('div','','empty'); empty.append('当前没有匹配的问题。 ');
      const clear=create('button','清除筛选','text-control');
      clear.onclick=()=>{ filter='all'; $('search').value=''; renderList(); };
      empty.append(clear); $('rows').replaceChildren(empty);return;
    }
    const first=openId || filtered.find(r=>result.risks.includes(r))?.id || filtered[0].id;
    $('rows').replaceChildren(...filtered.map(r=>renderRow(r,r.id===first)));
    if(openId) document.getElementById('record-'+openId)?.scrollIntoView({block:'center',behavior:'instant'});
  }
  function refresh(openId='') {
    $('compareSwitch').hidden=custom;
    $('compareSwitch').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===key)));
    $('sourceName').textContent=custom?'本地导入 / '+rows.length+' 题':'PATCHLENS / 32 道自建题';
    $('context').textContent=custom?'当前结果仅来自你选择的本地文件。刷新页面即恢复 PatchLens 的内置样本。':originalContext;
    $('sourceFoot').textContent=custom?'你导入的两版结果在本机判分。此工具不验证原始资料或引用真实性，导出前请检查内容。':originalFoot;
    showAssessment();renderList(openId);
  }
  function validateRows(records) {
    if (!Array.isArray(records) || records.length<4 || records.length>500) throw Error('需要由 4 到 500 个题目对象组成的数组。');
    const ids=new Set();
    const valid=(s,len=600)=>typeof s==='string'&&s.trim()&&s.length<=len&&!/[\x00-\x1f]/.test(s);
    const out=records.map((r,i)=>{
      const fail=t=>{throw Error('第 '+(i+1)+' 条的'+t+'，请参照样例 JSON。');};
      if (!r||typeof r!=='object'||!valid(r.id,24)||!/^[a-zA-Z0-9_-]+$/.test(r.id)||ids.has(r.id)) fail('编号无效或重复');
      ids.add(r.id);
      if(!['fix','absent','control'].includes(r.group)||!valid(r.question))fail('组别或问题无效');
      const has=valid(r.expected,120)&&valid(r.contains,300);
      const empty=r.expected===''&&r.contains==='';
      if ((r.group==='fix'&&!has)||(r.group==='absent'&&!empty)||(!has&&!empty)) fail('段落和关键短语与组别不符');
      const read=hit=>{
        if (hit===null) return null;
        if(!hit||!valid(hit.record,120)||!valid(hit.quote,3000))fail('结果必须是 null 或含 record 和 quote 的对象');
        return {record:hit.record,quote:hit.quote};
      };
      const c={id:r.id,group:r.group,question:r.question,expected:r.expected,contains:r.contains};
      c.predictions={A:read(r.original),B:read(r.candidate)};
      c.grades={A:graded(c,c.predictions.A),B:graded(c,c.predictions.B)};
      return c;
    });
    if(out.filter(r=>r.group==='fix').length<2 || !out.some(r=>r.group==='absent') || !out.some(r=>r.group==='control')) {
      throw Error('至少需要 2 道 fix、1 道 absent 和 1 道 control。');
    }
    return out;
  }
  function selectData(data, local) {
    custom=local;rows=data;key='B';filter=local?'all':'changed';$('search').value='';
    resetWeights();refresh();
  }
  let importVersion=0;
  $('upload').addEventListener('change', async e=>{
    const file=e.target.files[0];
    if(!file) return;
    const request=++importVersion;
    const status=$('uploadStatus');status.className='message';
    try {
      if(file.size>1500000) throw Error('文件超过 1.5 MB。');
      const raw=await file.text();
      if(request!==importVersion) return;
      const parsed=validateRows(JSON.parse(raw.replace(/^\ufeff/,'')));
      selectData(parsed,true);
      status.textContent='已载入 '+parsed.length+' 题。当前评审只针对导入的样本。';
    } catch(error) {
      status.classList.add('error');
      status.textContent=(error instanceof SyntaxError?'无法解析 JSON。':error.message)+' 原有结果已保留。';
    } finally {
      if(request===importVersion) e.target.value='';
    }
  });
  $('restore').onclick=()=>{
    importVersion++;selectData(builtIn.rows,false);
    $('uploadStatus').className='message';$('uploadStatus').textContent='已恢复内置题目。';
  };
  $('openImport').onclick=()=>{
    $('importBox').hidden=!$('importBox').hidden;
    $('openImport').setAttribute('aria-expanded',String(!$('importBox').hidden));
    if (!$('importBox').hidden) $('importBox').scrollIntoView({block:'nearest'});
  };
  function exportReport() {
    const report=[
      '检索发布评审记录　｜　'+(custom?'本地导入样本':'PatchLens 版本追问实验'),
      '评审范围　全部 '+rows.length+' 题，不受页面筛选影响。',
      '对照方案　'+(custom?'原版 A 与导入候选 B':names.A+' 与 '+names[key]),
      '建议　'+result.decision+'。'+$('conclusion').textContent,'',
      ...result.measures.map(([name,a,b,n])=>name+'　'+a+'/'+n+' → '+b+'/'+n),
      ...result.gates.map(([rule,pass,count])=>(pass?'通过　':'不通过　')+rule+'　'+count),
      '', '情景假设　缺证占比 '+$('share').value+'%，一次误返回折合 '+$('cost').value+' 次漏答。',
      $('lossText').textContent+' 这项估算不改变试用门槛。',
      '有依据时核对首段编号和引文短语。缺证时应拒答。普通题另外检查首段和摘录是否改变。',
      custom?'结果来自本地自备样本，请人工核实。':'自建回归样本，不能外推线上正确率。复现 https://github.com/hicojuxy/ai-pm-portfolio/tree/main/experiments',
      '','逐题复核'
    ];
    rows.forEach(r=>{
      report.push('',r.id+'　'+r.question+'　'+category(r)[0]);
      for(const k of ['A',key]) {
        const h=r.predictions[k];
        report.push(k+'　'+verdicts[r.grades[k]]+'　'+(h?h.record+'　'+h.quote:'未返回结果'));
      }
      report.push('预期　'+(r.expected?r.expected+'　'+r.contains:'拒答'));
    });
    const blob=new Blob(['\ufeff',report.join('\r\n')],{type:'text/plain;charset=utf-8'});
    const link=document.createElement('a');
    link.href=URL.createObjectURL(blob);link.download=(custom?'local':'patchlens')+'-review-A-'+key+'.txt';
    document.body.append(link); link.click(); link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),1500);
  }
  $('export').onclick=exportReport;
  $('compareSwitch').querySelectorAll('button').forEach(btn=>btn.onclick=()=>{key=btn.dataset.mode; refresh();});
  $('filters').querySelectorAll('button').forEach(btn=>btn.onclick=()=>{filter=btn.dataset.filter; renderList();});
  $('search').addEventListener('input',renderList.bind(null,''));
  $('share').oninput=$('cost').oninput=showLoss;
  function resetWeights() {$('share').value='25';$('cost').value='3';}
  $('resetWeights').onclick=()=>{resetWeights();showLoss();};
  function navigateToSample() {
    const id=location.hash.slice(1);
    const exists=!custom && rows.some(r=>r.id===id);
    if(exists) {filter='all';$('search').value='';}
    refresh(exists?id:'');
  }
  window.addEventListener('hashchange',navigateToSample);
  navigateToSample();
  function coverage(releases, records, state, prefix='') {
    if(!Array.isArray(releases)||!Array.isArray(records)||!records.length||
      !records.every(x=>typeof x.version==='string'&&x.version)) throw Error('缺少版本信息');
    const tags=releases.filter(x=>!x.prerelease&&!x.draft&&x.published_at&&x.tag_name)
        .sort((x,y)=>y.published_at.localeCompare(x.published_at)).map(x=>x.tag_name);
    if (!tags.length) throw Error('没有正式版数据');
    const inIndex=new Set(records.map(r=>'v'+r.version));
    const found=tags.filter(t=>inIndex.has(t)),missing=tags.filter(t=>!inIndex.has(t));
    $('covCount').textContent=found.length+' / '+tags.length;
    $('covPublished').textContent=tags[0];
    $('covIndexed').textContent=found[0]||'暂无';
    $('covState').textContent=state;
    $('covMessage').classList.toggle('good',!missing.length);
    $('covMessage').textContent=prefix+(missing.length?'未收录 '+missing.join('、')+'。涉及缺失版本时，应先提示范围并引导用户查看发布原文。':'正式版标签均有收录。仍需核对正文是否完整。');
  }
  const originalCoverage=(prefix='')=>coverage(builtIn.releases,Object.values(builtIn.records),'快照 · 2026-12-29',prefix);
  originalCoverage();
  let ticket=0;
  $('oldCoverage').onclick=()=>{ticket++; $('recheck').disabled=false;originalCoverage();};
  $('recheck').onclick=async()=>{
    const request=++ticket,controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),17000);
    $('recheck').disabled=true;
    $('covMessage').textContent='正在核对两个公开来源…';
    async function get(url) {
      const res=await fetch(url,{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:controller.signal});
      if(!res.ok) throw Error('读取失败');
      return res.json();
    }
    try {
      const [releases,index]=await Promise.all([
        get('https://api.github.com/repos/hicojuxy/eu5-1261-releases/releases?per_page=100'),
        get('https://hicojuxy.github.io/patchlens/assets/index')
      ]);
      if(request!==ticket) return;
      if(releases.length>=100) throw Error('不能确认完整性');
      coverage(releases,index.records,'刚刚核对');
    } catch {
      if(request===ticket) originalCoverage('本次未能核对完整列表，已恢复实验快照。');
    } finally {
      clearTimeout(timeout);
      if (request===ticket) $('recheck').disabled=false;
    }
  };
})();
