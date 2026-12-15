#!/bin/sh
# Rebuild the whole audio deliverable set for ww2-1939-v2 (run from the repository root).
# Needs the Kokoro venv + weights under .local/kokoro (see runs/ww2-1939-v2/audio/evidence.md for the setup commands).
set -eu
PY=.local/kokoro/venv/bin/python
D=films/ww2-1939-v2/audio
$PY -I $D/synth_vo.py       # Kokoro-82M narration, one raw 24 kHz wav per locked line
$PY -I $D/pron_check.py     # phoneme dump vs reference IPA
$PY -I $D/build_stems.py    # dialogue / ambience / effects / music stems (48 kHz, exactly 120 s) + cue manifest
$PY -I $D/mix.py            # ducking + ffmpeg two-pass loudnorm -> mix.wav
$PY -I $D/captions.py       # captions.srt + rule check
$PY -I $D/verify.py         # independent measurements -> verification.json
$PY -I $D/report.py         # evidence.md
