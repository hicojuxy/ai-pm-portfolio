"""Render the portfolio link preview and the original banner URL using the site's type."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import argparse,base64

def render(channel=None):
    assets=Path(__file__).resolve().parents[1]/'docs/assets'
    serif=base64.b64encode((assets/'folio-serif.woff2').read_bytes()).decode('ascii')
    with sync_playwright() as p:
        with p.chromium.launch(channel=channel) as browser:
            for path,h,ratio in [('share.png',630,1),('cover.png',294,2)]:
                page=browser.new_page(viewport={'width':1200,'height':h},device_scale_factor=ratio)
                page.set_content(f'''<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<style>
@font-face{{font-family:Folio;src:url(data:font/woff2;base64,{serif});font-weight:550}}
*{{box-sizing:border-box}}
body{{margin:0;color:#1d1c19;background:#faf9f5;padding:65px 78px;height:100vh;display:flex;flex-direction:column;justify-content:space-between;font:32px/1.4 Arial,"Microsoft YaHei",sans-serif}}
header{{font:bold 44px/1 Arial,sans-serif;letter-spacing:-.06em}}
h1{{font:550 101px/1.3 Folio,serif;letter-spacing:-.045em;margin:0}}
footer{{display:flex;align-items:center;justify-content:space-between;border-top:2px solid #cfcfc5;padding-top:33px;color:#484641}}
@media(max-height:360px){{body{{padding:42px 67px;display:grid;grid-template-columns:1.3fr .84fr;gap:5px 42px}}header{{font-size:32px;align-self:center}}h1{{font-size:65px}}footer{{grid-row:1/3;grid-column:2;align-self:center;font-size:24px;display:block;padding:14px 0 14px 40px;border:0;border-left:1px solid #c8c8bf;line-height:2.25}}footer span{{display:inline-block;margin-right:22px}}}}
</style>
<header>hicojuxy</header>
<h1>AI 产品经理作品集</h1>
<footer><span>对版 LabelProof</span><span>比到手</span><span>PatchLens</span><span>阿团 Atuan</span><span>胖胖 AI</span></footer>
</html>''')
                page.evaluate('document.fonts.ready')
                assert page.evaluate('document.documentElement.scrollHeight === innerHeight')
                page.screenshot(path=assets/path)
                page.close()

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--channel')
    render(parser.parse_args().channel)
