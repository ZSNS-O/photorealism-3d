# Photorealistic 3D Cinematic Production Framework

**Version:** 1.0 · **Date:** 2026-12-14  
**Status:** Proposed engineering handbook and implementation specification; not an implemented or tested engine.  
**Target:** Three.js + WebGL2 only for all final 3D frames.  
**Default economics:** Free/open assets and software first, local rendering first, no new paid service without approval.

## 0. Executive mandate

Reconstruct reality, simulate it, then film it. Photographic fidelity is an emergent property of geometry, optical surface response, light transport, physical behavior, camera and temporal consistency. A beautiful screenshot, high polygon count, high resolution, a cinematic LUT or an AI score is not sufficient. Every production must be reference-driven, reproducible, licensed, and visually verified. Real-world evidence outranks artistic guesses. Clearly identify reconstructed historical details, approximate physics and unavailable evidence. Do not claim that a scene is indistinguishable from reality without evidence; even a passing quality gate is not proof of that claim.

This handbook separates **construction standards** (what must exist), **implementation work packages** (how agents deliver it), and **production gates** (how it is approved). The agent roster is a proposed design for the user's existing multi-runtime workflow; model labels are user-supplied aliases, not independently verified model IDs or price tiers. All numerical budgets and thresholds below are starting policies to calibrate, not measured performance.

## 1. System constitution

1. Three.js is the authoritative scene graph; WebGL2 and GLSL are the final 3D rendering interface. JS/TS and WASM support physics, data, tooling and asset generation. No Blender, Unreal, Unity, WebGPU, external offline renderer or AI-generated video as a replacement for rendering. Local asset preparation and encoding utilities may run outside the browser; FFmpeg may encode frames, not generate the 3D world.
2. Reference and asset first: acquire a fitting scan or professional mesh before building a complex hero object from primitives. Procedural geometry is valid when reference-based and visually adequate; it is especially useful for terrain, parametric structures, scene distribution, variation and background assets.
3. Rasterization is the reliable baseline; path tracing is a capability-gated WebGL2 backend, not an unconditional dependency. Never mislabel AO, IBL or accumulated raster samples as full global illumination.
4. Separate world state, simulation, scene assembly, rendering and encoding. Both renderers consume the same canonical scene state and material semantics.
5. Preserve existing functionality and user changes. Inspect the repository, establish baseline images and benchmark before changing it. Prefer bounded PRs and shared improvements over scene-specific hacks.
6. Default to reproducible local resources, lock dependencies, cache permitted assets, fail clearly on missing files, record provenance and verify licenses. No paid downloads, external upload of private references, or destructive operations without approval.
7. Deliver actual rendered frames, actual tests, and explicit blockers. No fabricated scores, download links, timings, or historical details.

## 2. Construction A — orchestration and worker system

### A.1 Leadership and model routing

| Role | Runtime | Requested model alias | Effort | Authority |
|---|---|---|---|---|
| L0 Chief Production Orchestrator | Claude | Opus 5.5 | medium | Intake, budget, DAG, assignments, release recommendation |
| L1 Technical Director | Codex | Astra 6.3 | high | Architecture, integration contracts, rendering/physics decisions |
| L2 Independent Visual Director | Antigravity | Neon | high | References, look direction, visual review and acceptance veto |
| W-C General construction worker | Claude | 5.5 (exact variant unspecified; Sonnet 5.5 is a proposed default) | high | Asset assembly, scene construction, animation, tooling |
| W-X Technical construction worker | Codex | Sol 6.2 | high | GLSL, physics, renderer, tests, performance |
| W-A Research/visual worker | Antigravity | Hydron | high | Asset discovery, provenance, reference packs, independent checks |

These are routing preferences, **not verified availability or relative cost claims**. A runtime adapter must resolve aliases to exact locally supported model IDs and effort options, confirm authentication and capability, record effective model and cost policy, and refuse or request approval for unavailable/unauthorized substitutions. Use measured cost and successful deliverables, not brand assumptions, to choose the economical worker. If a runtime lacks actual image input, hand visual review to a capable independent reviewer. Never accept a text-only review as pixel inspection.

### A.2 Specialist catalog (logical roles, not permanently running agents)

| ID | Specialty | Default worker | Deliverable | Independent reviewer |
|---|---|---|---|---|
| S01 | Research & historical evidence | W-A | reference dossier and confidence map | L2 |
| S02 | Asset sourcing & licensing | W-A | accepted asset catalog, license snapshots | L1 |
| S03 | Geometry, scans & mesh pipeline | W-C | GLB assets and metric/UV report | W-X |
| S04 | Material & texture lookdev | W-X | PBR library, material calibration renders | L2 |
| S05 | GIS, terrain & coastline | W-X | georeferenced heightfields and tile meshes | W-A |
| S06 | Architecture & urban environment | W-C | modular buildings, period-correct layout | W-A |
| S07 | Vegetation & ecosystems | W-C | botanical assets, placement, wind | L2 |
| S08 | Cars, vehicles & mechanical systems | W-C | rigged vehicle assets, wheel/suspension tests | W-X |
| S09 | Ships & marine systems | W-C | hull, rigging, buoyancy and wakes | W-X |
| S10 | Characters & animation | W-C | rig, motion clips, IK and contact tests | L2 |
| S11 | Rigid bodies, cloth & destruction | W-X | fixed-step simulation and caches | L1 |
| S12 | Water, ocean & fluids | W-X | ocean/coastal simulation and shader | L1 |
| S13 | Smoke, clouds, fire & atmosphere | W-X | volumetric fields and weather | L2 |
| S14 | Lighting, GI, shadows & reflections | W-X | calibrated lighting rigs and test images | L2 |
| S15 | WebGL2 raster renderer | W-X | render graph, passes, GPU tests | L1 |
| S16 | WebGL2 progressive path tracer | W-X | capability matrix, adapter, convergence tests | L1 |
| S17 | Cinematography & camera | W-C | lens/shot spec, camera tracks, motion tests | L2 |
| S18 | Color science & compositing | W-X | linear HDR pipeline and output tests | L2 |
| S19 | Frame rendering & video/audio | W-X | resumable render jobs, encoded MP4, ffprobe | L1 |
| S20 | Visual QA & regression | W-A | blind comparisons, severity-ranked defects | L2 |
| S21 | Performance & reproducibility | W-X | measured resource budgets and clean-run evidence | L1 |
| S22 | Integration, security & release QA | W-A/W-X | dependency/asset security, integration report | L0 + human |

