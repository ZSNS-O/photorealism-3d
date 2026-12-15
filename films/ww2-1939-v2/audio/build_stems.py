"""Build the four 48 kHz stems for ww2-1939-v2 entirely with numpy/scipy (no third-party samples).
Stems (stereo, 24-bit PCM WAV, exactly 120.000 s = 5,760,000 samples): dialogue, ambience, effects, music.
Run: .local/kokoro/venv/bin/python -I films/ww2-1939-v2/audio/build_stems.py
Inputs : runs/ww2-1939-v2/audio/wav/<id>.raw.wav (synth_vo.py), films/ww2-1939-v2/audio/lines.json
Outputs: runs/ww2-1939-v2/audio/stems/*.wav, runs/ww2-1939-v2/audio/vo_placement.json, cues_manifest.json
Frame -> sample is exact: 48000 / 24 = 2000 samples per frame, so cue frame f is sample 2000*f.
"""
import json
from pathlib import Path
import numpy as np, soundfile as sf
from scipy import signal

SR, FPS, DUR = 48000, 24, 120.0
N = int(SR * DUR); FR = SR // FPS            # 5,760,000 samples; 2000 samples/frame
ROOT = Path(__file__).resolve().parents[3]
WAV = ROOT / "runs/ww2-1939-v2/audio/wav"
OUT = ROOT / "runs/ww2-1939-v2/audio/stems"; OUT.mkdir(parents=True, exist_ok=True)
CFG = json.load(open(ROOT / "films/ww2-1939-v2/audio/lines.json"))
T = np.arange(N) / SR
db = lambda x: 10 ** (x / 20)
MANIFEST = []   # one record per synthesized cue event

def S(frame): return int(frame) * FR
def secs(frame): return frame / FPS

# ---------------------------------------------------------------- DSP helpers
def sos_f(x, kind, fc, order=2):
    return signal.sosfilt(signal.butter(order, fc, btype=kind, fs=SR, output="sos"), x)
def bp(x, lo, hi, order=2): return sos_f(x, "bandpass", [lo, hi], order)
def lp(x, fc, order=2): return sos_f(x, "lowpass", fc, order)
def hp(x, fc, order=2): return sos_f(x, "highpass", fc, order)
def rms(x): return float(np.sqrt(np.mean(np.asarray(x, dtype=np.float64) ** 2)) + 1e-18)
def set_rms(x, dbfs): return x * (db(dbfs) / rms(x))
def set_peak(x, dbfs): return x * (db(dbfs) / (np.max(np.abs(x)) + 1e-18))
def curve(points, t=T):
    """piecewise-linear gain curve from [(sec, linear_gain), ...] over the full timeline"""
    xs, ys = zip(*points); return np.interp(t, xs, ys)
def dbcurve(points, t=T):
    xs, ys = zip(*points); return db(np.interp(t, xs, ys))
def win(t0, t1, fi=0.05, fo=0.05, t=T):
    e = np.clip((t - t0) / max(fi, 1e-6), 0, 1) * np.clip((t1 - t) / max(fo, 1e-6), 0, 1)
    return np.where((t >= t0) & (t <= t1), e, 0.0)
def stereo_pan(x, pan):  # pan -1..1, equal power; pan may be an array
    a = (np.asarray(pan) + 1) * np.pi / 4
    return np.stack([x * np.cos(a), x * np.sin(a)], axis=1)
def ir(rt60, fc, length, seed):
    r = np.random.default_rng(seed); n = int(length * SR); tt = np.arange(n) / SR
    h = r.standard_normal(n) * np.exp(-6.9078 * tt / rt60); h = lp(h, fc)
    h[: int(0.004 * SR)] *= np.linspace(0, 1, int(0.004 * SR)); return h / np.sqrt(np.sum(h ** 2))
def add(buf, at_sample, sig, pan=0.0, gain=1.0):
    sig = np.asarray(sig); n = min(len(sig), N - at_sample)
    if n <= 0: return
    st = stereo_pan(sig[:n] * gain, pan) if sig.ndim == 1 else sig[:n] * gain
    buf[at_sample: at_sample + n] += st
def log(layer, frame, cue, what, sample=None, **kw):
    MANIFEST.append({"layer": layer, "ledger_frame": frame, "ledger_s": round(secs(frame), 3),
                     "sample": S(frame) if sample is None else int(sample), "ledger_cue": cue, "synthesized": what, **kw})

# ---------------------------------------------------------------- one-shot sounds (transient at sample 0)
def tick(f=1800, body=420, dur=0.09, seed=1):
    r = np.random.default_rng(seed); n = int(dur * SR); t = np.arange(n) / SR
    s = np.exp(-t / 0.006) * np.sin(2 * np.pi * f * t) * 0.7 + np.exp(-t / 0.014) * np.sin(2 * np.pi * body * t) * 0.6
    s += hp(r.standard_normal(n), 2500) * np.exp(-t / 0.0018) * 0.35
    return s / np.max(np.abs(s))
