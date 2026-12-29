"""Exercise the real UI from localhost, the public Pages URL or an extracted offline folder."""
import argparse,csv,io,json,threading
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright,expect

ROOT=Path(__file__).resolve().parents[1]
APP=ROOT/'docs/labelproof'


class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
    def handle(self,*args):
        try:super().handle(*args)
        except (ConnectionError,BrokenPipeError):pass


def check(browser,url,w,offline=False,thumb=None):
    ctx=browser.new_context(viewport=dict(width=w,height=930),locale='zh-CN',
          reduced_motion='reduce',accept_downloads=True,offline=offline)
    p=ctx.new_page()
    p.set_default_timeout(25000)
    p.set_default_navigation_timeout(65000)
    errs=[]; requests=[]
    p.on('pageerror',lambda err:errs.append(str(err)))
    p.on('request',lambda req:requests.append((req.method,req.url)))
    p.on('response',lambda res:errs.append(res.url+str(res.status)) if res.status>=400 else None)
    p.goto(url)
    loc=p.locator
    p.locator('#photo').evaluate('(img)=>img.decode()')
    def fit():
        width=p.evaluate('document.documentElement.scrollWidth')
        assert width<=w,(w,width,p.url)
    def click(selector):
        loc(selector).first.click()
    def tick():
        loc('#attest').check()
        expect(loc('#make')).to_be_enabled()
        click('#make')
        expect(loc('#drafts')).to_be_visible()
    def download(sel):
        with p.expect_download(timeout=55000) as d:click(sel)
        return d.value.path().read_bytes()
    def csv_file(s):
        loc('#batchFile').set_input_files(dict(name='check.csv',mimeType='text/csv',buffer=s.encode()))
    def scan(action,mode='本机识别'):
        action()
        p.wait_for_function("()=>!document.querySelector('#run').disabled",timeout=65000)
        assert not loc('#error').is_visible(),loc('#error').inner_text()
        expect(loc('#origin')).to_contain_text(mode)
    def read_case():
        return [c.inner_text() for c in loc('#rows .pill').all()]
    assert read_case()==['有冲突','有冲突','相符']
    expect(loc('#make')).to_be_disabled()
    assert not any('engine.js' in path for verb,path in requests)
    fit()
    if w>=1200 and thumb:
        loc('.editor').screenshot(path=thumb)
    if w in (1366,390):
        scan(lambda:click('#run'))
        assert read_case()==['有冲突','有冲突','相符']
    click('#rows [data-key="pack_count"]')
    expect(loc('#cite')).to_contain_text('1 PACK')
    assert loc('#focus').is_visible()
    tick()
    assert '500 mL, 1 Pack' in p.inner_text('#draftEn')
    assert '1 件装' in p.inner_text('#draftZh')
    fit()
    if w>=1200:
        report=json.loads(download('#export'))
        assert report['checked'] and report['rows'][1]['state']=='conflict'
        assert len(report['original_ocr'])>2 and report['proposed_copy']['en']==p.inner_text('#draftEn')
    click('#apply')
    expect(loc('#verdict')).to_have_text('三项文字相符')
    expect(loc('#drafts')).to_be_hidden()
    expect(loc('#attest')).not_to_be_checked()
    if w>=1200:
        report=json.loads(download('#export'))
        assert report['applied'] and report['first_title']!=report['current_title']
    click('[data-id="blue"]')
    if w>=1200:scan(lambda:click('#run'))
    expect(loc('#verdict')).to_have_text('三项文字相符')
    expect(loc('#reason')).to_contain_text('换算')
    expect(loc('#origin')).to_contain_text('重试')
    tick()
    loc('#title').fill('0.75 L or 1 L, pack of 2, Blue')
    expect(loc('#attest')).not_to_be_checked()
    expect(loc('#drafts')).to_be_hidden()
    expect(loc('#caution')).to_be_visible()
    expect(loc('#verdict')).to_contain_text('待核对')
    click('[data-id="i21"]')
    expect(loc('#verdict')).to_have_text('样例已知误读')
    expect(loc('#attest')).to_be_disabled()
    expect(loc('#snippet')).to_be_visible()
    expect(loc('#cite')).to_contain_text('0.896')
    fit()
    click('#raw summary')
    loc('#label').fill('MORI 500 mL 1 PACK YELLOW')
    expect(loc('#verdict')).to_have_text('1 项冲突')
    expect(loc('#focus')).to_be_hidden()
    tick()
    click('#revert')
    expect(loc('#attest')).to_be_disabled()
    expect(loc('#drafts')).to_be_hidden()
    if w>=1200:
        click('[data-id="orange"]')
        loc('#photo').evaluate('img=>img.decode()')
        click('#crop')
        box=loc('#board').bounding_box()
        def region():
            p.mouse.move(box['x']+.48*box['width'],box['y']+.15*box['height'])
            p.mouse.down()
            p.mouse.move(box['x']+.9*box['width'],box['y']+.74*box['height'],steps=5)
            p.mouse.up()
        scan(region,'已识别选区')
        assert '500' in loc('#label').input_value()
        scan(lambda:loc('#file').set_input_files(APP/'media/orange.png'))
        assert loc('#title').input_value()=='' and '500' in loc('#label').input_value()
        expect(loc('#sku')).to_have_text('本地图片')
        tick()
        assert 'FJORA' not in loc('#draftEn').inner_text()
        loc('#file').set_input_files(dict(name='bad.png',mimeType='image/png',buffer=b'not a real image'))
        expect(loc('#error')).to_be_visible()
        expect(loc('#sku')).to_have_text('本地图片')
        click('#restore')
        expect(loc('#verdict')).to_have_text('2 项冲突')

    click('nav a[href="#batch"]')
    expect(loc('#batch')).to_be_visible()
    assert loc('#batchRows summary').count()==12
    assert loc('#chips strong').all_text_contents()==['12','3','4','5']
    fit()
    click('[data-filter="conflict"]')
    assert loc('#batchRows summary').count()==3
    click('#batchRows summary')
    expect(loc('.more').first).to_contain_text('750')
    fit()
    if w>=1200:
        exported=download('#batchSave').decode('utf-8-sig')
        table=list(csv.reader(io.StringIO(exported)))
        assert len(table)==4 and all(x[3]=='有冲突' for x in table[1:])
        csv_file('sku,label,title\nx,a,b\nx,c,d')
        expect(loc('#batchAlert')).to_contain_text('重复')
        assert loc('#batchRows summary').count()==3
        csv_file('sku,label,title\n'+'\n'.join(f'{i},a,b' for i in range(501)))
        expect(loc('#batchAlert')).to_contain_text('500')
        csv_file('\ufeffsku,label,title\r\n=0,"500 ML,\nORANGE, 1 PACK","750 mL, 1 Pack, Orange"\r\n')
        expect(loc('#batchName')).to_have_text('本地导入　·　1 条')
        result=list(csv.reader(io.StringIO(download('#batchSave').decode('utf-8-sig'))))
        assert result[1][0]=="'=0" and '\n' in result[1][1]
        loc('#batchFile').set_input_files(APP/'example.csv')
        expect(loc('#batchName')).to_have_text('本地导入　·　12 条')
        assert loc('#chips strong').all_text_contents()==['12','3','4','5']
    click('nav a[href="#lab"]')
    expect(loc('#lab')).to_be_visible()
    assert loc('#imageScore b').all_text_contents()==['13','17']
    assert loc('#modelScore b').all_text_contents()==['0','16']
    click('[data-mode="unwrapped"]')
    assert loc('#modelScore b').all_text_contents()==['17','19']
    assert loc('#pickCase option').count()==36
    assert '125' in loc('#modelResults pre').last.inner_text()
    loc('#pickCase').select_option('T09')
    expect(loc('#modelResults pre').last).to_contain_text('500000')
    click('#lab details:last-child summary')
    fit()
    click('#badPhoto')
    expect(loc('#verdict')).to_have_text('样例已知误读')
    if w>=1200:
        p.set_default_timeout(60000)
        video=p.evaluate("""async()=>new Promise((resolve,reject)=>{
          const v=document.createElement('video'); v.preload='metadata';v.muted=true;
          v.onloadedmetadata=()=>resolve([v.duration,v.videoWidth,v.videoHeight]);
          v.onerror=()=>reject(new Error('Unable to load demo'));
          v.src=document.querySelector('.watch').href;setTimeout(()=>reject(new Error('video timeout')),48000);
        })""")
        print('Video',video,flush=True)
        assert 55<video[0]<60 and video[1:]==[1360,1000]
    assert all(method=='GET' and (urlsplit(path).scheme in ('blob','data','file') or (
        not offline and urlsplit(path).netloc==urlsplit(url).netloc)) for method,path in requests)
    assert not errs,errs
    print(w,'px passed, requests',len(requests),'no external service or post',flush=True)
    ctx.close()


def run(args,url):
    with sync_playwright() as s:
        with s.chromium.launch(channel=args.channel) as browser:
            for width in args.widths:
                check(browser,url,width,offline=bool(args.offline),thumb=args.thumb)


if __name__=='__main__':
    opt=argparse.ArgumentParser()
    group=opt.add_mutually_exclusive_group()
    group.add_argument('--url',help='Public site root, ending with a slash')
    group.add_argument('--offline',type=Path,help='Extracted site folder')
    opt.add_argument('--channel')
    opt.add_argument('--thumb',type=Path)
    opt.add_argument('--widths',type=int,nargs='+',default=[1366,390,320])
    args=opt.parse_args()
    if args.offline:
        run(args,(args.offline/'labelproof/index.html').resolve().as_uri())
    elif args.url:
        run(args,args.url.rstrip('/')+'/labelproof/')
    else:
        with ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(APP))) as server:
            threading.Thread(target=server.serve_forever,daemon=True).start()
            try:run(args,f'http://127.0.0.1:{server.server_port}/')
            finally:server.shutdown()
