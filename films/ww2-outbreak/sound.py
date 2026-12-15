"""Synthesize the deterministic music bed and sound effects (no third-party samples) for the 1939 test film.
Writes 48 kHz stereo float WAV stems: music.wav and sfx.wav, each exactly 120 s."""
import sys, wave
from pathlib import Path
import numpy as np

SR, DUR = 48000, 120.0
N = int(SR * DUR)
rs = np.random.default_rng(1939)
t = np.arange(N) / SR


def lp(x, a):  # one-pole low-pass, a in (0,1): smaller = darker
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)):
        acc += a * (x[i] - acc); y[i] = acc
    return y


def lp_fast(x, cutoff):  # FFT brick-ish low-pass for long noise beds
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / cutoff) ** 4); return np.fft.irfft(X, len(x))


def bp_fast(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= (1 / (1 + (f / hi) ** 4)) * (1 / (1 + (lo / np.maximum(f, 1)) ** 4)); return np.fft.irfft(X, len(x))


def env(a, b, fade=1.0):
    return np.clip((t - a) / fade, 0, 1) * np.clip((b - t) / fade, 0, 1)


def boom(at, gain=1.0, length=4.0, cutoff=180, crack=0.0):
    n = int(length * SR); tt = np.arange(n) / SR
    s = lp_fast(rs.standard_normal(n), cutoff) * np.exp(-tt * 1.6) * 6
    s += np.sin(2 * np.pi * (45 * tt - 8 * tt * tt)) * np.exp(-tt * 2.5) * 0.8
    if crack: s += rs.standard_normal(n) * np.exp(-tt * 40) * crack
    out = np.zeros(N); i = int(at * SR); out[i:i + n] = s[:N - i] * gain; return out


def main(outdir):
    out = Path(outdir); out.mkdir(parents=True, exist_ok=True)
    # --- music: slow D-minor pad with gentle beating; rises in tension in the middle, resolves to an open fifth.
    chords = [(0, [73.42, 110.0, 146.83, 174.61]), (30, [69.30, 103.83, 138.59, 164.81]), (58, [65.41, 98.0, 130.81, 155.56]), (104, [73.42, 110.0, 146.83, 220.0])]
    music = np.zeros(N)
    for k, (start, freqs) in enumerate(chords):
        end = chords[k + 1][0] if k + 1 < len(chords) else DUR
        e = env(start - 1.5, end + 1.5, 3.0)
        for j, f in enumerate(freqs):
            for det in (-0.6, 0.6):
                music += e * np.sin(2 * np.pi * (f + det) * t + j) * (0.12 / (1 + j * 0.4))
    music *= 0.6 + 0.4 * np.sin(2 * np.pi * t / 9.0) ** 2
    music *= 1 - 0.55 * env(44, 104, 2.0)  # leave room for the effects in the action scenes
    music *= np.clip(t / 2, 0, 1) * np.clip((DUR - t) / 3, 0, 1)
    # --- sfx
    sfx = np.zeros(N)
    noise = rs.standard_normal(N)
    sfx += lp_fast(noise, 400) * env(44, 58, 1.0) * 0.25  # night wind at Gleiwitz
    for at in (44 + 9.0, 44 + 10.2, 44 + 10.5):  # distant pistol shots of the staged raid
        sfx += boom(at, 0.25, 0.6, 2500, 0.4)
    sea = bp_fast(noise, 150, 1200) * (0.6 + 0.4 * np.sin(2 * np.pi * t / 5.3) ** 2)
    sfx += sea * env(58, 76, 1.0) * 0.35
    for s in (4.0, 4.6, 9.2, 9.8, 14.0):  # 28 cm salvoes, then impacts on the peninsula
        sfx += boom(58 + s, 1.0, 4.5, 220, 0.8) + boom(58 + s + 1.4 + 0.9, 0.45, 4.0, 120)
    # dive-bomber drone and rising dive whine (Ju 87 sirens), then bomb blasts
    for i in range(3):
        a = 76 + 0.5 + i * 1.3
        e = env(a, a + 9, 1.5); f = 420 + 380 * np.clip((t - a) / 5.5, 0, 1) ** 1.5
        ph = 2 * np.pi * np.cumsum(f) / SR
        sfx += e * (np.sin(ph) * 0.05 + np.sin(ph * 1.5) * 0.02) * (1 - np.clip((t - a - 5.5) / 3, 0, 1))
        ph2 = 2 * np.pi * np.cumsum(np.full(N, 95.0 + i * 7)) / SR
        sfx += e * np.sign(np.sin(ph2)) * 0.02
    for s in (6.2, 7.0, 8.1, 10.5, 11.3):
        sfx += boom(76 + s, 0.8, 5.0, 160, 0.3)
    # tanks: engine rumble and track clatter growing as the column approaches
    near = np.clip((t - 90) / 14, 0, 1) ** 1.5
    eng = lp_fast(noise, 120) * 4 + np.sign(np.sin(2 * np.pi * 31 * t)) * 0.15
    clat = bp_fast(noise, 900, 3500) * (np.sin(2 * np.pi * 11 * t) > 0.6)
    sfx += (eng * 0.25 + clat * 0.35) * (0.15 + 0.85 * near) * env(90, 104, 0.6)
    sfx += lp_fast(noise, 900) * env(0, 44, 2) * 0.012  # quiet room tone under the map and desk shots
    sfx += lp_fast(noise, 900) * env(104, 120, 2) * 0.012
    for name, x in (("music", music), ("sfx", sfx)):
        x = x / max(1e-9, np.abs(x).max()) * 0.7
        st = np.stack([x, x], 1) if name == "music" else np.stack([x * 0.95, x], 1)
        with wave.open(str(out / f"{name}.wav"), "wb") as w:
            w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
            w.writeframes((np.clip(st, -1, 1) * 32767).astype("<i2").tobytes())
    print("wrote", out)


if __name__ == "__main__":
    main(sys.argv[1])
