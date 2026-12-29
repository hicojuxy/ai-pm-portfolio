"""Build a manual, no-credentials Dify workflow from LabelProof's review logic."""
from pathlib import Path
import yaml

APP=Path(__file__).resolve().parents[3]/'docs/labelproof'
START,CHECK,IF,MAKE,DRAFT,HOLD=map(str,range(1798502400001,1798502400007))


def node(i,kind,title,x,y,**params):
    data=dict(type=kind,title=title,desc='',selected=False,**params)
    pos=dict(x=x,y=y)
    return dict(id=i,data=data,position=pos,positionAbsolute=pos,type='custom',width=244,
                height=172 if kind in ('if-else','start','end') else 82,selected=False,
                sourcePosition='right',targetPosition='left')


def variable(key,label,kind,limit,options=None):
    return dict(variable=key,label=label,type=kind,max_length=limit,required=True,options=options or [])


def code_args(text,inputs,outputs):
    return dict(code_language='javascript',code=text,
                variables=[dict(variable=k,value_selector=[n,k],value_type='string') for n,k in inputs],
                outputs={k:dict(type='string',children=None) for k in outputs})


def outputs(entries):
    return [dict(value_selector=[source,key],value_type='string',variable=key) for source,key in entries]


def graph():
    core=(APP/'core.js').read_text(encoding='utf8').split("if(typeof window")[0].strip()
    logic=core+r'''
function main({label,title,checked}) {
  const api=labelProofCore();
  const result=api.assess(label,title);
  const fields=result.rows.map(row=>row.name+' | '+row.message+' | 包装 '+row.package.evidence.map(x=>x.quote).join(' / ')+' | 标题 '+row.title.evidence.map(x=>x.quote).join(' / '));
  if(result.caution)fields.push('存在范围外表述，需人工检查。');
  const allow=result.source.ready && checked==='已逐项核实包装';
  if(!allow)fields.push('包装不完整、存在歧义或尚未人工确认，只返回核对结果。');
  return {status:result.status,report:fields.join('\n'),facts:JSON.stringify(result.source.facts),permit:allow?'yes':'no'};
}'''
    copy=r'''function main({facts}) {
  const {capacity_ml,pack_count,color}=JSON.parse(facts);
  const names={blue:'蓝色',orange:'橙色',white:'白色',black:'黑色',green:'绿色',red:'红色',yellow:'黄色',pink:'粉色'};
  if(!names[color]||!Number.isInteger(capacity_ml)||!Number.isInteger(pack_count)||capacity_ml<1||pack_count<1)throw Error('需要核实规格');
  return {draft_en:'Water Bottle, '+capacity_ml+' mL, '+pack_count+' Pack, '+color[0].toUpperCase()+color.slice(1),
          draft_zh:'水瓶，'+capacity_ml+' 毫升，'+pack_count+' 件装，'+names[color]};
}'''
    vars=[variable('label','包装文字（请先核对原图）','paragraph',1500),
          variable('title','待刊登标题','paragraph',350),
          variable('checked','人工确认状态','select',32,['尚未核实','已逐项核实包装'])]
    case=dict(id='true',case_id='true',logical_operator='and',conditions=[dict(
        id='c22bef5d-0282-4bc5-b130-26ff9ccbaa5a',varType='string',variable_selector=[CHECK,'permit'],
        comparison_operator='is',value='yes')])
    nodes=[
      node(START,'start','输入原文和标题',40,270,variables=vars),
      node(CHECK,'code','提取并比对三项规格',350,300,**code_args(logic,[(START,v['variable']) for v in vars],['status','report','facts','permit'])),
      node(IF,'if-else','依据充分且已确认？',670,270,cases=[case]),
      node(MAKE,'code','起草中英文标题',995,122,**code_args(copy,[(CHECK,'facts')],['draft_en','draft_zh'])),
      node(DRAFT,'end','输出核对单与草稿',1310,117,outputs=outputs([(CHECK,'status'),(CHECK,'report'),(MAKE,'draft_en'),(MAKE,'draft_zh')])),
      node(HOLD,'end','仅返回核对单',997,460,outputs=outputs([(CHECK,'status'),(CHECK,'report')]))]
    types={n['id']:n['data']['type'] for n in nodes}
    def edge(src,dest,handle='source'):
        return dict(id=f'{src}-{handle}-{dest}-target',source=src,target=dest,sourceHandle=handle,targetHandle='target',
            type='custom',zIndex=0,data=dict(sourceType=types[src],targetType=types[dest],isInIteration=False,isInLoop=False))
    edges=[edge(START,CHECK),edge(CHECK,IF),edge(IF,MAKE,'true'),edge(IF,HOLD,'false'),edge(MAKE,DRAFT)]
    return dict(nodes=nodes,edges=edges,viewport=dict(x=12,y=7,zoom=0.72))


def build():
    app=dict(name='对版 LabelProof · 商品标题核对',description='输入已识别的水瓶包装文字和待刊登标题，核对三项规格。人工确认且信息充分时，生成待复核的双语草稿。无店铺接口。',
             mode='workflow',icon='🏷️',icon_background='#FFEBD6',use_icon_as_answer_icon=False)
    features={k:{'enabled':False} for k in ['file_upload','retriever_resource','sensitive_word_avoidance','speech_to_text','text_to_speech','suggested_questions_after_answer']}
    features.update(opening_statement='',suggested_questions=[])
    return dict(app=app,dependencies=[],kind='app',version='0.3.1',
                workflow=dict(conversation_variables=[],environment_variables=[],features=features,graph=graph()))


class Dump(yaml.SafeDumper):
    def ignore_aliases(self,data):return True


def string(dumper,value):
    return dumper.represent_scalar('tag:yaml.org,2002:str',value,style='|' if '\n' in value else None)


if __name__=='__main__':
    Dump.add_representer(str,string)
    data=build()
    text=yaml.dump(data,allow_unicode=True,sort_keys=False,width=118,Dumper=Dump)
    assert yaml.safe_load(text)==data
    (APP/'workflow.yml').write_text(text,encoding='utf8',newline='\n')
