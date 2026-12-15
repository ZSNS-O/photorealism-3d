#!/bin/sh
# BH-BUILD-01 proposed render_command (L0 records it in production.json; run only via scripts/production_gate.py render after L2 approval):
#   argv = ["sh", "render.sh"], run from the run dir (productions/bh-doc)
# Renders all 1440 frames at 1920x1080 / 24 fps with render.cjs (Three.js r170 WebGL2 via ANGLE/SwiftShader; 4 parallel browser processes, ranges are
# independent and every frame is deterministic) into frames/ (git-ignored), then encodes the silent video master delivery/video-1080p24-silent.mp4
# (BT.709 matrix, full -> limited range, H.264 yuv420p, crf 14). Audio, captions and final mux belong to the later stages.
# Test hooks (never set by the gate): BH_RANGES="0:24" (space separated start:end_exclusive), BH_FRAMES_DIR, BH_VIDEO.
set -eu
FRAMES="${BH_FRAMES_DIR:-frames}"
VIDEO="${BH_VIDEO:-delivery/video-1080p24-silent.mp4}"
RANGES="${BH_RANGES:-0:500 500:1000 1000:1180 1180:1440}"
mkdir -p "$FRAMES" "$(dirname "$VIDEO")"
pids=""
for r in $RANGES; do
  node render.cjs --out "$FRAMES" --width 1920 --height 1080 --fps 24 --start "${r%%:*}" --end "${r##*:}" > "$FRAMES/log-${r%%:*}.txt" 2>&1 &
  pids="$pids $!"
done
fail=0
for p in $pids; do wait "$p" || fail=1; done
if [ "$fail" -ne 0 ]; then echo "render failed; see $FRAMES/log-*.txt" >&2; exit 1; fi
first="${RANGES%%:*}"
ffmpeg -y -hide_banner -loglevel error -framerate 24 -start_number "$first" -i "$FRAMES/%06d.png" \
  -vf "zscale=min=gbr:rin=full:m=709:r=limited,format=yuv420p" -c:v libx264 -preset slow -crf 14 -pix_fmt yuv420p \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv -movflags +faststart "$VIDEO"
