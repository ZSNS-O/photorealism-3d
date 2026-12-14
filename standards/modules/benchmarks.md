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
