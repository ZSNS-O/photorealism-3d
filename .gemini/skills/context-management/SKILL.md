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
