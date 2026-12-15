#!/usr/bin/env python3 -I
"""Repair round 1: measured comparison of the procedural Schleswig-Holstein (battleship.js) against the two Westerplatte study photographs.

Method (numpy only; photos are study references, never shown in the film):
 1. Read pixel landmarks off the photos by eye on gridded 3-5x crops (OBS_* below): hull waterline / deck-edge extremes of the stern (fit
    landmarks) and the tips / tops of the masts and funnels (measured features).
 2. Fit a pinhole camera (yaw about the ship axis, height, distance and 35 mm-equivalent focal length tied by D = 1.9 f, aimed at the stern
    tip) to the hull landmarks with the model's own hull contour (waterline + deck edge). The hull fit cannot separate distance from focal
    length, so a FAMILY of plausible cameras (CAMS_*) is evaluated and the spread is reported as the uncertainty.
 3. For every measured feature, intersect its viewing ray with the vertical line through the assumed ship-axis position (x of the model's
    mast / funnel) and read off the implied height above the waterline. Compare with the model's height.
Usage: python3 -I battleship_photo_fit.py OUT_JSON      (prints the table; the overlay images are made by battleship_photo_overlay.py)
"""
import json, math, sys
import numpy as np
L = 127.6; HB = 11.1
def planForm(t):
    if t < 0.20: return math.sqrt(max(0, 1 - ((0.20 - t) / 0.20) ** 2))
    if t > 0.76: return max(0, 1 - ((t - 0.76) / 0.24) ** 1.7)
    return 1.0
def deckY(t): return 5.7 + 2.3 * ((t - 0.55) / 0.45) ** 2 if t > 0.55 else 5.7 + 0.5 * ((0.55 - t) / 0.55) ** 2
def contour(y, n=200, tmax=0.5):
    pts = []
    for i in range(n + 1):
        t = tmax * i / n; xs = -L / 2 + (0.0 if y > 0 else 2.4 + 0.7 * (-y) ** 1.45); xb = L / 2 - 0.42 * (y + 1.5); x = xs + t * (xb - xs)
        hw = HB * planForm(t) * (1 - 0.014 * y if y >= 0 else 1); pts += [(x, y, hw), (x, y, -hw)]
    return np.array(pts)
WL = contour(0.0); DK = np.array([(x, deckY((x + L / 2) / L), z) for x, _, z in contour(5.8)])
def basis(cam, tgt):
    f = np.array(tgt, float) - cam; f /= np.linalg.norm(f); r = np.cross(f, [0, 1.0, 0]); r /= np.linalg.norm(r); return f, r, np.cross(r, f)
def aim(cam, pt, px, W, H, fpx):
    cam = np.array(cam, float); f0 = np.array(pt, float) - cam; Ld = np.linalg.norm(f0); f0 /= Ld; r = np.cross(f0, [0, 1.0, 0]); r /= np.linalg.norm(r); u = np.cross(r, f0)
    d = f0 + ((W / 2 - px[0]) / fpx) * r + ((px[1] - H / 2) / fpx) * u; d /= np.linalg.norm(d); return cam + d * Ld
def project(cam, tgt, pts, W, H, fpx):
    f, r, u = basis(np.array(cam, float), tgt); v = np.array(pts, float) - cam; x = v @ r; y = v @ u; z = v @ f; return np.stack([W / 2 + fpx * x / z, H / 2 - fpx * y / z], axis=1)
def ray_height(cam, tgt, px, W, H, fpx, x0):
    """height t of the point (x0, t, 0) on the vertical line closest to the viewing ray through pixel px (line-line closest point)."""
    f, r, u = basis(np.array(cam, float), tgt); d = f + ((px[0] - W / 2) / fpx) * r - ((px[1] - H / 2) / fpx) * u; d /= np.linalg.norm(d)
    o = np.array(cam, float); a = np.array([0, 1.0, 0]); w0 = o - np.array([x0, 0, 0.0]); b = d @ a
    return float((a @ w0 - b * (d @ w0)) / (1 - b * b))
