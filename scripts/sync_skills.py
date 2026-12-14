"""Sync canonical skills. Preview by default for deletions; explicitly prune generated stale copies."""
import argparse
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def sync(prune=False, root=ROOT):
    source = root / ".agents/skills"
    names = {path.parent.name: path for path in source.glob("*/SKILL.md")}
    if not names:
        raise ValueError("canonical skill set empty; refusing to sync")
    stale = []
    for runtime in (".claude", ".gemini"):
        target = root / runtime / "skills"
        for name, src in sorted(names.items()):
            dst = target / name / "SKILL.md"
            dst.parent.mkdir(parents=True, exist_ok=True)
            dst.write_bytes(src.read_bytes())
        for path in target.glob("*/SKILL.md"):
            if path.parent.name in names:
                continue
            stale.append(path)
            if prune:
                # A nonempty custom directory is not automatically removed.
                if set(path.parent.iterdir()) != {path}:
                    raise ValueError(f"manual review required: {path.parent}")
                path.unlink()
                path.parent.rmdir()
    return stale


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--prune", action="store_true")
    args = parser.parse_args()
    for path in sync(args.prune):
        print(("Pruned: " if args.prune else "Stale (use --prune after review): ") + str(path))
