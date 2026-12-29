"""Measure the image pipeline locally. The browser receives generated pixels, never gold labels."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,argparse,base64
HERE=Path(__file__).resolve().parent
APP=HERE.parents[2]/'docs/labelproof'


def test(channel,out,pictures):
    tasks=json.loads((HERE/'labels.json').read_bytes())
    rows=[]
    with sync_playwright() as p:
        with p.chromium.launch(channel=channel) as b:
            page=b.new_page(offline=True)
            page.goto((APP/'ocr'/'test.html').as_uri())
            page.add_script_tag(path=HERE/'render.js')
            print(b.version)
            for task in tasks:
                answer=page.evaluate('task=>LabelScan.measure(drawTestCard(task))',task)
                del answer['lines']
                rows.append(dict(id=task['id'],**answer))
            if pictures:
                examples={}
                for name in ['orange','blue']:
                    uri='data:image/png;base64,'+base64.b64encode((APP/'media'/(name+'.png')).read_bytes()).decode('ascii')
                    answer=page.evaluate("""async src=>{
                    const img=new Image();img.src=src;await img.decode();return await LabelScan.measure(img);
                    }""",uri)
                    examples[name]=answer
                    print('Development sample',name,answer['whole'],answer['assisted'])
                with pictures.open('x',encoding='utf8',newline='\n') as f:
                    json.dump(examples,f,ensure_ascii=False,indent=2)
                    f.write('\n')
    with out.open('x',encoding='utf8',newline='\n') as f:
        json.dump(rows,f,ensure_ascii=False,indent=2)
        f.write('\n')


if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--channel')
    ap.add_argument('--out',type=Path,required=True)
    ap.add_argument('--pictures',type=Path)
    args=ap.parse_args()
    test(args.channel,args.out,args.pictures)
