"""BH-BUILD-01: before/after measurements for the carried-over defects (N2, N3, N5, L2-D6..D10, HUD). Every number is computed here from rendered PNGs and
render manifests; 'before' = scene/ at commit a350448 (rendered from a copy), 'after' = the committed scene/. Writes evidence/fix-measurements.json.
usage: measure_fixes.py DIR_BEFORE480_FULL DIR_AFTER480_FULL DIR_BEFORE480_RING DIR_BEFORE1080 DIR_AFTER1080 DIR_BEFORE_NOGFX DIR_AFTER_NOGFX OUT_JSON"""
import glob, json, sys
from pathlib import Path
import numpy as np
from PIL import Image
HERE = Path(__file__).resolve().parent.parent
b480, a480, b480r, b1080, a1080, bng, ang, out = [Path(x) for x in sys.argv[1:9]]
led = json.loads((HERE / "edit/shot-ledger.json").read_text())
SH = {s["id"]: s for s in led["shots"]}
def man(d):
    m = {}
    for p in sorted(glob.glob(str(d / "manifest-*.json"))):
        for f in json.load(open(p))["frames"]: m[f["frame"]] = f
    return m
L = lambda p: np.asarray(Image.open(p).convert("L"), dtype=np.float32)
png = lambda d, f: d / f"{f:06d}.png"
R = {"definitions": {}}
# ---------------- N2a / N3: interior ring ----------------
def band_fwhm(col):   # brightest band along a 1-D luma profile: FWHM above the local floor, in px; also the 10-90 % rise width on its sharper side
    y0 = int(col.argmax()); lo = max(0, y0 - 60); hi = min(len(col), y0 + 60); floor = col[lo:hi].min(); peak = col[y0]
    if peak - floor < 20: return None
    half = floor + (peak - floor) / 2
    a = y0
    while a > 0 and col[a] > half: a -= 1
    b = y0
    while b < len(col) - 1 and col[b] > half: b += 1
    def rise(i0, step):
        lo10, hi90 = floor + 0.1 * (peak - floor), floor + 0.9 * (peak - floor); i = i0; t10 = t90 = None
        while 0 <= i < len(col):
            if t90 is None and col[i] <= hi90: t90 = i
            if col[i] <= lo10: t10 = i; break
            i += step
        return None if t10 is None or t90 is None else abs(t10 - t90)
    return {"fwhm_px": int(b - a), "peak_luma": float(peak), "rise_10_90_px": min([x for x in (rise(y0, -1), rise(y0, 1)) if x is not None] or [None])}
