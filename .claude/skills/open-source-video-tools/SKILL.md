---
name: open-source-video-tools
description: "Select and validate free local video, audio, editing and enhancement tools."
---
# open-source-video-tools
Run from the target repository root. Read AGENTS.md; resolve kit paths relative to its root. Load only relevant task context.

## Procedure
Read production/tools.json. Choose minimum tools per task, check installed version/help/device, code and checkpoint licenses, commercial use and attribution. Record exact commands and paths; no auto-install, network service or paid API without authorization. Prefer FFmpeg and native renderer; optional tools may be bypassed.

## On-demand references
- `standards/modules/open-video-tools.md`
- `standards/modules/open-assets.md`

## Output
Actual artifacts, commands, observed evidence, limitations, reviewer status and compact handoff; do not fabricate results.

## Tool setup and diagnostic recipe
```sh
node --version
npm install
python -m pip install -r requirements-dev.txt
python -m playwright install chromium
ffmpeg -version
ffmpeg -filters
ffmpeg -encoders
```
Use local FFmpeg with zscale and libx264 for the supplied starter encode. Verify Kdenlive, Video2X, voice checkpoints and other optional programs separately; do not install them by default. Prefer the native render over upscalers. Missing tool: report exact missing binary and either use permitted fallback or block. Record actual version and license; verify model weights separately. Download one selected asset through scripts/fetch_asset.py and preserve original.
