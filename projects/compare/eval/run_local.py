"""Choose read-only tools with a loopback Qwen model, independently of quote arithmetic."""
from contextlib import contextmanager
from urllib.request import Request,build_opener,ProxyHandler
from pathlib import Path
import argparse,hashlib,json,subprocess,time,socket

HERE=Path(__file__).resolve().parent
PLAN=json.loads((HERE/'plan.json').read_bytes())
CHECKSUM='9465e63a22add5354d9bb4b99e90117043c7124007664907259bd16d043bb031'


@contextmanager
def predictor(server,model):
    if not server.is_file() or not model.is_file():
        raise FileNotFoundError('Provide the server executable and model file')
    with model.open('rb') as f:
        if hashlib.file_digest(f,'sha256').hexdigest()!=CHECKSUM:
            raise ValueError('Unexpected GGUF file. See the pinned model details.')
    with socket.socket() as s:
        s.bind(('127.0.0.1',0));port=s.getsockname()[1]
    args=[str(server.resolve()),'-m',str(model.resolve()),'--host','127.0.0.1','--port',str(port),
        '-c','2048','-np','1','-ngl','0','-t','4','-tb','4']
    url='http://127.0.0.1:'+str(port)
    http=build_opener(ProxyHandler({}))
    def predict(q):
        if not q.strip() or len(q)>320:raise ValueError('Question must be 1–320 characters.')
        prompt=('<|im_start|>system\n'+PLAN['system']+'<|im_end|>\n<|im_start|>user\n'+q+
            '\n/no_think<|im_end|>\n<|im_start|>assistant\n<think>\n\n</think>\n\n')
        config={k:PLAN[k] for k in ('grammar','temperature','seed','n_predict')}
        config.update(prompt=prompt,cache_prompt=False,stream=False,stop=['<|im_end|>'])
        req=Request(url+'/completion',data=json.dumps(config,ensure_ascii=False).encode('utf8'),
                    headers={'Content-Type':'application/json'})
        before=time.perf_counter()
        with http.open(req,timeout=90) as r:raw=json.load(r)
        return dict(raw=raw['content'],elapsed_ms=round(1000*(time.perf_counter()-before)),
                    tokens=raw['tokens_predicted'],stop=raw.get('stop_type',''))
    proc=subprocess.Popen(args,stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,
                          creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
    try:
        for _ in range(600):
            if proc.poll() is not None:raise RuntimeError('Local model failed to start')
            try:
                with http.open(url+'/health',timeout=1) as r:
                    if r.status==200:break
            except OSError:time.sleep(.1)
        else:raise RuntimeError('Model not ready within 60 seconds')
        yield predict
    finally:
        if proc.poll() is None:
            proc.terminate()
            try:proc.wait(timeout=8)
            except subprocess.TimeoutExpired:
                proc.kill();proc.wait()


if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--model',type=Path,required=True)
    ap.add_argument('--server',type=Path,required=True)
    ap.add_argument('--out',type=Path,required=True)
    ap.add_argument('--followup',action='store_true')
    opt=ap.parse_args()
    queries=json.loads((HERE/('followup.json' if opt.followup else 'queries.json')).read_bytes())
    with predictor(opt.server,opt.model) as decide,opt.out.open('x',encoding='utf8',newline='\n') as output:
        for item in queries:
            row={'id':item['id'],**decide(item['q'])}
            output.write(json.dumps(row,ensure_ascii=False)+'\n')
            output.flush()
            print(row['id'],row['raw'],row['elapsed_ms'],flush=True)