def clock_tick(high=True, seed=1): return tick(2500 if high else 1950, 900 if high else 760, 0.07, seed)
def bell(f0=659.3, dur=3.5):
    n = int(dur * SR); t = np.arange(n) / SR
    parts = [(0.5, 0.35, 2.4), (1.0, 1.0, 1.9), (1.2, 0.55, 1.5), (1.5, 0.35, 1.1), (2.0, 0.45, 0.9), (2.76, 0.18, 0.5), (4.1, 0.08, 0.3)]
    s = sum(a * np.exp(-t / d) * np.sin(2 * np.pi * f0 * r * t) for r, a, d in parts)
    s *= np.minimum(1, t / 0.002); return s / np.max(np.abs(s))
def pop(seed, rt=2.3):
    r = np.random.default_rng(seed); n = int(0.25 * SR); t = np.arange(n) / SR
    dry = bp(r.standard_normal(n), 700, 3800) * np.exp(-t / 0.012) + 0.4 * np.sin(2 * np.pi * 260 * t) * np.exp(-t / 0.02)
    dry = lp(dry, 4200); dry /= np.max(np.abs(dry))
    full = np.zeros(int(3.2 * SR)); full[: len(dry)] = dry
    wet = signal.fftconvolve(full, ir(rt, 3000, rt + 0.5, seed + 7))[: len(full)]
    wet *= 0.65 / (np.max(np.abs(wet)) + 1e-12); wet = np.concatenate([np.zeros(int(0.03 * SR)), wet])[: len(full)]
    s = 0.5 * full + wet; return s / np.max(np.abs(s))
def gun(seed, tail=4.0):
    r = np.random.default_rng(seed); n = int(tail * SR); t = np.arange(n) / SR
    crack = hp(r.standard_normal(n), 1500) * np.exp(-t / 0.012) * 0.55
    mid = bp(r.standard_normal(n), 120, 600) * np.exp(-t / 0.14) * 0.9
    boom = lp(r.standard_normal(n), 130, 4) * np.exp(-t / 0.5) * 6
    sweep = np.sin(2 * np.pi * np.cumsum(33 + 35 * np.exp(-t / 0.25)) / SR) * np.exp(-t / 0.55) * 1.2
    dry = crack + mid + boom + sweep
    wet = signal.fftconvolve(mid * 0.7 + boom, ir(3.4, 600, 3.6, seed + 3))[:n] * 0.22
    s = dry + wet; s /= np.max(np.abs(s)); return s
def impact(seed, length=3.0):
    r = np.random.default_rng(seed); n = int(length * SR); t = np.arange(n) / SR
    s = lp(r.standard_normal(n), 100, 4) * np.exp(-t / 0.7) * 5 + np.sin(2 * np.pi * 42 * t) * np.exp(-t / 0.5)
    for k in range(4):  # a few smaller crumps in the rumble
        a = int((0.12 + 0.35 * k + r.random() * 0.1) * SR); m = n - a
        s[a:] += lp(r.standard_normal(m), 150, 4) * np.exp(-np.arange(m) / SR / 0.25) * (2.0 - 0.4 * k)
    s *= np.minimum(1, t / 0.004); return s / np.max(np.abs(s))
def burst(seed, length, tau):
    """bomb burst: low boom + debris, ends with a hard fade so it has decayed fully before 'length'"""
    r = np.random.default_rng(seed); n = int(length * SR); t = np.arange(n) / SR
    s = lp(r.standard_normal(n), 220) * np.exp(-t / tau) * 5 + np.sin(2 * np.pi * (55 - 10 * t) * t) * np.exp(-t / tau) * 1.2
    s += bp(r.standard_normal(n), 300, 2000) * np.exp(-t / (tau * 0.5)) * 0.7
    deb = np.zeros(n)
    for _ in range(14):  # debris clatter (clicks), no voices
        a = int((0.05 + r.random() * (length - 0.25)) * SR); m = min(int(0.02 * SR), n - a)
        deb[a: a + m] += hp(r.standard_normal(m), 1500) * np.exp(-np.arange(m) / SR / 0.004) * (0.25 * np.exp(-a / SR / (tau * 1.4)))
    s += deb; s *= np.minimum(1, t / 0.003) * np.clip((length - t) / 0.12, 0, 1); return s / np.max(np.abs(s))

# ---------------------------------------------------------------- beds
def gust(seed, f=0.25):
    r = np.random.default_rng(seed); g = lp(r.standard_normal(N), f, 2); g = (g - g.min()) / (g.max() - g.min()); return 0.35 + 0.65 * g
def room_bed(seed, dark=False):
    r = np.random.default_rng(seed); x = lp(r.standard_normal(N), 160 if dark else 380, 2) + 0.4 * lp(r.standard_normal(N), 90)
    return x / rms(x)