def nm(f, x0, step, it=250):
    S = [np.array(x0, float)] + [np.array(x0, float) + np.eye(len(x0))[i] * step[i] for i in range(len(x0))]; F = [f(s) for s in S]
    for _ in range(it):
        o = np.argsort(F); S = [S[i] for i in o]; F = [F[i] for i in o]; c = np.mean(S[:-1], axis=0); xr = c + (c - S[-1]); fr = f(xr)
        if fr < F[0]:
            xe = c + 2 * (c - S[-1]); fe = f(xe); S[-1], F[-1] = (xe, fe) if fe < fr else (xr, fr)
        elif fr < F[-2]: S[-1], F[-1] = xr, fr
        else:
            xc = c + 0.5 * (S[-1] - c); fc = f(xc)
            if fc < F[-1]: S[-1], F[-1] = xc, fc
            else: S = [S[0]] + [S[0] + 0.5 * (s - S[0]) for s in S[1:]]; F = [F[0]] + [f(s) for s in S[1:]]
    o = int(np.argmin(F)); return S[o], F[o]

# ---- photo observations (pixel coordinates in the original files; eyeballed on gridded 3-5x crops, +-3 px unless stated)
PH2 = dict(file='Schleswig-Holstein_podczas_ostrza_u_Westerplatte.jpg', W=1280, H=924,
           fit=dict(wl_left=(307, 757), wl_right=(681, 740), dk_left=(306, 703), dk_right=(683, 692)), stern_tip=(520, 783),
           feat={'foremast_tip': (437, 222, 20.1), 'mainmast_tip': (465, 225, -25.5), 'foremast_top_box_top': (437, 290, 20.1), 'searchlight_tubs_centre': (472, 478, -25.5)})
PH1 = dict(file='Schleswig_Holstein_firing_Westerplatte_September_1939.jpg', W=800, H=519,
           fit=dict(wl_left=(419, 368), wl_right=(718, 364), dk_left=(421, 303), dk_right=(716, 300)),
           feat={'foremast_tip': (620, 20, 20.1), 'mainmast_tip': (575, 10, -25.5), 'foremast_crown_top': (620, 38, 20.1), 'funnel_cap_top_aft_funnel': (596, 145, -8.8), 'searchlight_tubs_top': (575, 172, -25.5)})
MODEL = {'foremast_tip': (47.0, 47.0), 'mainmast_tip': (37.4, 37.4), 'funnel_cap_top_aft_funnel': (20.2, 24.0), 'searchlight_tubs_top': (20.8, 20.8), 'searchlight_tubs_centre': (19.9, 19.9),
         'foremast_top_box_top': (37.5, 37.5), 'foremast_crown_top': (37.5, 37.5)}       # (before, after repair round 1) in m above the waterline
def cost(ph, par, yaw_fixed=None, foc_fixed=None):
    yaw, h, D, foc, tx, ty = par; W, H = ph['W'], ph['H']
    if D < 20 or h < 0.5 or foc < 10: return 1e9
    fpx = W * foc / 36.0; a = math.radians(yaw); cam = [-61.4 - D * math.cos(a), h, D * math.sin(a)]; tgt = aim(cam, [-61.4, 0, 0], (tx, ty), W, H, fpx)
    pw = project(cam, tgt, WL, W, H, fpx); pd = project(cam, tgt, DK, W, H, fpx); c = 0
    for arr, k, fn in ((pw, 'wl_left', np.argmin), (pw, 'wl_right', np.argmax), (pd, 'dk_left', np.argmin), (pd, 'dk_right', np.argmax)):
        i = fn(arr[:, 0]); c += (arr[i, 0] - ph['fit'][k][0]) ** 2 + (arr[i, 1] - ph['fit'][k][1]) ** 2
    return c
