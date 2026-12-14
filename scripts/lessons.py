"""Local, review-gated lesson registry; evidence content requires actual human/agent review."""
import argparse, json, re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
ID=re.compile(r'[a-z0-9][a-z0-9-]{0,79}\Z')

def load_candidate(id, root=ROOT):
    if not ID.fullmatch(id): raise ValueError('invalid lesson ID')
    p=root/'memory/candidates'/f'{id}.json'
    d=json.loads(p.read_text(encoding='utf-8'))
    if d.get('id')!=id: raise ValueError('ID mismatch')
    for k in ('title','scope','author','symptom','cause','correction','regression_check'):
        if not isinstance(d.get(k),str) or not d[k].strip(): raise ValueError(f'missing {k}')
    if d.get('cause_confidence')!='verified' or d.get('regression_result')!='pass': raise ValueError('requires verified cause and passing regression')
    for k in ('before_evidence','after_evidence'):
        if not isinstance(d.get(k),list) or not d[k]: raise ValueError(f'missing {k}')
        for item in d[k]:
            if not isinstance(item,str) or not item.strip(): raise ValueError(f'invalid {k}')
            ep=(root/item).resolve()
            if not ep.is_relative_to(root.resolve()) or not ep.is_file(): raise ValueError(f'evidence file missing or outside repo: {item}')
    return d

def approve(id, reviewer, root=ROOT):
    d=load_candidate(id,root)
    if not reviewer.strip() or reviewer.strip().casefold()==d['author'].strip().casefold(): raise ValueError('independent reviewer required')
    dest=root/'memory/approved'/f'{id}.json'
    d.update(status='approved',reviewer=reviewer)
    # Exclusive creation; approved lessons are not silently rewritten.
    with dest.open('x',encoding='utf-8') as f: json.dump(d,f,indent=2); f.write('\n')
    return dest

def search(query, root=ROOT):
    terms=re.findall(r'\w+',query.casefold())
    if not terms: return []
    out=[]
    for p in sorted((root/'memory/approved').glob('*.json')):
        d=json.loads(p.read_text(encoding='utf-8'))
        if d.get('status')!='approved' or not d.get('reviewer') or d.get('author')==d.get('reviewer'): continue
        hay=' '.join(str(d.get(k,'')) for k in ('id','title','scope','symptom','cause','correction')).casefold()
        score=sum(t in hay for t in terms)
        if score: out.append((score,d))
    return [d for _,d in sorted(out,key=lambda item:(-item[0],item[1]['id']))]

def main():
    p=argparse.ArgumentParser(description=__doc__); sub=p.add_subparsers(dest='cmd',required=True)
    for name in ('validate','approve'):
        s=sub.add_parser(name); s.add_argument('id')
        if name=='approve': s.add_argument('--reviewer',required=True)
    s=sub.add_parser('search'); s.add_argument('query')
    a=p.parse_args()
    try:
        if a.cmd=='validate': load_candidate(a.id); print('Metadata and evidence paths valid; actual review still required.')
        elif a.cmd=='approve': print(approve(a.id,a.reviewer))
        else: print(json.dumps(search(a.query),indent=2))
    except (ValueError,OSError) as exc: p.exit(1,f'error: {exc}\n')
if __name__=='__main__': main()
