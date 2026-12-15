---
name: production-workflow
description: "Orchestrate complete cinematic video production from brief to verified local delivery."
---
# production-workflow
Run from the target repository root. Read AGENTS.md; resolve kit paths relative to its root. Load only relevant task context.

## Production gates
Follow `production/gates.md` and use `scripts/production_gate.py`. Initialize the production record and apply the routed skills before construction. Gate the actual render command on the independent preview review and gate delivery on the independent QC review. Record concrete shot observations and return major defects for repair. Solo self-review remains pending. Starter commands below are calibration or diagnostics only.

## Procedure
Load the stage DAG, create a production record and assign only relevant specialists. Audit required binaries and licenses, set budget and immutable output root. Validate animatic before final render. Enforce independent gates, cache by inputs and invalidate downstream outputs after changes. On fail, repair upstream or explicitly block. Use learn at retrospective. Deliver verified local files, never publish without permission.

## On-demand references
- `standards/modules/production-workflow.md`
- `standards/modules/open-video-tools.md`
- `standards/modules/orchestration.md`

## Output
Actual artifacts, commands, observed evidence, limitations, reviewer status and compact handoff; do not fabricate results.

## Executable production pilot
Run the starter's complete sequence before scheduling a large production:
```sh
python scripts/render_starter.py --seconds 0.041667 --out runs/one
python scripts/render_starter.py --seconds 10 --fps 24 --motion --out runs/shot
python scripts/image_qc.py runs/shot --out runs/shot-qc.json
python scripts/encode_starter.py runs/shot output/starter.mp4
```
At 24 fps the ten-second shot must contain 240 frames. Validate one still and a short motion preview before final. This calibration pipeline does not implement full narrative/audio production. Record actual artifacts in templates/production.json, not just commands. In solo mode use production/solo-mode.md and one branch; independent status remains pending until human or distinct reviewer sees actual output. If frame capture fails, stop and fix dependencies rather than encode synthetic substitutes.
