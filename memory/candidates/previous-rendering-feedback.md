# Unverified lessons from prior production discussion

These are candidate process observations, not approved knowledge or verified root causes. They require a reproducible engine baseline, evidence of the fix, and independent review before promotion to approved JSON lessons.

- The user reported that the procedural coastal village reconstruction still looked artificial. Candidate prevention: validate one reference-based hero asset and one small terrain/water patch before scaling to a full village. Test with matched photo references and multiple angles.
- The earlier browser-render attempt could not fetch Three.js, so actual WebGL output and MP4 were not verified. Candidate prevention: pin and cache dependencies locally; execute a WebGL2 smoke render before promising video delivery. Test offline dependency loading, screenshot capture, frame completeness and FFmpeg export.
- Do not interpret additional geometry, a higher sample count or a cinematic grade as evidence of photographic realism. Candidate prevention: independently inspect actual pixels and motion against real references.

No approved entry is seeded from this discussion. The source screenshots and private conversations are not redistributed in this kit.