Instantiate only required specialties. Default concurrency 3 workers; expand only after measuring GPU/RAM and repo contention. Independent approval requires a distinct agent/context from the author; cross-runtime review is preferred, not mandatory if unavailable. L0 owns orchestration but cannot override missing evidence or licenses; human approval governs destructive changes, releases and paid spend.

### A.3 Task protocol and DAG

Use a persistent state machine: intake -> research -> scope -> ready -> running -> technical review -> visual review -> accepted / changes requested / blocked. Tasks have IDs, dependency IDs, owner, allowed paths, input artifact hashes, acceptance tests, output artifacts, risk, budget and status. Each worker returns an evidence bundle, not just a success message. Worktree per concurrent writer, branch per task, no competing writes to shared scene manifests, orchestrator merges reviewed changes. GPU rendering jobs use a bounded queue. Save state, decisions and logs without secrets. On failure, retry only within explicit budgets; otherwise report blocked.

Suggested task contract:
```yaml
id: S07-ANYER-PALM-001
requires: [S01-ANYER-REFERENCES, S02-LICENSE-PASS, S03-ASSET-CONTRACT]
owner: S07
runtime: claude
model_alias: worker-claude-5.5
effort: high
allowed_paths: [src/environment/vegetation, tests/vegetation, assets/manifests]
inputs: [reference-pack.json, asset-manifest.json]
outputs: [palm.glb, material.json, turntable.png, wind-preview.mp4, evidence.json]
acceptance: [license-pass, silhouette-review, metric-scale-pass, wind-review]
reviewer: L2
max_correction_rounds: 3
```

Route trivial mechanical checks to scripts (glTF validation, license fields, hashes, frame counts, typechecks); use strong models for complex decisions, ambiguity and visual judgment. Escalate from workers to leaders on two failed approaches, cross-subsystem conflicts or high-risk decisions. No need to run all specialists for every shot.

### A.4 Solo mode
When the user selects solo mode, collapse planning and implementation roles into one agent and use one working branch. Follow `production/solo-mode.md`. Keep actual visual and technical evidence, rights checks, and human or independent acceptance when required. Self-review is not independent review; never promote one's own lessons. Team mode remains the default.

## 3. Construction B — reference intelligence and world evidence

### B.1 Research dossier per shot / asset

Collect multiple viewpoints, detail crops, dimensions, material samples, site/period evidence, motion video and matched lighting references. Record URL, creator, date, permission/license, image or data hash, observed facts, estimated facts, confidence, intended usage and any conflicting references. Separate a **reference-only** photograph from an asset licensed for embedding or redistribution. Do not reproduce an unlicensed photograph as a texture or background. Use original or openly licensed pictures for benchmark artifacts distributed with the project.

Asset reference checklist: silhouette from front/side/top; close-ups of joints and surfaces; dimensions and construction; age and environment; material reflectance under different lighting; scale cues; motion/contact behavior. For unknown objects request enough evidence, not a fictional exact value.

Shot reference checklist: time/place, weather, sun direction, lens/perspective, relative depth, horizon, color, shadow softness, ambient contrast, object distribution, atmospheric perspective, human activity, motion and narrative. Match comparable views and weather when comparing renders. Reference agent must annotate why each photo is relevant rather than collecting arbitrary attractive images.

### B.2 Real-world geographic data pipeline

Use WGS84 source coordinates; choose local projected/ENU metric coordinates with explicit origin and vertical datum. Record CRS, resolution, capture date, accuracy and license. Reproject elevation, footprints, coastlines and bathymetry to a consistent grid; verify no lat/lon treated as meters. Align sea level and land heights carefully. Use floating origin for large scenes, terrain LOD tiles and skirts or edge stitching. Preserve landmark silhouettes and meaningful slope; add procedural microdetail only beneath dataset resolution, label estimates. Modern maps and DEMs do not establish historic coastlines, building layouts or pre-eruption topography. For 1883 Anyer, seek contemporary maps, drawings, photographs and historical descriptions; construct alternative hypotheses where data conflicts. Mark all guessed structures as reconstruction.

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

## 5. Construction D — geometry, capture and photorealistic asset production

**Method selection:** (1) fit-for-purpose real scans; (2) accurate licensed professional meshes/CAD where suitable; (3) photogrammetry from authorized photographs; (4) reference-based parametric/custom modeling; (5) generated meshes as candidate assets, never automatically approved. Simple primitives are suitable for simple manufactured shapes, proxy/collision meshes, distant silhouettes or a blockout. Correct silhouette and dimensions matter more than polygon counts.

