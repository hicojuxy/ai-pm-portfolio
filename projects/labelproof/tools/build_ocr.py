"""Bundle the upstream OCR engine and verified English data for offline use.
Run with python projects/labelproof/tools/build_ocr.py [--vendor /tmp/labelproof]
"""
from pathlib import Path
from urllib.request import urlopen
import argparse, tarfile, io, json, hashlib, base64, tempfile

ROOT = Path(__file__).resolve().parents[3]
HERE = ROOT/'docs'/'labelproof'/'ocr'
VER = '0.11.0'
LANG_HASH = '7d4322bd2a7749724879683fc3912cb542f19906c83bcc1a52132556427170b2'


def encode(data):
    return base64.b64encode(data).decode('ascii')


def download(url):
    with urlopen(url,timeout=55) as r:
        return r.read()


def compile_engine(vendor):
    tgz, data = vendor/'tesseract-wasm.tgz',vendor/'eng.traineddata'
    if not tgz.exists():
        meta = json.loads(download('https://registry.npmjs.org/tesseract-wasm/'+VER))
        raw = download(meta['dist']['tarball'])
        if 'sha512-'+encode(hashlib.sha512(raw).digest()) != meta['dist']['integrity']:
            raise RuntimeError('Unexpected registry content')
        tgz.write_bytes(raw)
    if not data.exists():
        data.write_bytes(download('https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/87416418657359cb625c412a48b6e1d6d41c29bd/eng.traineddata'))
    if hashlib.sha256(tgz.read_bytes()).hexdigest() != '0d1b399a55028330a3779c331725993ad727db219b9112a899e7bf215ca55014':
        raise RuntimeError('Review the pinned package before rebuilding')
    if hashlib.sha256(data.read_bytes()).hexdigest() != LANG_HASH:
        raise RuntimeError('Model changed, review before updating')
    with tarfile.open(fileobj=io.BytesIO(tgz.read_bytes()),mode='r:gz') as tf:
        def dist(path):
            return tf.extractfile('package/'+path).read()
        if json.loads(dist('package.json'))['version']!=VER:
            raise RuntimeError('Unexpected engine version')
        lib = dist('dist/lib.js').decode('utf8')
        # Classic workers also work when the extracted archive is opened via file://.
        # This build receives the WASM bytes explicitly and exports no ESM symbols.
        lib = lib.replace('new URL("tesseract-core.wasm",import.meta.url).href','"tesseract-core.wasm"')
        lib = lib.replace('import.meta.url','self.location.href')
        lib = lib.replace('export { OCRClient, createOCREngine, layoutFlags, supportsFastBuild };','')
        wasm = dist('dist/tesseract-core-fallback.wasm')
        license_text = dist('LICENSE.md').decode('utf8')
    HERE.mkdir(parents=True,exist_ok=True)
    (HERE/'BSD-2-Clause.txt').write_text(license_text.rstrip()+'\n',encoding='utf8',newline='\n')
    blob = {'code':lib,'wasm':encode(wasm),'model':encode(data.read_bytes())}
    result = '/* tesseract-wasm '+VER+' | See BSD-2-Clause.txt and ../licenses.txt */\nwindow.LABEL_OCR=' + json.dumps(blob,separators=(',',':'),ensure_ascii=True) + ';\n'
    (HERE/'engine.js').write_text(result,encoding='utf8',newline='\n')
    print(len(result),'characters')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--vendor',type=Path)
    args=p.parse_args()
    with tempfile.TemporaryDirectory() as tmp:
        compile_engine(args.vendor or Path(tmp))
