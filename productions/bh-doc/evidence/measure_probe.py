"""BH-BUILD-01 round 2, P2: the probe is a shaded body, not a glow.  All numbers are computed from 1080p PNGs (rendered with --nogfx) and the render manifests.
  body mask   pixels where the frame rendered with the probe body but WITHOUT its glow halo (--noglow) differs from the same frame rendered with no probe (--noprobe) by > 6 luma;
              the connected component nearest the manifest probeScreen point.  (old = the round-1 scene: its glow-only probe, mask threshold 20 % of its peak difference.)
  extent      oriented extent (px) of the mask along its principal axes (major, minor), plus area; the L2 test needs the 1:1 body at least 20 px across at f1000 and f1090.
  terminator  lit/dark structure inside the body: p95 and p10 luma of the body pixels (ratio), and the fractions of body pixels above 50 % of p95 (lit) and below 20 % of p95 (dark).
              A terminator is reported present when both fractions are >= 8 % and the ratio is >= 4.
  stretch     f930 (S11): major/minor axis ratio, the mask fill fraction (area / major x minor) and the 10-90 % edge width across the minor axis (a smear has wide soft edges, a body does not); the edge width is only reported for f930.
usage: measure_probe.py NEW_GLOW_OFF_DIR NEW_NOPROBE_DIR OLD_DIR OLD_NOPROBE_DIR NEW_FULL_DIR OUT_JSON"""
import glob, json, sys
from pathlib import Path
import numpy as np
from PIL import Image
ngo, nnp, odir, onp, nfull, OUT = [Path(x) for x in sys.argv[1:7]]
FR = [930, 1000, 1090]
L = lambda p: np.asarray(Image.open(p).convert("L"), np.float32)
def man(d):
    m = {}
    for p in sorted(glob.glob(str(d / "manifest-*.json"))):
        for f in json.load(open(p))["frames"]: m[f["frame"]] = f
    return m
def comp(mask, seed):   # 8-connected component of the mask pixel nearest to seed (x, y)
    ys, xs = np.nonzero(mask)
    if len(xs) == 0: return None
    i = int(np.argmin((xs - seed[0]) ** 2 + (ys - seed[1]) ** 2)); lab = np.zeros(mask.shape, bool); st = [(ys[i], xs[i])]; lab[ys[i], xs[i]] = True; H, W = mask.shape
    while st:
        y, x = st.pop()
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                yy, xx = y + dy, x + dx
                if 0 <= yy < H and 0 <= xx < W and mask[yy, xx] and not lab[yy, xx]: lab[yy, xx] = True; st.append((yy, xx))
    return lab
def shape(lab):
    ys, xs = np.nonzero(lab); c = np.array([xs.mean(), ys.mean()]); P = np.c_[xs, ys] - c
    w, v = np.linalg.eigh(np.cov(P.T)); v = v[:, ::-1]; a = P @ v   # principal axes (major first)
    ext = a.max(0) - a.min(0) + 1
    return c, v, a, {"area_px": int(lab.sum()), "major_px": round(float(ext[0]), 1), "minor_px": round(float(ext[1]), 1), "aspect": round(float(ext[0] / max(ext[1], 1)), 2), "fill": round(float(lab.sum() / max(ext[0] * ext[1], 1)), 3), "bbox_px": [int(xs.max() - xs.min() + 1), int(ys.max() - ys.min() + 1)]}
def terminator(rgbL, lab):
    v = rgbL[lab]; p95, p10 = float(np.percentile(v, 95)), float(np.percentile(v, 10))
    lit = float((v > 0.5 * p95).mean()); dark = float((v < 0.2 * p95).mean()); ratio = p95 / max(p10, 0.5)
    return {"p95_luma": round(p95, 1), "p10_luma": round(p10, 1), "p95_over_p10": round(ratio, 1), "lit_fraction": round(lit, 3), "dark_fraction": round(dark, 3), "terminator_present": bool(lit >= 0.08 and dark >= 0.08 and ratio >= 4)}
def edge10_90(diff, c, v, ext):
    """across-minor-axis profile of the (glow-off) probe-minus-noprobe difference, sampled at 11 stations along the central 60 % of the major axis; per station: the distance between the 10 % and 90 % levels of the outer edge."""
    H, W = diff.shape; maj, mnr = v[:, 0], v[:, 1]; out = []
    for s in np.linspace(-0.3, 0.3, 11) * ext[0]:
        pts = c + maj * s; prof = []
        for u in np.arange(-0.75 * ext[1] - 6, 0.75 * ext[1] + 6.01, 0.5):
            q = pts + mnr * u; x, y = int(round(q[0])), int(round(q[1])); prof.append(diff[y, x] if 0 <= x < W and 0 <= y < H else 0.0)
        prof = np.array(prof); pk = prof.max()
        if pk < 12: continue
        i = int(prof.argmax()); j = i
        while j < len(prof) - 1 and prof[j] > 0.1 * pk: j += 1
        k = i
        while k < len(prof) - 1 and prof[k] > 0.9 * pk: k += 1
        out.append((j - k) * 0.5)
    return round(float(np.median(out)), 2) if out else None
if __name__ == "__main__":
    mn, mo = man(nfull), man(odir); R = {"definitions": __doc__.strip().split("\n"), "frames": {}}
    for f in FR:
        a = L(ngo / f"{f:06d}.png"); b = L(nnp / f"{f:06d}.png"); diff = np.abs(a - b); H, W = a.shape
        sx, sy = mn[f]["probeScreen"][0] * W, mn[f]["probeScreen"][1] * H
        lab = comp(diff > 6, (sx, sy)); r = {"probe_screen_px": [round(sx, 1), round(sy, 1)]}
        c, v, ax, sh = shape(lab); r["new"] = {**sh, **terminator(a, lab), "edge_10_90_px": edge10_90(diff, c, v, ax.max(0) - ax.min(0) + 1) if f == 930 else None}
        oa = L(odir / f"{f:06d}.png"); ob = L(onp / f"{f:06d}.png"); od = np.abs(oa - ob); osx, osy = mo[f]["probeScreen"][0] * W, mo[f]["probeScreen"][1] * H
        olab = comp(od > 0.2 * od.max(), (osx, osy)); oc, ov, oax, osh = shape(olab); r["old_round1"] = {**osh, **terminator(oa, olab), "edge_10_90_px": edge10_90(od, oc, ov, oax.max(0) - oax.min(0) + 1) if f == 930 else None}
        R["frames"][f"f{f}"] = r
    R["checks"] = {"f1000_body_ge_20px": R["frames"]["f1000"]["new"]["minor_px"] >= 20 or R["frames"]["f1000"]["new"]["major_px"] >= 20,
                   "f1000_min_extent_ge_20px": min(R["frames"]["f1000"]["new"]["bbox_px"]) >= 20,
                   "f1090_min_extent_ge_20px": min(R["frames"]["f1090"]["new"]["bbox_px"]) >= 20,
                   "f1000_terminator": R["frames"]["f1000"]["new"]["terminator_present"], "f1090_terminator": R["frames"]["f1090"]["new"]["terminator_present"],
                   "f930_stretched_aspect_ge_3": R["frames"]["f930"]["new"]["aspect"] >= 3.0}
    OUT.write_text(json.dumps(R, indent=1) + "\n"); print(json.dumps(R["frames"], indent=0)); print(R["checks"])
