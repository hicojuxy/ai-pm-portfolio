"""Freeze the two development photo readings and the actual I21 error."""
import base64,json,argparse
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[3]
APP = ROOT/'docs/labelproof'
EVAL = ROOT/'projects/labelproof/evaluation'


def build(channel):
    docs=json.loads((EVAL/'samples.json').read_bytes())
    card=next(x for x in json.loads((EVAL/'labels.json').read_bytes()) if x['id']=='I21')
    case=next(x for x in json.loads((EVAL/'image-runs.json').read_bytes()) if x['id']=='I21')
    docs['i21']=dict(case,lines=case['first']+case['extra'])
    with sync_playwright() as p:
        with p.chromium.launch(channel=channel) as b:
            page=b.new_page(offline=True)
            page.goto((APP/'ocr/test.html').as_uri())
            page.add_script_tag(path=EVAL/'render.js')
            img=page.evaluate('c=>drawTestCard(c).toDataURL()',card)
            if page.evaluate('async c=>(await LabelScan.measure(drawTestCard(c))).assisted.facts',card)!=case['assisted']['facts']:
                raise RuntimeError('The current fonts no longer reproduce the original I21 error.')
            (APP/'media/i21.png').write_bytes(base64.b64decode(img.split(',')[1]))
    obj={name:{'lines':q['lines'],'area':q['area']} for name,q in docs.items()}
    (APP/'readings.js').write_text('window.LabelReadings='+json.dumps(obj,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf8',newline='\n')


if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--channel')
    build(ap.parse_args().channel)
