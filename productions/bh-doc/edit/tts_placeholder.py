"""Placeholder narration for the BH-EDIT-01 animatic (NOT the final voice track).
Synthesises every line of ../narration.json with local Kokoro (kokoro-onnx, voice am_michael),
writes animatic/<id>.wav (git-ignored) and records the measured duration of each file back into
narration.json (duration_s, end_s, wav, wav_sha256). Model files are referenced in place, never copied.
usage: python edit/tts_placeholder.py [--check]   (--check re-measures nothing, only prints the timing table)"""
import hashlib, json, sys, wave
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
NARR = HERE / "narration.json"
cfg = json.loads(NARR.read_text())
FPS = 24

if "--check" not in sys.argv:
    import numpy as np, soundfile as sf
    from kokoro_onnx import Kokoro
    k = Kokoro(cfg["tts"]["model"], cfg["tts"]["voices"])
    (HERE / "animatic").mkdir(exist_ok=True)
    for ln in cfg["lines"]:
        samples, sr = k.create(ln["text"], voice=cfg["voice"], speed=cfg["speed"], lang="en-us")
        p = HERE / "animatic" / f"{ln['id']}.wav"
        sf.write(p, samples, sr, subtype="PCM_16")
        ln["wav"] = f"animatic/{ln['id']}.wav"
        ln["sample_rate"] = sr
        ln["duration_s"] = round(len(samples) / sr, 3)
        ln["wav_sha256"] = hashlib.sha256(p.read_bytes()).hexdigest()
        # leading/trailing near-silence (|x| < 1% FS) so the report can show audible vs file extent
        a = np.abs(samples) > 0.01
        idx = np.nonzero(a)[0]
        ln["lead_silence_s"] = round(idx[0] / sr, 3)
        ln["trail_silence_s"] = round((len(samples) - 1 - idx[-1]) / sr, 3)
    for ln in cfg["lines"]:
        ln["start_frame"] = round(ln["start_s"] * FPS)
        ln["start_s"] = ln["start_frame"] / FPS
        ln["end_s"] = round(ln["start_s"] + ln["duration_s"], 3)
    import importlib.metadata as md
    cfg["tts"]["versions"] = {"kokoro-onnx": md.version("kokoro-onnx"), "onnxruntime": md.version("onnxruntime"),
                              "soundfile": md.version("soundfile"), "numpy": md.version("numpy")}
    NARR.write_text(json.dumps(cfg, indent=1, ensure_ascii=False) + "\n")

prev = None
for ln in cfg["lines"]:
    gap = "" if prev is None else f"  gap_to_prev={ln['start_s'] - prev['end_s']:+.2f}s"
    print(f"{ln['id']} {ln['start_s']:6.2f}-{ln['end_s']:6.2f} ({ln['duration_s']:.2f}s) {','.join(ln['shots'])}{gap}")
    prev = ln
