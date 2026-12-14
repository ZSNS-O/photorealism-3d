---
name: environment-construction
description: "Construct mountains, terrain, roads, vegetation, buildings, oceans and historical worlds."
---
# environment-construction
Run from the target repository root. Read `AGENTS.md`; load only the relevant standards and evidence for this task. If this kit is outside the target repo, resolve these paths relative to its root.

## Procedure
Research geography, DEM/CRS and historical changes. Use metric geometry, layered ground, natural placement, species-specific foliage, roof/wall detail and shoreline transitions. Validate a small patch before world scaling. Route animated water to physics-animation; route illumination to lighting-atmosphere. Provide matched reference crops and baseline/candidate frames.

## On-demand references
- `standards/modules/environment.md`
- `standards/modules/references.md`

## Output
Return actual artifacts or precise blockers, commands and results, evidence paths, remaining uncertainties, and a compact handoff. Do not claim unexecuted tests or uninspected visual evidence.

## Implementation recipe
```js
// Terrain heights in meters; supply real DEM-derived sample(x,z) and valid grid spacing.
const terrain = new THREE.PlaneGeometry(200,200,128,128);
terrain.rotateX(-Math.PI/2);
const p = terrain.attributes.position;
for(let i=0;i<p.count;i++) p.setY(i,sample(p.getX(i),p.getZ(i)));
p.needsUpdate=true;
terrain.computeVertexNormals();
const land = new THREE.Mesh(terrain,terrainMaterial);
land.receiveShadow=true; scene.add(land);
```
Use asset registry for buildings, palms, ships; instanced mesh for repeated validated trees with seeded orientation/scale, e.g. .85–1.15 only if species data permits. Ground layers vary with slope, soil and shoreline; realistic erosion requires data or justified approximation. Use real metric DEM projection, vertical datum and historical caveat; no invented elevations. Avoid sphere-on-stick hero trees. Start with 1–2 m terrain sample spacing for near terrain if source supports; increase resolution only for data/shot. Check silhouette and ground contact. Floating buildings: sample ground at foundation footprint, not just origin. Visible tiling: blend material masks with stable world-space sampling. Inspect matched wide/close and motion frames.
Ground contact on a projected photo (see `starter/scene.js`): surround each contact with seeded instanced blades (here ~7,400 tapered blades, 2–6 cm tall), coloured from the panorama's own ground band 20–55° below the horizon rather than an invented green, darker at the root and near the contact, denser at the centre so the patch has no edge. Unlit blades pass through the same display transform as the projected photo. Inspect at full resolution: a visible darker ring means density or colour is off.
