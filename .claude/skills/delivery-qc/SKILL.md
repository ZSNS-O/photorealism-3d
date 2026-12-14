---
name: delivery-qc
description: "Independently verify final video, captions, sound, technical integrity and release evidence."
---
# delivery-qc
Run from the target repository root. Read AGENTS.md; resolve kit paths relative to its root. Load only relevant task context.

## Procedure
Probe and fully decode the actual master and delivery; verify duration, resolution, cadence, expected streams, sync, color tags, frame completeness, clipping and caption accuracy. Watch actual playback including cuts and high-motion frames. Use matched compression metrics only when appropriate. Check rights, hashes, reviewer and blockers. Reject unresolved critical defects; route corrections to owning skill. No publishing without authorization.

## On-demand references
- `standards/modules/production-workflow.md`
- `standards/modules/open-video-tools.md`
- `standards/modules/verification.md`

## Output
Actual artifacts, commands, observed evidence, limitations, reviewer status and compact handoff; do not fabricate results.
