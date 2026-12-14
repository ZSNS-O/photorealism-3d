---
name: lighting-atmosphere
description: "Implement physical lights, shadows, reflections, indirect lighting and volumetric atmosphere."
---
# lighting-atmosphere
Run from the target repository root. Read `AGENTS.md`; load only the relevant standards and evidence for this task. If this kit is outside the target repo, resolve these paths relative to its root.

## Procedure
Calibrate neutral color and exposure first; match sun/sky/weather, HDRI and PMREM. Validate contact shadows, softness, reflection probes and depth scattering. Distinguish raster GI approximations from multibounce path tracing. Test gray/metal/glass and fog depth; avoid flat ambient fill, arbitrary tint and glow.

## On-demand references
- `standards/modules/lighting.md`
- `standards/modules/materials.md`

## Output
Return actual artifacts or precise blockers, commands and results, evidence paths, remaining uncertainties, and a compact handoff. Do not claim unexecuted tests or uninspected visual evidence.
