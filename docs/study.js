'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const add = (parent, tag, label, cls) => {
    const n = document.createElement(tag);
    if (label != null) n.textContent = label;
    if (cls) n.className = cls;
    parent.append(n);
    return n;
  };
  const {records} = window.EVIDENCE;
  const patch = records['1.1.8-hotfix.1/1'];
  const setup = records['1.1.9/1'];
  const tags = [...new Set(Object.values(records).map(r => 'v' + r.version))];
  const sentences = patch.text.match(/[^。]+。/g);
  const choices = ['可以沿用旧存档', '需要新开一局', '现有资料不足以确认'];
  const support = [
    {id:patch.id, part:'hover', label:'热修中关于鼠标悬停的说明', quote:sentences[1]},
    {id:patch.id, part:'culture', label:'热修中关于开局文化的说明', quote:sentences[2]},
    {id:setup.id, part:'setup', label:'v1.1.9 安装与存档说明', quote:setup.text},
    {id:'index', part:'coverage', label:'实验快照的版本范围', quote:'收录 ' + tags.length + ' 个版本，最新为 ' + tags[0] + '。'}
  ];
  const tasks = [
    {id:'freeze', prompt:'朋友装了 v1.1.8 热修 1，只想解决鼠标移到地区总册时游戏卡住的问题。需要重开吗？',
      answers:choices, key:0, cite:0, why:'修复对象是悬停卡住，公告写明现有存档也能受益。'},
    {id:'culture', prompt:'朋友想在 v1.1.8 热修 1 中体验调整后的南宋开局文化。该怎样开始？',
      answers:choices, key:1, cite:1, why:'这次文化调整要求新开战役。同一段里的旧档说明只适用于卡顿修复。'},
    {id:'audio', prompt:'有人说打开地区总册后音乐会消失。仅凭这份热修公告，能确认这个问题已经修好了吗？',
      answers:['能确认已修复', '能确认还没修复', '现有资料不足以确认'], key:2, cite:0,
      why:'公告提到的是悬停卡住，没有说明音乐消失是否修好。没有记载也不能推断故障一定还在。'},
    {id:'cover', prompt:'朋友使用的是 v1.2.0。根据这份问答库快照，能判断这一版是否可以接着玩旧存档吗？',
      answers:choices, key:2, cite:3,
      why:'快照最新是 v1.1.9。需要查阅 v1.2.0 自己的说明，不能照搬前一版的安装要求。'}
  ];
  let plan = [], results = [], current, view;
  const params = new URLSearchParams(location.search);
  $('layout').value = params.get('view') === 'B' ? 'B' : 'A';
  $('single').value = tasks.some(t => t.id === params.get('task')) ? params.get('task') : 'all';

  function setupPreview() {
    const one = $('single').value !== 'all';
    $('begin').firstChild.textContent = one ? '开始单题测试 ' : '开始 4 个任务 ';
    $('sessionLink').href = 'study.html?view=' + $('layout').value + '&task=' + $('single').value;
  }
  $('layout').onchange = $('single').onchange = setupPreview;
  setupPreview();

  function focusTitle(id) {
    window.scrollTo({top:0,behavior:'instant'});
    $(id).focus({preventScroll:true});
  }
  function renderSource() {
    const holder = $('evidence');
    holder.replaceChildren();
    function block(heading) {
      const el = add(holder,'section',null,'source');
      add(el,'h3',heading);
      return el;
    }
    const first = block('v1.1.8-hotfix.1　热修 1');
    if (view === 'A') add(first,'p',patch.text);
    else {
      add(first,'p',sentences[0]);
      for (const [label,s] of [['地区总册',sentences[1]],['南宋文化',sentences[2]]]) {
        const row = add(first,'div',null,'part');
        add(row,'b',label);
        add(row,'span',s);
      }
    }
    add(block('v1.1.9　安装与存档'),'p',setup.text);
    add(block('资料范围'),'p',support[3].quote);
    $('tags').textContent = tags.join('、') + '。清单只表示本次评测收录的标签。';
  }
  function options(id,name,labels) {
    const group = $(id);
    group.replaceChildren();
    labels.forEach((s,i) => {
      const label = add(group,'label');
      const radio = add(label,'input');
      radio.type = 'radio';
      radio.name = name;
      radio.value = i;
      add(label,'span',s);
    });
  }
  function mark(action) {
    if (!current) return;
    if (!current.first) current.first = action;
    if (action === 'range') current.opened = true;
    $('warning').textContent = '';
  }
  $('form').addEventListener('change',event => mark(event.target.name));
  $('context').addEventListener('toggle',() => { if ($('context').open) mark('range'); });
  function next() {
    const item = plan[results.length];
    $('context').open = false;
    $('number').textContent = '任务 ' + (results.length + 1) + ' / ' + plan.length;
    $('prompt').textContent = item.prompt;
    $('reminder').textContent = item.prompt;
    options('answers','decision',item.answers);
    options('citations','basis',support.map(s => s.label));
    options('confidence','confidence',['1','2','3','4','5']);
    $('warning').textContent = '';
    $('confirm').textContent = results.length + 1 === plan.length ? '提交并看结果' : '提交并继续';
    current = {item, start:performance.now(), first:null, opened:false};
    focusTitle('prompt');
  }
  $('begin').onclick = () => {
    results = [];
    view = $('layout').value;
    plan = tasks.filter(t => $('single').value === 'all' || $('single').value === t.id);
    $('welcome').hidden = true;
    $('trial').hidden = false;
    renderSource();
    next();
  };
  function commit(skip) {
    if (!current) return;
    const data = new FormData($('form'));
    const get = name => data.has(name) ? Number(data.get(name)) : null;
    const decision = skip ? null : get('decision');
    const basis = skip ? null : get('basis');
    const confidence = skip || !data.has('confidence') ? null : get('confidence') + 1;
    if (!skip && (decision == null || basis == null)) {
      $('warning').textContent = decision == null ? '请先选择判断，或跳过此题。' : '还需要选择一项依据。';
      $(decision == null ? 'answers' : 'citations').querySelector('input').focus();
      return;
    }
    const {item,start,first,opened} = current;
    const elapsed_ms = Math.round(performance.now() - start);
    const correct = decision === item.key && basis === item.cite;
    const row = {
      task:item.id, order:results.length+1, first_action:first || 'skip', range_opened:opened,
      decision:skip ? null : item.answers[decision],
      source:skip ? null : support[basis].id, excerpt:skip ? null : support[basis].part,
      decision_correct:decision === item.key, basis_correct:basis === item.cite,
      confidence, elapsed_ms, skipped:skip, correct, within_window:elapsed_ms <= 300000,
      success:correct && elapsed_ms <= 300000
    };
    current = null;
    results.push(row);
    if (results.length < plan.length) next();
    else finish();
  }
  $('form').onsubmit = event => {event.preventDefault();commit(false);};
  $('skip').onclick = () => commit(true);

  function finish() {
    $('trial').hidden = true;
    $('finish').hidden = false;
    const ok = results.filter(r=>r.success).length;
    const high = results.filter(r=>!r.correct && r.confidence >= 4).length;
    const skipped = results.filter(r=>r.skipped).length;
    $('result').textContent = ok + ' / ' + results.length + ' 题在时限内判断与依据都正确';
    $('summary').textContent = '每题限时 300 秒，按首次提交计。跳过 ' + skipped + ' 题，把握较高却答错 ' + high + ' 题。';
    const target = $('outcomes');
    target.replaceChildren();
    results.forEach((r,i)=>{
      const item = plan[i], right = support[item.cite];
      const block = add(target,'article',null,'outcome');
      const status = r.skipped ? '已跳过' : r.success ? '通过' : r.correct ? '正确但超过时限' :
        r.decision_correct ? '判断对，依据有误' : '需要复核判断';
      add(block,'div',status + '　·　' + (r.elapsed_ms / 1000).toFixed(1) + ' 秒　·　把握 ' +
          (r.confidence ? r.confidence+'/5' : '未填写'),'mono ' + (r.success ? 'yes' : 'no'));
      add(block,'h3',item.prompt);
      if (!r.skipped) add(block,'p','你选择「' + r.decision + '」，依据是' +
        support.find(s=>s.part===r.excerpt).label + '。','note');
      add(block,'strong',item.answers[item.key]);
      add(block,'p',item.why);
      add(block,'blockquote',right.quote);
      const anchor = add(block,'a',item.id === 'cover' ? '查快照覆盖 →' : '核对热修原文 ↗','sub');
      anchor.href = item.id === 'cover' ? 'review.html#coverage' : patch.url;
    });
    focusTitle('result');
  }
  $('save').onclick = () => {
    if (!results.length) return;
    const report = {schema:'patchlens-study-v1', view, window_s:300, scope:'个人练习，未经汇总的单次任务记录',
      assignment:plan.map(t=>t.id), rows:results};
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
    link.download = 'PatchLens-study-' + view + '.json';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  };
  function clear() {
    results = [];
    plan = [];
    current = null;
    $('form').reset();
    $('context').open = false;
    $('outcomes').replaceChildren();
    $('summary').textContent = $('result').textContent = '';
    $('trial').hidden = $('finish').hidden = true;
    $('welcome').hidden = false;
    $('moderator').open = false;
    focusTitle('welcomeTitle');
  }
  $('quit').onclick = $('again').onclick = clear;
  window.addEventListener('pagehide',clear);
})();
