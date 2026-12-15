---
name: photorealistic-studio
description: "Plan or orchestrate an end-to-end reference-driven Three.js/WebGL2 cinematic production."
---
# photorealistic-studio
Run from the target repository root. Read `AGENTS.md`; load only the relevant standards and evidence for this task. If this kit is outside the target repo, resolve these paths relative to its root.

## Production gates
Follow `production/gates.md` and use `scripts/production_gate.py`. Initialize the production record and apply the routed skills before construction. Gate the actual render command on the independent preview review and gate delivery on the independent QC review. Record concrete shot observations and return major defects for repair. Solo self-review remains pending. Starter commands below are calibration or diagnostics only.

## Procedure
Audit the target repository and GPU/runtime capabilities; preserve baseline frames. Resolve roles and budgets, build a dependency DAG, assign task contracts, and dispatch only required workers. Require source/license, asset, world, motion, lookdev, render and release gates. Use raster baseline; path tracing only after per-feature compatibility pilot. Review independently; stop on budget or missing evidence; deliver actual MP4 and evidence. Use `orchestration/task-template.json`.

For full video production activate `production-workflow` and use `production/workflow.json`; select editorial, audio, enhancement and delivery QC skills as needed. Preserve original frames and verify final edited playback independently.

## On-demand references
- `standards/modules/constitution.md`
- `standards/modules/orchestration.md`
- `standards/modules/implementation.md`
- `standards/modules/production-workflow.md`

## Output
Return actual artifacts or precise blockers, commands and results, evidence paths, remaining uncertainties, and a compact handoff. Do not claim unexecuted tests or uninspected visual evidence.

## Implementation recipe
Select team or explicit solo mode (`production/solo-mode.md`); keep evidence and rights gates. Start by running:
```sh
python scripts/validate.py
npm run check
python scripts/render_starter.py --seconds 0.041667 --out runs/baseline
python scripts/image_qc.py runs/baseline --out runs/baseline-qc.json
```
Install prerequisites per starter README first. Don't start expensive shots until actual one-frame smoke passes. Use reference-first construction, then 2–5 second motion pilot, then final 10-second benchmark. Record render manifest and QC; verify independent visual acceptance. Use `production/renderer-policy.md`: WebGL2 remains required, WebGPU is proposed only. Never confuse synthetic light-stage success with actual photorealistic environment.
