---
name: webgl2-rendering
description: "Engineer WebGL2 raster rendering, GLSL, progressive path tracing and deterministic frame rendering."
---
# webgl2-rendering
Run from the target repository root. Read `AGENTS.md`; load only the relevant standards and evidence for this task. If this kit is outside the target repo, resolve these paths relative to its root.

## Procedure
Pin compatible dependencies and verify actual WebGL2 capabilities. Keep shared scene/material/state contracts. Raster first; path-tracer pilot tests BVH, dynamic geometry, transparent foliage, water, volumes, shutter and material parity. Accumulate in linear space before tone mapping; check convergence, temporal flicker, GPU memory and fallback disclosure. Do not equate supersampling with GI.

## On-demand references
- `standards/modules/rendering.md`
- `standards/modules/constitution.md`

## Output
Return actual artifacts or precise blockers, commands and results, evidence paths, remaining uncertainties, and a compact handoff. Do not claim unexecuted tests or uninspected visual evidence.
