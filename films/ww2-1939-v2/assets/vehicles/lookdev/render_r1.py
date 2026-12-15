#!/usr/bin/env python3
"""Repair round 1 renders (suffix _r1). Same lookdev page, HDRI (Poly Haven blouberg_sunrise_1) and exposure (1.0, ACES) as render_set.py,
plus the planned-shot distances and the civil-twilight state of the shot ledger (S05/S06/S07: sun below the horizon, no direct sun; `?twilight=1`).
Usage (worktree root, `python3 -m http.server 8765` running there):  python3 films/ww2-1939-v2/assets/vehicles/lookdev/render_r1.py {ju87|panzer1|battleship} [BASE_URL]
Output goes to runs/ww2-1939-v2/assets/vehicles/{turntables,closeups,comparisons,twilight}/*_r1*.png and logs/render_*_r1.json."""
import sys, os, json, math
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import capture
OUT = capture.OUT
REF = '/home/user/photorealism-3d/runs/ww2-1939-v2/references/images/'
def vfov_focal(f): return math.degrees(2 * math.atan(10.125 / f))      # 35 mm-equivalent focal -> vertical FOV for a 16:9 frame (36 x 20.25 mm)
def label(im, text):
    d = ImageDraw.Draw(im); d.rectangle([0, 0, im.width, 26], fill=(0, 0, 0))
    try: f = ImageFont.load_default(size=15)
    except TypeError: f = ImageFont.load_default()
    d.text((8, 5), text, fill=(255, 255, 255), font=f); return im
def crop3x(src, dst, box):
    im = Image.open(os.path.join(OUT, src)).convert('RGB').crop(box); im = im.resize((im.width * 3, im.height * 3), Image.LANCZOS); im.save(os.path.join(OUT, dst))

def ju87(base):
    n = lambda s: f'turntables/{s}'
    shots = [(n(f'ju87_r1_az{a:03d}.png'), dict(az=a, el=12, dist=22, target=[0, 2.1, 0], fov=30)) for a in (30, 120, 210, 300)]
    shots += [('closeups/ju87_r1_material_closeup.png', dict(az=50, el=24, dist=6.5, target=[0.6, 2.5, 0.4], fov=30)),
              ('closeups/ju87_r1_cockpit_noglass_az90_el30.png', dict(az=90, el=30, dist=2.6, target=[1.6, 2.7, 0], focal=50, hide=['canopy_glass'])),
              ('closeups/ju87_r1_cockpit_glass_az90_el30.png', dict(az=90, el=30, dist=2.6, target=[1.6, 2.7, 0], focal=50, hide=[])),
              ('closeups/ju87_r1_cockpit_noglass_az60_8m.png', dict(az=60, el=30, dist=8, target=[1.6, 2.7, 0], focal=50, hide=['canopy_glass'])),
              ('closeups/ju87_r1_cockpit_noglass_top.png', dict(az=0, el=88, dist=4, target=[1.6, 2.7, 0], focal=50, hide=['canopy_glass'])),
              ('closeups/ju87_r1_underside_30m_neutral.png', dict(az=30, el=-20, dist=30, target=[0, 2.1, 0], focal=50, hide=[])),
              ('closeups/ju87_r1_side_60m_floor_neutral.png', dict(az=30, el=8, dist=60, target=[0, 2.1, 0], focal=50)),
              ('turntables/ju87_r1_120m_50mm_neutral.png', dict(az=30, el=8, dist=120, target=[0, 2.1, 0], focal=50))]
    info, logs = capture.run('ju87', shots, base=base)
    tw = [('twilight/ju87_r1_S06_1000m_135mm_twilight.png', dict(az=30, el=-12, dist=1000, target=[0, 2.1, 0], focal=135, fog=[3000, 9000])),
          ('twilight/ju87_r1_S06_120m_50mm_twilight.png', dict(az=30, el=-10, dist=120, target=[0, 2.1, 0], focal=50, fog=[3000, 9000])),
          ('twilight/ju87_r1_S06_30m_50mm_twilight.png', dict(az=30, el=-10, dist=30, target=[0, 2.1, 0], focal=50, fog=[3000, 9000]))]
    info2, logs2 = capture.run('ju87', tw, base=base, extra='&twilight=1')
    crop3x('twilight/ju87_r1_S06_1000m_135mm_twilight.png', 'twilight/ju87_r1_S06_1000m_135mm_twilight_crop3x.png', (555, 328, 735, 388))
    # before/after of the cockpit sphere (reviewer's render at the same camera vs this round)
    a = Image.open('/home/user/photorealism-3d/runs/ww2-1939-v2/reviews/T4a-renders/ju_cockpit_front_noglass_az90_el30.png').convert('RGB'); b = Image.open(os.path.join(OUT, 'closeups/ju87_r1_cockpit_noglass_az90_el30.png')).convert('RGB')
    s = Image.new('RGB', (a.width + b.width, a.height)); s.paste(label(a, 'BEFORE (review T4a, 16 cm sphere on stalk = pilot right shoulder + arm)'), (0, 0)); s.paste(label(b, 'AFTER repair round 1 (right arm triangles removed), same camera'), (a.width, 0)); s.save(os.path.join(OUT, 'comparisons/ju87_r1_sphere_before_after.png'))
    return info, logs + logs2

