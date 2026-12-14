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

## Implementation recipe
```js
import {makeRenderer, composerFor} from './starter/lookdev.js';
const renderer = makeRenderer(1920,1080,1);
const composer = composerFor(renderer,scene,camera);
composer.render(0);
```
The helper sets sRGB output, ACES, PCFSoftShadowMap and one final OutputPass. Use exactly one display transform; never add a second gamma pass. Preview 960x540, final 1920x1080 starting settings; 2048 shadows for small scenes; adjust to shot and device. Avoid assuming MSAA survives offscreen rendering; test composer targets and use appropriate AA. Render at t=frame/fps, not wall-clock. For optical sample accumulation use linear HDR targets and tone-map after averaging. For path tracing evaluate pinned WebGL2 backend with feature matrix; do not install latest package assuming WebGL support.
- Black canvas: browser page errors, HTTP 404, WebGL2 context, extensions, shader compilation, camera clip and camera direction.
- Flickering: static-frame check, stable shadow frustum, fixed seeds and simulation step.
- Run `npm run check` then `python scripts/render_starter.py --seconds 0.041667 --out runs/one`. Missing browser/dependency blocks actual render.
