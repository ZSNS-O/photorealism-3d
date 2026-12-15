#!/usr/bin/env python3
"""Playwright capture: python3 capture.py OUTDIR shot [shot ...]  (server must be running on 127.0.0.1:8777)."""
import sys, json, base64, time, os
from playwright.sync_api import sync_playwright
PORT = os.environ.get('HPORT', '8777')
out = sys.argv[1]; shots = sys.argv[2:]
os.makedirs(out, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/opt/pw-browsers/chromium',
        args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'])
    pg = b.new_page(viewport={'width': 1280, 'height': 720})
    logs = []
    pg.on('console', lambda m: logs.append(f'[{m.type}] {m.text}'))
    pg.on('response', lambda r: logs.append(f'[error] HTTP {r.status} {r.url}') if r.status>=400 else None)
    pg.on('pageerror', lambda e: logs.append(f'[pageerror] {e}'))
    pg.goto(f'http://127.0.0.1:{PORT}/films/ww2-1939-v2/assets/environments/_harness/index.html')
    pg.wait_for_function('window.__ready === true', timeout=60000)
    info = pg.evaluate('H.init()'); print('init', json.dumps(info))
    for s in shots:
        t = time.time()
        try:
            r = pg.evaluate(f'H.renderShot({json.dumps(s)})')
        except Exception as e:
            print('FAIL', s, str(e)[:500]); print('\n'.join(logs[-15:])); continue
        png = base64.b64decode(r.pop('url').split(',', 1)[1])
        open(os.path.join(out, s + '.png'), 'wb').write(png)
        json.dump(r, open(os.path.join(out, s + '.json'), 'w'), indent=1)
        print(s, f"wall {time.time()-t:.1f}s cold {r['cold_ms']:.0f}ms warm {[round(x) for x in r['warm_ms']]}ms build {[round(x) for x in r['build_ms']]}ms tris {r['info']['triangles']} calls {r['info']['calls']}")
    print('\n'.join(l for l in logs if 'error' in l.lower() or 'warn' in l.lower())[:3000])
    b.close()
