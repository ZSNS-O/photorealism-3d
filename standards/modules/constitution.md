## 1. System constitution

1. Three.js is the authoritative scene graph; WebGL2 and GLSL are the final 3D rendering interface. JS/TS and WASM support physics, data, tooling and asset generation. No Blender, Unreal, Unity, WebGPU, external offline renderer or AI-generated video as a replacement for rendering. Local asset preparation and encoding utilities may run outside the browser; FFmpeg may encode frames, not generate the 3D world.
2. Reference and asset first: acquire a fitting scan or professional mesh before building a complex hero object from primitives. Procedural geometry is valid when reference-based and visually adequate; it is especially useful for terrain, parametric structures, scene distribution, variation and background assets.
3. Rasterization is the reliable baseline; path tracing is a capability-gated WebGL2 backend, not an unconditional dependency. Never mislabel AO, IBL or accumulated raster samples as full global illumination.
4. Separate world state, simulation, scene assembly, rendering and encoding. Both renderers consume the same canonical scene state and material semantics.
5. Preserve existing functionality and user changes. Inspect the repository, establish baseline images and benchmark before changing it. Prefer bounded PRs and shared improvements over scene-specific hacks.
6. Default to reproducible local resources, lock dependencies, cache permitted assets, fail clearly on missing files, record provenance and verify licenses. No paid downloads, external upload of private references, or destructive operations without approval.
7. Deliver actual rendered frames, actual tests, and explicit blockers. No fabricated scores, download links, timings, or historical details.
