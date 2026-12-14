---
name: visual-verification
description: "Independently compare actual rendered frames and motion against real references and release gates."
---
# visual-verification
Run from the target repository root. Read `AGENTS.md`; load only the relevant standards and evidence for this task. If this kit is outside the target repo, resolve these paths relative to its root.

## Procedure
Use matched camera/lighting/time A/B, six representative frames, close-ups and playback. Identify defect, frame/time, observed evidence, suspected cause, severity, owner and test. Independent reviewer must differ from author. Missing evidence is not evaluated. Correct 1–2 biggest defects per round, max three by default; re-render and regress. No major defect may be waived by a score.

## On-demand references
- `standards/modules/verification.md`
- `standards/modules/benchmarks.md`

## Output
Return actual artifacts or precise blockers, commands and results, evidence paths, remaining uncertainties, and a compact handoff. Do not claim unexecuted tests or uninspected visual evidence.