Photogrammetry workflow: calibrated overlapping photos with multiple elevations, diffuse light and physical scale markers; camera alignment and sparse/dense reconstruction using [COLMAP](https://github.com/colmap/colmap) as an optional local non-rendering preparation tool; mesh reconstruction/cleanup, remove baked illumination where possible, UV unwrap, project textures, create PBR channels from captured/reference data, reduce geometry preserving silhouette, convert to glTF. If using a local AI 3D generator, check code AND weight license, compute cost, output topology, hidden-side hallucinations, material separation and metric scale; no generated asset automatically qualifies as real-world ground truth. Transparent/specular objects, moving foliage and featureless surfaces may scan poorly; use reference modeling instead. No external offline 3D renderers required.

Mesh contract: meters, Y-up, consistent coordinate conventions, applied transforms, documented pivot and articulation axes; valid triangles, normals, tangents, UV islands, no unexpected duplicate surfaces or degenerate geometry, adequate thickness/bevels, seams and fasteners justified by reference. Import with `GLTFLoader`; use [glTF Transform](https://gltf-transform.dev/) and [Khronos glTF](https://registry.khronos.org/glTF/) validation; KTX2/Basis or mesh compression only when compatible and quality-preserving. Keep uncompressed sources and hero-quality versions. PBR map resolution follows projected pixel footprint; 1K/2K/4K are candidates, not universal targets. Avoid excessive compression on normal maps, lettering and fine patterns.

## 6. Construction E — physical surface and material system

Use metallic-roughness PBR with `MeshStandardMaterial` and `MeshPhysicalMaterial`; use GLSL extensions for physically justified effects and define equivalent path-tracing material semantics. All dimensions are real scale. Calibrate neutral objects under HDRI and controlled lighting. Store material type, texture mapping units, base color, roughness, metalness, IOR, transmission, thickness, absorption, normal scale, sheen, clearcoat, anisotropy, emission and optional scattering parameters. Only enable appropriate properties. Dielectrics normally have metalness 0, bare conductive metals 1; intermediate pixels may represent mixed coverage. Avoid painted-in reflections, baked hard shadows and excessive AO multiplying light twice. Test normal map convention and tangent consistency.

Base-color and emissive color maps use sRGB decoding as appropriate; roughness, metalness, normal, height, AO and other scalar/vector maps are data, not sRGB color. HDR environment radiance is linear. Preserve energy-consistent BRDFs; path tracer requires matching BSDF sampling and evaluation. Use multi-scale texture detail, stochastic variation, triplanar or UV mapping according to asset needs, displacement for relief and geometry for silhouette. Physical imperfections depend on exposure and use: rust at exposed metal, water streaks along gravity, dirt near ground, edge wear at contact points, wood grain along construction, clothing folds from strain. No indiscriminate noise.

Special surfaces: car paint (base coat, flakes where visible, clearcoat, correct reflections); glass (thickness, IOR, tint and plausible transmission, backend limitations); water (Fresnel, depth-dependent absorption, roughness); skin (reference texture, controlled scattering approximation); foliage (thin transmission, cutout coverage, leaf normals); cloth (weave, sheen, anisotropy, folds); masonry (tile/brick relief and joints). Test under overcast, daylight and grazing light. No material is accepted solely on a sphere: validate on the intended asset too.

## 7. Construction F — world and environment modules

| Module | Implementation | Reject when |
|---|---|---|
| Terrain & mountains | DEM/heightfield tiles, slope/elevation-based materials, erosion detail, geological strata, cliffs, local mesh detail, distance LOD | Pyramid silhouettes, repeating rocks, implausible scale |
| Ground & roads | Layer soil, rock, grass, sand, mud; blend by moisture/slope/path use; ruts, puddles, roots, gravel, near-camera grass | Flat green carpet, hard transitions, stretched maps |
| Buildings | Real footprints/reference layouts, modular walls, thickness, roof tiles, eaves, framing, openings, hardware, weathering | White boxes, cloned houses, incorrect era or scale |
| Interiors | Floor/wall thickness, doors/windows, furnishing, believable practical lights, contact shadows, indoor indirect light | Light leaks, floating furniture, empty rooms without rationale |
| Vegetation | Species-specific meshes, trunk taper/bark, individual or clustered leaf geometry, thin transmission, layered canopy, undergrowth; LOD/instancing; shared wind field | Spherical canopies, cloned palms, static or synchronous leaves |
| Coastline | Georeferenced shoreline, shallow-water depth, tide/wetness zones, shoreline erosion, wet sand, foam and swash | Abrupt flat sea edge, repetitive bands, wrong water level |
| Ocean | Gerstner/FFT spectrum, multi-scale normals and displacement, Fresnel/refraction/absorption, wakes and foam advection | Solid walls, repeated foam, uniform blue stripes |
| Rivers/lakes | Flow field, slope, sediment, banks, reflections, surface disturbances | Ocean waves in calm inland water, water flowing uphill |
| Sky/weather | Sun/sky consistency, Rayleigh/Mie approximations, cloud density and shadows, wind, precipitation and wetness response | Disconnected sky and lighting, uniform haze overlay |
| Cities & infrastructure | Roads, signs, curb/drainage, era-specific utilities, density and traffic, lived-in detail | Identical repeating blocks, mismatched scale or time period |
| Snow/desert/underwater | Environment-specific physical materials, deposition or sediment, erosion, light attenuation and visibility | Generic terrain recolored without physical characteristics |

Use spatial seeds and shared fields to generate natural variation. Ensure foreground detail, midground structures, distant silhouettes and a coherent horizon. Build shot-specific detail budgets and preserve an environment outside the camera view where it affects reflections/shadows. Avoid allocating hero geometry to invisible surfaces unless needed for light transport or motion.

## 8. Construction G — vehicles, ships, characters and physical simulation

### G.1 Cars and vehicle scenes

Obtain correct make/model/year and actual dimensions (wheelbase, track, tire size, height); use multi-angle photos or approved GLB. Separate body, wheels, steering hubs, suspension, windows, cabin, lights and articulated components. Correct panel gaps, bevels, tire sidewall/tread, glass thickness, cabin materials and paint roughness/clearcoat. Wheel angular speed follows v/r without slip (allow slip where modeled); synchronize steering, suspension travel, tire contact, braking pitch and acceleration squat. Use appropriate vehicle dynamics (raycast wheels or more detailed model); calibrate mass, COM, damping, friction, steering and speed. Road and wheel interactions produce dust, spray, tire marks and headlight response as relevant. Camera rigs: fixed roadside, tracking car, cabin, wheel-level or crane, with realistic motion; don't attach to uncontrolled orbit camera. Validate parked car on neutral HDRI turntable, close-up tire, acceleration/braking, cornering and night lighting. A physically accurate vehicle model cannot be inferred merely from appearance.

### G.2 Ships and marine scenes

Research class/era, dimensions, hull form, displacement, sail plan, masts, rigging, deck layout and material aging. Use actual hull shape and waterline; model ropes, canvas seams and sail curvature where visible. Couple wind field to cloth/sails/foam and water height to buoyancy, roll, pitch and heave. Wakes follow velocity and hull motion, not fixed textures. Prevent dry hull below water or floating keel. Validate at dock, calm sea, moderate waves and close-up. Use appropriate simplified hydrodynamic forces for animation; disclose when not engineering-grade. Historical rigging and ship placement are assumptions unless supported.

### G.3 Humans, animals and movement

Reference anatomy, joint ranges, body dimensions, skin/hair/eyes/clothing and period context. Prefer validated rigs and licensed motion clips or motion capture; retarget to target skeleton, use IK for feet/hands, preserve weight transfer, gait timing, balance and secondary motion. Add subtle blinking, breathing, facial movement and cloth/hair motion only when supported. Test full body, close-up and contact; no foot sliding, joint inversion, penetration or inconsistent faces across shots. Use lower-detail crowds with seeded variation and convincing movement. Do not use identifying likeness without appropriate rights.

### G.4 Physical simulation core

Use a fixed physics tick (e.g. 1/120 s as initial benchmark, not a universal requirement) and sample interpolated deterministic state by exact timeline time. Use [Rapier](https://rapier.rs/) JS/WASM for suitable rigid-body collision, constraints and dynamics. Separate collision mesh from render mesh. Set realistic units, mass, inertia, friction, damping, restitution, buoyancy and wind. Control seeds and cache state to support out-of-order frame rendering. Validate against analytic cases (free fall, pendulum, wheel roll) and scene-specific motion references. Cloth, soft bodies, fracture, fluids and smoke need separate methods; do not imply Rapier supplies all of them. Use GPU ping-pong textures via Three.js `GPUComputationRenderer` or custom GLSL for appropriate simulation fields.

### G.5 Fluid and disaster systems

Gerstner or FFT represents ordinary waves; shallow-water solver with bathymetry represents long-wave coastal inundation; breaking/overturning waves require particle/hybrid geometry treatment rather than heightfields alone. Maintain water mass and plausible flow velocity to the extent of chosen solver. Advect foam from turbulence/curvature and breaking regions; shoreline swash, spray and floating-object coupling must follow flow. Tsunamis can appear as rapidly rising water/surges; do not assume a giant uniform breaking wall. For smoke/fire/ash, use 3D density, advection, buoyancy, turbulence, light extinction, emission and scattering approximations with temporal consistency. Use ray-marched volumes where needed, never obvious flat sprites for hero volumes. Distinguish artistic visual simulation from scientifically validated hazard simulation. See [NOAA tsunami education](https://www.noaa.gov/jetstream/tsunamis).

## 9. Construction H — illumination, shadows, atmosphere

### H.1 Physical lighting and global illumination

Research time of day, weather, location, direction and softness of sun. Match sky and environment maps. Use HDR radiance maps, PMREM image-based lighting, plausible key lights, emissive geometry and practical light sources. Avoid double-counting sun in HDRI plus directional lighting. Calibrate exposure with gray card/white-black test objects; physical intensity units where supported and document exposure scale. Point/spot attenuation is distance dependent. Light size governs softness. Indoors use visible practical sources and indirect illumination, not excessive ambient light. Evaluate light bounce and color bleeding with path tracing; raster alternatives use lightmaps, probes and screen-space indirect approximations where validated.

### H.2 Shadows, reflections and transparency

Raster: fit shadow frusta to camera/scene, stable cascades for large outdoor worlds, filtered maps/PCSS-style approximation, contact shadows and carefully tuned bias; inspect normal offset, acne, leaks and detached shadows. AO captures local occlusion only. Reflections: PMREM for environment, probes for local regions, planar reflection for flat water, screen-space reflections for visible geometry with fallback when off-screen. Avoid unrealistic reflections from wrong environment or stale probes. Manage transparent sorting, refraction depth and thin vs thick glass; path tracer may have a different supported subset. Validate shadow direction, softness, reflection placement and transmission under motion.

### H.3 Atmosphere

Rayleigh/Mie scattering approximations, depth/height-dependent extinction, coherent sky illumination, cloud shadows, aerial perspective, local fog and mist. Use weather-driven parameters and shared wind/precipitation. In long shots the haze must increase with distance, not overlay the foreground uniformly. Volumetric sampling, light scattering and self-shadowing require quality budgets and temporally stable noise. Underwater use absorption/scattering with depth and suspended material. Never use sepia or fog to hide bad geometry.

## 10. Construction I — WebGL2 renderer architecture

### I.1 Shared contracts

A scene manifest includes world origin and units; asset instances and transforms; material descriptors; lighting, weather, atmosphere; camera and timeline; physics settings/cache; renderer feature requirements; reference IDs and expected output. Both backends implement `initialize(scene)`, `capabilities()`, `prepareFrame(state, camera)`, `renderSample(sampleSpec)`, `finishFrame()`, `dispose()`. These are proposed interfaces, not existing library methods. Check renderer-specific features at build time, emit a fallback report per shot. Do not silently drop water, skin, volumes, shadows or texture maps. Keep local pinned Three.js, lockfile, tested browser/GPU matrix, GPU capability checks (floating-point render targets, texture limits, precision, memory), and explicit context-loss recovery. Software rendering is a diagnostic fallback, not proof of production performance.

### I.2 WebGL2 rasterizer (default working renderer)

Use Three.js `WebGLRenderer`, PBR materials, HDR targets if supported, `PMREMGenerator`, shadow maps, `EffectComposer` or explicit render graph. Pass sequence: shadow/probe updates -> geometry and opaque direct lighting -> reflection/GI approximations -> transparency/volumes with correct depth -> linear sample accumulation -> optical/compositing effects with correct domain -> tone map/output conversion -> encode. Adjust dependencies for effects that require different ordering. Use appropriate depth and normal buffers, contact shadows and AO, optional SSR and temporal stabilization. Raster accumulation reduces aliasing or integrates motion/optics; it does NOT compute missing bounce light. Raster is often best for animated foliage, crowds, oceans and volumes until path tracer supports those features.

### I.3 Progressive WebGL2 path tracer (research and integration gate)

Evaluate [Erich Loftis Three.js PathTracing Renderer](https://github.com/erichlof/THREE.js-PathTracing-Renderer) as a WebGL research candidate. [three-gpu-pathtracer](https://github.com/gkjohnson/three-gpu-pathtracer) deprecated its WebGL backend and newer releases remove it; use only a specifically tested older WebGL release/fork if maintenance and security are acceptable, never install latest expecting WebGL. [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) is a BVH building/query candidate, not itself a full renderer. Check exact license and version compatibility. Do not mandate unverified integrations.

Implementation tasks: pack triangle geometry/material/texture data into GPU-accessible structures; build/refit BVH for transforms, update/rebuild for deformation when required; implement camera rays, hit/intersection, physically motivated BSDF evaluation and sampling, direct light sampling, multiple importance sampling where practical, multiple bounces, Russian roulette, environment sampling, refraction and emission; accumulate linear radiance into float/half-float render targets; reset when camera, scene time, geometry, material or lights change. Validate with Cornell-box-style diffuse bounce, metallic reflections, glass/refraction, HDRI, emissive lights, textured mesh and shadow tests. Check alpha foliage, skeletal animation, instancing, custom ocean shaders, volumetrics and displacement individually; support differs substantially from raster. Use scene state at each shutter sample; never accumulate unrelated animation frames as if static. For moving shots either integrate independent sub-time samples into the target frame or use validated motion-aware methods. Denoising must be measured for detail loss and temporal flicker. Track noise/convergence and sample counts; no fixed sample count guarantees fidelity. Only enable path tracing in production for passed feature combinations; otherwise use validated raster or depth/occlusion-correct hybrid compositing. Do not market a hybrid as full-scene path tracing.

### I.4 Quality profiles and performance

Preview: fast raster, proxies only clearly marked. Lookdev: full material fidelity, stable shadows, 720p or shot crop. Final raster: requested resolution, initial 8–16 spatial/temporal samples benchmarked; Final path trace: start 32–128 samples per pixel on approved static or dynamic configurations, increase until convergence/quality gate or approved budget. These are starting ranges. Measure real render time, GPU memory, shader compile, BVH update, asset size, texture usage and encoding. Estimate `renderSeconds = frames × samples × measuredSecondsPerSample + overhead`; for 60 s at 24 fps and 64 samples, 92,160 sample renders; at 0.1 s/sample that is 2.56 hours plus overhead, not a prediction. Use instancing, LODs, frustum culling, texture compression, mesh merging by material, shader reuse, render-target pooling and checkpoints. Never optimize away required visual evidence.

## 11. Construction J — physical camera, cinematography, color and audio

Camera model: sensor dimensions, focal length, FOV, aperture/f-number, focus distance, shutter time/angle, frame rate, exposure, white balance, position and orientation. For sensor height h and focal length f, vertical FOV = 2 atan(h/(2f)); shutter duration = shutterAngle/360/fps. Three.js `PerspectiveCamera` covers projection, not a complete exposure or lens simulator. Implement DOF through ray sampling or depth-aware approximation, shutter integration using deterministic sub-time samples; correct clipping, aspect, rolling shutter only if appropriate, subtle lens distortion, optional physically motivated lens flare. Do not add noise, vignette and exaggerated DOF to every shot.

Cinematography: establish geography with a wide shot; use medium/close-up to tell story; depth layering, blocking, parallax, negative space, scale cues and visual hierarchy. Select lens based on framing and real camera placement, not arbitrary zoom. Starting choices: 24–35 mm for establishing, 35–50 mm for observational and 70–100 mm for detail on full frame; adapt to subject. Tripod, dolly, crane, tracking car, handheld and gimbal use distinct acceleration, damping and stabilization constraints. Avoid impossible camera moves, uniform robotic speed, constant orbit and excessive shake. Maintain continuity, screen direction, exposure and motivated cuts. Historical documentary reconstructions can use modern virtual camera perspectives but must not present them as actual historical footage.

Color pipeline: linear-sRGB working space in standard Three.js; decode color textures, keep non-color textures untransformed, linear HDR intermediate and accumulation, chosen tone mapping (AgX/ACES approximation or supported option), apply output transform once. `OutputPass` handles output color conversion/tone mapping for applicable composer pipeline; check pass domains. ACESFilmicToneMapping is not by itself a complete ACES workflow. Establish neutral photographic baseline, calibrate highlights/shadows and white balance; only then apply restrained grade. Test reference colors and gray ramps. Define output SDR Rec.709/sRGB handling explicitly, verify conversion and video tags rather than assuming display pixels equal video signal. Keep HDR/linear intermediates when feasible.

Sound and delivery: licensed environmental ambience (waves, birds, wind, traffic), foley, narration and music; sync to action and respect distance/perspective. Distinguish documentary fact and reconstruction in captions/description. Export deterministic frame sequence, optional diagnostic passes (depth, normal, material ID, motion vectors, shadow, variance), then FFmpeg to H.264 MP4 with appropriate pixel format, color metadata and audio. Confirm frame count, duration, resolution, FPS, audio sync and no corrupted frames via ffprobe and playback. Save a clean master and credits. No soundtrack without compatible rights.

## 12. Construction K — embedded visual verification and production gates

### K.1 Evidence-based reviews

Integrate screenshot capture and comparison into the engine/CI, not a separate optional afterthought. Render same camera, framing, time and exposure before/after. Produce neutral material balls, asset turntables, hero close-ups, six representative frames per shot plus a short clip at normal speed and slow motion. Include beginning/end, peak action and camera/lighting extremes. Reviewer sees references, anonymized A/B candidates and criteria, not author claims. Where exact reference views are available, compare landmarks/silhouette/depth/color patches; SSIM/LPIPS may be diagnostic only for aligned appropriate images, not photorealism certification. Automated checks catch missing textures, invalid geometry, out-of-range values, frame gaps, NaNs, clipping, shader errors, contact/slip issues and motion discontinuities. Visual reviewers must inspect actual pixels and motion; no scores from source code alone.

| Category | Weight | Evidence |
|---|---:|---|
| Geometry and scale | 12 | silhouette overlay/measurements, close-ups |
| Surface and materials | 12 | calibrated turntables, multi-light renders |
| Texture/detail | 8 | crops, UV and repetition inspection |
| Environment/vegetation/terrain | 12 | reference comparisons, depth and scale |
| Lighting/GI/shadows/reflections | 15 | matched light, contact and reflection tests |
| Color/exposure | 7 | gray/color references and output checks |
| Water/physics | 10 | motion clip, contact and simulation evidence |
| Character/object motion | 8 | gait/wheel/rigging and continuity |
| Camera/composition | 7 | focal-length/framing and motion review |
| Atmosphere | 5 | depth haze, scattering, clouds |
| Temporal stability | 4 | frame sequence and playback |

Score 0–10 per applicable category; weighted mean normalized over applicable weights. Proposed release policy: ≥9 overall, no category below 8, no critical or major visible defects, all technical/license checks pass. Numerical scores are subjective, calibrated with examples; they cannot override obvious defects. A missing test is `not evaluated`, not `N/A` or a pass. Separate verified documentary facts and estimates. Review budget: at most 3 targeted correction cycles initially, fix 1–2 highest-impact causes per iteration, re-render matching evidence, regress shared systems. On limit exhaustion report blocked/quality-limited rather than lowering the gate silently.

### K.2 Gate sequence

| Gate | Owner | Required evidence |
|---|---|---|
| G0 Intake | L0 | script, constraints, budget, deliverables |
| G1 Evidence | S01/S02, L2 | reference dossier, license approval, uncertainty ledger |
| G2 Architecture | L1 | baseline, renderer capability matrix, DAG, tests |
| G3 Asset | specialists + independent review | geometry, scale, material and turntable evidence |
| G4 World | L2 | assembled scene, terrain/lighting/atmosphere checks |
| G5 Motion | L1/L2 | deterministic simulation, camera and short playback |
| G6 Lookdev | L2 | neutral and graded comparison, defect report |
| G7 Final render | S19/S21 | frame completeness, actual GPU/render timings, no silent fallback |
| G8 Release | L0 + human as required | independent pass, license credits, final MP4, limitations |

Defect contract: shot/frame/time, screenshot or clip path, reference ID, category, severity, observed symptom, suspected cause (label as hypothesis), owner, proposed fix, before/after evidence and reviewer status. Critical = invalid/legal/major physical or visual failure; major = obvious defect at normal playback; minor = nonblocking small issue documented. No self-approval. If reviewer cannot inspect a clip, G5/G8 remain open.

## 13. Implementation work packages and dependency plan

| Phase | Construction scope | Implementation tasks | Exit evidence |
|---|---|---|---|
| P0 Baseline | A/I/K | inspect repo, pin Three.js, check browser WebGL2, create fixtures, adapter/model discovery, render old shots | actual baseline and capability report |
| P1 Asset foundation | B/C/D/E | source adapters, license manifest, local cache, GLB loader/validator, material registry, neutral light | accepted palm/house/car/material swatches |
| P2 Rendering baseline | H/I/J | color, HDR, PMREM, shadows, physical camera, deterministic raster export | diffuse/glossy/transparent benchmarks and 5s clip |
| P3 Environment | F/G | terrain import, ground blends, vegetation, building modules, water, cars/ships | small coast scene, car motion and ship motion |
| P4 Advanced simulation | G/H | physics coupling, atmosphere, volumetrics, fluid motion, temporal QA | documented approximations and clips |
| P5 Path tracing pilot | I | choose pinned WebGL candidate, static integration, BVH, material parity, animated feature tests | convergence and support matrix; go/no-go per shot |
| P6 Production integration | A/J/K | orchestrator DAG, worktrees, review bundles, frame queue, encoding, credits | end-to-end 10–20s pilot with all gates |
| P7 Scale | all | full Anyer or other documentary, regression tests, cost/quality tuning | final video and evidence, no unresolved blockers |

Dependencies: P0 before all; P1 + P2 before P3; P3 before P4; P5 can run in parallel after P2 with isolated fixtures and GPU queue; P6 uses P1–P4 and only approved P5 features. Do not block useful raster production indefinitely on experimental path tracing. Run benchmarks in small scenes first; avoid full-environment rewrites without evidence.

## 14. Benchmark suite and scene recipes

1. Neutral PBR calibration: gray/white/black, diffuse and metallic spheres, glass, textured wood, directional/HDR light, exposure ramp.
2. Indoor Cornell-style room: indirect light/color bleeding, soft shadows, emissive panel and reflective object.
3. Vehicle: accurate car, weathered asphalt, wheel contact, paint and reflection, drive/brake/turn and tracking shot.
4. Marine: wooden ship, sail cloth/rigging, buoyancy and wakes, near/far water and sky.
5. Natural: one coconut palm, multilayer ground, wind, leaf transmission, shade; scale to many plants after passing.
6. Architecture: one historical house, roof tiles and aged plaster, openings, shadows and scale; validate under direct and overcast lighting.
7. Terrain: real elevation crop, irregular mountain silhouette, vegetation transitions, atmospheric depth.
8. Fluid/volumes: flood/surge, foam/spray, smoke/ash, temporal consistency and limitations.
9. Characters: full-body walking, skin close-up, cloth and contact; no identity inconsistencies.
10. Integrated Anyer: use the user-provided screenshot for layout inspiration only. Research actual location/era; start with one house, palm, coastal ground and water, validate separately; expand to village and ships, recreate matching original framing for comparison, then choose a deliberate establishing camera. No modern coastline asserted as 1883 truth.

For each benchmark store reference pack, fixed camera, scene state, seed, renderer/profile, version hashes, expected technical checks, baseline PNGs and a motion clip where applicable. Record actual performance and visual defects. Avoid scoring static geometry as proof of dynamic realism.

## 15. Suggested repository layout and commands

```text
AGENTS.md                        # constitution and routing
standards/                       # this guide, source policy, quality rubric
orchestration/                   # runtime adapters, DAG, state, task contracts
src/
  reference/  assets/  geometry/  materials/  textures/
  geo/  environment/  vegetation/  architecture/
  vehicles/  ships/  characters/  physics/  fluids/  volumes/
  lighting/  atmosphere/  camera/  animation/  color/
  render/raster/  render/pathtrace/  render/shared/
  pipeline/  verification/  export/
assets/manifests/                # licenses, provenance, local cache pointers
references/                      # licensed files or URL/metadata dossiers
benchmarks/  tests/  scripts/    # reproducible fixtures and test commands
runs/<run-id>/                   # state, logs, screenshots, clips, reports
output/                          # final media and credits
```

Suggested commands to implement (not currently available): `studio doctor`, `studio init`, `studio plan <brief>`, `studio assets verify`, `studio benchmark <name>`, `studio render <shot> --backend raster|pathtrace`, `studio review <run>`, `studio resume <run>`, `studio export <run>`. Provide npm equivalents and CI scripts. `doctor` checks local model routing, browser, WebGL2 extensions, GPU access, dependencies, licensed assets, ffmpeg and output permissions. Render locally from cached dependencies. No secret tokens in manifests or logs.

## 16. Permanent instruction for the orchestrator

Read `AGENTS.md`, this handbook and existing architecture. Identify user goal, authorized scope, costs and output. Run doctor and baseline; use real photo/video/data references and licensed asset searches. Create a dependency graph of only required specialists. Dispatch affordable validated workers using configured aliases, leaders for critical planning and independent review. Require artifact contracts, worktree isolation and reproducible evidence. Implement one verified construction layer at a time; compare matched renders and correct root causes. Use WebGL2 only; choose renderer per shot based on verified support, not ambition. Never silently substitute flat imagery, primitive hero assets, unlicensed models or unsupported rendering. Escalate material conflicts, unknown history, unavailable model IDs and budget limits. Finish with actual MP4, reference/asset manifests, credits, scene and render configuration, test and visual reports, timings, changes and limitations. A successful code execution is not photorealism. A plausible still does not establish realistic motion. Final release requires independent review and actual rendered evidence.

## 17. Technical sources and verification notes

- Three.js [WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer), [MeshPhysicalMaterial](https://threejs.org/docs/pages/MeshPhysicalMaterial.html), [Color Management](https://threejs.org/manual/pages/color-management.html), [OutputPass](https://threejs.org/docs/pages/OutputPass.html), [GPUComputationRenderer](https://threejs.org/docs/pages/GPUComputationRenderer.html), [physics](https://threejs.org/manual/pages/physics.html).
- Khronos [glTF specification](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html), [glTF Validator](https://github.com/KhronosGroup/glTF-Validator).
- Pharr, Jakob and Humphreys, [Physically Based Rendering](https://pbr-book.org/), rendering theory and reference implementation (not the production renderer).
- [Erich Loftis WebGL path tracer](https://github.com/erichlof/THREE.js-PathTracing-Renderer), [three-gpu-pathtracer WebGL deprecation announcement](https://github.com/gkjohnson/three-gpu-pathtracer/issues/779), [release notes](https://github.com/gkjohnson/three-gpu-pathtracer/releases), [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh).
- [Rapier](https://rapier.rs/), [COLMAP](https://github.com/colmap/colmap), [glTF Transform](https://gltf-transform.dev/), [FFmpeg](https://www.ffmpeg.org/).
- Official license/data pages linked in Section 4. Specific asset availability, commercial rights and API limits must be validated at acquisition time.

**Verification boundary:** Official documentation, data and licensing sources were consulted for the main technology choices and source policies. This is a proposed architecture/handbook, not an audit of the actual repository or a working implementation. No model alias, exact runtime model pricing, hardware capability, path tracer compatibility, benchmark score, render time or historical scene accuracy has been tested. The user supplied the model routing labels; the Claude worker variant, initial concurrency, gate thresholds, sample settings, role split and phased implementation are design choices for review. Some linked supplemental providers were not individually inspected in this research run. Verify their current terms before acquisition. No paid services were activated, no repository was modified and no actual video was generated.

## 18. Construction L — end-to-end video production workflow

Use `production/workflow.json` as the dependency graph and `production/tools.json` as the local/free-first registry. Three.js + WebGL2 remains the exclusive source of final 3D imagery. Tools outside the renderer may edit, mix, encode, and optionally enhance rendered media; never substitute generated imagery for the verified scene. Preserve the immutable source frame sequence and original render settings.

### Pre-production and editorial
- Define the audience, promise, story beats, fact/fiction boundary, runtime, aspect ratio, language, FPS and delivery format. Build a claim-to-source table for documentary statements.
- Create a shot ledger: shot ID, start/end frame, action, camera/lens, world references, asset list, lighting, sound cues, continuity constraints, intended emotional beat and acceptance criteria. Build a timed animatic with placeholder voice; confirm narration fits before high-cost rendering. Use an ordinary JSON timeline or OpenTimelineIO if supported; use Kdenlive for manual review/editing. Avoid excessive cuts, camera moves, transitions, effects or fake documentary footage.
- Use low-resolution raster proxies for edit and camera review, then lock shots. Render representative beginning/middle/end frames and a 2–5 second motion segment including the highest-risk effects. Independent visual reviewer must see actual evidence. Fix geometry, materials, simulation and light upstream before grading or enhancing.

### Production and post
- Assign existing construction skills by the shot DAG. Lock reference, asset, world, motion, lookdev and render gates. Frame-index simulation and shutter samples; cache assets and simulation by content hash, invalidate downstream outputs when inputs change. Keep shot boundaries and consistent frame numbering; record shader versions, device, seeds and color transform.
- Render approved shots to original lossless frames (PNG or EXR where the pipeline supports it). Record actual output transfer function, primaries and range. Never label an unverified source as Rec.709 or apply duplicate tone mapping. Compose only after confirming the output pipeline.
- Produce separate dialogue, ambience, Foley, effects and music stems in 48 kHz WAV where practical. Prefer a recorded or rights-cleared voice; local Kokoro or Piper are optional after verifying the chosen voice/model rights and language quality. Use Audacity or FFmpeg for cleanup; whisper.cpp for captions, not factual validation. Obtain explicit rights for voice cloning and music. Use Freesound/Commons only after item-level license review.
- Use optional enhancement only after a native-render baseline. Prefer more accurate source rendering, sampling and resolution over invented detail. Video2X/Real-ESRGAN can upscale, RIFE can interpolate; evaluate on short segments with foliage, thin rigging, reflections, smoke, moving faces and water. Never interpolate across edits. Avoid soap-opera cadence for a 24 fps cinematic master. Maintain original audio timing and frame duration. Compare at matched output resolution and playback speed; reject hallucinated details, texture flicker, geometry warping, double edges, temporal ghosting, inconsistent faces or fake historical details. If worse or unverified, bypass and record why.
- Lock edit, review captions, maintain separate master and delivery derivatives. For SDR YouTube-style delivery, a confirmed Rec.709 output with H.264/yuv420p and AAC is a reasonable configurable default; preserve original cadence and aspect ratio. Do not silently crop vertical variants. Loudness target is project-specific; -14 LUFS integrated and -1 dBTP are suggested starting values, not platform requirements. Use measured two-pass loudness when applicable.
- Require full decode, duration/frame-count checks, A/V sync, caption review, license manifest, technical report and independent playback review. Use VMAF/SSIM only for matched reference compression comparisons; neither proves realism. Review on a normal screen at native playback speed, and inspect hard cuts and high-motion regions. Deliver only actual files. Do not upload without authorization.

### Agent roles and handoffs
Chief orchestrator owns brief, dependencies, budget and final delivery; technical director owns reproducibility and renderer compatibility; visual director independently approves picture and motion. Assign editorial to Claude worker, local tooling and QC to Codex worker, references and independent review to Antigravity worker (use configured aliases only after resolution). Audio/rights review should not be solely the builder. Start with at most three concurrent workers and avoid parallel GPU-heavy render/enhancement jobs on one device. Use task contracts, scoped context packets and the learn skill for verified failures. Track actual cost and compute; open-source software does not eliminate hardware or electricity costs.

### Evidence contract
Use `templates/production.json` and `production/workflow.json`. Every stage records status, inputs, output paths, hashes where useful, exact tool/version/model, command, reviewer, evidence and blockers. Candidate or blocked is not passed. The agent must not invent a render, approval, transcript, license or benchmark. This is a workflow spec; the target repository must implement the renderer and any automation.

## 19. Construction M — open-source video production tools

Tool registry: `production/tools.json`. Official project links below are discovery references, not blanket commercial permissions. Pin versions and model hashes, inspect licenses/voice cards, verify installed binaries and required GPU support, and use only approved local packages. No automatically downloaded executables or paid APIs. A missing optional dependency means use the native fallback; a missing required dependency blocks delivery.

| Tool | Production purpose | Fallback |
|---|---|---|
| [FFmpeg](https://ffmpeg.org/ffmpeg-filters.html) / [ffprobe](https://ffmpeg.org/ffprobe.html) | Encode, probe, filter, audio and technical QC | Block automated export if unavailable |
| [Kdenlive](https://kdenlive.org/) / [OpenTimelineIO](https://github.com/AcademySoftwareFoundation/OpenTimelineIO) | Editorial, shot interchange | JSON shot timeline + FFmpeg |
| [Audacity](https://www.audacityteam.org/) | Audio cleanup and mixing | FFmpeg filters or manual recording |
| [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) / [Piper](https://github.com/OHF-Voice/piper1-gpl) | Optional local TTS | Rights-cleared human narration |
| [whisper.cpp](https://github.com/ggml-org/whisper.cpp) | Local speech captions | Script-based captions + manual alignment |
| [Video2X](https://github.com/k4yt3x/video2x) / [Real-ESRGAN](https://github.com/xinntao/Real-ESRGAN) | Optional super-resolution | Native render or ordinary scaler |
| [RIFE](https://github.com/hzwer/ECCV2022-RIFE) | Optional intermediate frames | Native output cadence |
| [VMAF](https://github.com/Netflix/vmaf) | Compression quality regression | Visual review + decode and matched SSIM |
| [OpenColorIO](https://opencolorio.org/) | Optional color transforms | Existing verified Three.js color pipeline |

### Example reproducible commands
Run from the target project's working directory; examples require existing inputs and a compatible FFmpeg build. Inspect `ffmpeg -version`, `ffmpeg -encoders`, and `ffmpeg -filters` first. Do not overwrite masters; `-n` refuses existing outputs.
```sh
ffprobe -v error -show_streams -show_format -of json master.mp4
ffmpeg -v error -xerror -i master.mp4 -map 0:v:0 -map '0:a?' -f null -
# Example: zero-based contiguous PNGs; already display-transformed Rec.709 source only.
ffmpeg -n -framerate 24 -start_number 0 -i frames/%06d.png -i mix.wav -map 0:v:0 -map 1:a:0 -c:v libx264 -crf 18 -preset slow -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -movflags +faststart delivery.mp4
# Loudness analysis only; use measured values for second pass.
ffmpeg -i mix.wav -af loudnorm=I=-14:TP=-1:LRA=11:print_format=json -f null -
```
Color metadata is not a color conversion; ensure the input transform and RGB-to-YUV conversion are appropriate before tagging. Check frame and audio duration rather than using -shortest to hide mismatch. The video enhancement CLI differs by version; read installed help and record the actual invocation rather than copying an unverified command.

### Release and budget defaults
Suggested short test: 3 seconds, native 24 fps, 720p preview, one matched 1080p crop/segment, review before 1080p final. Prefer local software and no paid services; track actual render and post times and disk space. Benchmark Apple Silicon/Windows/Linux hardware independently; Vulkan/CUDA/model support is not guaranteed. License terms for code, weights, audio, assets and adapters differ. Record commercial-use basis, attribution, source URL, version/hash, and any restrictions in the asset manifest. Never use an ambiguous voice or noncommercial media for a monetized release.
