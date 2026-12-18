"""Procedural score and sound design (no samples), then mix with narration.
Writes audio/mix.wav (48 kHz stereo) and audio/mix.mp3. Run after tts.py."""
import json, subprocess
from pathlib import Path
import numpy as np, soundfile as sf
here = Path(__file__).parent; SR = 48000; D = 122.0; N = int(SR * D)
t = np.arange(N) / SR; rng = np.random.default_rng(1939)
def env(a, b, fade=1.5):
    return np.clip(np.minimum((t - a) / fade, (b - t) / fade), 0, 1)
def lowpass(x, k):  # one-pole
    y = np.empty_like(x); acc = 0.0; a = k
    for i in range(0, len(x), 4096):
        seg = x[i:i + 4096]; out = np.empty_like(seg)
        for j, v in enumerate(seg): acc += a * (v - acc); out[j] = acc
        y[i:i + 4096] = out
    return y
L = np.zeros(N); R = np.zeros(N)
# pad: minor chords, slow, shifting by section (D minor -> Bb -> G minor -> A)
chords = [(0, [146.8, 174.6, 220.0]), (27.4, [116.5, 146.8, 174.6]), (37.6, [98.0, 116.5, 146.8]), (50.4, [110.0, 138.6, 164.8]),
          (66.0, [146.8, 174.6, 220.0]), (78.2, [98.0, 116.5, 146.8]), (88.6, [116.5, 146.8, 174.6]), (100.6, [110.0, 130.8, 164.8]), (113.6, [146.8, 174.6, 220.0])]
for i, (a, fr) in enumerate(chords):
    b = chords[i + 1][0] if i + 1 < len(chords) else D
    e = env(a - 1.0, b + 1.0, 2.0)
    for k, f in enumerate(fr):
        for det in (-0.6, 0.6):
            ph = 2 * np.pi * (f + det) * t + k
            v = (np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.12 * np.sin(3 * ph)) * e * 0.022
            L += v * (1.1 if det < 0 else 0.9); R += v * (0.9 if det < 0 else 1.1)
    bass = np.sin(2 * np.pi * fr[0] / 2 * t) * e * 0.05; L += bass; R += bass
# swell into the end
sw = env(112, 122, 3) * np.clip((t - 112) / 6, 0, 1); L *= 1 + 0.6 * sw; R *= 1 + 0.6 * sw
def boom(at, amp=0.6, dur=2.5, f0=48):
    i0 = int(at * SR); n = int(dur * SR); tt = np.arange(n) / SR
    s = (np.sin(2 * np.pi * f0 * tt * (1 - 0.3 * tt / dur)) * np.exp(-tt * 2.2) + rng.standard_normal(n) * np.exp(-tt * 6) * 0.5) * amp
    s = lowpass(s, 0.08); j = min(N, i0 + n); L[i0:j] += s[:j - i0]; R[i0:j] += s[:j - i0]
def pop(at, amp=0.25):
    i0 = int(at * SR); n = int(0.25 * SR); tt = np.arange(n) / SR
    s = rng.standard_normal(n) * np.exp(-tt * 40) * amp; j = min(N, i0 + n); L[i0:j] += s[:j - i0] * 0.8; R[i0:j] += s[:j - i0]
# night wind at Gleiwitz, sea at Westerplatte, wireless hiss in London
noise = rng.standard_normal(N)
wind = lowpass(noise, 0.01) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.13 * t)) * env(50.4, 66.0, 0.6) * 0.9
sea = lowpass(noise, 0.03) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.16 * t) ** 2) * env(66.0, 78.2, 0.6) * 0.8
hiss = (noise - lowpass(noise, 0.2)) * env(88.6, 100.6, 0.6) * 0.012
L += wind + sea + hiss; R += np.roll(wind, 900) + np.roll(sea, 1200) + hiss
for s0 in [58.2, 58.5, 59.4, 60.1, 60.3]: pop(s0)
for f in [67.2, 69.6, 72.0, 74.5, 76.4]: boom(f, 0.7); boom(f + 1.1 + 0.6, 0.3, 2.0, 40)
boom(16.8, 0.25, 3, 36); boom(29.6, 0.25, 3, 36); boom(102.5, 0.3, 3, 36); boom(107.5, 0.3, 3, 36)
# narration (centre), duck music under it
tm = json.loads((here / "audio/narration-timing.json").read_text())
voice = np.zeros(N)
for c in tm:
    v, sr = sf.read(here / "audio" / c["file"]); assert sr in (24000, 48000)
    if sr == 24000: v = np.interp(np.arange(len(v) * 2) / 2, np.arange(len(v)), v)
    i0 = int(c["start"] * SR); j = min(N, i0 + len(v)); voice[i0:j] += v[:j - i0]
vel = lowpass(np.abs(voice), 0.0005); duck = 1 - 0.45 * np.clip(vel / (vel.max() + 1e-9) * 3, 0, 1)
L = L * duck + voice * 0.95; R = R * duck + voice * 0.95
fade = np.clip((D - t) / 1.6, 0, 1) * np.clip(t / 0.5, 0, 1); L *= fade; R *= fade
mix = np.stack([L, R], 1); mix *= 0.89 / np.abs(mix).max()
sf.write(here / "audio/mix.wav", mix.astype(np.float32), SR, subtype="PCM_16")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(here / "audio/mix.wav"), "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "48000", "-b:a", "160k", str(here / "audio/mix.mp3")], check=True)
print("ok", mix.shape)
