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

## Implementation recipe (Three.js r170)
Copy the runnable helpers in `starter/lookdev.js`:
```js
const renderer = makeRenderer(1920,1080,1.0);
const env = await makeEnvironment(renderer, scene, '/assets/local/sky.hdr');
const sun = addSun(scene);
sun.shadow.mapSize.set(2048,2048);
sun.shadow.bias = -0.00015;
sun.shadow.normalBias = 0.015;
```
Imports: `makeRenderer, makeEnvironment, addSun` from the starter helper. Keep both PMREM target and source HDR texture alive until the skybox and scene are disposed. Starting values: environment intensity 0.6, sun intensity 1.2 (studio) or 0 (overcast field), exposure 0.7 (studio) or 0.55 (HDRI); these are initial values, not verified calibration results or a measured lux prescription. Run `python scripts/render_starter.py --calibrate --seconds 0.125 --out runs/calibration` (add `--hdri /assets/local/sky.hdr` for photographic lighting). The bounded exposure search targets measured grey display luma 0.46 and requires 0.40–0.50, then locks exposure for the shot. Use the actual `calibration.json` values, not an assumed result. For the open overcast field use Poly Haven `lythwood_field` at 4K, GroundedSkybox height 1.8 m (estimated capture height), center the projection on the baseline camera, place the rig 3.8 m away, scale it to 0.7, and limit camera translation to about 0.27 m. Omit the supplemental sun and approximate local contact with soft AO decals. Never use an elevated or rooftop panorama for a flat ground projection. Check ground alignment, actual subject contact and reflection/refraction with real rendered frames; the 4K field candidate is not yet visually accepted. This is not physically computed GI. For clear-sky HDRIs match a separately verified dominant source direction before introducing a direct light. The projected grey ROI scales with resolution; a single diffuse object is still illuminant- and viewpoint-dependent. Do not equate this calibration with absolute reflectance. Fit shadow frustum tightly around subjects. Check sun direction against HDRI; avoid double lighting from an HDRI containing the sun.
- Stripes/acne: test small bias steps (e.g. -0.00005), then normalBias; inspect contact detachment. Do not mask with excess ambient.
- Flat light: inspect environment assignment, material normals and roughness; validate indirect and contact shadows separately. HDRI/IBL does not compute GI occlusion. Atmospheric haze depends on distance, not a global colored overlay.
- Test: render same camera with and without sun and review shadows. Use grey/chrome/glass spheres, HDRI and real reference; record settings and compare.
- Grounded HDRI contact (starter field scene): image-based light casts no contact shadows. Use a wide soft decal plus a tight darker occlusion core under each contact, settle objects slightly into soft ground (about 1.4 cm on grass), and add only shadows the photograph supports. Choose a panorama shot on flat open ground and keep the camera within a few metres of the capture point; rooftop or edge panoramas project buildings onto the floor.
