"""BH-BUILD-01 round 2, P1 measurements on 1080p frames rendered with --nogfx (no overlay):
  halo_sweep   trimmed-mean luma (values within 10 of the bin median) of 1-degree bins on an annulus (+/-3 % of R) at r = 1.15 R around the star (R from the bright-disc area); reports the largest relative step
               between adjacent bins and where (the L2 test: <= 2 %); the seam suspect is the atan2 branch cut at the world -x direction.
  hue          hue/saturation of the star body and of its limb ring (outer 75-100 % of the disc), against the Betelgeuse reference (same definition).
  filaments    high-pass energy (image minus 6 px Gaussian-like box blur, std of the residual) inside the supernova shell annulus, new vs old frames and the Crab crop.
usage: measure_p1.py NEW_DIR OLD_DIR OUT_JSON [NEW_NOSKY_DIR OLD_NOSKY_DIR]   (the NOSKY dirs hold the halo sweep frames rendered with --nogfx --nosky)"""
import json, os, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, str(Path(__file__).resolve().parent))
from hue_util import rgb_to_hsv
HERE = Path(__file__).resolve().parent.parent
NEW, OLD, OUT = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
SKY = {"new": Path(sys.argv[4]), "old": Path(sys.argv[5])} if len(sys.argv) > 5 else {}   # the same frames rendered with --nosky (no background sky, no point stars): the halo sweep reads these so only the star's own halo is measured
SWEEP = [int(x) for x in os.environ["P1_SWEEP"].split(",")] if os.environ.get("P1_SWEEP") else list(range(84, 191, 6)) + [190]   # f84-190, every 6th frame (plus the last)
L = lambda p: np.asarray(Image.open(p).convert("L"), float)
RGB = lambda p: np.asarray(Image.open(p).convert("RGB"))
def disc(a, frac=0.7):
    m = a > frac * np.percentile(a, 99.5); ys, xs = np.nonzero(m); return xs.mean(), ys.mean(), float(np.sqrt(m.sum() / np.pi))
def halo_sweep(p, k=1.15, ss=None, sky=None):
    a = L(sky if (sky is not None and sky.exists()) else p); H, W = a.shape
    cx, cy, R = (ss["xy"][0] * W, ss["xy"][1] * H, ss["R_px"]) if ss else disc(a)   # geometric centre/radius from the render manifest (starScreen)
    yy, xx = np.indices(a.shape); r = np.hypot(xx - cx, yy - cy); th = (np.degrees(np.arctan2(-(yy - cy), xx - cx)) + 360) % 360   # 0 = screen right, 90 = up, 180 = screen left
    hw = max(0.03, 8.0 / R); ring = (r > (k - hw) * R) & (r < (k + hw) * R); bins = th[ring].astype(int) % 360; vals = a[ring]
    clean = sky is not None and sky.exists()   # --nosky frame: no point stars, so no outlier trimming is needed
    # the annulus has a radial brightness gradient (bloom falloff); remove the global linear radial trend so the per-bin mean does not depend on which pixel radii happen to fall in the bin
    vals = vals - np.polyfit(r[ring], vals, 1)[0] * (r[ring] - k * R)
    m = np.full(360, np.nan)
    for i in range(360):
        v = vals[bins == i]
        if len(v) > 20:
            if clean: m[i] = v.mean()
            else: md = np.median(v); m[i] = v[np.abs(v - md) <= 10].mean()   # frames with sky: trimmed mean per 1-degree bin so point stars (outliers) are ignored
    ok = ~np.isnan(m); mean = np.nanmean(m)
    d = np.abs(np.diff(np.r_[m, m[0]])) / mean; d = np.where(np.isnan(d), 0, d); i = int(d.argmax())
    # centre-corrected variant: a sub-pixel error in the star centre puts a cos/sin(theta) term on a steep radial gradient (bloom); fit and remove that first harmonic only (a step/seam is not a first harmonic) and re-measure
    t = np.radians(np.arange(360) + 0.5); A = np.c_[np.ones(360), np.cos(t), np.sin(t)]; co = np.linalg.lstsq(A[ok], m[ok], rcond=None)[0] if ok.sum() > 10 else np.zeros(3)
    mc = m - (A @ co - co[0]); dc = np.abs(np.diff(np.r_[mc, mc[0]])) / mean; dc = np.where(np.isnan(dc), 0, dc); ic = int(dc.argmax())
    return {"centre": [round(cx, 1), round(cy, 1)], "R_px": round(R, 1), "ring_radius_px": round(k * R, 1), "bins_usable": int(ok.sum()), "max_adjacent_step_rel": round(float(d.max()), 4), "at_deg": i, "p95_step_rel": round(float(np.percentile(d, 95)), 4), "max_adjacent_step_rel_centre_corrected": round(float(dc.max()), 4), "at_deg_centre_corrected": ic, "first_harmonic_amplitude_rel": round(float(np.hypot(co[1], co[2]) / mean), 4), "mean_luma": round(float(mean), 2)}