def wind_bed(seed, lo=110, hi=650):
    r = np.random.default_rng(seed); x = bp(r.standard_normal(N), lo, hi, 2) * gust(seed + 1); return x / rms(x)
def sea_bed(seed):
    r = np.random.default_rng(seed); sw = lp(r.standard_normal(N), 170, 2); sw /= rms(sw)
    sw *= 0.55 + 0.45 * np.sin(2 * np.pi * T / 6.7 + seed)
    lap = bp(r.standard_normal(N), 450, 2200, 2); env = lp(np.abs(r.standard_normal(N)), 0.9, 2); env = (env / env.max()) ** 2
    lap = lap / rms(lap) * env * 0.45
    x = sw + lap; return x / rms(x)
def crickets(seed, t0, t1, rate, level_db):
    r = np.random.default_rng(seed); out = np.zeros(N); a = t0
    while True:
        a += r.exponential(1 / rate)
        if a > t1 - 0.4: break
        f = 4300 + 500 * r.random(); n_p = int(3 + r.integers(0, 3)); step = 0.026
        for k in range(n_p):
            m = int(0.012 * SR); tt = np.arange(m) / SR; i = int((a + k * step) * SR)
            out[i: i + m] += np.sin(2 * np.pi * f * tt) * np.hanning(m) * db(level_db) * (0.6 + 0.4 * r.random())
    return out
def creaks(seed, times, level_db, lo=300, hi=1100, dur=0.45):
    r = np.random.default_rng(seed); out = np.zeros(N)
    for a in times:
        n = int(dur * SR); pulses = np.zeros(n); pos = 0.0
        while pos < n:
            pulses[int(pos)] = 1; pos += SR / (34 + 14 * r.random())
        s = bp(pulses, lo * (0.8 + 0.5 * r.random()), hi, 2) * np.hanning(n); s = s / np.max(np.abs(s)) * db(level_db)
        i = int(a * SR); out[i: i + n] += s
    return out
def fire_crackle(seed, t0, t1, rate, level_db):
    r = np.random.default_rng(seed); out = np.zeros(N); a = t0
    while True:
        a += r.exponential(1 / rate)
        if a > t1: break
        m = int((0.002 + 0.006 * r.random()) * SR); i = int(a * SR)
        out[i: i + m] += hp(r.standard_normal(m), 900) * np.exp(-np.arange(m) / SR / 0.002) * db(level_db) * (r.pareto(3) + 0.3) * 0.6
    return np.clip(out, -db(level_db) * 5, db(level_db) * 5)
def hum(f0, harm=(1, 2, 3), amps=(1, 0.5, 0.25), fdrop=None):
    f = np.full(N, f0, dtype=float)
    if fdrop: f = f0 * np.interp(T, [fdrop[0], fdrop[0] + 1.5], [1.0, fdrop[1]])
    ph = 2 * np.pi * np.cumsum(f) / SR; x = sum(a * np.sin(h * ph) for h, a in zip(harm, amps)); return x / rms(x)

def master_fade(x):  # ledger f2832: audio fades to silence over 2 s (118.0-120.0)
    e = np.where(T < 118.0, 1.0, 0.5 * (1 + np.cos(np.pi * np.clip((T - 118.0) / 2.0, 0, 1)))); return x * (e[:, None] if x.ndim == 2 else e)

# ---------------------------------------------------------------- DIALOGUE
def build_dialogue():
    buf = np.zeros((N, 2)); placement = []; thr = db(-45); keep_head = int(0.02 * SR); keep_tail = int(0.04 * SR)
    for l in CFG["lines"]:
        x, sr = sf.read(WAV / f"{l['id']}.raw.wav"); assert sr == 24000
        x = signal.resample_poly(x, 2, 1); x = hp(x, 70, 2)
        env = np.sqrt(np.convolve(x ** 2, np.ones(240) / 240, "same")); act = np.where(env > thr)[0]
        a, b = act[0], act[-1]; seg = x[max(0, a - keep_head): b + keep_tail]
        speech = x[a: b]; g_db = float(np.clip(-23 - 20 * np.log10(rms(speech)), -4, 4)); seg = seg * db(g_db)
        i0 = int(round(l["at"] * SR)) - min(keep_head, a)          # speech onset (first sample > -45 dBFS) lands on l['at']
        buf[i0: i0 + len(seg)] += seg[:, None]
        on = (i0 + min(keep_head, a)) / SR; off = (i0 + min(keep_head, a) + (b - a)) / SR
        placement.append({"id": l["id"], "shot": l["shot"], "onset_locked_s": l["at"], "speech_start_s": round(on, 4), "speech_end_s": round(off, 4),
                          "duration_s": round(off - on, 3), "raw_leading_silence_trimmed_s": round(a / SR, 3), "gain_db_applied": round(g_db, 2),
                          "speed": l["speed"], "peak_dbfs": round(20 * np.log10(np.max(np.abs(seg)) + 1e-12), 2), "trim_offset_s": round(a / SR - min(keep_head, a) / SR, 4)})
    return buf, placement

