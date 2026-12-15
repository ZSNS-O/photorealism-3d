#!/bin/sh
# Re-synthesize narration lines with the speech rates recorded in narration.json. Usage: sh make_voice.sh OUT_DIR
python3 - "$1" <<'PY'
import json, subprocess, sys, pathlib
here = pathlib.Path(__file__).resolve().parent if '__file__' in dir() else pathlib.Path('films/ww2-outbreak')
d = json.load(open(here / 'narration.json'))
for i, l in enumerate(d['lines']):
    subprocess.run(['espeak-ng', '-v', 'en-gb', '-s', str(l['wpm']), '-p', '38', '-g', '4', '-w', f"{sys.argv[1]}/vo_{i+1:02d}.wav", l['say']], check=True)
PY
