"""Make a deterministic and self-contained archive of the text-based tools."""
from pathlib import Path
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED

HERE=Path(__file__).resolve().parents[1]
ROOT=HERE.parents[1]
APP=ROOT/'docs/labelproof'
FILES=['TOOLKIT.md','mcp/server.py','mcp/check.py','mcp/requirements.txt',
       'skills/labelproof-review/SKILL.md','skills/labelproof-review/agents/openai.yaml',
       'skills/labelproof-review/scripts/review.cjs','skills/labelproof-review/scripts/rules.cjs',
       'tools/smoke.cjs','tools/build_kit.py','tools/build_workflow.py','tools/check_workflow.py']


def build():
    mapping={}
    for file in [*(HERE/f for f in FILES),*(APP/f for f in ['core.js','example.csv','workflow.yml'])]:
        mapping[file.relative_to(ROOT).as_posix()]=file.read_bytes().replace(b'\r\n',b'\n')
    assert mapping['docs/labelproof/core.js']==mapping['projects/labelproof/skills/labelproof-review/scripts/rules.cjs']
    mapping['README.txt']=('对版 LabelProof\n\n'
       '操作步骤见 projects/labelproof/TOOLKIT.md\n'
       'Dify 导入文件在 docs/labelproof/workflow.yml，示例表为同目录 example.csv。\n'
       '在本目录用 Node.js 20+ 运行 node projects/labelproof/tools/smoke.cjs 即可查看一条核对结果。\n'
       '支持 Agent Skills 的客户端可单独加载 projects/labelproof/skills/labelproof-review 目录。\n'
       '工具包处理文字。图片识别见 https://hicojuxy.github.io/ai-pm-portfolio/labelproof/\n').encode('utf-8-sig')
    dest=APP/'kit.zip'
    with ZipFile(dest,'w') as out:
        for name,content in sorted(mapping.items()):
            info=ZipInfo(name,(2026,1,1,0,0,0))
            info.create_system=3
            info.external_attr=0o100644<<16
            out.writestr(info,content,compress_type=ZIP_DEFLATED,compresslevel=9)
    with ZipFile(dest) as archive:
        assert archive.testzip() is None
    print(len(mapping),'files,',dest.stat().st_size,'bytes')


if __name__=='__main__':build()