def hue_stats(p, ss=None):
    rgb = RGB(p); a = rgb.astype(float).mean(-1); H, W = a.shape; cx, cy, R = (ss["xy"][0] * W, ss["xy"][1] * H, ss["R_px"]) if ss else disc(a, 0.5)
    yy, xx = np.indices(a.shape); r = np.hypot(xx - cx, yy - cy); h, s, v = rgb_to_hsv(rgb)
    # use the true limb ring inside the detected disc
    def st(m): return {"hue_deg_p10_p50_p90": [round(float(x), 1) for x in np.percentile(h[m], [10, 50, 90])], "sat_median": round(float(np.median(s[m])), 3), "value_median": round(float(np.median(v[m])), 3)}
    return {"disc_R_px": round(R, 1), "body_r<0.5R": st(r < 0.5 * R), "limb_0.75R_to_0.97R": st((r > 0.75 * R) & (r < 0.97 * R))}
def ref_hue():
    rgb = RGB(HERE / "references/images/eso2003a-betelgeuse-large.jpg"); h, s, v = rgb_to_hsv(rgb); m = v > 0.25; ys, xs = np.nonzero(m); cy, cx = ys.mean(), xs.mean(); r = np.hypot(ys - cy, xs - cx); R = np.percentile(r, 95)
    def st(mm): return {"hue_deg_p10_p50_p90": [round(float(x), 1) for x in np.percentile(h[ys[mm], xs[mm]], [10, 50, 90])], "sat_median": round(float(np.median(s[ys[mm], xs[mm]])), 3)}
    return {"all_bright": {"hue_deg_p10_p50_p90": [round(float(x), 1) for x in np.percentile(h[m], [10, 50, 90])], "sat_median": round(float(np.median(s[m])), 3)}, "limb_0.75R_to_1.0R": st((r > 0.75 * R) & (r < R)), "core_r<0.5R": st(r < 0.5 * R)}
def hp_energy(a, mask):
    b = np.asarray(Image.fromarray(np.clip(a, 0, 255).astype("uint8")).filter(ImageFilter.GaussianBlur(5)), float); res = (a - b)
    return float(np.sqrt((res[mask] ** 2).mean())), float(np.abs(res[mask]).mean())
def shell_energy(p, region=None):
    a = L(p); H, W = a.shape; yy, xx = np.indices(a.shape); r = np.hypot(xx - W / 2, yy - H / 2)
    # mask: the shell annulus = pixels brighter than 8 luma and farther than 0.12 H from the centre (excludes the saturated core), inside 0.5 H
    m = (a > 8) & (r > 0.12 * H) & (r < 0.5 * H)
    rms, mad = hp_energy(a, m); return {"pixels": int(m.sum()), "highpass_rms": round(rms, 3), "highpass_mean_abs": round(mad, 3), "rms_over_mean_luma": round(rms / max(a[m].mean(), 1e-6), 4)}
if __name__ == "__main__":
    man = {f["frame"]: f for p in sorted(NEW.glob("manifest-*.json")) for f in json.load(open(p))["frames"]}
    R = {"definitions": __doc__.strip().split("\n"), "halo_sweep": {}, "hue": {"reference_betelgeuse": ref_hue()}, "filaments": {}}
    for tag, d in (("old", OLD), ("new", NEW)):
        for f in SWEEP:
            p = d / f"{f:06d}.png"
            if p.exists(): R["halo_sweep"].setdefault(f"f{f}", {})[tag] = halo_sweep(p, ss=man[f]["starScreen"], sky=SKY[tag] / f"{f:06d}.png" if SKY else None)
        for f in (84, 100, 118):
            p = d / f"{f:06d}.png"
            if p.exists(): R["hue"].setdefault(f"f{f}", {})[tag] = hue_stats(p, ss=man[f]["starScreen"])
        for f in (200, 204, 216, 230):
            p = d / f"{f:06d}.png"
            if p.exists(): R["filaments"].setdefault(f"f{f}", {})[tag] = shell_energy(p)
    crab = HERE / "references/images/heic0515a-crab-screen.jpg"
    if crab.exists():
        a = np.asarray(Image.open(crab).convert("L").resize((1080, 1080), Image.LANCZOS), float); R["filaments"]["crab_reference_crop_1080sq"] = (lambda m: {"pixels": int(m.sum()), **dict(zip(("highpass_rms", "highpass_mean_abs"), map(lambda x: round(x, 3), hp_energy(a, m)))), "rms_over_mean_luma": round(hp_energy(a, m)[0] / a[m].mean(), 4)})(a > 8)
    OUT.write_text(json.dumps(R, indent=1) + "\n"); print(json.dumps({k: R[k] for k in ("halo_sweep", "filaments")}, indent=0)[:5000])
