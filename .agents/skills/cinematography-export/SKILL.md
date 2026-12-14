---
name: cinematography-export
description: "Design physical camera, realistic motion, color pipeline, audio and MP4 export."
---
# cinematography-export
Run from the target repository root. Read `AGENTS.md`; load only the relevant standards and evidence for this task. If this kit is outside the target repo, resolve these paths relative to its root.

## Procedure
Define sensor/focal length, exposure, shutter, aperture, focus, camera rig and narrative movement. Render a neutral image before grading, ensure a single output transform. Frame-index simulation and samples; checkpoint frame sequences and encode with FFmpeg. Verify frame count, duration, resolution, sync and playback; no fake video deliverable.

## On-demand references
- `standards/modules/cinematography.md`
- `standards/modules/rendering.md`

## Output
Return actual artifacts or precise blockers, commands and results, evidence paths, remaining uncertainties, and a compact handoff. Do not claim unexecuted tests or uninspected visual evidence.

## Implementation recipe
```js
const camera = new THREE.PerspectiveCamera(45,1920/1080,.1,1000);
camera.filmGauge=35;
camera.setFocalLength(40);
const fps=24, shutterAngle=180;
const shutterSeconds=shutterAngle/360/fps;
const sampleTime=(frame,i,n)=>frame/fps+((i+.5)/n-.5)*shutterSeconds;
```
Use initial 35–50 mm establishing lens, f/8 intent for depth, 24 fps and 180° shutter (1/48 s), not universal settings. PerspectiveCamera does not implement aperture exposure/DOF/motion blur; explicitly implement and verify. Keep camera trajectory eased and mechanically plausible; clamp or restore simulation for negative/out-of-order samples. Use the starter for deterministic capture.
Lens finish (starter `--lens`, helpers in `starter/lookdev.js`): `composerFor(renderer, scene, camera, { focus, aperture: 0.0025, maxblur: 0.006, vignette: 0.2, fringe: 0.0015, grain: 0.016 })` runs BokehPass depth of field on linear colour before `OutputPass`, then vignette, radial colour fringing and luma-weighted grain in display space. Call `composer.lens.setFocus(distance)` and `composer.lens.setFrame(t)` every frame; grain is seeded by frame time so re-renders are identical. Calibrate exposure without `--lens`, then render the shot with it. Grain moves every frame, so never run the static flicker gate on lens renders. BokehPass is a single-layer screen-space approximation: check silhouettes against blurred backgrounds and keep `maxblur` small.
```sh
python scripts/render_starter.py --seconds 10 --fps 24 --motion --out runs/shot
python scripts/encode_starter.py runs/shot output/starter.mp4
```
Avoid abrupt orbit, unnecessary rack focus and fake jitter. Check output color transform, contiguous frames and duration; FFmpeg script explicitly converts sRGB screenshots to Rec.709. No motion blur is implemented by the starter; do not claim it.