# ---------------------------------------------------------------- AMBIENCE
def build_ambience():
    amb = np.zeros((N, 2)); ch = {}
    for c, seed in enumerate((11, 12)):
        room = room_bed(seed); hush = room_bed(seed + 100, dark=True); lamp = hum(100, (1, 2, 3), (1, .4, .2)); lamp_s = hum(100, (1, 2, 3), (1, .4, .2), fdrop=(23.0, 0.92))
        wind = wind_bed(seed + 200) ; cwind = wind_bed(seed + 300, 90, 420); sea = sea_bed(seed + 400)
        # room tone / hush / lamp (S01-S03, S08)
        g_room = curve([(0, 0), (1.5, 1), (16.0, 1), (16.5, 0), (30.0, 0), (30.5, 1), (43.5, 1), (44.0, 0), (103.9, 0), (104.0, 0), (104.5, 1), (200, 1)])
        g_hush = curve([(0, 0), (16.0, 0), (16.5, 1), (30.0, 1), (30.5, 0), (200, 0)])
        g_lamp = curve([(0, 0), (1.5, 1), (22.9, 1), (24.5, .45), (30.0, .45), (30.5, 1), (43.5, 1), (44.0, 0), (104.0, 0), (104.5, 1), (200, 1)])
        x = db(-53) * room * g_room + db(-55) * hush * g_hush
        lamp_mix = np.where(T < 30.2, lamp_s, lamp) if True else lamp
        x += db(-60) * lamp_mix * g_lamp
        # S04 night wind (fade in from f1056 over 2 s, hard cut at f1392) + sparse insects
        w4 = win(secs(1056), secs(1392), 2.0, 0.004)
        x += db(-43) * wind * w4 + crickets(seed + 500, 45.0, 57.9, 0.55, -58) * w4
        # S05 harbour (hard cut at f1392, to f1824): swell, lap, rope/hull creaks
        w5 = win(secs(1392), secs(1824), 0.004, 0.004)
        x += db(-42) * sea * w5 + creaks(seed + 600, [60.3, 63.2, 66.0, 69.1, 72.4], -50) * w5
        # S06 pre-dawn countryside (low wind, no birdsong) + fire crackle after the bursts; S07 early-dawn countryside
        w6 = win(secs(1824), secs(2160), 0.004, 0.004)
        x += db(-46) * cwind * w6 + crickets(seed + 700, 77.0, 84.5, 0.25, -62) * w6
        fire = (fire_crackle(seed + 800, secs(2038), secs(2160), 30, -50) + db(-54) * lp(np.random.default_rng(seed + 9).standard_normal(N), 260, 2) / 0.5) * curve([(0, 0), (84.9, 0), (86.5, 1), (200, 1)]) * w6
        x += fire
        w7 = win(secs(2160), secs(2496), 0.004, 0.5)
        x += db(-48) * cwind * w7 + crickets(seed + 900, 91.0, 99.0, 0.12, -64) * w7
        ch[c] = x
    amb[:, 0], amb[:, 1] = ch[0], ch[1]
    for fr, cue, what in [
        (0, "Fade in from silence to quiet map-room tone (low-passed noise, very low level)", "room tone -53 dBFS RMS, 1.5 s fade-in; 100 Hz lamp hum -60"),
        (384, "Map-room tone crossfades to an interior hush", "darker hush bed, 0.5 s crossfade from f384"),
        (552, "Lamp hum drops and sags with the dimming", "100 Hz hum falls to 92 Hz and -6.9 dB from f552 (23.0 s)"),
        (720, "Interior hush crossfades to map-room tone", "0.5 s crossfade back to room tone from f720"),
        (1056, "Dip from black; night wind bed fades in (low-passed noise) with sparse insects", "band-passed gusting wind -43 dBFS RMS, 2 s fade-in from f1056; sparse 4.3-4.8 kHz cricket chirps -58 dBFS"),
        (1392, "Hard cut: wind bed replaced by quiet sea bed (low swell, rope and hull creak)", "swell + lap -42 dBFS RMS, hard 4 ms cut at f1392; five rope/hull creaks -50 dBFS (60.3, 63.2, 66.0, 69.1, 72.4 s)"),
        (1824, "Hard cut: gun-tail rolls off; ... (pre-dawn, no birdsong)", "low countryside wind -46 dBFS, hard cut at f1824, no birds"),
        (2038, "Bomb burst 1 ... fire crackle and low wind only", "fire crackle (Poisson clicks, 30/s) + low roar fade in from 84.9 s to 86.5 s, runs to f2160"),
        (2160, "Hard cut: engine rumble and track clatter bed fades up", "ambience: early-dawn countryside wind -48 dBFS (+ rare insects) under the engine bed"),
        (2496, "Rumble crossfades to map-room tone over 12 frames", "room tone + lamp hum return over f2496-2508 (0.5 s)"),
        (2832, "Audio fades to silence over 2 s", "cosine fade 118.0-120.0 s on every stem")]:
        log("ambience", fr, cue, what)
    return master_fade(amb)

