'use strict';
(() => {
  const $ = id => document.getElementById(id);
  // PDF, CV and case-study links go straight to the interactive example.
  const revealCase = () => {
    const block = $(location.hash.slice(1));
    if (!block?.matches('.entry')) return;
    block.querySelector('details').open = true;
    requestAnimationFrame(() => block.scrollIntoView({block:'start'}));
  };
  window.addEventListener('hashchange',revealCase);
  revealCase();
  for (const note of document.querySelectorAll('details.notes')) {
    note.addEventListener('toggle',() => {
      const host=note.closest('.entry');
      if (note.open && host.getBoundingClientRect().top>innerHeight*.53)
        host.scrollIntoView({block:'start'});
    });
  }
  if (location.protocol === 'file:') {
    const pdf = document.querySelector('nav a.pdf');
    pdf.removeAttribute('download');
    pdf.querySelector('span').textContent = '打开';
    pdf.querySelector('svg')?.remove();
  }
  const {rows, summary, runs} = window.EVIDENCE;
  function wire(id, callback) {
    const options = [...$(id).querySelectorAll('button[data-value]')];
    const choose = key => {
      options.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.value === key)));
      callback(key);
    };
    options.forEach(button => button.addEventListener('click', () => choose(button.dataset.value)));
    choose(options.find(button => button.getAttribute('aria-pressed') === 'true').dataset.value);
  }
  const specs = {
    pack_count:['包装 1 件　/　标题 2 件',false],
    capacity_ml:['包装 500 mL　/　标题 750 mL',false],
    color:['包装 橙色　/　标题 橙色',true]
  };
  wire('specMode', key => {
    const [text, matched] = specs[key];
    $('locator').dataset.key = key;
    $('specCompare').textContent = text;
    $('specResult').textContent = matched ? '相符' : '冲突';
    $('specResult').classList.toggle('same', matched);
  });
  wire('costMode', key => {
    const table=window.PriceTools.tools(window.exampleMarket(),key),amount=r=>key==='lowest'?r.unit:r.delta;
    $('costWinner').textContent=table.caption;
    $('costFigure').textContent=table.result;
    const rows=table.picks.slice(0,3);
    const high=Math.max(...rows.map(amount));
    $('costRows').replaceChildren();
    for(const r of rows){
      const div=document.createElement('div');
      if(table.winnerIds.includes(r.offer.id))div.className='leader';
      const seller=document.createElement('span'),bar=document.createElement('b'),inner=document.createElement('i'),num=document.createElement('strong');
      seller.textContent=r.offer.seller;
      inner.style.width=(amount(r)/high*100)+'%';bar.append(inner);
      num.textContent=window.PriceTools.yuan(amount(r));
      div.append(seller,bar,num);$('costRows').append(div);
    }
    $('costNote').textContent=key==='lowest'?'当前每瓶到手价，越低越好。列出最低的三家。':'与上次标价相比，每瓶省了多少钱？按降额从高到低排。';
  });
  const picks = [
    ['N01', '公告修复了卡顿，没提到音乐。'],
    ['P08', '公告明确修正了突厥迁徙压力的提示文字。'],
    ['N07', '修正提示文字不能证明联机掉线已修好。'],
    ['P09', '发布记录明确修正了曼弗雷德的任期。'],
    ['N04', '原文说无法复职，问题问的是无法存档。']
  ];
  let selected = 0, mode;
  function showReplay() {
    const [id, reason] = picks[selected];
    const item = rows.find(row => row.id === id);
    const hit = item.predictions[mode], result = item.grades[mode];
    $('qNumber').textContent = id;
    $('question').textContent = item.question;
    $('answerSource').textContent = hit ? 'v' + hit.record.split('/')[0] + ' · 原文摘录' : '未返回原文';
    $('answerText').textContent = hit ? hit.quote : '没有找到足够的依据。可以换个关键词，或到版本档案查看发布记录。';
    $('verdict').classList.toggle('good', ['hit','abstained'].includes(result));
    const tag = {unsupported:'误返回',abstained:'正确拒答',hit:'命中',miss:'漏答'}[result];
    $('verdict').textContent = tag + '。' + reason;
    $('jumpRow').href = 'review.html#' + id;
  }
  wire('answerMode', key => { mode = key; showReplay(); });
  $('nextQ').addEventListener('click', () => {
    selected = (selected + 1) % picks.length;
    showReplay();
  });

  function dots(prefix, count) {
    $(prefix + 'Count').textContent = count + ' / 12';
    $(prefix + 'Grid').replaceChildren(...Array.from({length:12}, (_,i) => {
      const mark = document.createElement('i');
      if (i < count) mark.className = 'filled';
      return mark;
    }));
  }
  wire('measureMode', key => {
    dots('good', summary[key].hits);
    dots('bad', summary[key].unsupported);
    $('measureText').textContent = ({
      A:'保留原版。仍有 5 道缺证题误返回，后续要核对具体故障。',
      B:'找回 2 题，但新增 6 次误返回，未通过验收。',
      C:'找回 2 题。挡住 1 次旧错误，又新增 5 次误返回，仍不发布。'
    })[key];
    $('measureText').classList.toggle('good',key==='A');
  });

  const tasks = [
    ['检查断网重试流程','明天'],
    ['补充冲突处理说明','未定日期']
  ];
  let taskMode, state;
  function currentChoice() {
    return [...$('taskOptions').querySelectorAll('input:checked')].map(input => Number(input.value));
  }
  function actionText() {
    const count = currentChoice().length;
    $('approve').disabled = !count || state !== 'pending';
    $('approve').textContent = taskMode === 'pick' ? '确认写入（' + count + '）' : '确认标为完成';
    $('taskStatus').textContent = !count ? '未选中待办。可重新勾选或取消提议。'
      : taskMode !== 'pick' ? '试着确认旧提议，看看刚改过的内容会不会被覆盖。'
      : count === 1 ? '只有勾选的这一项会加入清单。' : '先取消勾选其中一项，再确认写入。';
  }
  function resetTask() {
    state = 'pending';
    $('taskStatus').classList.remove('warn');
    $('taskOptions').replaceChildren();
    $('approve').disabled = false;
    $('cancel').disabled = false;
    $('taskSource').textContent = taskMode==='pick' ? '云图笔记 ／ 离线同步评审 · 待办建议' : '待办 #04 ／ 提议生成后，用户已编辑标题';
    const list = taskMode==='pick' ? tasks : [['检查导出入口','原版本 v1']];
    list.forEach(([title, due],i) => {
      const row = document.createElement('label'), input = document.createElement('input');
      row.className='task-row';
      input.type='checkbox'; input.checked=true; input.value=String(i);
      const time = document.createElement('small'); time.textContent=due;
      input.addEventListener('change',actionText);
      row.append(input, document.createTextNode(title), time);
      $('taskOptions').append(row);
    });
    if (taskMode==='stale') {
      const copy=document.createElement('p');
      copy.className='stale-copy';
      copy.textContent='当前 v2 ｜ 检查 PDF 和 Markdown 导出入口，尚未完成';
      $('taskOptions').append(copy);
    }
    actionText();
  }
  function decide(confirm) {
    if (state !== 'pending') return;
    const items = currentChoice();
    if (confirm && items.length === 0) return;
    state = !confirm ? 'cancelled' : taskMode==='stale' ? 'blocked' : 'committed';
    $('taskOptions').querySelectorAll('input').forEach(input => {
      input.disabled=true;
      const chosen = input.checked && state==='committed';
      input.parentElement.classList.add(chosen ? 'approved' : 'gray');
      if (chosen) input.parentElement.querySelector('small').textContent='已写入';
    });
    $('approve').disabled = $('cancel').disabled = true;
    $('taskStatus').classList.toggle('warn',state==='blocked');
    $('taskStatus').textContent = state==='cancelled' ? '提议已取消，清单没有变化。'
      : state==='blocked' ? '旧提议已拦下。保留 v2 标题和未完成状态，请重新查看任务。'
      : '清单新增 ' + items.length + ' 条。' + items.map(i => '「' + tasks[i][0] + '」').join('、') + '。';
  }
  wire('taskMode', key => { if (taskMode!==key) { taskMode=key; resetTask(); } });
  $('approve').addEventListener('click', () => decide(true));
  $('cancel').addEventListener('click', () => decide(false));
  $('resetTask').addEventListener('click',resetTask);

  const platform = $('runPlatform');
  runs.forEach(run => platform.add(new Option(run.name,run.key)));
  let metric;
  function showTiming() {
    const run = runs.find(r=>r.key===platform.value);
    const [cold,hot,...samples] = run[metric];
    const seconds = metric==='seconds', unit = seconds ? '秒' : '毫秒';
    const max=Math.max(cold,hot);
    [['cold',cold],['hot',hot]].forEach(([prefix,val]) => {
      $(prefix+'Num').textContent = val.toFixed(seconds?2:1) + ' ' + unit;
      $(prefix+'Bar').style.width=val/max*100+'%';
    });
    $('samples').textContent='预热后实测　' + samples.map(n=>n.toFixed(seconds?4:1)).join(' / ') + ' ' + unit;
    $('runLog').href='https://github.com/hicojuxy/punpun-ai/blob/06cab15d210aa0b5f8baa24c46763e747f457b09/docs/runs/' +run.key+'.json';
  }
  platform.addEventListener('change',showTiming);
  wire('timeMode', key=>{ metric=key; showTiming(); });
})();
