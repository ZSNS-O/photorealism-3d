"""Synthesize narration with Kokoro-82M (Apache-2.0) via kokoro-onnx (MIT).
usage: python tts.py MODEL_DIR   (MODEL_DIR holds kokoro-v1.0.onnx and voices-v1.0.bin)
Writes audio/line_NN.wav and audio/narration-timing.json with measured durations."""
import json, sys
from pathlib import Path
import soundfile as sf
from kokoro_onnx import Kokoro
here = Path(__file__).parent; md = Path(sys.argv[1])
cfg = json.loads((here / "narration.json").read_text())
k = Kokoro(str(md / "kokoro-v1.0.onnx"), str(md / "voices-v1.0.bin"))
out = here / "audio"; out.mkdir(exist_ok=True); timing = []
for i, line in enumerate(cfg["lines"]):
    # Spoken form: help the English G2P with Polish names.
    spoken = line["text"].replace("Wieluń", "Vee-eh-loon").replace("Franciszek Honiok", "Frahn-cheeshek Honiok").replace("Naujocks", "Now-yocks")
    s, sr = k.create(spoken, voice=cfg["voice"], speed=cfg["speed"], lang="en-gb")
    p = out / f"line_{i:02d}.wav"; sf.write(p, s, sr); d = len(s) / sr
    timing.append({**line, "file": p.name, "duration": round(d, 3), "end": round(line["start"] + d, 3), "sr": sr})
    print(f"{i:2d} {line['id']:9s} {d:5.2f}s  {line['start']:6.1f} -> {line['start'] + d:6.1f}")
(out / "narration-timing.json").write_text(json.dumps(timing, indent=1))
for a, b in zip(timing, timing[1:]):
    if a["end"] + 0.4 > b["start"]: print(f"OVERLAP {a['id']} ends {a['end']} next {b['id']} {b['start']}", file=sys.stderr)
