"""Generate portable native skill copies; do not silently delete existing files."""
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]

def sync():
    for src in sorted((ROOT/'.agents/skills').glob('*/SKILL.md')):
        for runtime in ('.claude','.gemini'):
            dst = ROOT/runtime/'skills'/src.parent.name/'SKILL.md'
            dst.parent.mkdir(parents=True,exist_ok=True)
            dst.write_bytes(src.read_bytes())
if __name__ == '__main__':
    sync()
