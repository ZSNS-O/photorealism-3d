#!/usr/bin/env bash
# Encode draft frames + mix + captions into the delivery MP4 and verify by full decode.
set -euo pipefail
cd "$(dirname "$0")"
N=$(ls draft-frames/*.png | wc -l); [ "$N" -eq 1440 ] || { echo "expected 1440 frames, got $N"; exit 1; }
mkdir -p delivery
OUT=delivery/what-happens-inside-a-black-hole-DRAFT.mp4
rm -f "$OUT" delivery/master-prores.mov
VF="format=gbrpf32le,zscale=primariesin=709:transferin=iec61966-2-1:matrixin=gbr:rangein=full:primaries=709:transfer=709:matrix=709:range=limited,format=yuv420p"
ffmpeg -v error -framerate 24 -i draft-frames/%06d.png -i audio/mix.wav -i audio/captions.srt \
  -map 0:v -map 1:a -map 2:s -vf "$VF" -c:v libx264 -preset slow -crf 16 -tune film \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv \
  -c:a aac -b:a 256k -c:s mov_text -metadata:s:s:0 language=eng -metadata title="What happens if you fall into a black hole (draft)" \
  -movflags +faststart "$OUT"
# Burned-caption variant for players that hide soft subtitles.
ffmpeg -v error -y -i "$OUT" -map 0:v -map 0:a -vf "subtitles=audio/captions-burn.srt:force_style='FontName=Inter,FontSize=13,PrimaryColour=&H00F0F0F0,OutlineColour=&H80000000,BorderStyle=4,BackColour=&H70000000,Outline=5,Shadow=0,MarginV=12'" \
  -c:v libx264 -preset slow -crf 16 -tune film -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv \
  -c:a copy -movflags +faststart delivery/what-happens-inside-a-black-hole-DRAFT-captioned.mp4
for f in delivery/*.mp4; do
  ffmpeg -v error -xerror -i "$f" -f null - && echo "decode ok: $f"
  ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames,width,height,r_frame_rate -of csv=p=0 "$f"
  sha256sum "$f"
done
