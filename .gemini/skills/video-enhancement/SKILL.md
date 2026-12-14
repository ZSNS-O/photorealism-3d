---
name: video-enhancement
description: "Evaluate optional local upscaling, denoising and interpolation without harming realism."
---
# video-enhancement
Run from the target repository root. Read AGENTS.md; resolve kit paths relative to its root. Load only relevant task context.

## Procedure
Keep source frames immutable. First fix renderer defects upstream. Compare native baseline with optional Video2X/Real-ESRGAN/RIFE at equal resolution/cadence where applicable. Test short difficult moving clips; inspect flicker, invented detail, ghosting, faces, foliage and water; no interpolation across cuts. Record tool/checkpoint/rights, timing and independent approval or bypass. Do not claim improved realism without evidence.

## On-demand references
- `standards/modules/open-video-tools.md`
- `standards/modules/verification.md`

## Output
Actual artifacts, commands, observed evidence, limitations, reviewer status and compact handoff; do not fabricate results.

## Implementation recipe
```sh
# Baseline scaler (not AI, no invented detail claim)
ffmpeg -n -i native.mp4 -vf scale=1920:1080:flags=lanczos -c:v libx264 -crf 18 baseline-1080.mp4
ffprobe -v error -show_streams -show_format -of json baseline-1080.mp4
```
Test optional Video2X/Real-ESRGAN/RIFE on 2–5 seconds, verify installed CLI and checkpoint rights first. Compare native baseline at same output size, cadence and color pipeline; measure compression/quality only on matched frames. Avoid 2x interpolation by default for cinematic 24 fps. Warped ship rigging, face drift, edge doubling, unstable foliage or foam => reject candidate. Preserve native source and log bypass. Never treat sharpened or hallucinated surfaces as authentic evidence.
