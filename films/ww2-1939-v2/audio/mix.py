"""Mix the four stems (numpy ducking) and deliver mix.wav through ffmpeg two-pass loudnorm.
Run: .local/kokoro/venv/bin/python -I films/ww2-1939-v2/audio/mix.py
 1. dialogue / music / ambience / effects are read from runs/ww2-1939-v2/audio/stems
 2. VO activity (from the dialogue stem, -50 dBFS, 20 ms RMS) drives ducking: music -9 dB, ambience -5 dB (lookahead 0.15 s, release 0.6 s)
    and the VO itself is ducked -8 dB under salvo 1 (ledger f1716): -8 dB at 71.55-72.0 s, back to 0 dB by 72.9 s
 3. sum -> premix.wav (float32); ffmpeg: soft peak control (alimiter) -> loudnorm pass 1 (measure) -> pass 2 (measured values, linear)
 4. mix.wav 48 kHz stereo 24-bit; the measurements are written to loudness.json
"""
import json, subprocess, sys, re
from pathlib import Path
import numpy as np, soundfile as sf
from scipy import signal

SR = 48000
ROOT = Path(__file__).resolve().parents[3]
A = ROOT / "runs/ww2-1939-v2/audio"; ST = A / "stems"
P = json.load(open(ROOT / "films/ww2-1939-v2/audio/mix_params.json"))
T = np.arange(120 * SR) / SR
db = lambda x: 10 ** (x / 20)

def stem(n): x, sr = sf.read(ST / f"{n}.wav"); assert sr == SR and x.shape == (120 * SR, 2); return x
def ff(args):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-y"] + args, capture_output=True, text=True); return r.stderr
# dialogue dynamics: gentle compression of the TTS peaks (the raw stem stays untouched; this exists only in the mix)
ff(["-i", str(ST / "dialogue.wav"), "-af", P["dialogue_filter"], "-ar", str(SR), "-c:a", "pcm_f32le", str(A / "dialogue_compressed.wav")])
dlg_raw = stem("dialogue"); amb, fx, mus = stem("ambience"), stem("effects"), stem("music")
dlg, sr_ = sf.read(A / "dialogue_compressed.wav"); assert dlg.shape == dlg_raw.shape, (dlg.shape, dlg_raw.shape)

# speech activity mask -> smooth duck curve
mono = dlg_raw.mean(axis=1); w = int(0.02 * SR)
env = np.sqrt(np.convolve(mono ** 2, np.ones(w) / w, "same")); act = (env > db(-50)).astype(float)
look, tail = int(P["duck_lookahead_s"] * SR), int(P["duck_hold_s"] * SR)
mask = np.maximum(np.concatenate([act[look:], np.zeros(look)]), np.concatenate([np.zeros(tail), act[:-tail]]))
mask = np.convolve(mask, np.ones(int(0.05 * SR)) / int(0.05 * SR), "same"); mask = (mask > 0.01).astype(float)
def smooth(m, att, rel):
    b_a, b_r = np.exp(-1 / (att * SR)), np.exp(-1 / (rel * SR)); y = np.zeros_like(m); c = 0.0
    for i, v in enumerate(m[::48]):  # 1 kHz control rate
        c = (b_a ** 48 if v > c else b_r ** 48) * c + (1 - (b_a ** 48 if v > c else b_r ** 48)) * v; y[i * 48:(i + 1) * 48] = c
    return y
duck = smooth(mask, P["duck_attack_s"], P["duck_release_s"])
g_music = db(P["music_duck_db"] * duck); g_amb = db(P["ambience_duck_db"] * duck)

# VO ducked under salvo 1
g_vo = db(np.interp(T, [71.40, 71.55, 72.0, 72.9], [0, P["vo_under_salvo_db"], P["vo_under_salvo_db"], 0]))

lv = {k: db(P["stem_gain_db"][k]) for k in ("dialogue", "music", "ambience", "effects")}
pre = dlg * (g_vo * lv["dialogue"])[:, None] + mus * (g_music * lv["music"])[:, None] + amb * (g_amb * lv["ambience"])[:, None] + fx * lv["effects"]
sf.write(A / "premix.wav", pre.astype(np.float32), SR, subtype="FLOAT")
# component paths (same gains/ducking) kept for the intelligibility measurement in verify.py
sf.write(A / "mix_dialogue_path.wav", (dlg * (g_vo * lv["dialogue"])[:, None]).astype(np.float32), SR, subtype="FLOAT")
sf.write(A / "mix_bed_path.wav", (mus * (g_music * lv["music"])[:, None] + amb * (g_amb * lv["ambience"])[:, None] + fx * lv["effects"]).astype(np.float32), SR, subtype="FLOAT")
np.save(A / "duck_curve.npy", duck.astype(np.float32)[::48])
print("premix peak dBFS", 20 * np.log10(np.max(np.abs(pre))), "rms", 20 * np.log10(np.sqrt(np.mean(pre ** 2))))

pre_filter = P["pre_filter"]          # e.g. soft peak control before loudnorm
tgt = f"I={P['target_I']}:TP={P['target_TP']}:LRA={P['target_LRA']}"
e1 = ff(["-i", str(A / "premix.wav"), "-af", f"{pre_filter},loudnorm={tgt}:print_format=json", "-f", "null", "-"])
m1 = json.loads(re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", e1, re.S).group(0))
meas = f"measured_I={m1['input_i']}:measured_TP={m1['input_tp']}:measured_LRA={m1['input_lra']}:measured_thresh={m1['input_thresh']}:offset={m1['target_offset']}"
e2 = ff(["-i", str(A / "premix.wav"), "-af", f"{pre_filter},loudnorm={tgt}:{meas}:linear=true:print_format=json,aresample=48000", "-ar", "48000", "-c:a", "pcm_s24le", str(A / "mix.wav")])
m2 = json.loads(re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", e2, re.S).group(0))
json.dump({"params": P, "pass1": m1, "pass2_loudnorm_report": m2, "pass2_filter": f"{pre_filter},loudnorm={tgt}:{meas}:linear=true"}, open(A / "loudnorm_passes.json", "w"), indent=1)
print(json.dumps({"pass1": m1, "pass2": m2}, indent=1))
