"""Create the six-page portfolio and a two-page e-commerce selection."""
from pathlib import Path
import argparse
import qrcode
from playwright.sync_api import sync_playwright

HERE=Path(__file__).resolve().parent
URL="https://hicojuxy.github.io/ai-pm-portfolio/"


def qr_svg(url,name):
    qr=qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M,border=4)
    qr.add_data(url)
    qr.make(fit=True)
    cells=qr.get_matrix()
    n=len(cells)
    path=''.join(f'M{x} {y}h1v1h-1z' for y,row in enumerate(cells) for x,hit in enumerate(row) if hit)
    svg=(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n} {n}" shape-rendering="crispEdges">'
         f'<rect width="{n}" height="{n}" fill="#fff"/><path fill="#103d35" d="{path}"/></svg>\n')
    (HERE/name).write_text(svg,encoding='utf-8',newline='\n')


def build(channel):
    qr_svg(URL,'qr.svg')
    qr_svg(URL+'labelproof/','qr-labelproof.svg')
    qr_svg(URL+'compare/','qr-compare.svg')
    with sync_playwright() as p:
        with p.chromium.launch(channel=channel) as browser:
            page=browser.new_page()
            page.emulate_media(media='print')
            page.goto((HERE/'portfolio.html').as_uri())
            page.evaluate("document.fonts.ready")
            assert page.locator('#timings tr').count()==5
            assert page.locator('.page').count()==6
            assert page.evaluate('Array.from(document.images).every(i=>i.complete && i.naturalWidth>0)')
            gaps=page.evaluate("""Array.from(document.querySelectorAll('.page'), p=>{
              const rect=s=>p.querySelector(s).getBoundingClientRect();
              return Math.round(rect('footer').top-rect('.content').bottom)
            })""")
            print('Space above footers (CSS px)',gaps)
            page.pdf(path=HERE.parent/'docs'/'portfolio.pdf',print_background=True,display_header_footer=False,
                     prefer_css_page_size=True,tagged=True,outline=True)
            if min(gaps)<10:
                raise ValueError('Check typefaces and page breaks before publishing')
            page.evaluate("""()=>{
              document.title='hicojuxy · AI 产品经理 · 跨境电商作品选集';
              document.querySelectorAll('.page:not(.feature)').forEach(node=>node.remove());
              document.querySelectorAll('.page').forEach((pg,i)=>{
                pg.querySelector('header span').textContent='AI 产品经理　/　跨境电商作品选集　·　AI 辅助个人项目';
                pg.querySelector('footer b').textContent='0'+(i+1)+' / 02';
              });
            }""")
            assert page.locator('.page').count()==2
            assert page.evaluate("""Array.from(document.querySelectorAll('.page')).every(p=>
              p.querySelector('.content').getBoundingClientRect().bottom<
              p.querySelector('footer').getBoundingClientRect().top-10)""")
            page.pdf(path=HERE.parent/'docs'/'ecommerce.pdf',print_background=True,display_header_footer=False,
                     prefer_css_page_size=True,tagged=True,outline=True)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--channel')
    build(parser.parse_args().channel)
