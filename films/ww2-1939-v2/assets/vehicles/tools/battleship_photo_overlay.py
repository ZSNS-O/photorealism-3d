#!/usr/bin/env python3
"""Repair round 1: side-by-side images photo | render for the fitted cameras of battleship_photo_fit.py (data/battleship-photo-measure.json).
Photo panel: red circles = the feature pixels read off the photo. Render panel: lime = model feature (after repair round 1), orange = model feature before
(old funnel top 20.2 m), red = the photo pixel again, so the vertical offsets can be read directly.  Needs `python3 -m http.server 8765` in the worktree root.
Usage: python3 -I battleship_photo_overlay.py [BASE_URL]"""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(HERE, '..', 'lookdev'))
import capture, battleship_photo_fit as bf
OUT = capture.OUT; REF = '/home/user/photorealism-3d/runs/ww2-1939-v2/references/images/battleship/'
base = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8765'
D = json.load(open(os.path.join(HERE, '..', 'data', 'battleship-photo-measure.json')))
AFTER = {'foremast_tip': 47.0, 'mainmast_tip': 37.4, 'funnel_cap_top_aft_funnel': 24.0, 'searchlight_tubs_top': 20.8, 'searchlight_tubs_centre': 19.9, 'foremast_top_box_top': 37.5, 'foremast_crown_top': 37.5}
BEFORE = dict(AFTER, funnel_cap_top_aft_funnel=20.2)
for c in D['cameras']:
    ph = bf.PH2 if c['photo'].startswith('astern') else bf.PH1; W, H = ph['W'], ph['H']; fpx = c['fpx']; vf = math.degrees(2 * math.atan(H / 2 / fpx)); foc = c['foc_35mm_eq']
    tag = ('astern' if ph is bf.PH2 else 'firing') + f'_f{foc}'; png = os.path.join(OUT, f'comparisons/_bb_r1_{tag}.png')
    capture.run('battleship', [(png, dict(cam=c['cam'], target=c['tgt'], fov=vf))], w=W, h=H, base=base)
    a = Image.open(REF + ph['file']).convert('RGB'); b = Image.open(png).convert('RGB'); da = ImageDraw.Draw(a); db = ImageDraw.Draw(b)
    for k, (px, py, x0) in ph['feat'].items():
        da.ellipse([px - 6, py - 6, px + 6, py + 6], outline=(255, 0, 0), width=2); da.text((px + 9, py - 6), k, fill=(255, 0, 0))
        db.ellipse([px - 6, py - 6, px + 6, py + 6], outline=(255, 0, 0), width=2)
        if k in AFTER:
            pa = bf.project(c['cam'], c['tgt'], [(x0, AFTER[k], 0)], W, H, fpx)[0]; pb = bf.project(c['cam'], c['tgt'], [(x0, BEFORE[k], 0)], W, H, fpx)[0]
            db.ellipse([pa[0] - 4, pa[1] - 4, pa[0] + 4, pa[1] + 4], fill=(120, 255, 0)); db.text((pa[0] + 8, pa[1] + 2), f'model {AFTER[k]} m', fill=(120, 255, 0))
            if BEFORE[k] != AFTER[k]: db.ellipse([pb[0] - 4, pb[1] - 4, pb[0] + 4, pb[1] + 4], fill=(255, 150, 0)); db.text((pb[0] + 8, pb[1] + 2), f'before {BEFORE[k]} m', fill=(255, 150, 0))
    box = (int(W * 0.15), 0, int(W * 0.75), H) if ph is bf.PH2 else (330, 0, 800, 420); a = a.crop(box); b = b.crop(box)
    s = Image.new('RGB', (a.width * 2, a.height + 24)); s.paste(a, (0, 24)); s.paste(b, (a.width, 24)); d = ImageDraw.Draw(s)
    d.rectangle([0, 0, s.width, 23], fill=(0, 0, 0)); d.text((6, 5), f'{c["photo"]}: photo (red = read-off pixels) | render, camera 35mm-eq {foc}, D {c["D_m"]:.0f} m, yaw {c["yaw_deg"]}, hull fit rms {c["hull_fit_rms_px"]} px; implied heights {c["implied_height_m"]}', fill=(255, 255, 255))
    s.save(os.path.join(OUT, f'comparisons/battleship_r1_{tag}_measured_vs_reference.png')); os.remove(png)
    print(tag, 'done')
