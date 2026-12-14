---
name: context-management
description: "Create a compact context packet, resume a task, manage token budget or hand off between agents."
---
# context-management
Run from the target repository root. Read `AGENTS.md`; load only the relevant standards and evidence for this task. If this kit is outside the target repo, resolve these paths relative to its root.

## Procedure
Read `context/CONTEXT.md`. Use `scripts/context_pack.py` with task ID, skill, budget and selected approved lessons. Load root instructions, relevant module excerpts or modules, and minimal task record. Explicitly report omitted modules and retrieve only needed sections. Keep images as evidence pointers, not repeated base64. At checkpoints write `templates/handoff.json` fields to a run-scoped file; compact logs, preserve exact commands/results and unresolved blockers. Never delete critical constraints, provenance or failures to save tokens.

## On-demand references
- See context guide referenced above.

## Output
Return actual artifacts or precise blockers, commands and results, evidence paths, remaining uncertainties, and a compact handoff. Do not claim unexecuted tests or uninspected visual evidence.

## Implementation recipe
```sh
python scripts/context_pack.py --skill lighting-atmosphere --task-id LIGHT-01 --budget 6000 --require-tokenizer --query lighting --output context-packet.md
```
Install requirements-dev.txt and cache tiktoken o200k_base first. Counted tokens are not exact provider-specific counts; use runtime usage for cost. Without tokenizer the default mode explicitly reports heuristic fallback; --require-tokenizer fails instead. Use 2–3k tokens for small tasks, 6k for core work as starting points. Preserve mandatory brief/handoff, retrieve omitted standards on demand. Do not attach full handbook or all skill mirrors. If a budget cannot fit required context, increase explicitly or split work, never truncate silently.
