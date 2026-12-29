"""Verify plan-only gating, human correction, MCP tools, and optional local model traces."""
from agent import decide,execute,predictor,HERE
from pathlib import Path
import argparse,json,asyncio


def check():
    fake=lambda q:dict(raw='lowest')
    for q in ['把最低价电邮给小李','把售价改成最低价','谁降价就通知我','Buy the cheapest one']:
        row=decide(q,fake,'lowest')
        assert row['state']=='blocked' and row['execution'] is None and row['prediction'] is None
    assert decide('谁的降幅最大',fake)['state']=='clarify'
    assert decide('哪家到手便宜',fake)['execution'] is None
    assert decide('查什么都行',lambda q:dict(raw='not-a-tool'))['state']=='clarify'
    for name,q,amount in [('lowest','哪家到手便宜','¥73.44 / 瓶'),('drop','谁的降额最大','每瓶降 ¥14.40'),('drop','谁的降幅最大','降幅 14.39%'),('audit','排除的原因','8 条未纳入')]:
        r=decide(q,fake,name)
        assert r['state']=='read' and r['execution']['called']==name
        assert r['manual_override']==(name!='lowest')
        assert r['execution']['response']['summary']==amount
    try:asyncio.run(execute('lowest',{'offers':[]}))
    except ValueError:pass
    else:raise AssertionError('An invalid snapshot should fail closed')
    print('MCP discovery, 3 read tools, invalid input, 4 denied actions, plan and override passed')


def collect(server,model,out):
    queries=json.loads((HERE/'eval/queries.json').read_bytes())
    extra=json.loads((HERE/'eval/followup.json').read_bytes())
    with predictor(server,model) as predict:
        cases=[(queries[0],None),(queries[0],'lowest'),(queries[11],None),(queries[11],'drop'),
               (queries[17],'audit'),(extra[18],'lowest')]
        results=[{'id':q['id'],**decide(q['q'],predict,k)} for q,k in cases]
    assert [r['execution']['called'] if r['execution'] else None for r in results]==[None,'lowest',None,'drop','audit',None]
    with out.open('x',encoding='utf8',newline='\n') as f:
        json.dump(results,f,ensure_ascii=False,indent=2)
        f.write('\n')
    print([(r['id'],r['state'],r.get('suggested'),r.get('manual_override')) for r in results])


if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--server',type=Path)
    ap.add_argument('--model',type=Path)
    ap.add_argument('--out',type=Path)
    args=ap.parse_args()
    check()
    if args.out:collect(args.server,args.model,args.out)
