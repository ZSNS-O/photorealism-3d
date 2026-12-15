# What happens if you fall into a black hole — 60 s documentary (DRAFT)

**v3 (current):** 13 shots in 5 chapters, built in `scene/doc.js` with HTML graphics in `scene/overlay.js`:
title → red supergiant → core collapse → supernova → galaxy zoom to Sagittarius A* (labels) → anatomy callouts →
edge-on orbit → disk fly-by → spaghettification at a small black hole → distant watcher with two clocks →
first-person dive with HUD → "event horizon crossed" → interior countdown → singularity end card.
The star, supernova and galaxy scenes are illustrative procedural shaders. Fonts: Inter, JetBrains Mono (SIL OFL).

v2 edit: 8 shots (reveal rising through the disk plane, edge-on orbit, top-down crane, disk fly-by, distant watcher with a probe freezing at the horizon, first-person dive, interior look-back, end), 1920×1080, 24 fps, 1440 frames, rendered with Three.js r170 / WebGL2
(full-screen fragment shader; software WebGL2 via ANGLE SwiftShader in headless Chromium).
Narration: Kokoro-82M (Apache-2.0) voice `am_michael` via kokoro-onnx (MIT). Score: procedural (`score.py`).
No third-party images, models or samples.

**Status: draft, self-reviewed, independent review pending.** Produced in explicit solo mode
(`production/solo-mode.md`). The frames were rendered outside `production_gate.py render` because no independent
preview approval exists, so there is no `render-receipt.json`. Preview and QC reviews are still pending.

## Physics in the shader
- Light paths: exact Schwarzschild photon orbit equation in Cartesian form, `a = -1.5 h² x / r⁵` (rs = 1), RK4.
- Disk: thin, ISCO 3 rs to 16 rs, Novikov–Thorne-like temperature profile, blackbody colour,
  redshift `g = sqrt(1 − 1.5/r) / (1 − Ω L_z)` (Doppler + gravitational), intensity ∝ g³.
- Infalling camera: Lorentz aberration with β = sqrt(rs/r) relative to static observers (free fall from rest at infinity).
- **Illustrative, not simulated:** the view inside the horizon (a shrinking, reddening window to the outside),
  disk turbulence, disk brightness scale, time-compressed orbital motion and the galactic band.

## Reproduce (from this folder)
```bash
npm install                     # at repo root (three 0.170.0)
node render.cjs --out draft-frames --width 1920 --height 1080 --start 0 --end 1440
python tts.py                   # needs kokoro-onnx + soundfile and the model files in tts/ (see tts.py)
python score.py && python mix.py
./encode.sh
```
Model files: `kokoro-v1.0.onnx`, `voices-v1.0.bin` from
https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0

## Known limitations
- Caption timing is proportional to text length, not aligned with speech recognition; pronunciation has not been checked with speech recognition.
- v2 adds whooshes on cuts and a lensed glowing probe (`shots.js`). About 1.5 s of near-black frames just after the horizon crossing (44–45.5 s), while the camera turns.
- Fine concentric disk streaks can shimmer slightly (no temporal supersampling).

## Draft delivery (local, not committed: 300 MB)
`runs/blackhole/delivery/` — `what-happens-inside-a-black-hole-DRAFT.mp4` (soft English captions),
`…-DRAFT-captioned.mp4` (burned captions), `black-hole-60s-share.mp4` (smaller, burned captions).
Verified by the author: full FFmpeg decode, 1440 frames, 1920×1080, 24 fps, 60.0 s, AAC 48 kHz stereo, −14.3 LUFS integrated / −1.5 dBTP.
`production_gate.py check` currently reports BLOCKED (no independent preview review; references are URLs, not local files).
