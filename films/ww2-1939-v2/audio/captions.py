"""Write captions.srt timed to the measured Kokoro VO and check it against the caption rules.
Timing: cue start/end come from the Kokoro per-token timestamps of the synthesized audio (offset by the trimmed leading silence and
the locked onset) and are clamped to the VO energy measured in the dialogue stem; the SRT is then checked against the stem.
Run: .local/kokoro/venv/bin/python -I films/ww2-1939-v2/audio/captions.py
"""
import json, textwrap
from pathlib import Path
import numpy as np, soundfile as sf

SR = 48000
ROOT = Path(__file__).resolve().parents[3]
A = ROOT / "runs/ww2-1939-v2/audio"; WAV = A / "wav"
CFG = json.load(open(ROOT / "films/ww2-1939-v2/audio/lines.json")); CAP = json.load(open(ROOT / "films/ww2-1939-v2/audio/captions.json"))
NARR = json.load(open(ROOT / "films/ww2-1939-v2/narration.json"))["lines"]
PL = {p["id"]: p for p in json.load(open(A / "vo_placement.json"))}
def tc(t):
    ms = int(round(t * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000); return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"
def wrap2(text, width=42):
    """balanced <=2-line wrap: smallest width (>= half the text) that gives at most 2 lines"""
    if len(text) <= width: return [text]
    words = text.split()
    for w in range(max(len(max(words, key=len)), (len(text) + 1) // 2), width + 1):
        lines = textwrap.wrap(text, w, break_long_words=False, break_on_hyphens=False)
        if len(lines) <= 2: return lines
    return textwrap.wrap(text, width, break_long_words=False, break_on_hyphens=False)

cues = []
for l, n in zip(CFG["lines"], NARR):
    chunks = CAP[l["id"]]; assert " ".join(c[0] for c in chunks) == n["text"] == l["text"], (l["id"], " ".join(c[0] for c in chunks))
    d = json.load(open(WAV / f"{l['id']}.json")); lead = PL[l["id"]]["raw_leading_silence_trimmed_s"]
    toks = [t for c in d["chunks"] for t in c["tokens"] if t["start_ts"] is not None and t["text"].strip(" ,.;:!?") != ""]
    idx = 0; start_tok = 0
    for ci, (txt, last) in enumerate(chunks):
        j = next(k for k in range(idx, len(toks)) if toks[k]["text"].strip(" ,.;:!?") == last)
        s = l["at"] + toks[start_tok]["start_ts"] - lead; e = l["at"] + toks[j]["end_ts"] - lead
        if ci == 0: s = PL[l["id"]]["speech_start_s"]
        if ci == len(chunks) - 1: e = min(e, PL[l["id"]]["speech_end_s"] + 0.1)
        cues.append({"line": l["id"], "start": s, "end": e, "text": txt}); idx = j + 1; start_tok = j + 1
# hold: end each cue 0.2 s after its last word if there is room, min 1.0 s, never overlap the next cue
for i, c in enumerate(cues):
    nxt = cues[i + 1]["start"] if i + 1 < len(cues) else 120.0
    c["end"] = min(c["end"] + 0.2, nxt - 0.04)
    if c["end"] - c["start"] < 1.0: c["end"] = min(c["start"] + 1.0, nxt - 0.04)
out = []
for i, c in enumerate(cues, 1):
    out.append(f"{i}\n{tc(c['start'])} --> {tc(c['end'])}\n" + "\n".join(wrap2(c["text"])) + "\n")
(A / "captions.srt").write_text("\n".join(out), encoding="utf-8")

# ---- checks
rep = {"cues": len(cues), "violations": [], "per_cue": []}
dlg, _ = sf.read(A / "stems/dialogue.wav"); m = dlg.mean(1); w = int(0.01 * SR); env = np.sqrt(np.convolve(m ** 2, np.ones(w) / w, "same")); act = env > 10 ** (-45 / 20)
for i, c in enumerate(cues, 1):
    lines = wrap2(c["text"]); dur = c["end"] - c["start"]
    if len(lines) > 2 or max(len(x) for x in lines) > 42: rep["violations"].append((i, "layout", lines))
    if not (1.0 <= dur <= 7.0): rep["violations"].append((i, "duration", round(dur, 3)))
    if i > 1 and c["start"] < cues[i - 2]["end"]: rep["violations"].append((i, "overlap"))
    a, b = int(c["start"] * SR), int(c["end"] * SR); frac = float(act[a:b].mean())
    first = np.where(act[max(0, a - int(0.6 * SR)): a + int(0.6 * SR)])[0]
    rep["per_cue"].append({"n": i, "line": c["line"], "start": round(c["start"], 3), "end": round(c["end"], 3), "dur_s": round(dur, 3), "text_lines": lines, "max_line_chars": max(len(x) for x in lines), "speech_active_fraction": round(frac, 2)})
srt = (A / "captions.srt").read_text(encoding="utf-8")
assert "Wieluń" in srt and "Wielun" not in srt.replace("Wieluń", "")
rep["wielun_spelled_with_n_acute"] = True
json.dump(rep, open(A / "captions_check.json", "w"), indent=1, ensure_ascii=False)
print(srt); print("violations:", rep["violations"]); [print(p) for p in rep["per_cue"]]
