"""Build bounded context with a real tokenizer when available, explicit fallback otherwise."""
import argparse
import json
import math
import re
from functools import lru_cache
from pathlib import Path

from lessons import search

ROOT = Path(__file__).resolve().parents[1]


@lru_cache(maxsize=1)
def tokenizer():
    try:
        import tiktoken
        return tiktoken.get_encoding("o200k_base")
    except (ImportError, OSError, ValueError):
        return None


def estimate(text):
    encoding = tokenizer()
    return len(encoding.encode_ordinary(text)) if encoding else math.ceil(len(text.encode("utf-8")) / 3)


def build(skill, task_id, budget, query="", root=ROOT, task_brief="", handoff=""):
    routes = json.loads((root / "context/routes.json").read_text(encoding="utf-8"))
    if skill not in routes:
        raise ValueError("unknown skill")
    if budget <= 0 or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_.-]{0,79}", task_id):
        raise ValueError("invalid budget or task ID")

    def read(rel):
        return (root / rel).read_text(encoding="utf-8")

    mode = "tiktoken o200k_base (not provider-specific)" if tokenizer() else "estimated UTF-8 bytes / 3; tokenizer unavailable"
    base = f"# Task context: {task_id}\nSkill: {skill}\nBudget: {budget} ({mode}).\n\n"
    base += read("AGENTS.md") + "\n" + read(f".agents/skills/{skill}/SKILL.md")
    if task_brief:
        base += "\n\n## Task brief (required input)\n" + task_brief
    if handoff:
        base += "\n\n## Prior handoff (required input)\n" + handoff
    mandatory = {"learn": "context/LEARNING.md", "context-management": "context/CONTEXT.md"}
    if skill in mandatory:
        base += "\n" + read(mandatory[skill])
    candidates = [(f"standards/modules/{m}.md", read(f"standards/modules/{m}.md")) for m in routes[skill]]
    for lesson in search(query, root)[:5] if query else []:
        fields = {k: lesson[k] for k in ("id","title","scope","symptom","correction","regression_check","reviewer")}
        candidates.append((f"approved lesson {lesson['id']}", json.dumps(fields, ensure_ascii=False)))
    omitted = []

    def footer(names):
        return "\n\n## Not loaded (retrieve if needed; do not skip required evidence)\n" + ("\n".join("- " + n for n in names) or "None") + "\n"

    if estimate(base + footer([n for n, _ in candidates])) > budget:
        raise ValueError("budget too small for mandatory instructions and omission report")
    for i, (name, body) in enumerate(candidates):
        chunk = f"\n\n## Source: {name}\n{body}"
        if estimate(base + chunk + footer(omitted + [n for n, _ in candidates[i+1:]])) <= budget:
            base += chunk
        else:
            omitted.append(name)
    result = base + footer(omitted)
    if estimate(result) > budget:
        raise ValueError("packet budget exceeded")
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--skill", required=True)
    parser.add_argument("--task-id", required=True)
    parser.add_argument("--budget", type=int, default=6000)
    parser.add_argument("--query", default="")
    parser.add_argument("--output", type=Path)
    parser.add_argument("--task-file", type=Path)
    parser.add_argument("--handoff", type=Path)
    parser.add_argument("--require-tokenizer", action="store_true")
    args = parser.parse_args()
    if args.require_tokenizer and not tokenizer():
        parser.error("tiktoken encoding unavailable; install dependencies and cache encoding")
    try:
        result = build(args.skill, args.task_id, args.budget, args.query,
            task_brief=args.task_file.read_text(encoding="utf-8") if args.task_file else "",
            handoff=args.handoff.read_text(encoding="utf-8") if args.handoff else "")
        if args.output:
            with args.output.open("x", encoding="utf-8") as stream:
                stream.write(result)
            print(f"{args.output}: {estimate(result)} counted/estimated tokens")
        else:
            print(result, end="")
    except (ValueError, OSError) as exc:
        parser.exit(1, f"error: {exc}\n")


if __name__ == "__main__":
    main()
