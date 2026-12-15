#!/bin/sh
# Re-synthesize narration lines with the speech rates recorded in narration.json. Usage: sh make_voice.sh OUT_DIR
HERE=$(cd "$(dirname "$0")" && pwd)
python3 - "$HERE/narration.json" "$1" <<'PY'
import json, subprocess, sys
d = json.load(open(sys.argv[1]))
for i, l in enumerate(d['lines']):
    subprocess.run(['espeak-ng', '-v', 'en-gb', '-s', str(l['wpm']), '-p', '38', '-g', '4', '-w', f"{sys.argv[2]}/vo_{i+1:02d}.wav", l['say']], check=True)
PY
