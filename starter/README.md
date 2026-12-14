# Executable calibration starter

Three.js r170 is pinned for reproducibility. This scene is a diagnostic light stage, not a demonstration of photographic realism. Grey dielectric, chrome, transmission glass, an illustrative color chart, a neutral reference patch, floor and contact shadows. By default lighting is a synthetic RoomEnvironment; use a licensed local photographic .hdr for real HDRI tests. The transmission shader is a raster approximation; transparent shadows, caustics and multi-bounce GI are not implemented.

## Setup
From root, with Python 3.10+ and Node LTS:
```bash
npm install
python -m pip install -r requirements-dev.txt
python -m playwright install chromium
npm run check
python -m unittest discover -s tests -v
```
Install FFmpeg separately (libx264 and zscale required for the supplied encode script). Verify with ffmpeg -filters and ffmpeg -encoders. To view: npm run serve, open http://127.0.0.1:8000/starter/.

## Render, compare and encode
```bash
python scripts/render_starter.py --seconds 0.041667 --out runs/one
python scripts/render_starter.py --seconds 1 --variant overexposed --out runs/before
python scripts/render_starter.py --seconds 1 --out runs/after
python scripts/image_qc.py runs/before --out runs/before-qc.json
python scripts/image_qc.py runs/after --out runs/after-qc.json --static
python scripts/render_starter.py --seconds 10 --fps 24 --motion --out runs/shot
python scripts/image_qc.py runs/shot --out runs/shot-qc.json
python scripts/encode_starter.py runs/shot output/starter.mp4
```
Use --software for headless software WebGL2. Use --hdri /assets/local/sky.hdr to load an actual HDRI downloaded with the asset script. Never silently fall back if that file fails. For an explicit numerical gate, pass --limits starter/qc-limits.example.json after calibrating limits for this scene. Sharpness depends on resolution and framing; grey balance depends on the illuminant. Inter-frame difference is only a flicker gate for stationary, unchanging imagery. The deliberate overexposure variant is a diagnostic A/B, not proof of improvement on a production scene. Reference comparison requires matched viewpoint, timing, crop and display transform; arbitrary photographs require human visual analysis.

## Evidence
Use actual captures, QC reports, ffprobe and full playback review. Record software/device, source HDRI license and render settings. Never approve a lesson until an independent reviewer inspects the actual evidence. Run state may be blocked if dependencies are missing.

CI: `.github/workflows/validate.yml` checks the package on pushes and PRs; the manual workflow input `full_video` runs the ten-second software-WebGL2 pilot. Download calibration-evidence from the actual successful run. See `starter/validation-status.md` for verified and blocked checks. No independent review is implied by CI success.
The full-video job uses the selected 1k Poly Haven HDRI and records its license manifest. If source download fails, the job is blocked rather than silently substituting synthetic lighting. The regular smoke test uses synthetic RoomEnvironment lighting.

Exposure calibration: use `--calibrate` on a short stationary corrected clip; it records measured grey ROI luma and exposure in `calibration.json` and locks that exposure. Use `--exposure` with that exact value for the overexposed negative test (8× internally) and moving shot. The studio and photographic HDRI are calibrated separately. The HDRI mode includes a GroundedSkybox and shadow-only ground; the studio retains the neutral floor. Sun intensity 1.2 and environment intensity 0.6 are proposed starts; no claim of matching the sun to the photo yet.

Rooftop look-development revision: uses a 2K HDRI in CI, estimated 1.8 m ground projection height and camera height, no extra hard sun for the reported overcast scene, a physical chart stand, and soft approximate contact decals. A projected skybox is not actual rooftop geometry; off-center camera motion can still cause parallax distortion. One-frame QC explicitly skips flicker; use three frames for a temporal check. Recalibrate after lighting or camera changes. The previous review's 0.64 / 0.47 and 1.0 / 0.46 values were for the prior commit, not this new revision.

Open-field revision: the prior rooftop passed numeric checks but failed visual review due to a flattened facade, weak contact and milky glass. CI now selects the 4K CC0 `lythwood_field` HDRI. The projection center is fixed to the baseline camera (z=3.8 m, approximate capture height 1.8 m), spheres/board scale to 0.7, and camera excursion is bounded to ~0.27 m. Stronger soft contact decals and clearer raster glass (roughness 0.005, thickness 0.85 local units) are hypotheses to verify, not physical ray-traced caustics. Source: https://polyhaven.com/a/lythwood_field. Recalibrate under the new light. Do not start the scanned-model benchmark until ground and glass visual review passes.

## Field look-development (lens and grass contact)
`--lens` adds depth of field focused on the subjects, a mild vignette, radial colour fringing and seeded film grain. It is off by default so calibration and static flicker checks measure the clean render; calibrate first, then pass the locked `--exposure` with `--lens`. With an HDRI, the spheres settle about 1.4 cm into the ground, a tight occlusion decal sits under each contact, and about 7,400 instanced grass blades surround the contacts. Their colour is sampled from the panorama's own ground band and passes through the same display transform as the projected photo. These are approximations for a calibration scene, not simulated vegetation. The framing aims above the subjects to include the treeline. Example 1080p still:
```bash
python scripts/render_starter.py --software --width 1920 --height 1080 --seconds 0.041667 --lens --exposure <calibrated> --hdri /assets/local/sky.hdr --out runs/still-1080p
```
