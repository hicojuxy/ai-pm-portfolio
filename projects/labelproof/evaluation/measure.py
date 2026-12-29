"""Compute all scores from first-run logs. Strict scoring comes first."""
from pathlib import Path
from statistics import median
import json,re,argparse
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
KEYS=['capacity_ml','pack_count','color']
COLORS='blue orange white black green red yellow pink'.split()


def read(name):
    return json.loads((HERE/name).read_bytes())


def classify(s,expected,unwrap=False):
    s=s.strip()
    if unwrap:
        m=re.fullmatch(r'```(?:json)?\s*(.*?)\s*```',s,re.S|re.I)
        if m:s=m[1]
    def unique(pairs):
        if len(dict(pairs))!=len(pairs):raise ValueError('duplicate')
        return dict(pairs)
    try:d=json.loads(s,object_pairs_hook=unique)
    except (ValueError,TypeError):d=None
    if type(d)!=dict or sorted(d)!=sorted(KEYS) or any(
        v is not None and not ((k=='color' and v in COLORS) or
        (k!='color' and type(v)==int and v>0)) for k,v in (d or {}).items()):
        return {'valid':False,'exact':False,'problems':{}}
    problems={k:('filled' if expected[k] is None else 'missed' if d[k] is None else 'wrong')
              for k in KEYS if d[k]!=expected[k]}
    return {'valid':True,'exact':not problems,'problems':problems}


def evaluate_text(path):
    records=[json.loads(s) for s in path.read_text(encoding='utf8').splitlines()]
    cases=read('text-set.json')
    assert len(cases)==len(records)==36 and len({x['id'] for x in cases})==36
    assert [r['id'] for r in records]==[x['id'] for x in cases]
    result={'rows':[]}
    for case,record in zip(cases,records):
        row=dict(case)
        for k in ('A','B'):
            raw=record[k]
            row[k]={**raw, 'strict':classify(raw['raw'],case['expected']),
                    'unwrapped':classify(raw['raw'],case['expected'],True)}
        result['rows'].append(row)
    for mode in ['strict','unwrapped']:
        counts={}
        for k in ('A','B'):
            data=[r[k][mode] for r in result['rows']]
            errors=[issue for r in data for issue in r['problems'].values()]
            counts[k]={'n':len(data),'invalid':sum(not x['valid'] for x in data),
                'exact':sum(x['exact'] for x in data),
                'group':{g:sum(x[k][mode]['exact'] for x in result['rows'] if x['group']==g)
                         for g in ['simple','missing','tricky']},
                'filled':errors.count('filled'),'missed':errors.count('missed'),'wrong':errors.count('wrong'),
                'median_ms':median(r[k]['elapsed_ms'] for r in records),
                'total_output':sum(r[k]['tokens'] for r in records)}
        for key,a,b in [('lost','A','B'),('gained','B','A')]:
            counts[key]=[r['id'] for r in result['rows'] if r[a][mode]['exact'] and not r[b][mode]['exact']]
        result[mode]=counts
    return result


def evaluate_images(path):
    rows=json.loads(path.read_bytes())
    cards=read('labels.json')
    assert len(rows)==len(cards)==24
    for row,card in zip(rows,cards):
        assert row['id']==card['id']
        row['expected']={'capacity_ml':card['ml'],'pack_count':card['pack'],'color':card['color']}
        for key in ['whole','assisted']:
            score=row[key]
            score['match']=score['facts']==row['expected']
            score['exact']=score['ready'] and score['match']
            score['false_ready']=score['ready'] and not score['match']
    stats={}
    for k in ['whole','assisted']:
        stats[k]={key:sum(x[k][key] for x in rows) for key in ['exact','match','ready','false_ready']}
    stats['fallback']=[r['id'] for r in rows if r.get('area')]
    stats['lost']=[r['id'] for r in rows if r['whole']['exact'] and not r['assisted']['exact']]
    stats['new_errors']=[r['id'] for r in rows if r['assisted']['false_ready'] and not r['whole']['false_ready']]
    stats['gained']=[r['id'] for r in rows if r['assisted']['exact'] and not r['whole']['exact']]
    stats['passed']=bool(stats['gained']) and not (stats['lost'] or stats['new_errors'])
    return {'summary':stats,'rows':rows}


if __name__=='__main__':
    a=argparse.ArgumentParser()
    a.add_argument('--text',type=Path,default=HERE/'model-runs.jsonl')
    a.add_argument('--images',type=Path,default=HERE/'image-runs.json')
    a.add_argument('--write',action='store_true')
    options=a.parse_args()
    text=evaluate_text(options.text)
    print(json.dumps({k:v for k,v in text.items() if k!='rows'},ensure_ascii=False))
    if options.images.exists():
        images=evaluate_images(options.images)
        print(json.dumps(images['summary']))
        if options.write:
            data={'text':text,'images':images,'prompts':read('prompts.json')}
            site=ROOT/'docs/labelproof/results.js'
            site.write_text('window.LP_RESULTS='+json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')+';\n',encoding='utf8',newline='\n')
    elif options.write:
        raise FileNotFoundError(options.images)
