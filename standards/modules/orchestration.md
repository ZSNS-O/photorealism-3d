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
