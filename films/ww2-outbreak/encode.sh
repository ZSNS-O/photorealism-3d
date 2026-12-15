#!/usr/bin/env bash
# Encode frames + mix + captions into the draft MP4s and verify by full decode.
# usage: ./encode.sh FRAMES_DIR OUT_DIR
set -euo pipefail
cd "$(dirname "$0")"
FR=${1:-frames}; OUT=${2:-delivery}
N=$(ls "$FR"/*.png | wc -l); [ "$N" -eq 2928 ] || { echo "expected 2928 frames, got $N"; exit 1; }
mkdir -p "$OUT"
M="$OUT/ww2-outbreak-1939-DRAFT.mp4"
ffmpeg -v error -y -framerate 24 -i "$FR/%06d.png" -i audio/mix.wav -i audio/captions.srt \
  -map 0:v -map 1:a -map 2:s -vf "format=yuv420p" -c:v libx264 -preset slow -crf 18 -tune film \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -b:a 192k -af "loudnorm=I=-16:TP=-1.5:LRA=11" \
  -c:s mov_text -metadata:s:s:0 language=eng -metadata title="1939: How the Second World War began (draft)" -movflags +faststart "$M"
ffmpeg -v error -y -i "$M" -map 0:v -map 0:a -vf "subtitles=audio/captions.srt:force_style='FontName=DejaVu Sans,FontSize=15,PrimaryColour=&H00F0F0F0,OutlineColour=&H80000000,BorderStyle=4,BackColour=&H70000000,Outline=5,Shadow=0,MarginV=24'" \
  -c:v libx264 -preset slow -crf 18 -tune film -c:a copy -movflags +faststart "$OUT/ww2-outbreak-1939-DRAFT-captioned.mp4"
for f in "$OUT"/*.mp4; do
  ffmpeg -v error -xerror -i "$f" -f null - && echo "decode ok: $f"
  ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames,width,height,r_frame_rate:format=duration -of csv=p=0 "$f"
  sha256sum "$f"
done