def panzer1(base):
    shots = [(f'turntables/panzer1_r1_az{a % 360:03d}.png', dict(az=a, el=14, dist=8.5, target=[0, 0.8, 0], fov=30)) for a in (-45, 45, 135, 225)]
    shots += [('closeups/panzer1_r1_material_closeup.png', dict(az=-50, el=22, dist=2.9, target=[0.6, 0.75, -0.7], fov=30)),
              ('closeups/panzer1_r1_tracks_side_4m_neutral.png', dict(az=90, el=8, dist=4.5, target=[0, 0.5, 0], fov=30)),
              ('turntables/panzer1_r1_S07_25m_50mm_neutral.png', dict(cam=[0, 1.2, 25], target=[0, 1.0, 0], focal=50)),
              ('turntables/panzer1_r1_S07_15m_50mm_neutral.png', dict(cam=[0, 1.2, 15], target=[0, 1.0, 0], focal=50))]
    cmpshot = dict(az=-38, el=16, dist=7.2, target=[0, 0.85, 0], fov=32); shots.append(('comparisons/_pz_r1_render.png', cmpshot))
    info, logs = capture.run('panzer1', shots, base=base)
    tw = [('twilight/panzer1_r1_S07_25m_50mm_twilight.png', dict(cam=[0, 1.2, 25], target=[0, 1.0, 0], focal=50, fog=[3000, 9000])),
          ('twilight/panzer1_r1_S07_15m_50mm_twilight.png', dict(cam=[0, 1.2, 15], target=[0, 1.0, 0], focal=50, fog=[3000, 9000])),
          ('twilight/panzer1_r1_tracks_side_4m_twilight.png', dict(az=90, el=8, dist=4.5, target=[0, 0.5, 0], fov=30, fog=[3000, 9000]))]
    info2, logs2 = capture.run('panzer1', tw, base=base, extra='&twilight=1')
    crop3x('turntables/panzer1_r1_S07_25m_50mm_neutral.png', 'turntables/panzer1_r1_S07_25m_50mm_neutral_crop3x.png', (390, 330, 890, 470))
    crop3x('twilight/panzer1_r1_S07_25m_50mm_twilight.png', 'twilight/panzer1_r1_S07_25m_50mm_twilight_crop3x.png', (390, 330, 890, 470))
    ref = Image.open(REF + 'light_tank/SdKfz101.jpg').convert('RGB'); H = 720; ref = ref.resize((int(ref.width * H / ref.height), H), Image.LANCZOS); r = Image.open(os.path.join(OUT, 'comparisons/_pz_r1_render.png')).convert('RGB')
    s = Image.new('RGB', (ref.width + r.width, H)); s.paste(label(ref, 'REFERENCE photo: SdKfz101.jpg (study only)'), (0, 0)); s.paste(label(r, 'RENDER panzer1 repair round 1 (blouberg_sunrise_1 HDRI, exposure 1.0)'), (ref.width, 0))
    s.save(os.path.join(OUT, 'comparisons/panzer1_r1_sdkfz101_museum_vs_reference.png')); os.remove(os.path.join(OUT, 'comparisons/_pz_r1_render.png'))
    return info, logs + logs2

def battleship(base):
    shots = [(f'turntables/battleship_r1_az{a:03d}.png', dict(az=a, el=9, dist=230, target=[0, 11, 0], fov=30)) for a in (20, 110, 200, 290)]
    shots += [('closeups/battleship_r1_funnels_bridge_70m.png', dict(az=60, el=6, dist=70, target=[0, 20, 0], focal=50)),
              ('turntables/battleship_r1_S05_260m_50mm_neutral.png', dict(cam=[0, 4, 260], target=[0, 4 + 260 * math.tan(math.radians(3.8)), 0], focal=50)),
              ('turntables/battleship_r1_150m_50mm_neutral.png', dict(cam=[0, 4, 150], target=[0, 14, 0], focal=50))]
    info, logs = capture.run('battleship', shots, base=base)
    tw = [('twilight/battleship_r1_S05_260m_50mm_twilight.png', dict(cam=[0, 4, 260], target=[0, 4 + 260 * math.tan(math.radians(3.8)), 0], focal=50)),
          ('twilight/battleship_r1_S05_220m_50mm_twilight.png', dict(cam=[0, 4, 220], target=[0, 4 + 220 * math.tan(math.radians(3.8)), 0], focal=50))]
    info2, logs2 = capture.run('battleship', tw, base=base, extra='&twilight=1')
    return info, logs + logs2

if __name__ == '__main__':
    asset = sys.argv[1]; base = sys.argv[2] if len(sys.argv) > 2 else 'http://127.0.0.1:8765'
    info, logs = {'ju87': ju87, 'panzer1': panzer1, 'battleship': battleship}[asset](base)
    errs = [l for l in logs if 'GPU stall' not in l and not l.startswith('warning') and 'favicon' not in l and '404' not in l]
    os.makedirs(os.path.join(OUT, 'logs'), exist_ok=True)
    json.dump(dict(asset=asset, round='r1', info={k: v for k, v in info.items() if k != 'userData'}, console_errors=errs), open(os.path.join(OUT, 'logs', f'render_{asset}_r1.json'), 'w'), indent=1)
    print(json.dumps(dict(asset=asset, tris=info['tris'], size=info['size'], loadMs=info['loadMs'], console_errors=errs)))
