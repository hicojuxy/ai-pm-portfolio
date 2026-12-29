"""End-to-end test of the static portfolio, locally or on GitHub Pages."""
from pathlib import Path
from urllib.parse import urljoin
import argparse
import json

from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parents[1]
DOCS = HERE/'docs'


def check(browser, root, width, live=False):
    page = browser.new_page(viewport={'width':width,'height':880}, has_touch=width<600,
                            reduced_motion='reduce',locale='zh-CN',accept_downloads=True)
    page.set_default_timeout(13000)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    loc=page.locator
    text=page.inner_text
    click=page.click

    def visit(path):
        url=urljoin(root,path)
        response=page.goto(url,wait_until='load',timeout=55000)
        if response:
            assert response.ok,(path,response.status)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),path
        assert not errors,errors

    def save(button):
        with page.expect_download() as info:
            click(button)
        return info.value.path().read_text(encoding='utf-8-sig')

    visit('index.html')
    assert loc('h1').inner_text()=='AI 产品经理作品集'
    assert loc('.intro').inner_text().strip() == 'AI 产品经理作品集'
    assert loc('.entry').count()==5 and loc('.entry details[open]').count()==0
    assert loc('nav a.pdf').is_visible()
    assert loc('#labelproof .destinations a').first.is_visible()
    assert loc('#labelproof .destinations a').last.get_attribute('href')=='labelproof/demo.mp4'
    for project in ['labelproof','compare','patchlens','atuan','punpun']:
        click(f'#{project} summary')
        assert loc(f'#{project} .demo').is_visible()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    click('#atuan summary')
    assert loc('#atuan .demo').is_hidden()
    click('#atuan summary')
    for key,phrase,tone in [('pack_count','1 件','冲突'),('capacity_ml','500 mL','冲突'),('color','橙色','相符')]:
        click('#specMode [data-value='+key+']')
        assert phrase in text('#specCompare') and text('#specResult')==tone
        assert loc('#locator').get_attribute('data-key')==key
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert loc('#labelproof a[href="labelproof/index.html#i21"]').count()==1
    assert '73.44' in text('#costFigure') and '澄河' in text('#costWinner')
    click('#costMode [data-value=drop]')
    assert '14.40' in text('#costFigure') and '海岬' in text('#costWinner')
    assert loc('#costRows>div').count()==3
    assert loc('#patchlens a[href="study.html"]').count()==1
    if root.startswith('file:'):
        assert loc('nav a.pdf').evaluate('e=>e.href')==urljoin(root,'portfolio.pdf')
        assert not loc('nav a.pdf').evaluate("e=>e.hasAttribute('download')")
    else:
        with page.expect_download() as pdf:
            click('nav a.pdf')
        assert pdf.value.suggested_filename=='hicojuxy-AI产品经理作品集.pdf'
        assert pdf.value.path().read_bytes()==(DOCS/'portfolio.pdf').read_bytes()
        if width >= 900:
            with page.expect_download(timeout=65000) as offline:
                click('a[href="offline.zip"]')
            assert offline.value.path().read_bytes()==(DOCS/'offline.zip').read_bytes()
    assert '误返回' in text('#verdict')
    click('#answerMode [data-value=A]')
    assert '正确拒答' in text('#verdict')
    click('#nextQ')
    assert '漏答' in text('#verdict')
    click('#answerMode [data-value=B]')
    assert '命中' in text('#verdict')
    for _ in range(4):
        click('#nextQ')
    assert text('#qNumber')=='N01'
    for strategy,n in [('A',5),('C',9),('B',11)]:
        click('#measureMode [data-value='+strategy+']')
        assert loc('#badGrid .filled').count()==n
    options=loc('#taskOptions input')
    options.nth(1).uncheck()
    click('#approve')
    assert '新增 1 条' in text('#taskStatus') and '说明' not in text('#taskStatus')
    assert loc('#approve').is_disabled()
    click('#resetTask')
    options.nth(0).uncheck()
    options.nth(1).uncheck()
    assert loc('#approve').is_disabled()
    click('#cancel')
    assert '已取消' in text('#taskStatus')
    click('#taskMode [data-value=stale]')
    click('#approve')
    assert '已拦下' in text('#taskStatus')
    for tag in ('cuda','cpu','studio','ollama','vulkan'):
        page.select_option('#runPlatform',tag)
        assert loc('#runLog').get_attribute('href').endswith('/'+tag+'.json')
    assert '5.79' in text('#coldNum') and '0.25' in text('#hotNum')
    click('#timeMode [data-value=first_ms]')
    assert '4627.9' in text('#coldNum') and '19.8' in text('#hotNum')
    click('#jumpRow')
    assert loc('#record-N01').evaluate('n=>n.open')
    visit('review.html')
    assert loc('#rows details').count()==8
    assert '暂缓试用' in text('#decision')
    click('#filters [data-filter=risk]')
    assert loc('#rows details').count()==6
    click('#compareSwitch [data-mode=C]')
    assert loc('#rows details').count()==5
    click('#filters [data-filter=gain]')
    assert loc('#rows details').count()==2
    click('#filters [data-filter=all]')
    assert loc('#rows details').count()==32
    page.fill('#search','音乐')
    assert loc('#rows details').count()==1
    page.fill('#search','Z999')
    assert loc('.empty').count()==1
    click('.empty button')
    assert loc('#rows details').count()==32
    click('#sim summary')
    page.fill('#share','0')
    assert '少损失' in text('#lossText')
    page.fill('#share','100')
    assert '多损失' in text('#lossText')
    click('#resetWeights')
    report=save('#export')
    assert '候选' in report and 'P12' in report and 'N12' in report and 'C08' in report
    assert '新增 5' in report and '32 题' in report
    click('#openImport')
    sample=json.loads((DOCS/'sample.json').read_bytes())
    def upload(payload):
        page.set_input_files('#upload',{'name':'trial.json','mimeType':'application/json','buffer':json.dumps(payload).encode()})
        page.wait_for_function("()=>!document.getElementById('upload').value")
    requests=[]
    page.on('request',lambda req:requests.append(req.url))
    upload(sample+[sample[0]])
    assert '重复' in text('#uploadStatus') and '32 道自建题' in text('#sourceName')
    compact=[sample[7],sample[8],sample[12],sample[-1]]
    compact[2]['candidate']=None
    compact[0]['question']='示例 <i>标题</i>'
    upload(compact)
    assert '已载入 4 题' in text('#uploadStatus') and loc('#rows i').count()==0
    assert '可进入人工复核' in text('#decision')
    assert '本地导入' in save('#export')
    assert not requests,requests
    upload(sample)
    assert '已载入 32 题' in text('#uploadStatus') and '暂缓试用' in text('#decision')
    click('#restore')
    assert '14 / 15'==text('#covCount')
    if live:
        click('#recheck')
        page.wait_for_function("()=>!document.getElementById('recheck').disabled",timeout=22000)
        assert '刚刚' in text('#covState'),text('#covMessage')
        print('live source check',text('#covCount'),text('#covPublished'))
    page.route('https://api.github.com/**',lambda r:r.abort())
    click('#recheck')
    page.wait_for_function("()=>!document.getElementById('recheck').disabled",timeout=22000)
    assert '已恢复' in text('#covMessage')
    click('#oldCoverage')
    assert '已恢复' not in text('#covMessage')
    visit('pilot.html')
    assert '180.00' in text('#net') and '1,471' in text('#minimum')
    click('[data-case=busy]')
    assert '−¥270.00' in text('#net')
    click('[data-case=error]')
    assert '−¥300.00' in text('#net')
    page.fill('#p-use','0')
    assert '无法保本' in text('#minimum')
    page.fill('#p-use','101')
    assert loc('#problem').is_visible() and loc('#values').is_hidden()
    click('#defaults')
    page.fill('#p-minutes','-1')
    assert '−¥1,000.00' in text('#gross')
    visit('examples/retrieval.html')
    assert '54' in text('#count')
    click('#swap')
    page.select_option('#set','check')
    assert '20' in text('#count')
    click('#reset')
    visit('examples/registration.html')
    assert text('#total')=='6'
    loc('#choices input').first.check()
    assert text('#total')=='6'
    click('#all')
    assert text('#total')=='9'
    click('#audit')
    assert loc('#table tbody tr').count()==16
    click('#reset')
    assert text('#total')=='6'
    visit('examples/handover.html')
    assert '15:00' in text('#dt')
    loc('#pick').check()
    assert 'W102' in save('#export')
    click('#story')
    assert '16:00' in text('#dt') and loc('#pick').count()==0
    click('#story')
    assert '1 项' in text('#dt')
    click('#clear')
    assert loc('#export').is_disabled()
    assert not errors,errors
    print(width,'passed')
    page.close()


def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--url',default=DOCS.as_uri()+'/')
    ap.add_argument('--channel',default=None)
    ap.add_argument('--live',action='store_true')
    ap.add_argument('--widths',type=int,nargs='+',default=[1280,390])
    args=ap.parse_args()
    with sync_playwright() as p:
        with p.chromium.launch(channel=args.channel) as browser:
            for idx,w in enumerate(args.widths):
                check(browser,args.url,w,args.live and idx==0)


if __name__=='__main__':
    main()
