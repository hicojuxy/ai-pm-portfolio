"""Run the frozen prompt comparison against a temporary, loopback-only llama.cpp instance."""
from pathlib import Path
from urllib.request import Request,build_opener,ProxyHandler
import argparse,hashlib,json,subprocess,time,socket

HERE=Path(__file__).resolve().parent
FILE='Qwen3-0.6B-Q8_0.gguf'
DIGEST='9465e63a22add5354d9bb4b99e90117043c7124007664907259bd16d043bb031'


def prompt(instruction, label):
    return ('<|im_start|>system\n'+instruction+'<|im_end|>\n'
            '<|im_start|>user\nLabel: '+label+'\n/no_think<|im_end|>\n'
            '<|im_start|>assistant\n<think>\n\n</think>\n\n')


def run(server,model,out):
    if not server.is_file() or not model.is_file():
        raise FileNotFoundError('Both llama-server and GGUF weights are required')
    with model.open('rb') as stream:
        if hashlib.file_digest(stream,'sha256').hexdigest()!=DIGEST:
            raise ValueError('Use the exact published weights or start a new evaluation')
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',0))
        port=sock.getsockname()[1]
    argv=[str(server.resolve()),'-m',str(model.resolve()),'--host','127.0.0.1','--port',str(port),
          '-c','2048','-np','1','-ngl','0','-t','4','-tb','4']
    url='http://127.0.0.1:'+str(port)
    client=build_opener(ProxyHandler({}))
    def ask(text):
        config={'prompt':text,'n_predict':96,'temperature':0.0,'seed':42,
                'stop':['<|im_end|>'],'cache_prompt':False,'stream':False}
        req=Request(url+'/completion',data=json.dumps(config,ensure_ascii=False).encode('utf8'),
                    headers={'Content-Type':'application/json'})
        before=time.monotonic()
        with client.open(req,timeout=120) as data:
            item=json.load(data)
        return dict(raw=item['content'],tokens=item['tokens_predicted'],prompt_tokens=item['tokens_evaluated'],
                    elapsed_ms=round(1000*(time.monotonic()-before)),stop=item.get('stop_type',''))
    cases=json.loads((HERE/'text-set.json').read_bytes())
    prompts=json.loads((HERE/'prompts.json').read_bytes())
    flags=getattr(subprocess,'CREATE_NO_WINDOW',0)
    with out.open('x',encoding='utf8',newline='\n') as output:
        service=subprocess.Popen(argv,stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,
                                 creationflags=flags,cwd=out.resolve().parent)
        try:
            for _ in range(900):
                if service.poll() is not None:
                    raise RuntimeError('llama-server exited before becoming ready')
                try:
                    with client.open(url+'/health',timeout=1) as response:
                        if response.status==200:break
                except OSError:
                    time.sleep(.1)
            else:raise RuntimeError('llama-server took over 90 s to load')
            for ix,case in enumerate(cases):
                record={'id':case['id']}
                # Alternate order so one prompt does not always go first.
                for key in (('A','B') if ix%2==0 else ('B','A')):
                    record[key]=ask(prompt(prompts[key],case['text']))
                output.write(json.dumps(record,ensure_ascii=False)+'\n')
                output.flush()
                print(ix+1,'/',len(cases),flush=True)
        finally:
            if service.poll() is None:
                service.terminate()
                try:service.wait(timeout=9)
                except subprocess.TimeoutExpired:
                    service.kill();service.wait()


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--server',type=Path,required=True)
    parser.add_argument('--model',type=Path,required=True)
    parser.add_argument('--out',type=Path,required=True)
    opts=parser.parse_args()
    run(opts.server,opts.model,opts.out)
