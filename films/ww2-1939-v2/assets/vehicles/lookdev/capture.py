#!/usr/bin/env python3
"""Playwright capture for the vehicles lookdev page. Usage:
  python3 capture.py ASSET OUT_PREFIX ITERATION  (see SHOTS below)
Serves nothing itself: start `python3 -m http.server 8765` in the worktree root first."""
import sys, json, os
from playwright.sync_api import sync_playwright
OUT = '/home/user/photorealism-3d/runs/ww2-1939-v2/assets/vehicles'
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
def run(asset, shots, w=1280, h=720, base='http://127.0.0.1:8765', extra=''):
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/opt/pw-browsers/chromium', args=ARGS)
        pg = b.new_page(viewport={'width': w, 'height': h})
        logs = []
        pg.on('console', lambda m: logs.append(f'{m.type}: {m.text}'))
        pg.on('pageerror', lambda e: logs.append(f'pageerror: {e}'))
        pg.goto(f'{base}/films/ww2-1939-v2/assets/vehicles/lookdev/index.html?asset={asset}&w={w}&h={h}{extra}')
        pg.evaluate('window.__ready', ) if False else pg.wait_for_function('window.__ready !== undefined', timeout=60000)
        pg.evaluate('window.__ready')
        info = pg.evaluate('window.__info()')
        for name, params in shots:
            pg.evaluate('(p)=>window.shot(p)', params)
            path = name if os.path.isabs(name) else os.path.join(OUT, name)
            os.makedirs(os.path.dirname(path), exist_ok=True)
            pg.locator('canvas').screenshot(path=path)
        b.close()
    return info, logs
if __name__ == '__main__':
    pass
