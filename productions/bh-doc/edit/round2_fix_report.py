"""BH-EDIT-01 correction round 2: N1 (interior ring out of frame / whip) and D3 (S11/S12 cut vs voice).
Writes edit/round2-fix-report.json. 'before' = edit/round2-before.json (round-1 animatic, commit 298acd0); 'after' is measured here on the
final animatic-frames. usage: python3 edit/round2_fix_report.py   (after render + build_animatic.py + measure_animatic.py)"""
import json, subprocess, wave
from pathlib import Path
from PIL import Image
import numpy as np
import ring_metric
HERE = Path(__file__).resolve().parent.parent
FR = HERE / "animatic-frames"
B = json.loads((HERE / "edit/round2-before.json").read_text())
led = json.loads((HERE / "edit/shot-ledger.json").read_text()); sid = {s["id"]: s for s in led["shots"]}
narr = json.loads((HERE / "narration.json").read_text())
Y = {f: np.asarray(Image.open(FR / f"{f:06d}.png").convert("L"), dtype=float) for f in range(1100, 1333)}
# ---- N1
ra = ring_metric.series(FR, 1150, 1333)
rb = {int(k): v for k, v in B["ring_bright_fraction_1150_1332"].items()}
def rng(fr):
    o = []
    for x in fr:
        if o and x == o[-1][1] + 1: o[-1][1] = x
        else: o.append([x, x])
    return o
oofb = [f for f, v in rb.items() if v < ring_metric.LIMIT]; oofa = [f for f, v in ra.items() if v < ring_metric.LIMIT]
cuts = (1170, 1254)
da = {f: float(np.abs(Y[f] - Y[f - 1]).mean()) for f in range(1171, 1333) if f not in cuts}
db = {int(k): v for k, v in B["frame_diff_mean_abs_luma_1170_1332"].items() if int(k) not in cuts and int(k) > 1170}
top = lambda d: [{"frame": f, "diff": round(v, 2)} for f, v in sorted(d.items(), key=lambda x: -x[1])[:5]]
# ---- D1 / D2 regression
lum = {f: float(Y[f].mean()) for f in range(1130, 1176)}
step = {f: lum[f] - lum[f - 1] for f in range(1131, 1176) if f != 1170}
fr = list(range(1014, 1104, 6)); npdir = FR / "noprobe-s13"
subprocess.run(["node", str(HERE / "render.cjs"), "--out", str(npdir), "--noprobe", "1", "--frames", ",".join(map(str, fr))], check=True, capture_output=True)
curve = []
for f in fr:
    a = np.asarray(Image.open(FR / f"{f:06d}.png").convert("RGB")).astype(int); b = np.asarray(Image.open(npdir / f"{f:06d}.png").convert("RGB")).astype(int)
    d = (a - b).clip(0).sum(2); ys, xs = np.nonzero(d > 6); k = np.unravel_index(d.argmax(), d.shape)
    curve.append({"frame": f, "t_s": round(f / 24, 3), "peak_pixel_rgb": a[k].tolist(), "probe_pixels_over_threshold": int(len(xs))})
# ---- D3 narration evidence
with wave.open(str(HERE / "animatic/L07.wav")) as wv:
    sr = wv.getframerate(); x = np.frombuffer(wv.readframes(wv.getnframes()), dtype=np.int16).astype(float) / 32768
w10 = int(0.01 * sr); env = np.array([np.sqrt((x[i:i + w10] ** 2).mean()) for i in range(0, len(x) - w10, w10)])
runs, st = [], None
for i, v in enumerate(env < 0.01):
    if v and st is None: st = i
    if not v and st is not None: runs.append((st * 0.01, i * 0.01)); st = None
