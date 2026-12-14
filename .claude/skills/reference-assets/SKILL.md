---
name: reference-assets
description: "Find licensed free 3D assets, real-world data, photographs and reference-based geometry."
---
# reference-assets
Run from the target repository root. Read `AGENTS.md`; load only the relevant standards and evidence for this task. If this kit is outside the target repo, resolve these paths relative to its root.

## Procedure
Define exact object, date, place, scale, intended camera distance. Research photo/video/spec sources; record confidence and historical gaps. Search approved sources, validate per-asset commercial rights and terms, hash/cache files, validate GLB/UV/normals/metric dimensions. Prefer scans or detailed models. Record license and provenance with `templates/asset.json`; inspect turntables before approval.

## On-demand references
- `standards/modules/references.md`
- `standards/modules/open-assets.md`
- `standards/modules/geometry.md`

## Output
Return actual artifacts or precise blockers, commands and results, evidence paths, remaining uncertainties, and a compact handoff. Do not claim unexecuted tests or uninspected visual evidence.

## Implementation recipe
List and choose a CC0 file explicitly:
```sh
python scripts/fetch_asset.py sunset_jhbcentral
# exact returned key, example only
python scripts/fetch_asset.py sunset_jhbcentral --choice hdri/1k/hdr --out assets/local/sky.hdr
python scripts/optimize_glb.py assets/local/scan.glb assets/local/scan-browser.glb --ktx2
```
Read `assets/README.md`. A self-contained GLB can be loaded with:
```js
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const gltf = await new GLTFLoader().loadAsync('/assets/local/scan.glb');
scene.add(gltf.scene);
```
For derivatives attach DRACOLoader and KTX2Loader with installed local decoders; detectSupport(renderer) before loading. Do not assume asset units or historical accuracy. Start with one validated asset per hero object, 1–2k textures for ordinary distance, 4k only if justified by pixel coverage. Use real dimensions, inspect front/side and material closeup. Failed license, missing file or wrong silhouette = blocked. Multi-file glTF must be packaged correctly; no fake downloads.
