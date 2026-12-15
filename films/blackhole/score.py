"""Procedural ambient score + sound design (deterministic, author-generated, no samples).
Writes audio/score.wav (48 kHz stereo float)."""
import numpy as np, soundfile as sf
from pathlib import Path

SR, DUR, T_CROSS = 48000, 60.0, 43.0
rng = np.random.default_rng(7)
t = np.arange(int(SR * DUR)) / SR
def sm(a, b, x): u = np.clip((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u)

def lowpass(x, cutoff):
    # one-pole low-pass with per-sample cutoff
    a = np.exp(-2 * np.pi * np.broadcast_to(cutoff, x.shape) / SR)
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)):
        acc = (1 - a[i]) * x[i] + a[i] * acc; y[i] = acc
    return y

# Drone pad: detuned partials of A1 with slow beating, rising tension toward the horizon.
pad = np.zeros((len(t), 2))
for f, amp in [(55.0, 1.0), (82.41, 0.55), (110.0, 0.35), (164.8, 0.18), (220.0, 0.08)]:
    for ch, det in enumerate((-0.12, 0.13)):
        ph = 2 * np.pi * (f + det) * t + 0.6 * np.sin(2 * np.pi * 0.05 * t + f)
        pad[:, ch] += amp * np.sin(ph) * (0.75 + 0.25 * np.sin(2 * np.pi * (0.07 + f / 3000) * t))
tension = sm(18, T_CROSS, t)
# Pitch-bending high partial ("gravitational" redshift feel) that drops after crossing
fb = 330 * (1 + 0.5 * tension) * np.where(t > T_CROSS, np.exp(-(t - T_CROSS) / 4), 1)
hi = np.sin(2 * np.pi * np.cumsum(fb) / SR) * 0.10 * sm(14, 30, t)
pad += hi[:, None]
pad *= (0.22 * sm(0, 4, t) * (1 - 0.65 * sm(T_CROSS - 0.3, T_CROSS + 0.6, t)) + 0.12 * sm(T_CROSS + 1, T_CROSS + 6, t))[:, None]

# Rumble: filtered noise swelling into the crossing.
noise = rng.standard_normal(len(t))
rumble = lowpass(noise, 60 + 240 * tension) * (0.15 + 1.6 * tension) * (1 - sm(T_CROSS, T_CROSS + 0.4, t))
rumble = np.stack([rumble, np.roll(rumble, 211)], 1) * 0.9

# Horizon "whoomph": sub drop at the crossing.
dt = np.clip(t - T_CROSS, 0, None)
sub = np.sin(2 * np.pi * (48 * dt - 14 * dt * dt / 2)) * np.exp(-dt / 2.2) * (t > T_CROSS) * 0.55
sub = np.stack([sub, sub], 1)

# Interior: sparse, slowly descending tones.
inner = np.zeros(len(t))
for k, (s, f) in enumerate([(47, 196.0), (50, 174.6), (53, 146.8)]):
    d = np.clip(t - s, 0, None)
    inner += np.sin(2 * np.pi * f * d) * (t > s) * np.exp(-d / 3.5) * (1 - np.exp(-d * 30)) * 0.07
inner = np.stack([inner, np.roll(inner, 960)], 1)

# Whooshes into each cut of the v2 edit: band-limited noise swell peaking on the cut.
whoosh = np.zeros(len(t))
wn = rng.standard_normal(len(t))
for tc in (3.5, 10.2, 15.3, 19.3, 21.3, 25.0, 31.0, 37.5):
    m = (t > tc - 1.2) & (t < tc + 0.6)
    env = np.where(t < tc, np.clip((t - (tc - 1.2)) / 1.2, 0, 1) ** 2, np.clip(1 - (t - tc) / 0.6, 0, 1) ** 1.5) * m
    whoosh += wn * env
whoosh = lowpass(whoosh, 900.0) - lowpass(whoosh, 120.0)
whoosh = np.stack([whoosh, np.roll(whoosh, 400)], 1) * 2.2

# Supernova: low boom + bright noise burst at 8.6 s
db = np.clip(t - 8.6, 0, None)
boom = (np.sin(2 * np.pi * (38 * db - 9 * db * db)) * np.exp(-db / 1.4) + lowpass(rng.standard_normal(len(t)), 2500.0) * np.exp(-db / 0.5) * 0.8) * (t > 8.6) * 0.8
boom = np.stack([boom, np.roll(boom, 120)], 1)

mix = pad + rumble + sub + inner + whoosh + boom
mix *= (1 - sm(DUR - 4.5, DUR - 0.5, t))[:, None]
mix /= max(1e-9, np.abs(mix).max()) / 0.7
Path("audio").mkdir(exist_ok=True)
sf.write("audio/score.wav", mix.astype(np.float32), SR, subtype="FLOAT")
print("score.wav", mix.shape, float(np.abs(mix).max()))
