"""Check price calculations and the actual LabelProof-to-PriceDesk transfer in Chromium."""
import argparse,threading,json
from functools import partial
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright,expect

ROOT=Path(__file__).resolve().parents[1]


class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
    def handle(self,*a):
        try:super().handle(*a)
        except (ConnectionError,BrokenPipeError):pass


def check(browser,site,w,offline=False,screenshot=None):
    ctx=browser.new_context(viewport={'width':w,'height':1000},locale='zh-CN',accept_downloads=True,
                            offline=offline,reduced_motion='reduce')
    p=ctx.new_page()
    p.set_default_timeout(16000)
    p.set_default_navigation_timeout(65000)
    err=[]
    p.on('pageerror',lambda e:err.append(str(e)))
    p.on('request',lambda r:err.append(r.url[:150]) if r.method!='GET' else None)
    p.on('response',lambda r:err.append((r.status,r.url[:150])) if r.status>=400 else None)
    loc=p.locator
    def fit():
        actual=p.evaluate('document.documentElement.scrollWidth')
        assert actual<=w,(w,actual)
    def click(s):loc(s).first.click()
    def save(s):
        with p.expect_download() as down:click(s)
        return down.value.path().read_bytes()
    def feed(s,body):loc(s).set_input_files(dict(name='input.json',mimeType='application/json',buffer=body))
    def see(s,txt):expect(loc(s)).to_contain_text(txt)
    def price(value):see('#price',value)
    def issue(q):
        loc('#ask').fill(q);click('#askForm button')
    p.goto(site+'compare/index.html')
    price('73.44')
    see('#winner','澄河')
    click('.record summary')
    see('[data-id=A02] .calc','10.20')
    fit()
    if screenshot and w>=1200:p.screenshot(path=screenshot)
    loc('#member').check();price('70.20')
    loc('#allowPacks').check();price('64.80');see('#insight','129.60')
    loc('#hours').select_option('48');price('63.00')
    click('#reset');price('73.44')
    issue('谁的降幅最大？')
    see('#planHead','降价记录')
    price('73.44')
    click('#confirm')
    price('14.39%')
    click('[data-metric="amount"]')
    price('14.40');see('#winner','海岬')
    assert loc('#records details').count()==3
    fit()
    issue('请把最低价电邮给小李')
    expect(loc('#confirm')).to_be_hidden();see('#planBody','外发')
    price('14.40')
    click('[data-choice=audit]')
    see('#winner','未纳入')
    assert loc('#records details').count()==8
    click('[data-id=A06] summary')
    see('[data-id=A06] .calc','运费空白');fit()
    click('[data-id=A06] .calc button')
    loc('#field-freight').fill('0')
    click('#commit')
    expect(loc('#editor')).not_to_be_visible()
    click('[data-choice=lowest]');price('59.76')
    click('#editRates');loc('#field-usd').fill('9.8');click('#commit');price('76.44')
    click('#editTarget');loc('#field-color').fill('紫色');click('#commit')
    price('暂无可比报价')
    p.once('dialog',lambda q:q.accept())
    click('#reset');price('73.44')
    click('nav a[href="#review"]')
    expect(loc('#review')).to_be_visible()
    assert loc('#pick option').count()==32
    see('#question','降幅')
    assert loc('#scores strong').all_text_contents()==['12 / 32','17 / 32','31 / 32']
    click('[data-set=next]')
    assert loc('#pick option').count()==24
    assert loc('#scores strong').all_text_contents()==['11 / 24','12 / 24','19 / 24']
    see('#question','电邮')
    fit()
    click('#again')
    expect(loc('#desk')).to_be_visible();see('#planHead','未执行')
    if w in [1366,390]:
        receipt=json.loads(save('#save'))
        assert receipt['report']['items'][0]['unit']=='¥73.44'
        click('#manage')
        snapshot=save('#snapshot')
        assert json.loads(snapshot)==receipt['snapshot']
        feed('#load',b'{"offers":[]}')
        see('#importStatus','未改变')
        assert loc('#listing>div').count()==12
        tmp=json.loads(snapshot);tmp['settings']['member']=True
        p.once('dialog',lambda q:q.accept())
        feed('#load',json.dumps(tmp).encode());see('#importStatus','已导入')
        click('#manager .close');price('70.20')
        p.goto(site+'labelproof/index.html')
        expect(loc('#export')).to_be_enabled()
        without=save('#export')
        loc('#attest').check()
        verified=save('#export')
        assert json.loads(verified)['checked']
        p.goto(site+'compare/index.html')
        click('#manage')
        feed('#evidence',without)
        see('#importStatus','逐项确认')
        expect(loc('#editor')).not_to_be_visible()
        feed('#evidence',verified)
        expect(loc('#editor')).to_be_visible()
        for field,value in [('model',''),('ml','500'),('color','橙色'),('pack','1'),('verified','false')]:
            assert loc('#field-'+field).input_value()==value
        fit()
        for field,value in [('model','FJORA M1'),('seller','<em>复核样本</em>'),('price','67.8'),('freight','1.2')]:
            loc('#field-'+field).fill(value)
        loc('#field-verified').select_option('true')
        click('#commit')
        assert loc('#listing>div').count()==13
        assert not loc('#listing em').count()
        click('#manager .close')
        price('69.00');see('#winner','<em>复核样本</em>')
        assert not loc('#records em').count()
        fit()
    assert not err,err
    print(w,'px passed',flush=True)
    ctx.close()


def run(args,url):
    with sync_playwright() as p:
        with p.chromium.launch(channel=args.channel) as browser:
            for w in args.widths:check(browser,url,w,bool(args.offline),args.screenshot)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    opts=p.add_mutually_exclusive_group()
    opts.add_argument('--url')
    opts.add_argument('--offline',type=Path)
    p.add_argument('--widths',type=int,nargs='+',default=[1366,390,320])
    p.add_argument('--channel')
    p.add_argument('--screenshot',type=Path)
    args=p.parse_args()
    if args.url:run(args,args.url.rstrip('/')+'/')
    elif args.offline:run(args,args.offline.resolve().as_uri()+'/')
    else:
        with ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(ROOT/'docs'))) as srv:
            threading.Thread(target=srv.serve_forever,daemon=True).start()
            try:run(args,'http://127.0.0.1:'+str(srv.server_port)+'/')
            finally:srv.shutdown()
