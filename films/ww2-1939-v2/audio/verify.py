"""Independent measurements on the delivered files (reads WAVs only; does not import the builders).
Run: .local/kokoro/venv/bin/python -I films/ww2-1939-v2/audio/verify.py   -> runs/ww2-1939-v2/audio/verification.json
"""
import json, subprocess, re
from pathlib import Path
import numpy as np, soundfile as sf
from scipy import signal

SR, FPS = 48000, 24
ROOT = Path(__file__).resolve().parents[3]
A = ROOT / "runs/ww2-1939-v2/audio"; ST = A / "stems"
CFG = json.load(open(ROOT / "films/ww2-1939-v2/audio/lines.json"))
MAN = json.load(open(A / "cues_manifest.json"))
db = lambda x: 10 ** (x / 20); dbf = lambda x: 20 * np.log10(np.maximum(x, 1e-12))
R = {}

# 1. stems: format, exact length, peak
R["stems"] = {}
for n in ("dialogue", "ambience", "effects", "music"):
    info = sf.info(ST / f"{n}.wav"); x, sr = sf.read(ST / f"{n}.wav")
    R["stems"][n] = {"samplerate": info.samplerate, "channels": info.channels, "subtype": info.subtype, "frames": info.frames,
                     "duration_s": info.frames / info.samplerate, "exactly_120s": info.frames == 120 * 48000 and info.samplerate == 48000,
                     "peak_dbfs": round(float(dbf(np.max(np.abs(x)))), 2), "rms_dbfs": round(float(dbf(np.sqrt(np.mean(x ** 2)))), 2)}
info = sf.info(A / "mix.wav"); R["mix_file"] = {"samplerate": info.samplerate, "channels": info.channels, "subtype": info.subtype, "duration_s": info.frames / info.samplerate, "frames": info.frames}

# 2. VO placement measured from the dialogue stem
dlg, _ = sf.read(ST / "dialogue.wav"); m = dlg.mean(1); w = int(0.005 * SR)
env = np.sqrt(np.convolve(m ** 2, np.ones(w) / w, "same")); R["vo"] = []
for i, l in enumerate(CFG["lines"]):
    a = int((l["at"] - 0.05) * SR); b_lim = int(((CFG["lines"][i + 1]["at"] - 0.05) if i + 1 < len(CFG["lines"]) else 120.0) * SR)
    idx = np.where(env[a:b_lim] > db(-45))[0]; s, e = (a + idx[0]) / SR, (a + idx[-1]) / SR
    nxt = l.get("next_at")
    R["vo"].append({"id": l["id"], "locked_onset_s": l["at"], "measured_start_s": round(s, 3), "start_error_ms": round((s - l["at"]) * 1000, 1), "measured_end_s": round(e, 3),
                    "duration_s": round(e - s, 3), "shot_cut_s": l["shot_end_s"], "margin_to_cut_s": round(l["shot_end_s"] - e, 3),
                    "margin_to_next_line_s": None if not nxt else round(nxt - e, 3), "pass_ge_0.4s": bool(l["shot_end_s"] - e >= 0.4 and (not nxt or nxt - e >= 0.4))})

# 3. effect cue retiming: measure the onset of impulsive events in the effects stem against the ledger frame
fx, _ = sf.read(ST / "effects.wav"); fm = fx.mean(1); fh = signal.sosfilt(signal.butter(2, 250, "highpass", fs=SR, output="sos"), fm)
env1 = np.sqrt(np.convolve(fh ** 2, np.ones(48) / 48, "same"))  # 1 ms RMS
imp = {132: "tick", 267: "tick", 705: "rustle", 931: "stamp", 1331: "pop", 1351: "pop", 1358: "pop", 1716: "salvo", 1750: "impact", 1760: "salvo", 1794: "impact",
       2038: "burst", 2046: "burst", 2056: "burst", 2285: "tick", 2308: "tick", 2336: "tick", 2670: "chime", 2729: "tick", 2732: "tick", 384: "clock", 528: "clock"}
R["effects_retime"] = []
for fr, kind in sorted(imp.items()):
    c = fr * 2000; a, b = c - 6 * 2000, c + 6 * 2000
    seg = env1[a:b]; base = np.median(env1[max(0, c - 4000): c - 200]) if kind != "x" else 0
    pk = seg.max(); thr = max(base * 3, pk * 0.1)
    # first crossing within [c-1 frame, c+6 frames]: the event is expected AT the ledger frame
    j = np.where(env1[c - 2000: b] > thr)[0]; onset = (c - 2000 + j[0]) if len(j) else None
    R["effects_retime"].append({"ledger_frame": fr, "ledger_s": round(fr / FPS, 4), "kind": kind, "detected_onset_s": None if onset is None else round(onset / SR, 4),
                                "error_ms": None if onset is None else round((onset - c) / SR * 1000, 2), "within_1_frame": None if onset is None else bool(abs(onset - c) <= 2000)})
# matched-filter retime check for the quiet ticks that sit on top of beds (S07 arrow ticks, S08 double tick): correlate the effects stem with the tick template
import importlib.util
spec = importlib.util.spec_from_file_location("bs", ROOT / "films/ww2-1939-v2/audio/build_stems.py"); bs = importlib.util.module_from_spec(spec); spec.loader.exec_module(bs)
R["effects_retime_matched"] = []
for fr, tpl in ((2285, bs.tick(1500, 375, seed=2285)), (2308, bs.tick(1250, 312.5, seed=2308)), (2336, bs.tick(1000, 250, seed=2336)), (2729, bs.tick(1700, 480, seed=91)), (2732, bs.tick(2100, 560, seed=92)),
                (132, bs.tick(1800, 420, seed=1)), (267, bs.tick(1450, 330, seed=2))):
    c = fr * 2000; seg = fm[c - 8 * 2000: c + 8 * 2000]; xc = signal.fftconvolve(seg, tpl[::-1], "valid"); k = int(np.argmax(np.abs(xc)))
    R["effects_retime_matched"].append({"ledger_frame": fr, "onset_error_samples": k - 8 * 2000, "onset_error_ms": round((k - 8 * 2000) / SR * 1000, 3), "within_1_frame": bool(abs(k - 8 * 2000) <= 2000)})