gap = max((r for r in runs if 1.0 < r[0] < len(x) / sr - 1.0), key=lambda r: r[1] - r[0])
l07 = next(l for l in narr["lines"] if l["id"] == "L07")
g0, g1 = l07["start_s"] + gap[0], l07["start_s"] + gap[1]
new_cut = sid["S12-giant-bh"]["start"]
rep = {"task_id": "BH-EDIT-01", "round": 2, "fixes": ["N1 interior window/ring out of frame + whip", "D3 S11/S12 cut vs voice"], "d4_or_other_minors_touched": False, "narration_json_changed": False,
       "n1": {"real_cause": ["(a) camera turn law of round 1 (fixed 3 s smoothstep of the gaze from the hole to ~0.06 pi from the outward direction) swung the gaze past the window ring while the ring (0.86 W, W from 3.3 rad, shrinking slowly) was still wide, so the ring left the field of view for the middle of S15/S16",
                          "(b) the f1198 'whip' (frame diff 31.6) was NOT camera speed: the gaze passed through the zenith and the basis right = fwd x worldUp flipped sign for one frame. This also existed in rounds 0-1."],
          "change": ["camera.js egoAt(t, d, halfFov): after the crossing the gaze angle from the outward direction tracks the ring: thetaG = max(0.5 ring, ring - 0.55 halfFov), blended in over 0.8 s; old fixed turn removed; windowRing(p) = 0.86 * 3.3 * (1 - p^0.75) mirrors shaders.js",
                     "camera.js returns an up reference rotated with the view; scene.js builds right = fwd x up (was fwd x worldUp); doc.js passes it through. Identical to before until the crossing.",
                     "doc.js ego(): passes half-FOV (ledger lens interpolation) to egoAt"],
          "criterion": f"bright fraction = share of pixels with luma > 50 outside HUD/card/banner/caption zones; < {ring_metric.LIMIT*100:.1f} % = out of frame (edit/ring_metric.py)",
          "frames_out_of_frame_before": {"count": len(oofb), "ranges": rng(oofb)}, "frames_out_of_frame_after": {"count": len(oofa), "ranges": rng(oofa),
                "note": "after: only the last frames before the singularity, where the window has collapsed to a point (natural end of the shrink); S15 and S16 interior otherwise 0 frames out of frame"},
          "ring_bright_fraction_per_frame_before": {str(k): v for k, v in rb.items()}, "ring_bright_fraction_per_frame_after": {str(k): v for k, v in ra.items()},
          "max_frame_diff_S15_S16_excluding_cuts_1170_1254": {"before_top5": top(db), "after_top5": top(da), "after_max": round(max(da.values()), 2), "limit": 20},
          "caveat_S16_changed": "S16 frames 1254-1326 changed in round 1 (the turn law and wider window changed what S16 shows; not stated in the round-1 report) and change again in round 2."},
       "d3": {"old_cut_frame": 912, "old_cut_s": 38.0, "new_cut_frame": new_cut, "new_cut_s": round(new_cut / 24, 3), "S11": [sid["S11-small-bh"]["start"], sid["S11-small-bh"]["end_exclusive"]], "S12": [sid["S12-giant-bh"]["start"], sid["S12-giant-bh"]["end_exclusive"]],
          "evidence": {"line": "L07", "line_start_s": l07["start_s"], "line_end_s": l07["end_s"], "source": "RMS envelope (10 ms) of animatic/L07.wav (Kokoro placeholder), silence = RMS < 1 % FS",
                       "silent_runs_over_0.15s_s_in_line": [[round(a, 2), round(b, 2)] for a, b in runs if b - a >= 0.15],
                       "sentence_gap_abs_s": [round(g0, 3), round(g1, 3)], "cut_inside_gap": bool(g0 <= new_cut / 24 <= g1),
                       "old_cut_was_inside_sentence_1": bool(l07["start_s"] < 38.0 < g0)},
          "narration_text_unchanged": True, "only_boundary_changed": "S11 end / S12 start", "S11_len_s": round(sid["S11-small-bh"]["frames"] / 24, 3), "S12_len_s": round(sid["S12-giant-bh"]["frames"] / 24, 3)},
       "regression": {"d1_mean_luma_max_abs_step_1130_1175_excluding_cut_1170": round(max(abs(v) for v in step.values()), 2), "d1_limit": 12, "d1_before_max": 4.24,
                      "d1_step_1149_to_1150": round(lum[1150] - lum[1149], 2), "d1_step_1169_to_1170_cut": round(lum[1170] - lum[1169], 2),
                      "d2_probe_peak_rgb_after_every_6_frames": curve, "d2_probe_peak_rgb_before_every_6_frames": B["d2_probe_every_6_frames"],
                      "note_crossing_diffs": "frame-to-frame |diff| at 1146-1150 (21-26) is the exterior-to-interior cross-fade of D1 (unchanged by round 2, identical pixels); the S15/S16 spike limit applies from 1171."},
       "frames_inspected": [str(FR / f"{f:06d}.png") for f in (1150, 1170, 1180, 1196, 1197, 1198, 1199, 1200, 1218, 1237, 1254, 1256, 1275, 1294, 1313, 1328)] + ["montages of frames 1180..1313 every 19 and 1196..1204 (scratchpad)", "review/animatic-contact.png"]}
(HERE / "edit/round2-fix-report.json").write_text(json.dumps(rep, indent=1) + "\n")
print(json.dumps({k: rep["n1"][k] for k in ("frames_out_of_frame_before", "frames_out_of_frame_after", "max_frame_diff_S15_S16_excluding_cuts_1170_1254")}))
print(json.dumps(rep["d3"]["evidence"])); print(json.dumps({k: v for k, v in rep["regression"].items() if k.startswith("d1")}))
for c in curve: print(c["frame"], c["peak_pixel_rgb"])
