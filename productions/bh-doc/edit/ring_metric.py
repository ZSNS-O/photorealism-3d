"""Out-of-frame test for the interior window/ring (BH-EDIT-01 round 2, defect N1).
bright fraction = share of pixels with luma > 50 (0-255) that lie OUTSIDE every graphic box on that frame
(boxes come from the render manifest, getBoundingClientRect of each visible overlay element, padded 1 %).
A frame counts as 'ring out of frame' when the fraction is below LIMIT (0.3 %), the same criterion the L2 reviewer used."""
import glob, json
from pathlib import Path
import numpy as np
from PIL import Image
LIMIT = 0.003
def load_manifest(frames_dir):
    man = {}
    for m in sorted(glob.glob(str(Path(frames_dir) / "manifest-*.json"))):
        for f in json.load(open(m))["frames"]: man[f["frame"]] = f
    return man
def bright_fraction(png, rects, W=480, H=270, pad=0.01):
    a = np.asarray(Image.open(png).convert("L"), dtype=float)
    mask = np.ones(a.shape, bool)
    for r in rects:
        if r["k"].startswith("svg"): continue
        x0, x1 = int(max(0, (r["x0"] - pad) * W)), int(min(W, (r["x1"] + pad) * W + 1)); y0, y1 = int(max(0, (r["y0"] - pad) * H)), int(min(H, (r["y1"] + pad) * H + 1))
        mask[y0:y1, x0:x1] = False
    mask[: int(0.12 * H), int(0.7 * W):] = False   # corner tag
    mask[int(0.88 * H):, :] = False                  # burned caption zone (bottom band)
    return float(((a > 50) & mask).sum() / max(1, mask.sum()))
def series(frames_dir, a, b):
    man = load_manifest(frames_dir)
    return {f: round(bright_fraction(Path(frames_dir) / f"{f:06d}.png", man[f]["gfx"]), 5) for f in range(a, b)}
