#!/usr/bin/env python3
"""Render the evidence set for one vehicle: 4 turntable angles, a material close-up and a side-by-side against a reference photo.
Usage (from the worktree root, with `python3 -m http.server 8765` running there):
  python3 films/ww2-1939-v2/assets/vehicles/lookdev/render_set.py ASSET ITERATION [only=turn,close,cmp]
ASSET in {ju87, panzer1, battleship}. Output PNGs go to OUT/{turntables,closeups,comparisons}/ with the iteration in the file name."""
import sys, os, json
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import capture
OUT = capture.OUT
REF = '/home/user/photorealism-3d/runs/ww2-1939-v2/references/images/'
H = 720

SETS = {
  'ju87': dict(
    turn=dict(az=[30, 120, 210, 300], el=12, dist=22, target=[0, 2.1, 0]),
    close=dict(az=50, el=24, dist=6.5, target=[0.6, 2.5, 0.4]),
    cmp=[dict(ref='dive_bomber/Een_met_bommen_beladen_Junkers_Ju_87_Stuka_op_een_gecamoufleerde_opstelplaats_op_Fliegerhorst_Schiphol_2189-01-25-002_.j.jpg',
              shot=dict(az=-26, el=4, dist=15.5, target=[0.5, 1.9, 0.8], fov=34), tag='schiphol1940'),
         dict(ref='dive_bomber/Ju87A_050406-F-1234P-041.jpg', shot=dict(az=215, el=-8, dist=15, target=[0, 2.0, 0], fov=34), tag='ju87a_formation')]),
  'panzer1': dict(
    turn=dict(az=[-45, 45, 135, 225], el=14, dist=8.5, target=[0, 0.8, 0]),
    close=dict(az=-50, el=22, dist=2.9, target=[0.6, 0.75, -0.7]),
    cmp=[dict(ref='light_tank/SdKfz101.jpg', shot=dict(az=-38, el=16, dist=7.2, target=[0, 0.85, 0], fov=32), tag='sdkfz101_museum')]),
  'battleship': dict(
    turn=dict(az=[20, 110, 200, 290], el=9, dist=230, target=[0, 11, 0], fov=30),
    close=dict(az=75, el=12, dist=62, target=[8, 14, 0], fov=30),
    cmp=[dict(ref='battleship/Schleswig_Holstein_firing_Westerplatte_September_1939.jpg', shot=dict(az=100, el=4, dist=210, target=[0, 14, 0], fov=24), tag='westerplatte_firing'),
         dict(ref='battleship/Schleswig-Holstein_podczas_ostrza_u_Westerplatte.jpg', shot=dict(az=185, el=3, dist=190, target=[0, 14, 0], fov=24), tag='westerplatte_astern')]),
}

def label(im, text):
    d = ImageDraw.Draw(im); d.rectangle([0, 0, im.width, 26], fill=(0, 0, 0))
    try: f = ImageFont.load_default(size=15)
    except TypeError: f = ImageFont.load_default()
    d.text((8, 5), text, fill=(255, 255, 255), font=f)
    return im

def main():
    asset, it = sys.argv[1], sys.argv[2]; only = (sys.argv[3].split('=')[1].split(',') if len(sys.argv) > 3 else ['turn', 'close', 'cmp'])
    S = SETS[asset]; shots = []; files = {}
    if 'turn' in only:
        t = S['turn']
        for a in t['az']:
            n = f'turntables/{asset}_it{it}_az{a % 360:03d}.png'; shots.append((n, dict(az=a, el=t['el'], dist=t['dist'], target=t['target'], fov=t.get('fov', 30)))); files.setdefault('turntables', []).append(n)
    if 'close' in only:
        c = S['close']; n = f'closeups/{asset}_it{it}_material_closeup.png'; shots.append((n, dict(c, fov=c.get('fov', 30)))); files['closeup'] = n
    cmp_tmp = []
    if 'cmp' in only:
        for c in S['cmp']:
            n = f'comparisons/_{asset}_it{it}_{c["tag"]}_render.png'; shots.append((n, c['shot'])); cmp_tmp.append((c, n))
    info, logs = capture.run(asset, shots)
    errs = [l for l in logs if 'GPU stall' not in l and not l.startswith('warning')]
    for c, n in cmp_tmp:
        ref = Image.open(REF + c['ref']).convert('RGB'); r = Image.open(os.path.join(OUT, n)).convert('RGB')
        ref = ref.resize((int(ref.width * H / ref.height), H), Image.LANCZOS)
        sheet = Image.new('RGB', (ref.width + r.width, H)); sheet.paste(ref, (0, 0)); sheet.paste(r, (ref.width, 0))
        label(sheet.crop((0, 0, ref.width, H)), 'REFERENCE: ' + c['ref'].split('/')[-1][:60]); 
        sheet2 = Image.new('RGB', (ref.width + r.width, H)); a = label(ref.copy(), 'REFERENCE photo: ' + c['ref'].split('/')[-1][:55]); b = label(r.copy(), f'RENDER {asset} iteration {it} (blouberg_sunrise_1 HDRI, exposure 1.0)')
        sheet2.paste(a, (0, 0)); sheet2.paste(b, (ref.width, 0))
        o = f'comparisons/{asset}_it{it}_{c["tag"]}_vs_reference.png'; sheet2.save(os.path.join(OUT, o)); os.remove(os.path.join(OUT, n)); files.setdefault('comparisons', []).append(o)
    log = dict(asset=asset, iteration=it, files=files, info={k: v for k, v in info.items() if k != 'userData'}, console_errors=errs)
    os.makedirs(os.path.join(OUT, 'logs'), exist_ok=True); json.dump(log, open(os.path.join(OUT, 'logs', f'render_{asset}_it{it}.json'), 'w'), indent=1)
    print(json.dumps(log, indent=1))

if __name__ == '__main__': main()