# ---------------------------------------------------------------- EFFECTS
def build_effects():
    fx = np.zeros((N, 2))
    # S01 pin ticks
    add(fx, S(132), tick(1800, 420, seed=1), pan=-0.1, gain=db(-30)); log("effects", 132, "Berlin pin lights: soft wooden tick", "wood tick 1.8 kHz, -30 dBFS peak")
    add(fx, S(267), tick(1450, 330, seed=2), pan=-0.05, gain=db(-30)); log("effects", 267, "Vienna pin lights: second tick, slightly lower pitch", "wood tick 1.45 kHz (lower), -30 dBFS peak")
    # S02 mantel clock, 60/min from f384 until f552, -30 dB (relative to the -3 dBFS effects reference => -33 dBFS peak)
    first = 384
    for k, fr in enumerate(range(384, 552, FPS)):
        add(fx, S(fr), clock_tick(k % 2 == 0, seed=30 + k), pan=0.25, gain=db(-33))
    log("effects", 384, "mantel-clock tick (60 per minute) enters at -30 dB", "7 ticks, one per second at f384, 408, ... 528, alternating tick/tock, -33 dBFS peak (-30 dB re the -3 dBFS effects reference)", n_ticks=7)
    log("effects", 552, "clock tick stops on the word 'March'", "last tick at f528 (22.0 s); no tick at/after f552 (23.0 s)")
    add(fx, S(705), hp(np.random.default_rng(5).standard_normal(int(0.9 * SR)), 2500) * np.exp(-np.arange(int(0.9 * SR)) / SR / 0.22) * (np.random.default_rng(6).random(int(0.9 * SR)) > 0.55), pan=0.0, gain=db(-40))
    log("effects", 705, "Paper-edge rustle tail", "0.9 s sparse high-passed noise crackle, decaying, -40 dBFS")
    # S03 pen scratch f756-840 and stamp thump f931
    r = np.random.default_rng(77); n = 840 * FR - 756 * FR; tt = np.arange(n) / SR
    stroke = lp(np.abs(r.standard_normal(n)), 9, 2); stroke = np.clip((stroke / stroke.max() - 0.35) / 0.65, 0, 1) ** 0.8
    pen = bp(r.standard_normal(n), 2200, 7500, 2) * stroke * np.clip(np.minimum(tt / 0.05, (n / SR - tt) / 0.1), 0, 1)
    add(fx, S(756), pen / np.max(np.abs(pen)), pan=0.0, gain=db(-38)); log("effects", 756, "Soft pen-on-paper scratch rides the draw of the Berlin-Moscow line (frames 756-840)", "band-passed scratch noise, stroke-modulated, f756-f840, -38 dBFS peak")
    n = int(0.5 * SR); tt = np.arange(n) / SR; rr = np.random.default_rng(9)
    th = np.sin(2 * np.pi * np.cumsum(55 + 40 * np.exp(-tt / 0.03)) / SR) * np.exp(-tt / 0.09) + lp(rr.standard_normal(n), 600) * np.exp(-tt / 0.03) * 1.5 + bp(rr.standard_normal(n), 900, 3000) * np.exp(-tt / 0.012) * 0.5
    add(fx, S(931), th / np.max(np.abs(th)), pan=0.0, gain=db(-16)); log("effects", 931, "Dull rubber-stamp thump as the dividing line begins to draw", "dull thump (sweep 95->55 Hz, 90 ms decay) + paper slap, -16 dBFS peak")
    # S04 pistol pops (distant, long reverb) + tower lamp hum
    for fr, seed, g, p in ((1331, 41, -24, -0.3), (1351, 42, -26, 0.15), (1358, 43, -23, -0.1)):
        add(fx, S(fr), pop(seed), pan=p, gain=db(g))
    log("effects", 1331, "Distant pistol-like pop #1 (band-passed, long reverb)", "band-passed crack, 2.3 s synthetic reverb, -24 dBFS peak"); log("effects", 1351, "Pop #2", "-26 dBFS peak"); log("effects", 1358, "Pop #3 (the three pops fall inside 1 s)", "-23 dBFS peak")
    n = S(1392) - S(1387); hm = hum(100, (1, 2, 3), (1, .5, .25))[:n] * np.minimum(1, np.arange(n) / (0.1 * SR)) * db(-45) * np.clip((n - np.arange(n)) / (0.004 * SR), 0, 1)
    add(fx, S(1387), hm, gain=1.0); log("effects", 1387, "Wind alone; tower lamp hum for the final second", f"100 Hz lamp hum from f1387 to the cut at f1392 (0.208 s; the ledger text says 'final second' but the cue frame is 5 frames before the cut; flagged), -45 dBFS")
    # S05 salvos and impacts; gun tails roll off f1810-f1824
    guns = np.zeros((N, 2)); add(guns, S(1716), gun(51), pan=-0.2, gain=db(-3)); add(guns, S(1760), gun(52), pan=0.2, gain=db(-4))
    roll = np.where(T < secs(1810), 1.0, np.clip(1 - (T - secs(1810)) / (14 / FPS), 0, 1) ** 2); fx += guns * roll[:, None]
    log("effects", 1716, "Salvo 1 on the narrated 'opened fire': flash frame, forward turret, boom with 3-4 s tail", "gun: crack + 150 Hz boom + 33 Hz sweep + 3.4 s reverb tail (low-passed at 600 Hz to keep the speech band clear), peak -3 dBFS, pan -0.2")
    log("effects", 1760, "Salvo 2 (aft turret) flash and boom", "same gun model, different noise seed, peak -4 dBFS, pan +0.2 (44 frames after salvo 1)")
    add(fx, S(1750), impact(61), pan=0.35, gain=db(-13)); add(fx, S(1794), impact(62), pan=0.4, gain=db(-14))
    log("effects", 1750, "Distant shell impacts on the peninsula (+34 frames sound delay), low rumble", "low rumble + crumps, -13 dBFS peak (salvo 1 + 34 frames)"); log("effects", 1794, "Impacts of salvo 2", "-14 dBFS peak (salvo 2 + 34 frames)")
    log("effects", 1810, "Gun-tail rolls off; engine drone of S06 pre-laps from frame 1810", "gun tails faded to zero over f1810-f1824 (squared ramp)")
    # S06 aircraft drone + three dive sirens + three bursts
    r = np.random.default_rng(88); ph = 0; drone = np.zeros(N)
    for f0, dl in ((62.0, 0), (64.3, 1), (66.1, 2)):
        p = 2 * np.pi * np.cumsum(f0 * (1 + 0.004 * lp(r.standard_normal(N), 0.7))) / SR
        drone += sum(np.sin(h * p + dl) / h ** 1.1 for h in range(1, 14))
    drone = lp(drone, 700, 2) * (1 + 0.25 * np.sin(2 * np.pi * 8.3 * T)); drone /= rms(drone)
    dg = dbcurve([(0, -120), (secs(1810), -120), (secs(1824), -52), (84.0, -38), (85.0, -40), (86.25, -120), (200, -120)])
    drone_st = stereo_pan(drone * dg, np.interp(T, [75.4, 86.3], [-0.5, 0.2]))
    fx += drone_st; log("effects", 1810, "engine drone of S06 pre-laps from frame 1810", "three detuned harmonic engine drones (62/64.3/66.1 Hz fundamentals), rising from -52 to -38 dBFS RMS, faded out by 86.25 s", sample=S(1810))
    log("effects", 1824, "distant radial-engine drone fades in (pre-dawn, no birdsong)", "same drone layer, audible from f1824")
    for k, (st, en, f_lo, f_hi, pan) in enumerate(((1860, 2038, 420, 1250, -0.4), (1872, 2046, 380, 1180, 0.0), (1884, 2056, 450, 1300, 0.4))):
        a, b = S(st), S(en); n = b - a; u = np.arange(n) / n; f = f_lo + (f_hi - f_lo) * u ** 2 * (1 + 0.025 * np.sin(2 * np.pi * 6.0 * np.arange(n) / SR))
        p = 2 * np.pi * np.cumsum(f) / SR; s = sum(np.sin(h * p) / h for h in range(1, 7)); s *= db(-62) + (db(-38) - db(-62)) * u ** 1.6
        s *= np.clip((n - np.arange(n)) / (0.02 * SR), 0, 1)       # ends exactly where the burst starts
        add(fx, a, s, pan=pan)
        log("effects", st, "Jericho-trumpet dive siren begins faint and rises with the dive" if k == 0 else f"dive siren {k + 1} (same family)", f"sawtooth-ish siren {f_lo}->{f_hi} Hz (quadratic rise, 6 Hz wobble), -62 to -38 dBFS, ends at its burst frame f{en}", sample=a)
    for fr, seed, tau, g, p in ((2038, 71, 0.2, -6, -0.4), (2046, 72, 0.16, -7, 0.0), (2056, 73, 0.14, -8, 0.4)):
        ln = (2073 * FR - S(fr)) / SR - 0.02          # hard end 1 frame + before f2074 (86.417 s)
        add(fx, S(fr), burst(seed, ln, tau), pan=p, gain=db(g))
    log("effects", 2038, "Bomb burst 1 (low boom, debris, no screams), picture-synced", "low boom + debris clicks, -6 dBFS peak, fully faded by f2073"); log("effects", 2046, "Burst 2", "-7 dBFS peak"); log("effects", 2056, "Burst 3; all impacts decay before frame 2074", "-8 dBFS peak; every effects layer is zero after f2073 until f2160")
    # S07 engine + tracks bed, arrow ticks, lead-tank peak, barrier creak
    r = np.random.default_rng(99); t7 = (T - 90.0)
    near = np.interp(T, [90.0, 92.0, 100.0, 103.5, 104.0], [-26, -20, 0, -7, -9])            # dB, peaks at f2400 (100.0 s)
    duck = np.interp(T, [91.3, 91.5, 98.083, 99.0], [0, -10, -10, 0])                          # effects -10 dB under the S07 VO (f2196 -> f2354), back to full
    env7 = db(near + duck) * win(secs(2160), secs(2508), 2.0, 0.5)
    pe = 2 * np.pi * np.cumsum(31 * (1 + 0.012 * lp(r.standard_normal(N), 0.5))) / SR
    eng = sum(np.sin(h * pe + h) / h ** 0.9 for h in range(1, 13)); eng = lp(eng, 450, 2) + 0.5 * lp(r.standard_normal(N), 140, 2) / 0.3; eng /= rms(eng)
    clat = np.zeros(N); pos = 90.0
    while pos < 104.5:
        i = int(pos * SR); m = int(0.03 * SR); tt = np.arange(m) / SR
        clat[i: i + m] += (bp(r.standard_normal(m), 800, 3500, 2) * np.exp(-tt / 0.008) + 0.6 * np.sin(2 * np.pi * 95 * tt) * np.exp(-tt / 0.012)) * (0.6 + 0.8 * r.random())
        pos += (1 / 11.0) * (1 + 0.18 * (r.random() - 0.5))
    clat /= np.max(np.abs(clat)); bed = eng * db(-24) + clat * db(-22)
    pan7 = np.tanh((T - 100.0) / 3.0) * 0.7; fx += stereo_pan(bed * env7, pan7)
    log("effects", 2160, "Hard cut: engine rumble and track clatter bed fades up", "31 Hz harmonic engine + 11 Hz track clatter, fade-in over 2 s from f2160, approaching/receding level curve, pan sweep left->right across f2400 (-26 dB at start, 0 dB at f2400); engine -24 dBFS RMS and clatter -22 dBFS peak-scale at 0 dB")
    log("effects", 2196, "VO line S07 begins; effects at -10 dB under it", "bed gain -10 dB from f2196 (smooth 0.2 s) ..."); log("effects", 2354, "VO S07 ends; engine/track bed rises back to full", "... back to 0 dB over f2354-f2376 (1.0 s)")
    for fr, f in ((2285, 1500), (2308, 1250), (2336, 1000)):
        add(fx, S(fr), tick(f, f * 0.25, seed=fr), pan=0.55, gain=db(-27))
    log("effects", 2285, "Arrow N draws on the inset: soft tick", "tick 1.5 kHz, -27 dBFS peak"); log("effects", 2308, "Arrow W draws: tick", "tick 1.25 kHz"); log("effects", 2336, "Arrow S draws: tick (three ticks in ~1.9 s)", "tick 1.0 kHz")
    log("effects", 2400, "Lead Panzer I crosses frame centre; clatter and engine peak", "bed level curve peaks (0 dB) at f2400, pan crosses centre")
    n = int(1.4 * SR); pulses = np.zeros(n); pos = 0.0
    while pos < n: pulses[int(pos)] = 1; pos += SR / (21 + 6 * r.random())
    cr = bp(pulses, 160, 520, 2) * np.hanning(n); add(fx, S(2400), cr / np.max(np.abs(cr)), pan=0.5, gain=db(-33))
    log("effects", 2400, "barrier counterweight creaks as dust passes", "low stick-slip creak 160-520 Hz, 1.4 s, -33 dBFS peak, starts at f2400")
    log("effects", 2484, "Rumble sustains through the dissolve into S08", "bed continues at -7..-9 dB until f2496, then fades over f2496-f2508")
    # S08 chime and double tick
    add(fx, S(2670), bell(), pan=0.0, gain=db(-32)); log("effects", 2670, "Single soft mantel-clock chime at 'eleven o'clock'", "inharmonic bell partials on E5, 3.5 s decay, -32 dBFS peak")
    add(fx, S(2729), tick(1700, 480, seed=91), pan=-0.5, gain=db(-28)); add(fx, S(2729) + 3 * FR, tick(2100, 560, seed=92), pan=0.5, gain=db(-28))
    log("effects", 2729, "London and Paris pins light blue: soft double tick", "two ticks: London f2729 (1.7 kHz, pan -0.5), Paris f2732 (2.1 kHz, pan +0.5; second tick is 3 frames later, our choice)")
    return master_fade(fx)