def family(ph, name, focs, yaw0, h0=3.5):
    out = []
    for foc in focs:
        D = 1.9 * foc
        f = lambda p: cost(ph, [p[0], p[1], D, foc, p[2], p[3]])
        x0 = [yaw0, h0, ph.get('stern_tip', (560, 370))[0], ph.get('stern_tip', (560, 370))[1]]
        x, fv = nm(f, x0, [3, 2, 25, 8]); yaw, h, tx, ty = x; W, H = ph['W'], ph['H']; fpx = W * foc / 36.0; a = math.radians(yaw)
        cam = [-61.4 - D * math.cos(a), h, D * math.sin(a)]; tgt = aim(cam, [-61.4, 0, 0], (tx, ty), W, H, fpx)
        res = {k: ray_height(cam, tgt, (v[0], v[1]), W, H, fpx, v[2]) for k, v in ph['feat'].items()}
        out.append(dict(photo=name, foc_35mm_eq=foc, D_m=D, yaw_deg=round(float(yaw), 2), cam_height_m=round(float(h), 2), aim_px=[round(float(tx)), round(float(ty))], hull_fit_rms_px=round(math.sqrt(fv / 8), 1),
                        cam=[round(float(c), 2) for c in cam], tgt=[round(float(c), 2) for c in tgt], fpx=round(fpx, 1), implied_height_m={k: round(v, 1) for k, v in res.items()}))
    return out
if __name__ == '__main__':
    fam2 = family(PH2, 'astern (1280x924)', (50, 70, 85, 150), -4.0); fam1 = family(PH1, 'firing quarter (800x519)', (60, 120), 9.0)
    for r in fam2 + fam1: print(json.dumps(r))
    # funnel girth: pixel widths read off the photos -> metres at the funnel depth, vs the model's apparent width (ellipse semi-axes a = 1.2 r along the ship, b = r across)
    widths = []
    for r in fam1 + fam2:
        cam = np.array(r['cam']); f, _, _ = basis(cam, r['tgt']); psi = math.radians(abs(r['yaw_deg']))
        app = lambda rad: 2 * math.sqrt((1.2 * rad * math.sin(psi)) ** 2 + (rad * math.cos(psi)) ** 2)
        if r['photo'].startswith('firing'):
            z = (np.array([-8.8, 22, 0.0]) - cam) @ f; mpp = z / r['fpx']; px = {'lit_part_only_20px': 20, 'cap_left_to_mast_42px': 42}
        else:
            z = (np.array([20.1, 30, 0.0]) - cam) @ f; mpp = z / r['fpx']; px = {'pale_column_17px': 17, 'pale_column_base_35px': 35}
        widths.append(dict(photo=r['photo'], foc_35mm_eq=r['foc_35mm_eq'], metres_per_px_at_funnel_depth=round(mpp, 3), measured_width_m={k: round(v * mpp, 1) for k, v in px.items()},
                           model_apparent_width_m={'before_r2.3-2.75': round(app(2.55), 1), 'after_r1.5-1.75': round(app(1.625), 1)}))
    for w in widths: print(json.dumps(w))
    tab = {}
    for k in sorted({k for r in fam1 + fam2 for k in r['implied_height_m']}):
        v = [r['implied_height_m'][k] for r in fam1 + fam2 if k in r['implied_height_m']]; tab[k] = dict(min=min(v), max=max(v), mean=round(float(np.mean(v)), 1), model_before_after=MODEL.get(k))
    print(json.dumps(tab, indent=1)); json.dump(dict(cameras=fam2 + fam1, funnel_width=widths, summary_implied_heights_m=tab, observations={'astern': PH2, 'firing': PH1}, note='yaw sign: negative = camera on the port side of the stern axis (astern photo), positive = starboard side (firing photo); heights above the waterline, x positions of the features are the model\'s'), open(sys.argv[1], 'w'), indent=1, default=str)
