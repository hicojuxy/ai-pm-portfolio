"""A real stdio client handshake and round-trip tests using the official MCP SDK."""
from pathlib import Path
import asyncio,sys,json,os,subprocess,csv
from mcp import ClientSession,StdioServerParameters
from mcp.client.stdio import stdio_client

HERE=Path(__file__).resolve().parent
APP=HERE.parents[2]/'docs/labelproof'
SKILL=HERE.parent/'skills/labelproof-review/scripts'


async def test():
    assert (SKILL/'rules.cjs').read_bytes()==(APP/'core.js').read_bytes()
    with (APP/'example.csv').open(encoding='utf-8-sig',newline='') as f:
        rows=list(csv.DictReader(f))
    reference=subprocess.run(['node',str(SKILL/'review.cjs')],input=json.dumps(rows,ensure_ascii=False),
                         encoding='utf8',capture_output=True,check=True)
    expected=json.loads(reference.stdout)
    config=StdioServerParameters(command=sys.executable,args=[str(HERE/'server.py')],env={
       'PATH':os.environ.get('PATH',''),'PYTHONUTF8':'1','PYTHONIOENCODING':'utf-8'})
    async with stdio_client(config) as (reader,writer):
        async with ClientSession(reader,writer) as client:
            info=await client.initialize()
            available=await client.list_tools()
            print('Protocol',info.protocolVersion,'server',info.serverInfo.name)
            assert {r.name for r in available.tools}=={'review_bottle_listing','review_bottle_batch'}
            assert all(r.annotations.readOnlyHint for r in available.tools)
            single=await client.call_tool('review_bottle_listing',rows[0])
            assert not single.isError and single.structuredContent==expected['results'][0]
            assert single.structuredContent['status']=='conflict'
            assert single.structuredContent['fields'][0]['package_value']==500
            batch=await client.call_tool('review_bottle_batch',{'rows':rows})
            assert not batch.isError and batch.structuredContent==expected
            print('Batch',batch.structuredContent['totals'])
            for bad in [[],[rows[0],rows[0]],[rows[1]]*101,[dict(rows[0],title='')]]:
                outcome=await client.call_tool('review_bottle_batch',{'rows':bad})
                assert outcome.isError
            print('Single, batch and four rejection cases OK')


if __name__=='__main__':asyncio.run(test())
