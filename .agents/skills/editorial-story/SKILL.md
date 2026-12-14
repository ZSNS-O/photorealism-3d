---
name: editorial-story
description: "Create a documentary shot plan, timed animatic and locked edit."
---
# editorial-story
Run from the target repository root. Read AGENTS.md; resolve kit paths relative to its root. Load only relevant task context.

## Procedure
Create claim/source and shot ledgers, time narration, choose camera and sound cues. Build proxies and validate continuity, pacing, screen direction and cuts. Use JSON or OTIO and Kdenlive if installed. Lock duration/FPS/aspect; approve edit before expensive render. Reconcile changes to audio and captions.

## On-demand references
- `standards/modules/production-workflow.md`
- `standards/modules/cinematography.md`

## Output
Actual artifacts, commands, observed evidence, limitations, reviewer status and compact handoff; do not fabricate results.

## Implementation recipe
Create a frame-accurate shot ledger; example at 24 fps:
```json
{"fps":24,"shots":[{"id":"S01","start":0,"end_exclusive":96,"beat":"establish location"},{"id":"S02","start":96,"end_exclusive":240,"beat":"reveal subject"}]}
```
No overlaps or gaps; total duration is 240/24=10 seconds. Use a proxy cut to test narration timing and visual hierarchy. Begin with 3–6 second establishing shots only when story supports it; vary pacing with meaning. Do not cut while motion continuity matters without intentional match. Compare timed animatic at actual speed, then lock camera and shot IDs. Use Kdenlive or JSON timeline; preserve audio handles. Long render before editorial lock is a process failure.
