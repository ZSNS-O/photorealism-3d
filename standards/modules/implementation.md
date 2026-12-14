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