# ---------------------------------------------------------------- MUSIC
def pad(freqs, seed):
    r = np.random.default_rng(seed); x = np.zeros(N)
    for j, f in enumerate(freqs):
        for det in (-0.45, 0.0, 0.45):
            ph = r.random() * 6.28; x += np.sin(2 * np.pi * (f + det) * T + ph) * (1 / (1 + 0.35 * j)) + 0.25 * np.sin(2 * np.pi * 2 * (f + det) * T + ph) / (1 + j)
    return x
def build_music():
    chords = {"Dm": [73.42, 110.0, 146.83, 174.61], "Bb": [58.27, 87.31, 146.83, 174.61], "Gm": [98.0, 146.83, 196.0, 233.08], "fifth": [73.42, 110.0, 146.83], "open": [73.42, 110.0, 146.83, 220.0, 293.66]}
    pads = {k: pad(v, 200 + i) for i, (k, v) in enumerate(chords.items())}
    # chord regions with 3 s cross-fades: Dm 2-16, Bb 16-30, Gm 30-43.33, bare fifth 43.33-..., (S04 ducked, out by 57.8), return at 104 (open chord), resolve to open fifth at 116.083
    g = {"Dm": curve([(0, 0), (2.0, 0), (6.0, 1), (15, 1), (18, 0), (200, 0)]),
         "Bb": curve([(0, 0), (15, 0), (18, 1), (28.5, 1), (31.5, 0), (200, 0)]),
         "Gm": curve([(0, 0), (28.5, 0), (31.5, 1), (41.8, 1), (43.333, 0), (200, 0)]),
         "fifth": curve([(0, 0), (41.8, 0), (43.333, 1), (200, 1)]) * curve([(0, 1), (57.0, 1), (57.8, 0), (103.0, 0), (200, 0)]) ,
         "open": curve([(0, 0), (103.0, 0), (107.0, 1), (114.5, 1), (116.083, 1), (200, 1)])}
    # S04 baked ducking from f1056: -10 dB (ledger), and gone by 57.8 s; "return" at 104 s: Dm-type chord via 'Dm' pad reused
    x = pads["Dm"] * g["Dm"] + pads["Bb"] * g["Bb"] + pads["Gm"] * g["Gm"] + pads["fifth"] * g["fifth"]
    x = x * dbcurve([(0, 0), (secs(1056) - 0.5, 0), (secs(1056) + 0.5, -10), (200, -10)])    # -10 dB from f1056 and onward (music is silent S05-S07 anyway)
    ret = (pads["Dm"] * curve([(0, 0), (103.0, 0), (107.0, 1), (114.0, 1), (116.083, 0), (200, 0)]) + pads["open"] * curve([(0, 0), (114.0, 0), (116.083, 1), (200, 1)]))
    x += ret * curve([(0, 0), (103.0, 0), (104.0, 1), (200, 1)])
    x = lp(x, 1200, 2)
    # restrained level, slow breathing; two decorrelated channels via small delay
    x *= (0.8 + 0.2 * np.sin(2 * np.pi * T / 11.0) ** 2); x = set_rms(x, -37)
    L = x; R = np.roll(x, 211)       # 4.4 ms inter-channel offset for width
    st = np.stack([L, R], axis=1)
    for fr, cue, what in [
        (48, "synthesized D-minor pad enters under it, low", "Dm pad (D2 A2 D3 F3, 3 detuned sines per note + octave), 4 s fade-in from 2.0 s, -37 dBFS RMS (unducked)"),
        (378, "Pad holds through the cut into S02 (dissolve)", "pad continues, chord shifts to Bb (3 s crossfade at 15-18 s)"),
        (720, "pad continues", "Gm pad from 28.5-31.5 s"),
        (1040, "Pad drops to a bare fifth before the cut to night", "bare fifth D2+A2+D3 from f1040 (43.333 s)"),
        (1056, "no music (pad ducked -10 dB since frame 1056)", "-10 dB from f1056; faded out completely by 57.8 s so the S04 end is 'wind alone'"),
        (2496, "pad returns", "Dm pad returns 103-107 s (fade-in begins before the cut so it is present at f2496)"),
        (2786, "pad resolves to open fifth", "open-fifth chord crossfade completes at f2786 (116.083 s)")]:
        log("music", fr, cue, what)
    return master_fade(st)

def write(name, x):
    assert x.shape == (N, 2) and np.max(np.abs(x)) < 1.0, (name, np.max(np.abs(x)))
    sf.write(OUT / f"{name}.wav", x.astype(np.float64), SR, subtype="PCM_24")
    print(f"{name:9s} peak {20*np.log10(np.max(np.abs(x))+1e-12):6.1f} dBFS  rms {20*np.log10(rms(x)):6.1f} dBFS", flush=True)

if __name__ == "__main__":
    dlg, placement = build_dialogue(); write("dialogue", master_fade(dlg))
    json.dump(placement, open(ROOT / "runs/ww2-1939-v2/audio/vo_placement.json", "w"), indent=1)
    write("ambience", build_ambience()); write("effects", build_effects()); write("music", build_music())
    json.dump(MANIFEST, open(ROOT / "runs/ww2-1939-v2/audio/cues_manifest.json", "w"), indent=1, ensure_ascii=False)
