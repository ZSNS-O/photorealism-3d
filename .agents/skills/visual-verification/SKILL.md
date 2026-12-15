---
name: visual-verification
description: "Independently compare actual rendered frames and motion against real references and release gates."
---
# visual-verification
Run from the target repository root. Read `AGENTS.md`; load only the relevant standards and evidence for this task. If this kit is outside the target repo, resolve these paths relative to its root.

## Production gates
Follow `production/gates.md` and use `scripts/production_gate.py`. Initialize the production record and apply the routed skills before construction. Gate the actual render command on the independent preview review and gate delivery on the independent QC review. Record concrete shot observations and return major defects for repair. Solo self-review remains pending. Starter commands below are calibration or diagnostics only.

## Procedure
Use matched camera/lighting/time A/B, six representative frames, close-ups and playback. Identify defect, frame/time, observed evidence, suspected cause, severity, owner and test. Independent reviewer must differ from author. Missing evidence is not evaluated. Correct 1–2 biggest defects per round, max three by default; re-render and regress. No major defect may be waived by a score.

## On-demand references
- `standards/modules/verification.md`
- `standards/modules/benchmarks.md`

## Output
Return actual artifacts or precise blockers, commands and results, evidence paths, remaining uncertainties, and a compact handoff. Do not claim unexecuted tests or uninspected visual evidence.

## Implementation recipe
```sh
python scripts/image_qc.py runs/after --out runs/qc.json --static
python scripts/image_qc.py runs/after --out runs/gated.json --limits starter/qc-limits.example.json --static
```
Use aligned reference photo/render only with matched framing/lighting and dimensions; `--reference` reports RGB MAE and PSNR, not perceptual truth. Calibrate per shot, not universal thresholds. Example static calibration start: dark fraction <.15, bright fraction <.10, grey ROI channel spread <.18, interframe luma change <.003. Grey ROI display luma must also be .38–.55; target .40–.50 for calibration. These are starter limits, never a photorealism pass by themselves. Sharpness uses Laplacian variance; compare equal-resolution matched crops. Dynamic interframe differences are diagnostic, not flicker unless motion compensated. Review actual frames and motion; inspect clipping, reflection, temporal shimmer, contact and silhouettes. Technical threshold pass cannot override obvious visual defects. Report independent vs self-review.

Single-frame static checks explicitly skip flicker; they do not prove temporal stability. For a required motion/static sequence gate, render at least three frames and check the recorded flicker status.
Lens renders (`--lens`) contain frame-seeded grain, so run the static flicker gate only on clean renders; verify lens determinism by re-rendering one frame and comparing bytes. Calibrate exposure on the clean render, then judge the lens render for grey luma bounds and by eye at full resolution (1080p still in CI).
