"""Construct an estimated-token-bounded context packet; never silently truncate mandatory inputs."""
import argparse,json,math,re
from pathlib import Path
from lessons import search
ROOT=Path(__file__).resolve().parents[1]

def estimate(s): return math.ceil(len(s.encode('utf-8'))/3)

def build(skill,task_id,budget,query='',root=ROOT,task_brief='',handoff=''):
    routes=json.loads((root/'context/routes.json').read_text(encoding='utf-8'))
    if skill not in routes: raise ValueError('unknown skill')
    if budget<=0 or not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_.-]{0,79}',task_id): raise ValueError('invalid budget or task ID')
    def read(rel): return (root/rel).read_text(encoding='utf-8')
    base=f'# Task context: {task_id}\nSkill: {skill}\nBudget: {budget} estimated tokens (UTF-8 bytes / 3; not actual provider token count).\n\n'+read('AGENTS.md')+'\n'+read(f'.agents/skills/{skill}/SKILL.md')
    if task_brief: base+='\n\n## Task brief (required input)\n'+task_brief
    if handoff: base+='\n\n## Prior handoff (required input)\n'+handoff
    mandatory={'learn':'context/LEARNING.md','context-management':'context/CONTEXT.md'}
    if skill in mandatory: base+='\n'+read(mandatory[skill])
    candidates=[(f'standards/modules/{m}.md',read(f'standards/modules/{m}.md')) for m in routes[skill]]
    for d in search(query,root)[:5] if query else []:
        fields={k:d[k] for k in ('id','title','scope','symptom','correction','regression_check','reviewer')}
        candidates.append((f'approved lesson {d["id"]}',json.dumps(fields,ensure_ascii=False)))
    omitted=[]
    def footer(names): return '\n\n## Not loaded (retrieve if needed; do not skip required evidence)\n'+('\n'.join('- '+n for n in names) or 'None')+'\n'
    if estimate(base+footer([n for n,_ in candidates]))>budget: raise ValueError('budget too small for mandatory instructions and omission report')
    for i,(name,body) in enumerate(candidates):
        chunk=f'\n\n## Source: {name}\n{body}'
        if estimate(base+chunk+footer(omitted+[n for n,_ in candidates[i+1:]]))<=budget: base+=chunk
        else: omitted.append(name)
    result=base+footer(omitted)
    if estimate(result)>budget: raise ValueError('packet budget exceeded')
    return result

def main():
    p=argparse.ArgumentParser(description=__doc__); p.add_argument('--skill',required=True); p.add_argument('--task-id',required=True); p.add_argument('--budget',type=int,default=6000); p.add_argument('--query',default=''); p.add_argument('--output',type=Path); p.add_argument('--task-file',type=Path); p.add_argument('--handoff',type=Path)
    a=p.parse_args()
    try: result=build(a.skill,a.task_id,a.budget,a.query,task_brief=a.task_file.read_text(encoding='utf-8') if a.task_file else '',handoff=a.handoff.read_text(encoding='utf-8') if a.handoff else '')
    except (ValueError,OSError) as exc: p.exit(1,f'error: {exc}\n')
    if a.output:
        with a.output.open('x',encoding='utf-8') as f: f.write(result)
        print(f'{a.output}: {estimate(result)} estimated tokens')
    else: print(result,end='')
if __name__=='__main__': main()
