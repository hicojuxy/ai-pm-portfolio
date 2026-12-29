"""Read-only MCP tool surface used by the local operator and the integration tests."""
from pathlib import Path
from typing import Any,Literal
from mcp.server.fastmcp import FastMCP
from mcp.types import ToolAnnotations
import json,subprocess

HERE=Path(__file__).resolve().parent
app=FastMCP('PriceDesk',instructions='Read one supplied snapshot. No live shops, no write tools.')
SAFE=ToolAnnotations(readOnlyHint=True,destructiveHint=False,idempotentHint=True,openWorldHint=False)


def local(**request):
    p=subprocess.run(['node',str(HERE/'runner.cjs')],cwd=HERE,input=json.dumps(request,ensure_ascii=False),
                         capture_output=True,timeout=12,encoding='utf8',
                         creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
    if p.returncode:raise ValueError(p.stderr.strip()[:120])
    return json.loads(p.stdout)


@app.tool(annotations=SAFE,structured_output=True)
def lowest(snapshot:dict[str,Any]|None=None)->dict[str,Any]:
    """Rank all comparable offers by total per bottle. Omit snapshot for the synthetic dataset."""
    return local(choice='lowest',snapshot=snapshot)


@app.tool(annotations=SAFE,structured_output=True)
def drop(snapshot:dict[str,Any]|None=None,metric:Literal['amount','percent']|None=None)->dict[str,Any]:
    """Rank price cuts by amount or percentage. Defaults to the snapshot choice, then amount."""
    return local(choice='drop',snapshot=snapshot,metric=metric)


@app.tool(annotations=SAFE,structured_output=True)
def audit(snapshot:dict[str,Any]|None=None)->dict[str,Any]:
    """Explain why an offer is ineligible. No browsing or modification."""
    return local(choice='audit',snapshot=snapshot)


if __name__=='__main__':app.run(transport='stdio')