def radial_fwhm(a):   # full-circle frames: centroid of the brightest pixels, mean radial profile
    ys, xs = np.nonzero(a > 0.6 * a.max()); cy, cx = ys.mean(), xs.mean()
    yy, xx = np.indices(a.shape); r = np.hypot(yy - cy, xx - cx).astype(int)
    prof = np.bincount(r.ravel(), a.ravel()) / np.maximum(np.bincount(r.ravel()), 1)
    prof = prof[: int(min(a.shape) // 2)]
    res = band_fwhm(prof); res["centre"] = [round(float(cx), 1), round(float(cy), 1)]; res["radius_px"] = int(prof.argmax()); return res
th = {}
for f in (1160, 1176, 1200, 1230, 1290):
    row = {}
    for tag, d in (("before", bng), ("after", ang)):
        p = png(d, f)
        if p.exists():
            a = L(p); row[tag] = {"column_x960": band_fwhm(a[:, 960])}
            if f >= 1200 and tag == "after": row[tag]["radial"] = radial_fwhm(a)   # only the new ring is a full circle; the old one is a partial arc whose centroid is meaningless
    th[str(f)] = row
R["n2_ring_thickness_1080p_no_graphics"] = {"method": "frames rendered with --nogfx (no overlay); luma profile along the vertical line x=960 (brightest band, FWHM above its local floor, floor = minimum within +/-60 px of the peak) and, for full-circle frames, the mean radial profile around the ring centroid", "frames": th}
# N3: geometric ring visibility from manifests (same camera basis the shader gets, 720 ring samples inside the 16:9 frame)
mb, ma = man(b480r), man(a480)
def vis_series(m, a, b): return {f: m[f]["ring"] for f in range(a, b) if f in m and m[f].get("ring")}
sb, sa = vis_series(mb, 1150, 1318), vis_series(ma, 1150, 1318)
def summ(s, a, b):
    v = np.array([s[f]["vis"] for f in range(a, b) if f in s]); fr = [f for f in range(a, b) if f in s]
    flips = [f for f, g in zip(fr[1:], fr[:-1]) if s[f]["axisInCap"] != s[g]["axisInCap"]]
    return {"frames": len(v), "full_ring_ge_0.9": int((v >= 0.9).sum()), "partial_0.3_to_0.9": int(((v >= 0.3) & (v < 0.9)).sum()), "under_0.3": int((v < 0.3).sum()), "mean_visible_fraction": round(float(v.mean()), 3),
            "first_frame_with_full_ring_for_good": next((fr[i] for i in range(len(fr)) if (v[i:] >= 0.9).all()), None)}
R["n3_ring_visibility_f1170_1317"] = {"method": "share of 720 samples of the window-edge ring that fall inside the frame (camera maths identical to the shader's; render manifest field ring.vis)",
    "before": summ(sb, 1170, 1318), "after": summ(sa, 1170, 1318),
    "per_frame_every_6": {str(f): {"before": sb.get(f, {}).get("vis"), "after": sa.get(f, {}).get("vis"), "ring_deg_before": round(float(np.degrees(sb[f]["angle"])), 1) if f in sb else None, "ring_deg_after": round(float(np.degrees(sa[f]["angle"])), 1) if f in sa else None} for f in range(1150, 1318, 6)}}
# N1 guard (the locked criterion): bright-pixel fraction outside graphics
sys.path.insert(0, str(HERE / "edit")); import ring_metric
R["n1_guard_bright_fraction_1150_1317"] = {"before_frames_below_0.3pct": [f for f, v in ring_metric.series(b480, 1150, 1318).items() if v < ring_metric.LIMIT], "after_frames_below_0.3pct": [f for f, v in ring_metric.series(a480, 1150, 1318).items() if v < ring_metric.LIMIT], "limit_frames": 9}
# HUD after the crossing (hudText of the manifests)
def hud_rows(m, a, b): return {str(f): m[f]["hudText"] for f in range(a, b) if f in m and m[f].get("hudText")}
hb, ha = hud_rows(mb, 1140, 1175), hud_rows(ma, 1140, 1175)
bad = lambda h: [f for f, t in h.items() if int(f) > 1150 and any(("rs" in x or "% c" in x) for x in t)]
R["hud_after_crossing"] = {"crossing_frame": led["events"]["horizon_cross_frame"], "before_frames_after_crossing_still_showing_rs_or_percent_c": f"{len(bad(hb))} frames, first {bad(hb)[:1]} last {bad(hb)[-1:]}, example f1160: {hb.get('1160')}", "after_frames_after_crossing_showing_rs_or_percent_c": bad(ha), "after_example_f1152": ha.get("1152"), "after_example_f1160": ha.get("1160"), "after_last_frame_with_hud": max([int(f) for f in ha] or [None])}
# ---------------- N5: label clipping S11 f850-885 ----------------
lb = lambda m: {f: max([g["x1"] for g in m[f]["gfx"] if g["k"].startswith("lblw")] or [0]) for f in range(850, 886) if f in m}
x_b, x_a = lb(mb if 850 in mb else man(b480)), lb(ma)
lmin = lambda m: {f: min([g["x0"] for g in m[f]["gfx"] if g["k"].startswith("lblw")] or [1]) for f in range(850, 886) if f in m}
R["n5_label_clip_S11_f850_885"] = {"max_right_edge_fraction_before": round(max(x_b.values()), 4), "max_right_edge_fraction_after": round(max(x_a.values()), 4), "min_left_edge_fraction_after": round(min(lmin(ma).values()), 4), "frames_before_with_edge_over_1.0": sum(v > 1.0 for v in x_b.values()), "frames_after_with_edge_over_0.965": sum(v > 0.965 for v in x_a.values()), "frames": 36}
# ---------------- L2-D6/D8: luma ----------------
lb480, la480 = np.array([L(png(b480, f)).mean() for f in range(1440)]), np.array([L(png(a480, f)).mean() for f in range(1440)])
sid = lambda s: (SH[s]["start"], SH[s]["end_exclusive"])
R["l2_d6_S07"] = {"frames_474_to_563_mean_luma_before_min_mean_max": [round(float(lb480[474:564].min()), 2), round(float(lb480[474:564].mean()), 2), round(float(lb480[474:564].max()), 2)], "after": [round(float(la480[474:564].min()), 2), round(float(la480[474:564].mean()), 2), round(float(la480[474:564].max()), 2)],
    "min_luma_frames_478_to_563_before": round(float(lb480[478:564].min()), 2), "min_luma_frames_478_to_563_after": round(float(la480[478:564].min()), 2), "target": "no frame under luma 3 after f478", "ring_first_visible_frame_after": next((f for f in range(474, 564) if any(g["k"].startswith("svg") for g in ma[f]["gfx"])), None)}
shots = {}
for s in led["shots"]:
    a, b = s["start"], s["end_exclusive"]; shots[s["id"]] = {"mean_before": round(float(lb480[a:b].mean()), 1), "mean_after": round(float(la480[a:b].mean()), 1)}
cuts = {str(c): {"before": round(float(abs(lb480[c] - lb480[c - 1])), 1), "after": round(float(abs(la480[c] - la480[c - 1])), 1)} for c in (744, 828, 950, 1014, 1104)}
R["l2_d8_exposure"] = {"per_shot_mean_luma_of_255": shots, "mean_luma_jump_at_cuts_before_after": cuts, "S10_to_S13_mean_spread_before": round(max(shots[s]["mean_before"] for s in ("S10-flyby", "S11-small-bh", "S12-giant-bh", "S13-watcher")) - min(shots[s]["mean_before"] for s in ("S10-flyby", "S11-small-bh", "S12-giant-bh", "S13-watcher")), 1),
    "S10_to_S13_mean_spread_after": round(max(shots[s]["mean_after"] for s in ("S10-flyby", "S11-small-bh", "S12-giant-bh", "S13-watcher")) - min(shots[s]["mean_after"] for s in ("S10-flyby", "S11-small-bh", "S12-giant-bh", "S13-watcher")), 1), "target": "within about +-15 luma across S10-S13 (spread of shot means <= 30)"}
# ---------------- L2-D7: size contrast and probe travel ----------------
def shadow_radius(d, f, W=1920, H=1080):   # radius (px) of the dark disc around the frame's darkest centre region: longest dark chord through the darkest pixel's row
    a = L(png(d, f)); small = a[::4, ::4]; thr = 8
    from collections import deque
    dark = small < thr; sizes = {}
    lab = np.zeros(dark.shape, int); n = 0
    for sy in range(0, dark.shape[0], 8):
        for sx in range(0, dark.shape[1], 8):
            if dark[sy, sx] and not lab[sy, sx]:
                n += 1; q = deque([(sy, sx)]); lab[sy, sx] = n; c = 0
                while q:
                    y, x = q.popleft(); c += 1
                    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        yy, xx = y + dy, x + dx
                        if 0 <= yy < dark.shape[0] and 0 <= xx < dark.shape[1] and dark[yy, xx] and not lab[yy, xx]: lab[yy, xx] = n; q.append((yy, xx))
                sizes[n] = c
    big = max(sizes, key=sizes.get); area = sizes[big] * 16
    return {"dark_region_area_px": int(area), "equivalent_radius_px": round(float(np.sqrt(area / np.pi)), 1), "radius_over_frame_height": round(float(np.sqrt(area / np.pi) / H), 3)}
R["l2_d7"] = {"S11_dark_region_f860_before": shadow_radius(b1080, 860), "S11_dark_region_f860_after": shadow_radius(a1080, 860), "S12_dark_region_f980_before": shadow_radius(b1080, 980), "S12_dark_region_f980_after": shadow_radius(a1080, 980),
              "method": "largest connected region with luma < 8 in the 1080p frame (overlay included; the shadow is the dominant dark region; in S12 the region can merge with the sky so its radius is a lower bound)"}
mb7, ma7 = man(b480r), ma
ps = lambda m: [m[f]["probeScreen"] for f in range(950, 1014) if f in m and m[f].get("probeScreen")]
def travel(p, W=1920, H=1080): xy = np.array(p) * [W, H]; return {"start_px": [round(float(v)) for v in xy[0]], "end_px": [round(float(v)) for v in xy[-1]], "path_length_px": round(float(np.linalg.norm(np.diff(xy, axis=0), axis=1).sum())), "net_displacement_px": round(float(np.linalg.norm(xy[-1] - xy[0])))}
R["l2_d7"]["S12_probe_screen_travel_1080p_scale"] = {"before": travel(ps(mb7)), "after": travel(ps(ma7)), "frames": "950-1013 (whole shot)"}
# ---------------- L2-D10: temporal churn (L2's measure) ----------------
ch = {}
for sname in ("S08-anatomy", "S09-edge-on", "S10-flyby", "S12-giant-bh", "S14-dive"):
    a, b = sid(sname)
    def med(d, lum):
        prev = L(png(d, a)); v = []
        for f in range(a + 1, b):
            cur = L(png(d, f)); v.append(float(np.abs(cur - prev).mean())); prev = cur
        return round(float(np.median(v)), 2), round(float(np.median(v) / max(lum[a:b].mean(), 1e-3)), 3)
    mb_, nb_ = med(b480, lb480); ma_, na_ = med(a480, la480)
    ch[sname] = {"median_abs_luma_diff_before": mb_, "after": ma_, "normalised_by_mean_luma_before": nb_, "normalised_after": na_}
R["l2_d10_temporal_churn"] = {"method": "L2's measure: median over the shot of the mean |luma(f)-luma(f-1)| at 480x270; also divided by the shot's mean luma because per-shot exposure changed", "shots": ch,
    "changes": "disk time-compression factor 14 -> 3, finest streak band weakened, 3-sample 180-degree shutter on S10, S12, S14, S15"}
# ---------------- L2-D9: overlay legibility ----------------
def rel_lum(v): v = v / 255.0; v = np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4); return float(v)
def card_contrast(m, d, f, W=480, H=270):
    box = [g for g in m[f]["gfx"] if g["k"].startswith("card big")]
    if not box: return None
    g = box[0]; a = L(png(d, f))[int(g["y0"] * H):int(g["y1"] * H) + 1, int(g["x0"] * W):int(g["x1"] * W) + 1]
    txt = np.percentile(a, 99.5); bg = np.median(a[a < 0.6 * txt])
    return {"text_luma": round(float(txt), 1), "background_median_luma": round(float(bg), 1), "contrast_ratio": round((rel_lum(txt) + 0.05) / (rel_lum(bg) + 0.05), 2)}
def card_series(m, d):
    fr = [f for f in range(150, 260) if f in m and any(g["k"].startswith("card big") and g["op"] > 0.9 for g in m[f]["gfx"])]
    v = [(f, card_contrast(m, d, f)) for f in fr]; v = [(f, c) for f, c in v if c]
    cr = sorted(c["contrast_ratio"] for _, c in v)
    return {"frames_with_title_opaque": len(fr), "range": [fr[0], fr[-1]] if fr else None, "contrast_ratio_min": cr[0] if cr else None, "contrast_ratio_median": cr[len(cr) // 2] if cr else None, "worst_frame": min(v, key=lambda x: x[1]["contrast_ratio"])[0] if v else None}
R["l2_d9_supernova_title_480p"] = {"before_f216": card_contrast(man(b480), b480, 216), "after_f216": card_contrast(ma, a480, 216), "before_all_opaque_frames": card_series(man(b480), b480), "after_all_opaque_frames": card_series(ma, a480),
    "method": "WCAG contrast ratio between the 99.5th-percentile luma (the white title) and the median luma of the title box's background (backing gradient included), 480p frames"}
def edge_width(m, d, f, W=1920, H=1080):
    h = [g for g in m[f]["gfx"] if g["k"] == "hud"]
    if not h: return None
    g = h[0]; a = L(png(d, f)); y0, y1 = int(g["y0"] * H) + 4, int(g["y1"] * H) - 4; x0 = int(g["x0"] * W)
    prof = a[y0:y1, max(0, x0 - 160):x0 + 160].mean(axis=0)
    inside, outside = prof[170:230].mean() if len(prof) > 230 else prof[-60:].mean(), prof[:60].mean()
    if abs(inside - outside) < 3: return {"note": "no step (panel edge invisible on this background)", "inside": round(float(inside), 1), "outside": round(float(outside), 1)}
    lo, hi = min(inside, outside) + 0.1 * abs(inside - outside), min(inside, outside) + 0.9 * abs(inside - outside)
    mid = np.where((prof >= lo) & (prof <= hi))[0]
    return {"edge_transition_10_90_px": int(mid.max() - mid.min() + 1) if len(mid) else 0, "inside_mean_luma": round(float(inside), 1), "outside_mean_luma": round(float(outside), 1)}
mb1080 = man(b1080)
R["l2_d9_hud_edge_f1120_1080p"] = {"before_f1120": edge_width(mb1080, b1080, 1120), "after_f1128": edge_width(man(HERE / "preview-frames/tail"), HERE / "preview-frames/tail", 1128), "note": "UNRELIABLE metric (the 320 px window straddles bright disk streaks); the visual crop evidence/hud-before-f1120-after-f1128.png is the evidence: the hard-edged rectangle is gone. after: the HUD now fades in later (first visible f1123), so the after frame is f1128 from the tail render", "method": "10-90 % width of the luma step across the panel's left edge, averaged over the panel's height (smaller = harder edge)"}
def both(m, a, b, k1, k2): return sum(1 for f in range(a, b) if f in m and any(g["k"].startswith(k1) and g["op"] > 0.05 for g in m[f]["gfx"]) and any(g["k"].startswith(k2) and g["op"] > 0.05 for g in m[f]["gfx"]))
mfb = man(b480)
R["l2_d9_text_layers_S14"] = {"frames_with_chapter_card_and_hud_before": both(mfb, 1104, 1170, "chap", "hud"), "after": both(ma, 1104, 1170, "chap", "hud"), "first_frame_hud_visible_before_after": [next(f for f in range(1104, 1170) if any(g["k"] == "hud" for g in mfb[f]["gfx"])), next(f for f in range(1104, 1170) if any(g["k"] == "hud" for g in ma[f]["gfx"]))]}
# banner / HUD overlap near the crossing (accepted fade)
R["banner_hud_overlap_frames"] = {"before": both(mfb, 1140, 1200, "banner", "hud"), "after": both(ma, 1140, 1200, "banner", "hud"), "note": "accepted by L0/L2 as a fade; banner now has a dark backing so white text no longer sits on the white ring"}
R["n2_ring_thickness_1080p_no_graphics"]["caveats"] = ["f1200 before: the old arc does not cross x=960 at the ring (fwhm 2 is not a ring width); not comparable", "f1290 after: the ring has collapsed to a glow (radius 3 px), so its width is the glow width; not a ring thickness", "radial profiles of the new ring include the faint interior plateau and outer glow, so they over-state the core width; the visual crops are the better evidence", "most robust numbers: arc frames f1160 and f1176 (same geometry before/after) and f1230 column"]
out.write_text(json.dumps(R, indent=1) + "\n")
print(json.dumps({k: v for k, v in R.items() if k not in ("n3_ring_visibility_f1170_1317",)}, indent=1)[:6000]); print(json.dumps({"n3": {k: v for k, v in R["n3_ring_visibility_f1170_1317"].items() if k != "per_frame_every_6"}}, indent=1))