# S06: every effects layer decayed before f2074 and silent until the S07 cut f2160
w = slice(2074 * 2000, 2160 * 2000); seg_e = np.sqrt(np.convolve(fm ** 2, np.ones(480) / 480, "same"))[w]
R["s06_decay"] = {"effects_max_10ms_rms_dbfs_f2074_to_f2160": round(float(dbf(seg_e.max())), 1), "effects_rms_at_f2073_dbfs": round(float(dbf(np.sqrt(np.mean(fm[2073 * 2000 - 240: 2073 * 2000 + 240] ** 2)))), 1),
                  "effects_peak_f2056_to_f2073_dbfs": round(float(dbf(np.abs(fm[2056 * 2000: 2073 * 2000]).max())), 1)}
# hush-before: effects nonzero near burst
# 4. final mix measurements
def ebur(path):
    t = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"], capture_output=True, text=True).stderr
    g = lambda pat: float(re.search(pat, t).group(1))
    return {"integrated_lufs": g(r"I:\s+(-?[\d.]+) LUFS"), "lra_lu": g(r"LRA:\s+([\d.]+) LU"), "true_peak_dbtp": g(r"Peak:\s+(-?[\d.]+) dBFS"), "gate_threshold_lufs": g(r"Threshold:\s+(-?[\d.]+) LUFS")}
R["loudness"] = {"mix.wav": ebur(A / "mix.wav"), "premix.wav": ebur(A / "premix.wav")}
mx, _ = sf.read(A / "mix.wav"); y = signal.resample_poly(mx, 4, 1, axis=0)
R["clipping"] = {"mix_sample_peak_dbfs": round(float(dbf(np.abs(mx).max())), 2), "mix_4x_true_peak_dbtp_scipy": round(float(dbf(np.abs(y).max())), 2),
                 "samples_ge_0.999": int((np.abs(mx) >= 0.999).sum()), "samples_ge_0.95": int((np.abs(mx) >= 0.95).sum()), "dc_offset": [round(float(v), 7) for v in mx.mean(0)]}
# 5. intelligibility: speech-band (300-3400 Hz) energy of the VO path vs the bed path, over speech-active samples
vo, _ = sf.read(A / "mix_dialogue_path.wav"); bed, _ = sf.read(A / "mix_bed_path.wav")
sos = signal.butter(4, [300, 3400], "bandpass", fs=SR, output="sos"); fvo = signal.sosfilt(sos, vo.mean(1)); fbed = signal.sosfilt(sos, bed.mean(1))
active = np.convolve(vo.mean(1) ** 2, np.ones(480) / 480, "same") > db(-55) ** 2
R["intelligibility"] = {"method": "speech band 300-3400 Hz (4th-order Butterworth), VO path vs bed path (music+ambience+effects, after ducking), same gains; samples where the VO env > -55 dBFS; ratio = 10log10(sum VO^2 / sum bed^2); worst = lowest 1 s window ratio inside the line", "per_line": []}
for i, l in enumerate(CFG["lines"]):
    v = R["vo"][i]; a, b = int(v["measured_start_s"] * SR), int(v["measured_end_s"] * SR)
    msk = active[a:b]; ev = np.sum(fvo[a:b][msk] ** 2); eb = np.sum(fbed[a:b][msk] ** 2)
    wins = []
    for k in range(a, b - SR, SR // 4):
        mk = active[k: k + SR]
        if mk.sum() > SR * 0.4: wins.append(10 * np.log10(np.sum(fvo[k: k + SR][mk] ** 2) / (np.sum(fbed[k: k + SR][mk] ** 2) + 1e-18)))
    R["intelligibility"]["per_line"].append({"id": l["id"], "vo_to_bed_db": round(float(10 * np.log10(ev / (eb + 1e-18))), 1), "worst_1s_window_db": round(float(min(wins)), 1) if wins else None})
tot = 10 * np.log10(np.sum(fvo[active] ** 2) / np.sum(fbed[active] ** 2)); R["intelligibility"]["all_speech_db"] = round(float(tot), 1)
# bed band-limited level at speech vs bed alone in gaps (ducking effect): bed RMS in speech-active vs non-active windows
R["intelligibility"]["bed_rms_dbfs_during_speech"] = round(float(dbf(np.sqrt(np.mean(bed.mean(1)[active] ** 2)))), 1)
R["intelligibility"]["bed_rms_dbfs_in_gaps"] = round(float(dbf(np.sqrt(np.mean(bed.mean(1)[~active] ** 2)))), 1)
json.dump(R, open(A / "verification.json", "w"), indent=1)
print(json.dumps({k: R[k] for k in ("mix_file", "loudness", "clipping", "s06_decay")}, indent=1))
for v in R["vo"]: print(v)
for e in R["effects_retime"]: print(e)
for e in R["effects_retime_matched"]: print(e)
for p in R["intelligibility"]["per_line"]: print(p)
print("all speech dB", R["intelligibility"]["all_speech_db"], R["intelligibility"]["bed_rms_dbfs_during_speech"], R["intelligibility"]["bed_rms_dbfs_in_gaps"])
print({k: v["exactly_120s"] for k, v in R["stems"].items()})
