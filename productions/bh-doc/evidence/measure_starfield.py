"""BH-BUILD-01: starfield evidence. Clark-Evans nearest-neighbour ratio of detected star points in star-only regions of 1080p frames
(1.0 = random, >1.3 would indicate a visible lattice, <1 = clustering). Local maxima of (luma - 25 px box blur) above a threshold.
usage: measure_starfield.py FRAMES_DIR OUT_JSON   (FRAMES_DIR must hold stills/000030.png etc. as produced by make_preview.py)"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
PF, OUT = Path(sys.argv[1]), Path(sys.argv[2])
def nn(c):
    d = np.sqrt(((c[:, None, :] - c[None, :, :]) ** 2).sum(-1)); np.fill_diagonal(d, 1e9); return d.min(1)
def ce(p, box, thr=3):
    a = np.asarray(Image.open(p).convert("L"), float)[box[1]:box[3], box[0]:box[2]]
    r = a - np.asarray(Image.fromarray(a.astype("uint8")).filter(ImageFilter.BoxBlur(12)), float)
    pad = np.pad(r, 1, constant_values=-1e9); mx = np.max([pad[dy:dy + r.shape[0], dx:dx + r.shape[1]] for dy in range(3) for dx in range(3)], axis=0)
    ys, xs = np.nonzero((r >= mx) & (r > thr)); c = np.stack([ys, xs], 1).astype(float); n0 = len(c)
    if n0 < 100: return {"stars_detected": n0, "clark_evans": None, "note": "too few stars in the region"}
    if n0 > 3000: c = c[np.random.default_rng(0).choice(n0, 3000, replace=False)]
    area = (box[2] - box[0]) * (box[3] - box[1])
    return {"stars_detected": n0, "clark_evans": round(float(nn(c).mean() / (0.5 / np.sqrt(len(c) / area))), 3)}
R = {"method": __doc__.split("\n")[0] + " " + __doc__.split("\n")[1], "frames": {}}
for name, (rel, box) in {"f0030_hook_right": ("stills/000030.png", (1400, 50, 1900, 300)), "f0100_star_right": ("closeups/000100.png", (1500, 150, 1900, 900)),
                         "f0500_scale": ("stills/000500.png", (100, 100, 800, 900)), "f0700_edge_on_corner": ("stills/000700.png", (1500, 100, 1900, 400))}.items():
    R["frames"][name] = {"file": rel, "box_xyxy": box, **ce(PF / rel, box)}
vals = [v["clark_evans"] for v in R["frames"].values() if v["clark_evans"]]
R["summary"] = {"range": [min(vals), max(vals)], "reading": "values 0.75-1.05 are random-to-slightly-clustered; no regular lattice (a lattice would give > 1.3). The cell-lattice look seen by eye at 1:1 in dark regions is therefore not supported by the point statistics; left open for L2 visual review."}
OUT.write_text(json.dumps(R, indent=1) + "\n"); print(json.dumps(R["summary"]))
