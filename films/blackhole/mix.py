"""Place narration lines on the timeline over the score, write SRT captions, then
two-pass loudness-normalise the mix to -14 LUFS / -1.5 dBTP with FFmpeg."""
import json, subprocess
from pathlib import Path
import numpy as np, soundfile as sf

SR = 48000
timing = json.loads(Path("audio/narration-timing.json").read_text())
score, sr = sf.read("audio/score.wav", dtype="float32"); assert sr == SR
voice = np.zeros(len(score), dtype=np.float32)
for ln in timing:
    x, s = sf.read(f"audio/{ln['file']}", dtype="float32")
    if x.ndim > 1: x = x.mean(1)
    # resample voice (24 kHz) to 48 kHz by linear interpolation
    n = int(len(x) * SR / s)
    x = np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x).astype(np.float32)
    i = int(ln["start"] * SR); voice[i:i + n] += x[: len(voice) - i]
# duck the score under the voice
act = (np.abs(voice) > 1e-3).astype(np.float64); w = SR // 4
cs = np.concatenate([[0], np.cumsum(act)]); idx = np.arange(len(act))
env = (cs[np.minimum(idx + w // 2, len(act))] - cs[np.maximum(idx - w // 2, 0)]) / w
duck = 1 - 0.45 * np.clip(env * 3, 0, 1)
voice_gain = 0.9 / max(np.abs(voice).max(), 1e-9)
mix = score * duck[:, None] * 0.55 + (voice * voice_gain)[:, None] * 0.8
sf.write("audio/voice.wav", voice * voice_gain, SR, subtype="FLOAT")
sf.write("audio/mix-raw.wav", mix.astype(np.float32), SR, subtype="FLOAT")

def ts(x): h, r = divmod(x, 3600); m, s = divmod(r, 60); return f"{int(h):02d}:{int(m):02d}:{int(s):02d},{int(round((s % 1) * 1000)):03d}"
def split(text):
    words, lines, cur = text.split(), [], ""
    for w in words:
        if len(cur) + len(w) + 1 > 44: lines.append(cur); cur = w
        else: cur = (cur + " " + w).strip()
    lines.append(cur); return lines
srt, k = [], 1
for ln in timing:
    # split long lines into 2-line caption cards on sentence boundaries
    sents = [s.strip() for s in ln["text"].replace("? ", "?|").replace(". ", ".|").split("|") if s.strip()]
    total = sum(len(s) for s in sents); t0 = ln["start"]
    for s in sents:
        d = ln["duration"] * len(s) / total
        srt.append(f"{k}\n{ts(t0)} --> {ts(t0 + d)}\n" + "\n".join(split(s)) + "\n"); k += 1; t0 += d
Path("audio/captions.srt").write_text("\n".join(srt))

meas = subprocess.run(["ffmpeg", "-hide_banner", "-i", "audio/mix-raw.wav", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
j = json.loads(meas[meas.rindex("{"):meas.rindex("}") + 1])
af = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}"
      f":measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true,aresample=48000")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "audio/mix-raw.wav", "-af", af, "-c:a", "pcm_s24le", "audio/mix.wav"], check=True)
check = subprocess.run(["ffmpeg", "-hide_banner", "-i", "audio/mix.wav", "-af", "loudnorm=print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
c = json.loads(check[check.rindex("{"):check.rindex("}") + 1])
Path("audio/loudness.json").write_text(json.dumps({"pass1": j, "final": c}, indent=1))
print("final integrated", c["input_i"], "LUFS, true peak", c["input_tp"], "dBTP")
