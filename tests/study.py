"""Exercise both layouts, paired answers, opt-out and response boundaries offline."""
import argparse
import json
from pathlib import Path
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright

DOCS = Path(__file__).resolve().parents[1] / 'docs'


def check(browser, url, width, screens=None):
    page = browser.new_page(viewport={'width':width,'height':870},locale='zh-CN',
                            has_touch=width<600,reduced_motion='reduce',accept_downloads=True)
    page.set_default_timeout(7000)
    errors=[]
    page.on('pageerror',lambda err:errors.append(str(err)))
    page.on('request',lambda req: errors.append(req.url) if req.resource_type in ['fetch','xhr','ping'] else None)
    loc, click, text = page.locator, page.click, page.inner_text

    def fit(name):
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,name)
        assert not errors,errors
        if screens:
            page.screenshot(path=Path(screens)/f'study-{name}-{width}.png',full_page=width<600)

    def answer(decision, basis, score=4):
        loc('#answers label').nth(decision).click()
        loc('#citations label').nth(basis).click()
        if score:
            loc('#confidence label').nth(score-1).click()
        click('#confirm')

    def save():
        with page.expect_download() as output:
            click('#save')
        return json.loads(output.value.path().read_text(encoding='utf8'))

    page.goto(urljoin(url,'study.html'),wait_until='load',timeout=36000)
    assert '4 个任务' in text('#begin')
    fit('begin')
    click('#begin')
    assert loc('#evidence .part').count()==0 and 'v1.1.9' in text('#evidence')
    click('#confirm')
    assert '选择判断' in text('#warning')
    loc('#answers label').first.click()
    click('#confirm')
    assert '选择一项依据' in text('#warning')
    click('#quit')
    assert loc('#welcome').is_visible() and loc('input:checked').count()==0
    click('#moderator summary')
    page.select_option('#layout','B')
    click('#begin')
    assert loc('#evidence .part').count()==2
    assert '14 个版本，最新为 v1.1.9' in text('#evidence')
    fit('trial')
    for i,(decision,basis) in enumerate([(0,0),(1,1),(2,0),(2,3)]):
        assert loc('input:checked').count()==0
        if i==3:
            click('#context summary')
            page.wait_for_function("document.getElementById('context').open")
        answer(decision,basis)
    assert '4 / 4' in text('#result')
    fit('finish')
    data=save()
    assert data['view']=='B' and len(data['rows'])==4
    assert all(r['success'] for r in data['rows'])
    assert data['rows'][3]['range_opened'] and data['rows'][3]['source']=='index'
    assert data['rows'][0]['source']==data['rows'][1]['source']
    assert data['rows'][0]['excerpt']!=data['rows'][1]['excerpt']
    click('#again')
    assert not loc('#outcomes').inner_text() and not loc('#summary').inner_text()
    click('#begin')
    answer(0,1,5)
    answer(0,0,None)
    click('#skip')
    answer(2,3,2)
    assert '1 / 4' in text('#result') and '依据有误' in text('#outcomes')
    assert '跳过 1 题' in text('#summary') and '把握较高却答错 1 题' in text('#summary')
    rows=save()['rows']
    assert rows[1]['confidence'] is None
    assert rows[2]['skipped'] and not rows[2]['correct'] and rows[2]['decision'] is None
    assert rows[0]['decision_correct'] and not rows[0]['basis_correct']
    page.goto(urljoin(url,'study.html?view=A&task=culture'))
    assert '单题' in text('#begin')
    click('#begin')
    assert '开局文化' in text('#prompt')
    page.evaluate("() => { const fixed=performance.now()+301000; performance.now=()=>fixed }")
    answer(1,1)
    row=save()['rows'][0]
    assert row['correct'] and not row['within_window'] and not row['success']
    assert '正确但超过时限' in text('#outcomes')
    page.goto(urljoin(url,'study.html?view=unknown&task=unavailable'))
    assert loc('#layout').input_value()=='A' and loc('#single').input_value()=='all'
    assert not errors,errors
    print('Study checks passed',width)
    page.close()


if __name__ == '__main__':
    arg=argparse.ArgumentParser()
    arg.add_argument('--url',default=DOCS.as_uri()+'/')
    arg.add_argument('--channel')
    arg.add_argument('--screens')
    arg.add_argument('--widths',type=int,nargs='+',default=[1280,390,320])
    args=arg.parse_args()
    with sync_playwright() as p:
        with p.chromium.launch(channel=args.channel) as browser:
            for w in args.widths:
                check(browser,args.url,w,args.screens)
