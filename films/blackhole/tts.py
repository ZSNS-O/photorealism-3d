"""Synthesize narration lines locally with Kokoro (Apache-2.0) via kokoro-onnx (MIT).
Writes audio/line_NN.wav and audio/narration-timing.json with measured durations."""
import json, sys
from pathlib import Path
import soundfile as sf
from kokoro_onnx import Kokoro

here = Path(__file__).parent
cfg = json.loads((here / "narration.json").read_text())
k = Kokoro(str(here / "tts/kokoro-v1.0.onnx"), str(here / "tts/voices-v1.0.bin"))
out = here / "audio"; out.mkdir(exist_ok=True)
timing = []
for i, line in enumerate(cfg["lines"]):
    samples, sr = k.create(line["text"], voice=cfg["voice"], speed=cfg["speed"], lang="en-us")
    p = out / f"line_{i:02d}.wav"
    sf.write(p, samples, sr)
    dur = len(samples) / sr
    timing.append({**line, "file": p.name, "duration": round(dur, 3), "end": round(line["start"] + dur, 3), "sr": sr})
    print(f"{i}: {dur:.2f}s  {line['start']:.1f}->{line['start']+dur:.1f}")
(out / "narration-timing.json").write_text(json.dumps(timing, indent=1))
for a, b in zip(timing, timing[1:]):
    if a["end"] + 0.3 > b["start"]:
        print(f"OVERLAP: line ending {a['end']} vs next start {b['start']}", file=sys.stderr)
