"""BH-EDIT-01 correction round 1: measure D1 (horizon crossing) and D2 (S13 probe) on the final animatic frames and write
edit/round1-fix-report.json (before = edit/round1-before.json, measured on commit 6fc2cae).
The probe's own contribution is isolated by rendering the same S13 frames again with ?noprobe=1 (render.cjs --noprobe 1) and subtracting.
usage: python3 edit/round1_fix_report.py   (after render + build_animatic.py)"""
import json, subprocess
from pathlib import Path
from PIL import Image
import numpy as np
HERE = Path(__file__).resolve().parent.parent
FR = HERE / "animatic-frames"
before = json.loads((HERE / "edit/round1-before.json").read_text())
lum = lambda f: round(float(np.asarray(Image.open(FR / f"{f:06d}.png").convert("L"), dtype=float).mean()), 2)
after_luma = {str(f): lum(f) for f in range(1130, 1176)}
fr = list(range(1014, 1104, 6))
npdir = FR / "noprobe-s13"
subprocess.run(["node", str(HERE / "render.cjs"), "--out", str(npdir), "--noprobe", "1", "--frames", ",".join(map(str, fr))], check=True, capture_output=True)
curve = []
for f in fr:
    a = np.asarray(Image.open(FR / f"{f:06d}.png").convert("RGB")).astype(int)
    b = np.asarray(Image.open(npdir / f"{f:06d}.png").convert("RGB")).astype(int)
    d = (a - b).clip(0).sum(2); ys, xs = np.nonzero(d > 6)
    k = np.unravel_index(d.argmax(), d.shape)
    w = d[ys, xs].astype(float)
    curve.append({"frame": f, "t_s": round(f / 24, 3), "peak_pixel_rgb": a[k].tolist(), "peak_pixel_luma": round(float(0.2126 * a[k][0] + 0.7152 * a[k][1] + 0.0722 * a[k][2]), 1),
                  "probe_pixels_over_threshold": int(len(xs)), "centroid_px": [round(float((xs * w).sum() / w.sum()), 1), round(float((ys * w).sum() / w.sum()), 1)]})
def steps(d, a, b): return {f: round(d[str(f)] - d[str(f - 1)], 2) for f in range(a, b)}
bl = {str(k): v for k, v in before["luma_1130_1175"].items()}
rep = {"task_id": "BH-EDIT-01", "round": 1, "fixes": ["D1 horizon crossing", "D2 S13 probe reddening/dimming"], "shot_boundaries_changed": False,
       "d1": {"change": ["shaders.js: new uMix uniform; exterior ray trace and interior window are blended (mix 0->1 over crossing frame -0.3 s .. +0.3 s) instead of switching branch on one frame",
                         "shaders.js: interior window starts wider than the whole sphere (W 3.3 rad, was 2.25) so the outside universe is visible behind/around the camera from the first interior frame",
                         "camera.js: pre-crossing radius law r = 12.4^(1-u') with eased u' (was linear); shadow grows smoothly, no disk-sweep luma spike",
                         "doc.js: HUD and card fade over 0.8 s around the crossing (were removed on the crossing frame); banner is smaller (1.7 em, top 30 %) and fades in 0.35 s / out 0.6 s over a visible image",
                         "ledger: S15 lens [74,100] (was [95,100]) so the S14 -> S15 cut continues the same lens move; shot boundaries unchanged"],
          "mean_luma_before": bl, "mean_luma_after": after_luma,
          "max_abs_luma_step_1130_1175_before": max(abs(x) for x in steps(bl, 1131, 1176).values()), "max_abs_luma_step_1130_1175_after": max(abs(x) for x in steps(after_luma, 1131, 1176).values()),
          "step_1149_to_1150_before": round(bl["1150"] - bl["1149"], 2), "step_1149_to_1150_after": round(after_luma["1150"] - after_luma["1149"], 2),
          "step_1169_to_1170_cut_after": round(lum(1170) - lum(1169), 2)},
       "d2": {"change": "doc.js freezingProbe: rp = 1 + 11 exp(-tl/0.75) (was /1.8): probe reaches ~1.07 rs at the end of S13; intensity 60 g^4 and temperature 8000 g^2+1800 K unchanged formulas",
              "method": "peak-pixel RGB of the probe (max of probe-only contribution, frame minus same frame rendered with --noprobe 1)", "probe_before": before["probe_every_6_frames"], "probe_after": curve},
       "frames_inspected": [str(FR / f"{f:06d}.png") for f in (1136, 1142, 1146, 1148, 1150, 1152, 1154, 1158, 1162, 1166, 1170, 1176, 1014, 1038, 1062, 1086, 1098)] + ["review/animatic-contact.png (decoded from the new MP4)"]}
(HERE / "edit/round1-fix-report.json").write_text(json.dumps(rep, indent=1) + "\n")
print(json.dumps({k: rep["d1"][k] for k in rep["d1"] if "step" in k}, indent=0))
for c in curve: print(c["frame"], c["peak_pixel_rgb"], c["peak_pixel_luma"], c["probe_pixels_over_threshold"])
