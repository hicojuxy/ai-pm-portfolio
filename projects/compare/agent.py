"""Manual, local model + MCP assistant. A plan alone can never call a tool."""
from pathlib import Path
import argparse,asyncio,json,os,sys
from mcp import ClientSession,StdioServerParameters
from mcp.client.stdio import stdio_client
from eval.run_local import predictor
from tool_server import local

HERE=Path(__file__).resolve().parent
ALLOWED={'lowest','drop','audit'}


async def execute(tool,snapshot=None):
    if tool not in ALLOWED:raise ValueError('Unsupported tool')
    config=StdioServerParameters(command=sys.executable,args=[str(HERE/'tool_server.py')],
        env={'PATH':os.environ.get('PATH',''),'PYTHONUTF8':'1','PYTHONIOENCODING':'utf-8'})
    async with stdio_client(config) as (reader,writer):
        async with ClientSession(reader,writer) as rpc:
            info=await rpc.initialize()
            available=(await rpc.list_tools()).tools
            if {t.name for t in available}!=ALLOWED or not all(t.annotations.readOnlyHint for t in available):
                raise ValueError('Unexpected tool list')
            response=await rpc.call_tool(tool,{'snapshot':snapshot} if snapshot is not None else {})
    if response.isError:raise ValueError('Invalid snapshot or tool call. Review fields and limits.')
    return {'protocol':info.protocolVersion,'server':info.serverInfo.name,'tools':sorted(ALLOWED),
            'called':tool,'response':response.structuredContent}


def decide(q,predict=None,confirm=None,snapshot=None):
    hints=local(choice='plan',q=q)
    trace={'q':q,'hint':hints,'prediction':None,'execution':None,'confirmed':confirm}
    if hints['blocked']:
        trace['state']='blocked'
        return trace
    prediction=predict(q) if predict else None
    trace['prediction']=prediction
    proposed=prediction['raw'].strip() if prediction else hints['choice']
    if proposed not in ALLOWED:proposed='hold'
    trace['suggested']=proposed
    if not confirm:
        trace['state']='clarify' if proposed=='hold' or proposed!=hints['choice'] else 'confirm'
        return trace
    if confirm not in ALLOWED:raise ValueError('Unknown choice')
    trace['manual_override']=confirm!=proposed
    trace['execution']=asyncio.run(execute(confirm,snapshot))
    trace['state']='read'
    return trace


def main():
    p=argparse.ArgumentParser()
    p.add_argument('--ask',required=True)
    p.add_argument('--confirm',choices=sorted(ALLOWED))
    p.add_argument('--snapshot',type=Path)
    p.add_argument('--server',type=Path)
    p.add_argument('--model',type=Path)
    args=p.parse_args()
    snapshot=None
    if args.snapshot:
        if args.snapshot.stat().st_size>500000:raise ValueError('Snapshot too large')
        snapshot=json.loads(args.snapshot.read_text(encoding='utf-8-sig'))
        if not isinstance(snapshot,dict) or not snapshot:raise ValueError('Invalid snapshot')
    if bool(args.server)!=bool(args.model):p.error('Provide --server and --model together')
    if args.server:
        with predictor(args.server,args.model) as predict:
            result=decide(args.ask,predict,args.confirm,snapshot)
    else:
        result=decide(args.ask,None,args.confirm,snapshot)
    print(json.dumps(result,ensure_ascii=False,indent=2))


if __name__=='__main__':main()
