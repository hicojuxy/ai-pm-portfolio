'use strict';
(() => {
  const $=id=>document.getElementById(id);
  const el=(parent,tag,value,cls)=>{
    const n=document.createElement(tag);
    if(value!=null)n.textContent=value;
    if(cls)n.className=cls;
    parent.append(n);return n;
  };
  let timer;
  function notify(t){clearTimeout(timer);$('toast').textContent=t;timer=setTimeout(()=>$('toast').textContent='',2750);}
  function save(filename,content,type){
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([content],{type}));a.download=filename;
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  }
  const states={aligned:'三项相符',match:'相符',review:'待核对',conflict:'有冲突'};
  function pill(parent,key){
    const n=el(parent,'span',states[key],'pill');
    n.dataset.tone=key==='aligned'?'match':key;
  }
  const {show,assess,drafts}=LabelCore;
  const samples={
    orange:{sku:'FJ-500-O',brand:'FJORA',title:'FJORA Water Bottle, 750 mL, 2 Pack, Orange',alt:'橙色水瓶样图和标有 500 mL、1 PACK、ORANGE 的纸盒'},
    blue:{sku:'FJ-750-B',brand:'FJORA',title:'FJORA Water Bottle, 0.75 L, Pack of 2, Blue',alt:'两只蓝色水瓶和标有 750 mL、2 PACK、BLUE 的纸盒'},
    i21:{sku:'MORI-I21',brand:'MORI',title:'MORI Water Bottle, 500 mL, 4 Pack, Yellow',alt:'人工合成的标签 I21，印刷文字是 500 mL、1 PACK、YELLOW'}
  };
  const pic=$('photo'), board=$('board');
  let state={}, drag=null, picking=false, selected=0, loading=false, original=[], analysis=null, photoURL=null;
  function error(s=''){$('error').hidden=!s;$('error').textContent=s;}
  function progress(t){
    loading=Boolean(t);
    $('busy').hidden=!loading;$('progress').textContent=t;
    for(const id of ['file','run','crop','restore','label','revert','attest','export','make'])$(id).disabled=loading;
    document.querySelectorAll('#samples button').forEach(btn=>btn.disabled=loading);
    $('choosePhoto').style.opacity=loading?'.55':'1';
    if(!loading)paint();
  }
  function syncButtons(){
    document.querySelectorAll('#samples button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.id===state.id)));
  }
  function imageURL(key){
    return window.LabelPhotos?.[key]||'media/'+key+'.png';
  }
  function removeObjectURL(){
    if(photoURL){URL.revokeObjectURL(photoURL);photoURL=null;}
  }
  function sample(id) {
    if(loading||!Object.hasOwn(samples,id))return;
    error();clearTimeout(timer);$('toast').textContent='';removeObjectURL();stopPick();
    const s=samples[id],r=LabelReadings[id];
    state={...s,id,mode:'saved',area:r.area};
    selected=id==='i21'?1:0;
    pic.src=imageURL(id);pic.alt=s.alt;
    $('title').value=s.title;
    $('sku').textContent=s.sku;
    $('mediaNote').textContent=id==='i21'?'实测错例 · 合成标签':'AI 商品样图';
    board.classList.toggle('sample',id!=='i21');
    $('raw').open=false;syncButtons();
    setOriginal(r.lines,'saved',r.area);
  }
  function setOriginal(lines,mode,area){
    original=lines;
    state.mode=mode;state.area=area;state.manual=false;
    $('label').value=lines.map(l=>l.text).join('\n');
    $('label').readOnly=false;
    invalidate();paint();
  }
  function invalidate(){
    $('attest').checked=false;
    $('drafts').hidden=true;
    $('draftEn').textContent=$('draftZh').textContent='';
    state.draft=null;state.accepted=false;
  }
  function fromSource(){
    return state.manual?$('label').value:original;
  }
  function value(key,field){
    if(field.ambiguous)return '多值';
    return show(key,field.value);
  }
  function rect(){
    const w=board.clientWidth,h=board.clientHeight;
    if(!pic.naturalWidth||!w||!h)return null;
    const ratio=getComputedStyle(pic).objectFit==='cover'?Math.max:Math.min;
    const scale=ratio(w/pic.naturalWidth,h/pic.naturalHeight);
    const width=pic.naturalWidth*scale,height=pic.naturalHeight*scale;
    return {x:(w-width)/2,y:(h-height)/2,width,height};
  }
  function frame(node,box){
    const g=rect();
    node.hidden=!box||!g;
    if(node.hidden)return;
    const [x,y,w,h]=box;
    const pad=node.id==='focus'?5:0;
    Object.assign(node.style,{left:(g.x+x*g.width-pad)+'px',top:(g.y+y*g.height-pad)+'px',
      width:(w*g.width+2*pad)+'px',height:(h*g.height+2*pad)+'px'});
  }
  function highlight(){
    if(!analysis)return;
    const row=analysis.rows[selected],a=row.package;
    const first=a.evidence[0];
    const btns=[...$('rows').children];
    btns.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)));
    const box=$('focus');
    box.dataset.tone=row.state;
    frame(box,!picking && !state.manual && first?.box);
    const slice=$('snippet');
    slice.hidden=!first?.box||state.manual;
    slice.classList.toggle('zoom',Boolean(first?.box && first.box[3]<.05));
    if(!slice.hidden){
      const [x,y,w,h]=first.box;
      const node=slice.firstElementChild;
      const ratio=(pic.naturalWidth||1)/(pic.naturalHeight||1);
      const zoom=Math.min(144/(w*ratio),54/h);
      const width=zoom*ratio;
      slice.style.width=(w*width+12)+'px';slice.style.height=(h*zoom+12)+'px';
      if(node.src!==pic.src)node.src=pic.src;
      Object.assign(node.style,{width:width+'px',left:(6-x*width)+'px',top:(6-y*zoom)+'px'});
    }
    const q=[...new Set(a.evidence.map(e=>e.quote.trim()))].join(' / ');
    const score=first?.confidence==null?'':'　识别分数 '+Number(first.confidence.toFixed(3));
    $('cite').textContent=q?'包装文字「'+q+'」'+score:'未读到明确的'+row.name;
    $('reason').textContent=row.state==='conflict'?'包装为 '+value(row.key,a)+'，标题为 '+value(row.key,row.title)+'。请先核对包装和商品变体。':row.message+'。';
  }
  function paint(){
    analysis=assess(fromSource(),$('title').value);
    const {rows,source,caution,status}=analysis;
    const blocked=state.id==='i21' && source.facts.pack_count!==1;
    const counts=s=>rows.filter(r=>r.state===s).length;
    const total=counts('conflict'),reviews=counts('review');
    let headline=total?total+' 项冲突':reviews?reviews+' 项待核对':caution?'需核对范围':'三项文字相符';
    if(total&&reviews)headline+=' · '+reviews+' 项待核对';
    if(blocked)headline='样例已知误读';
    $('verdict').textContent=headline;
    $('jump').textContent=headline+'　↓';
    $('verdict').dataset.tone=blocked?'review':status==='aligned'?'match':status;
    let message='';
    if(blocked)message='I21 的标注为 1 PACK。首轮实测读成 4 PACK，恰好与错误标题相同。请对照原图校正识别文字。这条教学提醒只用于已知样例。';
    else if(rows.some(r=>r.package.ambiguous||r.title.ambiguous))message='检测到同一规格有多个取值。请先确定本次要核对的商品变体。';
    else if(caution)message='发现总量、备选项或范围外的表述。请核对同一变体的单瓶规格，其他声明需另行检查。';
    else if(!source.ready)message='包装证据不足。请框选标签重读，或核对原图后手动校正。缺少的信息不能推算。';
    $('caution').textContent=message;$('caution').hidden=!message;
    $('rows').replaceChildren();
    rows.forEach((r,i)=>{
      const b=el($('rows'),'button',null,'columns');
      b.type='button';b.dataset.key=r.key;
      el(b,'span',r.name);el(b,'span',value(r.key,r.package));el(b,'span',value(r.key,r.title));pill(b,r.state);
      b.onclick=()=>{selected=i;highlight();};
    });
    $('origin').textContent=state.manual?'人工校正 · 按输入重新核对':
      (state.mode==='saved'?'预存识别':state.mode==='selected'?'已识别选区':state.mode==='none'?'未取得原文':'本机识别')+
      (state.area&&state.mode!=='selected'?' · 已重试文字区':'')+(original.length?'':' · 未读到文字');
    $('revert').disabled=loading||!state.manual;
    $('attest').disabled=loading||!source.ready||blocked;
    $('export').disabled=loading;
    $('make').disabled=$('attest').disabled||!$('attest').checked;
    $('gate').textContent=blocked||!source.ready?'先核实包装规格才能生成核对稿。可导出疑点继续核查。':'核对稿只使用确认后的包装规格，不会发布到店铺。';
    highlight();
  }
  pic.onload=highlight;
  new ResizeObserver(()=>highlight()).observe(board);
  $('label').oninput=()=>{state.manual=true;invalidate();paint();};
  $('revert').onclick=()=>{setOriginal(original,state.mode,state.area);};
  $('title').oninput=()=>{invalidate();paint();};
  $('attest').onchange=()=>{
    if(!$('attest').checked)invalidate();
    paint();
  };
  $('make').onclick=()=>{
    if(loading||!$('attest').checked||$('attest').disabled)return;
    state.draft=drafts(analysis.source,state.brand);
    if(!state.draft)return;
    $('draftEn').textContent=state.draft.en;
    $('draftZh').textContent=state.draft.zh;
    $('drafts').hidden=false;
    $('drafts').scrollIntoView({block:'nearest'});
  };
  $('apply').onclick=()=>{
    if(!state.draft)return;
    const replacement=state.draft.en;
    $('title').value=replacement;invalidate();state.accepted=true;paint();
    $('title').focus();notify('已回填英文稿，请再次核对。');
  };
  $('export').onclick=()=>{
    if(loading)return;
    const report={schema:'labelproof/v1',sku:state.sku,mode:state.mode,original_ocr:original,
      manual:state.manual?$('label').value:null,first_title:state.title,current_title:$('title').value,
      outcome:$('verdict').textContent,scope_note:$('caution').textContent,
      checked:$('attest').checked,proposed_copy:state.draft,applied:state.accepted,
      rows:analysis.rows,scope:'Three text fields only. Human review required. No publishing.'};
    save('LabelProof-'+state.sku+'.json',JSON.stringify(report,null,2),'application/json');
  };
  $('samples').onclick=e=>{const b=e.target.closest('button');if(b)sample(b.dataset.id);};
  $('restore').onclick=()=>sample(state.id==='own'?'orange':state.id);
  window.addEventListener('pagehide',()=>{LabelVision.close();});
  function stopPick(){
    drag=null;picking=false;board.classList.remove('drawing');
    $('region').hidden=true;$('cropHelp').hidden=true;
    $('crop').textContent='框选文字区';$('crop').setAttribute('aria-pressed','false');
    highlight();
  }
  $('crop').onclick=()=>{
    if(picking)return stopPick();
    error();picking=true;board.classList.add('drawing');$('focus').hidden=true;
    $('cropHelp').hidden=false;$('crop').textContent='取消框选';$('crop').setAttribute('aria-pressed','true');
  };
  function pointer(e){
    const g=rect();if(!g)return null;
    const box=board.getBoundingClientRect(),clamp=v=>Math.min(1,Math.max(0,v));
    return [clamp((e.clientX-box.left-g.x)/g.width),clamp((e.clientY-box.top-g.y)/g.height)];
  }
  function span(e){
    const point=pointer(e);if(!point||!drag)return null;
    return [Math.min(drag[0],point[0]),Math.min(drag[1],point[1]),
        Math.abs(drag[0]-point[0]),Math.abs(drag[1]-point[1])];
  }
  board.onpointerdown=e=>{
    if(!picking||loading||!e.isPrimary||e.button!==0)return;
    drag=pointer(e);if(drag)board.setPointerCapture(e.pointerId);
  };
  board.onpointermove=e=>{if(drag&&e.isPrimary)frame($('region'),span(e));};
  board.onpointerup=e=>{
    if(!drag||!e.isPrimary)return;
    const area=span(e);stopPick();
    if(!area||area[2]*pic.naturalWidth<35||area[3]*pic.naturalHeight<28)return notify('范围太小，请重新框选。');
    scan(area);
  };
  board.onpointercancel=stopPick;
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&picking)stopPick();});
  async function scan(region=null){
    if(loading)return;
    error();stopPick();invalidate();progress('正在准备本地文字识别…');
    try{
      await pic.decode();
      await LabelVision.ready();
      if(region){
        progress('正在读取框选范围…');
        const rows=LabelScan.clean((await LabelVision.scan(pic,region,770,11)).lines);
        setOriginal(rows,'selected',region);
      }else{
        const output=await LabelScan.measure(pic,step=>progress(step==='whole'?'正在读取整张图…':'正在定位标签，重新识别…'));
        setOriginal(output.lines,'live',output.area);
      }
      if(!original.length)$('raw').open=true;
      notify(original.length?'本机识别完成，请对照原图确认。':'没有读到文字，请尝试框选或手动输入。');
    }catch(e){
      LabelVision.close();
      setOriginal([],'none',null);$('raw').open=true;
      error('本次识别未完成。可以重新识别或手动输入包装信息。'+String(e.message).slice(0,110));
    }finally{progress('');}
  }
  $('run').onclick=()=>scan();
  $('jump').onclick=()=>document.querySelector('.decision').scrollIntoView({block:'start'});
  async function choose(file){
    if(loading||!file)return;
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10*1024*1024){
      error('请使用不超过 10 MB 的 JPG、PNG 或 WebP 图片。当前商品保留。');return;
    }
    const url=URL.createObjectURL(file),probe=new Image();
    probe.src=url;progress('正在打开图片…');
    try{
      await probe.decode();
      if(probe.naturalWidth*probe.naturalHeight>32000000||Math.min(probe.naturalWidth,probe.naturalHeight)<40){
        throw new Error('unsupported dimensions');
      }
    }catch{
      URL.revokeObjectURL(url);progress('');error('无法打开这张图片。建议使用清晰的商品正面照，短边至少 40 像素，整图不超过 3200 万像素。');return;
    }
    stopPick();removeObjectURL();photoURL=url;
    state={sku:'LOCAL',id:'own',title:'',brand:'',area:null};
    selected=0;
    pic.src=url;pic.alt='本次选择的包装照片';
    board.classList.remove('sample');syncButtons();
    $('raw').open=false;$('title').value='';$('sku').textContent='本地图片';
    $('mediaNote').textContent='仅本机可见';
    setOriginal([],'none',null);
    progress('');
    await scan();
  }
  $('file').onchange=async e=>{const file=e.target.files[0];e.target.value='';await choose(file);};
  const drop=$('picture');
  drop.ondragover=e=>{e.preventDefault();drop.classList.add('dragging')};
  drop.ondragleave=()=>drop.classList.remove('dragging');
  drop.ondrop=e=>{e.preventDefault();drop.classList.remove('dragging');choose(e.dataTransfer.files[0]);};
  document.querySelectorAll('[data-copy]').forEach(b=>b.onclick=async()=>{
    const value=$(b.dataset.copy).textContent;
    try{await navigator.clipboard.writeText(value);notify('已复制');}
    catch{
      const range=document.createRange();range.selectNodeContents($(b.dataset.copy));
      const sel=getSelection();sel.removeAllRanges();sel.addRange(range);notify('已选择文字，请手动复制。');
    }
  });
  function route(){
    const id=location.hash.slice(1);
    const key=['batch','lab'].includes(id)?id:'inspect';
    document.querySelectorAll('.screen').forEach(p=>p.hidden=p.id!==key);
    document.querySelectorAll('nav a').forEach(a=>{
      if(a.hash==='#'+key)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
    });
    if(key==='inspect'&&id==='i21'&&!loading)sample('i21');
    if(key==='inspect')highlight();
    window.scrollTo(0,0);
  }
  window.LP={el,$,save,pill,states,notify,sample};
  sample('orange');
  window.addEventListener('hashchange',route);route();
})();
