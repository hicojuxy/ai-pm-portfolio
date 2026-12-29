"""Validate the exported graph against its source and run the authored JS nodes in Node.
This is NOT a hosted Dify session. It never executes an arbitrary supplied YAML file.
"""
from pathlib import Path
import json,csv,yaml,subprocess
from build_workflow import build,APP,START,CHECK,IF,MAKE,DRAFT,HOLD

def main():
    saved=yaml.safe_load((APP/'workflow.yml').read_text(encoding='utf-8'))
    if saved!=build():
        raise ValueError('Export differs from authored source; rebuild first.')
    graph=saved['workflow']['graph']
    nodes={n['id']:n['data'] for n in graph['nodes']}
    assert len(nodes)==6 and len(graph['edges'])==5 and not saved['dependencies']
    assert set(nodes)=={START,CHECK,IF,MAKE,DRAFT,HOLD}
    edges={(e['source'],e['sourceHandle']):e['target'] for e in graph['edges']}
    assert edges=={(START,'source'):CHECK,(CHECK,'source'):IF,(IF,'true'):MAKE,
                   (IF,'false'):HOLD,(MAKE,'source'):DRAFT}
    selectors={START:{d['variable'] for d in nodes[START]['variables']}}
    for key in [CHECK,MAKE]:
        for binding in nodes[key]['variables']:
            src,var=binding['value_selector']
            assert var in selectors[src] and binding['variable']==var
        selectors[key]=set(nodes[key]['outputs'])
    for key in [DRAFT,HOLD]:
        for binding in nodes[key]['outputs']:
            src,var=binding['value_selector']
            assert var in selectors[src]
    condition=nodes[IF]['cases'][0]['conditions'][0]
    assert condition['variable_selector']==[CHECK,'permit']
    assert condition['value']=='yes' and condition['comparison_operator']=='is'
    with (APP/'example.csv').open(encoding='utf-8-sig',newline='') as fp:
        cases=list(csv.DictReader(fp))
    runner="""const core=require('./core.js');
    const rows=JSON.parse(require('fs').readFileSync(0,'utf8'));
    const check=(()=>{"""+nodes[CHECK]['code']+""";return main})();
    const draft=(()=>{"""+nodes[MAKE]['code']+""";return main})();
    const output=[];
    for(const item of rows){
      const raw=core.assess(item.label,item.title);
      for(const checked of ['尚未核实','已逐项核实包装']){
        const v=check({...item,checked});
        if(v.status!==raw.status||v.report.split('\\n').length<3)throw Error(item.sku);
        const eligible=raw.source.ready&&checked==='已逐项核实包装';
        if((v.permit==='yes')!==eligible)throw Error('review gate');
        if(eligible){
          const lang=draft({facts:v.facts}),standard=core.drafts(raw.source);
          if(lang.draft_en!==standard.en||lang.draft_zh!==standard.zh)throw Error('draft');
        }
        output.push({sku:item.sku,checked,status:v.status,proposed:eligible});
      }
    }
    process.stdout.write(JSON.stringify(output));"""
    out=subprocess.run(['node','-e',runner],input=json.dumps(cases),cwd=APP,encoding='utf8',capture_output=True)
    if out.returncode!=0:raise RuntimeError(out.stderr)
    rows=json.loads(out.stdout)
    assert len(rows)==24
    assert all(not x['proposed'] for x in rows if x['checked']=='尚未核实')
    print(len(rows),'node executions:',sum(x['proposed'] for x in rows),'drafts;',
          sum(not x['proposed'] for x in rows),'review-only')

if __name__=='__main__':main()
