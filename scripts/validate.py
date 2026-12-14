"""Static package checks; not CLI/model integration or rendering tests."""
import json,re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]

def validate():
    routes=json.loads((ROOT/'context/routes.json').read_text())
    canonical={p.parent.name:p for p in (ROOT/'.agents/skills').glob('*/SKILL.md')}
    assert set(routes)==set(canonical),'route/skill mismatch'
    for n,p in canonical.items():
        s=p.read_text(); assert s.startswith(f'---\nname: {n}\ndescription: "'),n
        for runtime in ('.claude','.gemini'):
            assert (ROOT/runtime/'skills'/n/'SKILL.md').read_bytes()==p.read_bytes(),f'{runtime}/{n} drift'
        for m in routes[n]: assert (ROOT/'standards/modules'/f'{m}.md').is_file(),m
    for runtime in ('.claude','.gemini'):
        assert {p.parent.name for p in (ROOT/runtime/'skills').glob('*/SKILL.md')}==set(canonical)
    handbook=(ROOT/'standards/handbook.md').read_text()
    ms=list(re.finditer(r'^## (\d+)\. ',handbook,re.M))
    sections={handbook[m.start():ms[i+1].start() if i+1<len(ms) else len(handbook)].strip() for i,m in enumerate(ms)}
    modules={p.read_text().strip() for p in (ROOT/'standards/modules').glob('*.md')}
    assert sections==modules,'module/handbook drift'
    for p in ROOT.rglob('*.json'): json.loads(p.read_text())
    print(f'PASS: {len(canonical)} skills, {len(modules)} standards, native copies and JSON structure')
if __name__=='__main__': validate()
