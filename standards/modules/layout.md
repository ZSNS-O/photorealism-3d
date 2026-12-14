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
