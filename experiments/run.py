"""Replay the published PatchLens UI; never send a query to an LLM service."""
import argparse
import csv
import json
import re
from collections import Counter
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent
URL = 'https://hicojuxy.github.io/patchlens/'
REV = 'aab5ff9ac18923e859988f3aba584db55411ebe5'
CORPUS = f'https://raw.githubusercontent.com/hicojuxy/patchlens/{REV}/data/releases.json'
TAIL = re.compile(r'[，,](?:是|在)?(?:哪一?个?版(?:本)?|哪个补丁)(?:修好|修正|解决|修复)[的了]?[?？]?$')


def terms(text):
    text = text.replace('卡死', '卡住').replace('死机', '卡住')
    return {text[i:i+2] for i in range(len(text)-1)}


def rewrite(q):
    return TAIL.sub('', q).strip() or q


def guard(question, first, docs):
    """No reference label or case identifier is used in the decision."""
    prefix = rewrite(question)
    if prefix == question or first is None:
        return first
    matches = [s for s in re.findall(r'[^。！？]+[。！？]?', docs[first['record']]['text'])
               if '修复' in s or '修正' in s]
    candidates = [(len(terms(prefix) & terms(s)), s) for s in matches]
    if not candidates:
        return None
    score, best = max(candidates, key=lambda pair: pair[0])
    return dict(record=first['record'], quote=best) if score >= 2 else None


def grade(case, hit):
    if not case['expected']:
        return 'unsupported' if hit else 'abstained'
    if not hit:
        return 'miss'
    if hit['record'] != case['expected']:
        return 'wrong_record'
    return 'hit' if case['contains'] in hit['quote'] else 'missing_phrase'


def source_cases(records):
    with (ROOT/'cases.csv').open(encoding='utf-8-sig', newline='') as inp:
        cases = list(csv.DictReader(inp))
    assert len({c['id'] for c in cases}) == len({c['question'] for c in cases}) == len(cases) == 32
    assert Counter(c['group'] for c in cases) == dict(fix=12, absent=12, control=8)
    for c in cases:
        assert (c['group'] == 'control') == (rewrite(c['question']) == c['question'])
        if c['expected']:
            assert c['contains'] and c['contains'] in records[c['expected']]['text']
        else:
            assert not c['contains']
    return cases


def read_first(page, q, records):
    page.locator('#question').fill(q)
    page.locator('#submit').click()
    page.wait_for_function("""q=>document.querySelector('.answer h3')?.textContent === q
        && document.querySelector('#content').getAttribute('aria-busy')==='false'""", arg=q)
    assert 'BGE + BM25' in page.locator('#content .section-title').first.inner_text()
    hit = page.locator('#source-0')
    if not hit.count():
        assert '没有找到足够的依据' in page.locator('.answer .quote').first.text_content()
        return None
    quote = page.locator('.answer .quote').first.text_content()
    text = hit.locator('p').first.text_content()
    link = hit.locator('a').first.get_attribute('href')
    matches = [d for d in records.values() if d['text']==text and d['url']==link]
    assert len(matches) == 1 and quote in text, (q, text, link)
    return dict(record=matches[0]['id'], quote=quote)


def collect(records, cases, channel):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        browser = p.chromium.launch(channel=channel)
        try:
            page = browser.new_page(viewport={'width':1240,'height':860})
            response = page.goto(URL, wait_until='domcontentloaded', timeout=90000)
            assert response.ok
            page.wait_for_function("""()=>document.querySelector('#status span')?.textContent
                .includes('离线推理') && !document.querySelector('#submit').disabled""", timeout=150000)
            assert '34 段原文' in page.locator('#stats').text_content(), 'Corpus changed'
            rows = []
            for c in cases:
                q = c['question']
                prefix = rewrite(q)
                a = read_first(page, q, records)
                b = read_first(page, prefix, records) if prefix != q else a
                rows.append(dict(id=c['id'], original=a, short=b))
            return dict(patchlens=REV, browser=browser.version, engine='BGE + BM25', results=rows)
        finally:
            browser.close()


def score(records, cases, log):
    assert log['patchlens']==REV and log['engine']=='BGE + BM25'
    decisions = []
    for c, raw in zip(cases, log['results'], strict=True):
        assert raw['id']==c['id']
        a, b = raw['original'], raw['short']
        predictions = dict(A=a, B=b, C=guard(c['question'], b, records))
        for result in predictions.values():
            if result:
                assert result['quote'] and result['quote'] in records[result['record']]['text']
        decisions.append(dict(**c, query=rewrite(c['question']), predictions=predictions,
                              grades={k:grade(c,v) for k,v in predictions.items()}))
    return decisions


def summary(rows):
    by_group = {g:[r for r in rows if r['group']==g] for g in ('fix','absent','control')}
    def hits(k):
        return {r['id'] for r in by_group['fix'] if r['grades'][k]=='hit'}
    def bad(k):
        return {r['id'] for r in by_group['absent'] if r['grades'][k]=='unsupported'}
    out = {}
    for k in 'ABC':
        changed = [r['id'] for r in by_group['control'] if r['predictions'][k]!=r['predictions']['A']]
        lost = sorted(hits('A')-hits(k))
        new_bad = sorted(bad(k)-bad('A'))
        out[k] = dict(hits=len(hits(k)), unsupported=len(bad(k)), changed=changed, lost=lost,
                      new_bad=new_bad, gained=sorted(hits(k)-hits('A')), prevented=sorted(bad('A')-bad(k)),
                      eligible=bool(len(hits(k))-len(hits('A'))>=2 and not (lost or new_bad or changed)))
    return out


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--record', type=Path, help='Write a new browser snapshot, refuses to overwrite.')
    parser.add_argument('--channel', help='Optional installed browser, e.g. chrome, msedge.')
    parser.add_argument('--snapshot', type=Path, default=ROOT/'snapshot.json')
    parser.add_argument('--corpus', type=Path, default=ROOT/'corpus.json')
    opts = parser.parse_args()
    original = opts.corpus.read_bytes() if opts.corpus.exists() else urlopen(CORPUS,timeout=45).read()
    records = {d['id']:d for d in json.loads(original)}
    assert len(records)==34
    cases = source_cases(records)
    if opts.record:
        if opts.record.exists():
            raise FileExistsError(opts.record)
        log = collect(records, cases, opts.channel)
        with opts.record.open('x',encoding='utf-8',newline='\n') as f:
            json.dump(log, f, ensure_ascii=False, indent=2)
            f.write('\n')
    else:
        log = json.loads(opts.snapshot.read_bytes())
    rows = score(records,cases,log)
    print(json.dumps(summary(rows),ensure_ascii=False,indent=2))
    for row in rows:
        print(row['id'], row['question'], *row['grades'].values())


if __name__ == '__main__':
    main()
