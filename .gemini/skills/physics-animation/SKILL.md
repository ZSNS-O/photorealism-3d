---
name: physics-animation
description: "Implement physical simulations and natural motion for cars, ships, characters, fluids and cloth."
---
# physics-animation
Run from the target repository root. Read `AGENTS.md`; load only the relevant standards and evidence for this task. If this kit is outside the target repo, resolve these paths relative to its root.

## Procedure
Define mass, constraints, fixed simulation step and reproducible state. Test wheel contact, suspension, steering, buoyancy, wakes, rigging, IK, cloth, fluid/shore coupling as applicable. Select scale-appropriate solver; distinguish approximations. Capture playback and contact/continuity measurements; no screenshot-only motion approval.

## On-demand references
- `standards/modules/simulation.md`

## Output
Return actual artifacts or precise blockers, commands and results, evidence paths, remaining uncertainties, and a compact handoff. Do not claim unexecuted tests or uninspected visual evidence.

## Implementation recipe
```js
// Example fixed-step integration; Rapier/WASM world is supplied by caller.
const dt = 1/120;
let stepIndex = 0;
function advanceTo(t) {
  const targetStep = Math.floor(t/dt + 1e-8);
  if(targetStep < stepIndex) throw new Error('restore simulation checkpoint first');
  while(stepIndex < targetStep) { world.timestep=dt; world.step(); stepIndex++; }
}
```
Cache state for out-of-order shutter samples and interpolate continuous state; don't advance physics once per renderer sample. Gravity -9.81 m/s²; 60–120 Hz as initial rigid-body step, verify stability, units and collisions. Wheel angle from traveled distance / rolling radius, not arbitrary rotation; ship buoyancy from displaced volume and water surface sampling, verify equilibrium and roll. For water use validated geometry/normal wave field and coherent foam; shallow-water simulation cannot overturn breakers without additional model. Foot sliding: test contact and IK. Jitter: inspect step and mass ratios; don't fake motion via screen effects. Inspect short clips at native speed and frame by frame.
