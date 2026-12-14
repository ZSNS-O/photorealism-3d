---
name: materials-lookdev
description: "Build and calibrate PBR surfaces, texture maps, weathering and geometry detail."
---
# materials-lookdev
Run from the target repository root. Read `AGENTS.md`; load only the relevant standards and evidence for this task. If this kit is outside the target repo, resolve these paths relative to its root.

## Procedure
Use photographic references, correct color/data map handling, physical reflectance and metric texture scale; remove baked highlights and tiling. Validate GLB and render neutral swatches under direct, overcast and HDR light. Include close-ups and silhouette; no color grading to hide defects.

## On-demand references
- `standards/modules/materials.md`
- `standards/modules/geometry.md`

## Output
Return actual artifacts or precise blockers, commands and results, evidence paths, remaining uncertainties, and a compact handoff. Do not claim unexecuted tests or uninspected visual evidence.

## Implementation recipe (Three.js r170)
```js
const concrete = new THREE.MeshStandardMaterial({color:0x88847e,metalness:0,roughness:.8});
const steel = new THREE.MeshStandardMaterial({color:0xa7a7a7,metalness:1,roughness:.25});
const glass = new THREE.MeshPhysicalMaterial({color:0xffffff,metalness:0,roughness:.04,
  transmission:1,ior:1.5,thickness:.015});
const skinApprox = new THREE.MeshPhysicalMaterial({color:0xc38d73,metalness:0,roughness:.48,
  sheen:.15,sheenRoughness:.65});
```
Skin example is only a shading starting point, not skin tone guidance or subsurface scattering. Load proper scanned albedo, normal, roughness and skin shading. Starting roughness: dry concrete .65–.95, brushed metal .25–.55, polished metal .04–.18, clean glass .01–.10, skin .35–.65 (subject and region vary). Dielectrics metalness 0, bare conductive metal 1; rust/paint dielectric. Do not force material colors to the examples. Use `pbrMaps()` in `starter/lookdev.js`; base color/emissive sRGB, normal/metal/rough/AO non-color. Use metric UV scale and avoid baked highlights.
- Washed out: inspect texture space and output transform before grading.
- Plastic metal: verify metalness, environment reflections, normal orientation and roughness map.
- Glass errors: check thickness in scene units, transparency sorting and backend transmission limits. Raster glass does not imply caustics.
- Verify with matched references under two lighting setups, including close-up and silhouette.
