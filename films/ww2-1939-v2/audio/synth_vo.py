"""Synthesize the locked narration lines with Kokoro-82M (local weights, offline).
Run with the kokoro venv:  .local/kokoro/venv/bin/python -I films/ww2-1939-v2/audio/synth_vo.py [--speed ID=VAL ...]
Reads  films/ww2-1939-v2/audio/lines.json
Writes runs/ww2-1939-v2/audio/wav/<id>.raw.wav (24 kHz mono, untrimmed), <id>.json (phonemes, token timestamps)
"""
import json, os, sys, hashlib, warnings
from pathlib import Path
warnings.filterwarnings("ignore")
os.environ["HF_HUB_OFFLINE"] = "1"
import numpy as np, soundfile as sf, torch
from kokoro import KModel, KPipeline

ROOT = Path(__file__).resolve().parents[3]
KDIR = ROOT / ".local/kokoro/hf"
OUT = ROOT / "runs/ww2-1939-v2/audio/wav"
OUT.mkdir(parents=True, exist_ok=True)
cfg = json.load(open(ROOT / "films/ww2-1939-v2/audio/lines.json"))
over = {}
for a in sys.argv[1:]:
    k, v = a.split("="); over[k] = float(v)

torch.set_num_threads(4)
SEED = 1939   # seeded, but the decoder output still varies slightly run to run (measured; see evidence.md section 12)
model = KModel(repo_id="hexgrad/Kokoro-82M", config=str(KDIR / "config.json"), model=str(KDIR / "kokoro-v1_0.pth")).eval()
pipe = KPipeline(lang_code=cfg["lang_code"], repo_id="hexgrad/Kokoro-82M", model=model)
voice = str(KDIR / "voices" / f"{cfg['voice']}.pt")
for l in cfg["lines"]:
    speed = over.get(l["id"], l["speed"])
    assert 0.9 <= speed <= 1.15, (l["id"], speed)
    torch.manual_seed(SEED)
    chunks = []
    meta = []
    for r in pipe(l["kokoro_text"], voice=voice, speed=speed, split_pattern=None):
        chunks.append(r.audio.numpy())
        meta.append({
            "graphemes": r.graphemes, "phonemes": r.phonemes,
            "tokens": [{"text": t.text, "phonemes": t.phonemes, "start_ts": t.start_ts, "end_ts": t.end_ts} for t in (r.tokens or [])],
        })
    audio = np.concatenate(chunks).astype(np.float32)
    sf.write(OUT / f"{l['id']}.raw.wav", audio, 24000, subtype="FLOAT")
    json.dump({"id": l["id"], "speed": speed, "n_chunks": len(chunks), "chunks": meta}, open(OUT / f"{l['id']}.json", "w"), ensure_ascii=False, indent=1)
    print(l["id"], "speed", speed, "chunks", len(chunks), "raw_dur_s", round(len(audio) / 24000, 3), flush=True)
