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
