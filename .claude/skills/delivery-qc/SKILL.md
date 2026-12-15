---
name: delivery-qc
description: "Independently verify final video, captions, sound, technical integrity and release evidence."
---
# delivery-qc
Run from the target repository root. Read AGENTS.md; resolve kit paths relative to its root. Load only relevant task context.

## Production gates
Follow `production/gates.md` and use `scripts/production_gate.py`. Initialize the production record and apply the routed skills before construction. Gate the actual render command on the independent preview review and gate delivery on the independent QC review. Record concrete shot observations and return major defects for repair. Solo self-review remains pending. Starter commands below are calibration or diagnostics only.

## Procedure
Probe and fully decode the actual master and delivery; verify duration, resolution, cadence, expected streams, sync, color tags, frame completeness, clipping and caption accuracy. Watch actual playback including cuts and high-motion frames. Use matched compression metrics only when appropriate. Check rights, hashes, reviewer and blockers. Reject unresolved critical defects; route corrections to owning skill. No publishing without authorization.

## On-demand references
- `standards/modules/production-workflow.md`
- `standards/modules/open-video-tools.md`
- `standards/modules/verification.md`

## Output
Actual artifacts, commands, observed evidence, limitations, reviewer status and compact handoff; do not fabricate results.

## Implementation recipe
```sh
ffprobe -v error -count_frames -show_streams -show_format -of json output/starter.mp4
ffmpeg -v error -xerror -i output/starter.mp4 -f null -
python scripts/image_qc.py runs/shot --out runs/final-qc.json
```
240 decoded frames at 24 fps for a 10-second benchmark; reject mismatches. Compare expected width, height, cadence, color tags, duration and audio/caption streams to locked brief. Full decode must exit zero; do not equate that to visual acceptance. Use frame diagnostics, watch cuts and high-motion sections, inspect license manifest, then mark review state. No uploader or publication by default.
