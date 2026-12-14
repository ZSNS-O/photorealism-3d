## 9. Construction H — illumination, shadows, atmosphere

### H.1 Physical lighting and global illumination

Research time of day, weather, location, direction and softness of sun. Match sky and environment maps. Use HDR radiance maps, PMREM image-based lighting, plausible key lights, emissive geometry and practical light sources. Avoid double-counting sun in HDRI plus directional lighting. Calibrate exposure with gray card/white-black test objects; physical intensity units where supported and document exposure scale. Point/spot attenuation is distance dependent. Light size governs softness. Indoors use visible practical sources and indirect illumination, not excessive ambient light. Evaluate light bounce and color bleeding with path tracing; raster alternatives use lightmaps, probes and screen-space indirect approximations where validated.

### H.2 Shadows, reflections and transparency

Raster: fit shadow frusta to camera/scene, stable cascades for large outdoor worlds, filtered maps/PCSS-style approximation, contact shadows and carefully tuned bias; inspect normal offset, acne, leaks and detached shadows. AO captures local occlusion only. Reflections: PMREM for environment, probes for local regions, planar reflection for flat water, screen-space reflections for visible geometry with fallback when off-screen. Avoid unrealistic reflections from wrong environment or stale probes. Manage transparent sorting, refraction depth and thin vs thick glass; path tracer may have a different supported subset. Validate shadow direction, softness, reflection placement and transmission under motion.

### H.3 Atmosphere

Rayleigh/Mie scattering approximations, depth/height-dependent extinction, coherent sky illumination, cloud shadows, aerial perspective, local fog and mist. Use weather-driven parameters and shared wind/precipitation. In long shots the haze must increase with distance, not overlay the foreground uniformly. Volumetric sampling, light scattering and self-shadowing require quality budgets and temporally stable noise. Underwater use absorption/scattering with depth and suspended material. Never use sepia or fog to hide bad geometry.
