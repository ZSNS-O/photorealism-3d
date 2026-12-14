## 4. Construction C — free/open source discovery and licensing

### C.1 Source registry

| Provider | Best use | License/operational consideration |
|---|---|---|
| [Poly Haven](https://polyhaven.com/) / [license](https://polyhaven.com/en/license) | Photogrammetry, props, PBR textures, HDRIs | CC0 assets; separate API/site terms |
| [ambientCG](https://ambientcg.com/) / [license](https://docs.ambientcg.com/license/) | Ground, plaster, brick, wood, roof, metal, HDRI | CC0 assets; check API policy |
| [Smithsonian 3D](https://3d.si.edu/) | Museum scans, historic artifacts | Use assets explicitly marked CC0; other rights may matter |
| [Sketchfab](https://sketchfab.com/) / [download guidelines](https://sketchfab.com/developers/download-api/guidelines) | Specific vehicles, ships, architecture, plants, characters | Per-asset license, author, download/auth requirements |
| [Wikimedia Commons](https://commons.wikimedia.org/wiki/Commons:Licensing) | Photos, historical references, diagrams | Verify file-specific license and attribution |
| [OpenGameArt](https://opengameart.org/) | Supplementary meshes/audio | Mixed licenses; visual quality varies |
| [Kenney](https://kenney.nl/assets), [Quaternius](https://quaternius.com/) | Blockout, distant/background objects | Check pack license; often stylized, not a hero-asset substitute |
| [OpenTopography](https://opentopography.org/) | Elevation, lidar, DEM | Dataset-specific terms, API quota/access |
| [OpenStreetMap](https://www.openstreetmap.org/copyright) | Roads, footprints, land use | ODbL attribution and applicable database obligations; modern data |
| [GEBCO](https://www.gebco.net/data-products/gridded-bathymetry-data) / [terms](https://www.gebco.net/data-products/gridded-bathymetry/terms-of-use) | Ocean depth | Attribution, terms and resolution; not navigation-grade |
| [NOAA NCEI](https://www.ncei.noaa.gov/) | Climate, ocean and weather records | Check access, data-specific terms, time/location coverage |
| [Library of Congress maps](https://www.loc.gov/maps/) | Historical maps and views | Check item rights; access not verified in this research run |
| [Freesound](https://freesound.org/) | Sound effects and ambience | Per-sound license; default CC0 or CC BY |

Free to download is not the same as open licensed, free API usage, public domain or commercial permission. Default allowlist: CC0/public domain and CC BY with attribution; require review for share-alike/database obligations, third-party branding/likeness rights, uncertain provenance, restricted store licenses. Exclude NC for monetized YouTube use, ND for modification/distribution of adapted assets, editorial-only assets and unknown licenses unless separately cleared. Follow provider API terms, authentication, rate limits and no scraping bypass. Do not assume free photorealistic historic ships, species-specific trees or exact car models exist. If no suitable asset exists, create it from licensed reference data or mark the shot blocked.

### C.2 Acquisition pipeline

Search approved providers -> filter license and period/species/model -> compare preview/silhouette -> download via authorized route -> hash original -> validate GLB/GLTF and inspect external URI dependencies -> normalize dimensions/pivot/axes -> inspect topology, normals and UVs -> optimize without visual loss -> generate LOD/collision variants -> render turntable, close-ups and neutral light -> independent approval -> cache and register. Keep source and optimized asset separate. Reject executable downloads and archives with traversal paths; bound decompression sizes and asset memory.

Example manifest (illustrative, not a real asset):
```json
{
  "id": "palm-coconut-001", "version": 1,
  "sourceUrl": null, "creator": null, "license": null,
  "licenseEvidence": null, "downloadedAt": null, "sha256": null,
  "usage": "hero", "dimensionsMeters": null,
  "referenceIds": [], "historicalConfidence": "unverified",
  "format": "glb", "lods": [], "textureSets": [],
  "rendererSupport": {"raster": "untested", "pathTrace": "untested"},
  "reviewStatus": "blocked-until-evidence"
}
```
Generate `CREDITS.md` and per-video credits from manifests; never invent missing license fields. Cache only as permitted. Make local assets available without CDN dependencies during rendering.
