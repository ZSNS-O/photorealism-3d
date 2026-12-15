"""Capture deterministic WebGL2 frames of the 1939 test film with headless Chromium.

Usage:
  python render.py --out DIR --frames 0:2880          # frame range [start, end)
  python render.py --out DIR --times 3,20,35          # stills at given seconds
Fails loudly on any page error or missing WebGL2; never substitutes frames.
"""
import argparse, functools, http.server, json, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--out", type=Path, required=True)
    ap.add_argument("--fps", type=int, default=24)
    ap.add_argument("--width", type=int, default=1280)
    ap.add_argument("--height", type=int, default=720)
    ap.add_argument("--frames", default="")
    ap.add_argument("--times", default="")
    ap.add_argument("--software", action="store_true")
    a = ap.parse_args()
    a.out.mkdir(parents=True, exist_ok=True)
    if a.frames:
        s, e = (int(x) for x in a.frames.split(":"))
        jobs = [(i, i / a.fps, f"{i:06d}.png") for i in range(s, e)]
    else:
        jobs = [(None, float(t), f"still_{float(t):07.2f}.png") for t in a.times.split(",")]
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    handler = type("Quiet", (http.server.SimpleHTTPRequestHandler,), {"log_message": lambda *x: None})
    handler = functools.partial(handler, directory=str(ROOT))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    errors, meta = [], []
    try:
        with sync_playwright() as p:
            flags = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] if a.software else ["--enable-gpu", "--ignore-gpu-blocklist"]
            b = p.chromium.launch(headless=True, args=flags, executable_path="/opt/pw-browsers/chromium")
            pg = b.new_page(viewport={"width": a.width, "height": a.height}, device_scale_factor=1)
            pg.on("pageerror", lambda exc: errors.append(str(exc)))
            pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            pg.goto(f"http://127.0.0.1:{server.server_port}/films/ww2-outbreak/?width={a.width}&height={a.height}")
            pg.wait_for_function("window.filmReady === true || window.__err", timeout=120000)
            if errors:
                raise RuntimeError(errors)
            gl = pg.evaluate("(() => { const g = document.querySelector('canvas').getContext('webgl2'); const d = g.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER); })()")
            t0 = time.time()
            for n, (i, t, name) in enumerate(jobs):
                info = pg.evaluate("(t) => window.renderFrame(t)", t)
                if errors or not info["webgl2"]:
                    raise RuntimeError(f"render failed at t={t}: {errors}")
                pg.locator("canvas").screenshot(path=str(a.out / name), timeout=120000)
                info.update(frame=i, t=t, file=name); meta.append(info)
                if n % 48 == 0:
                    el = time.time() - t0
                    print(f"{name} t={t:.2f} {info['shot']} {el / (n + 1):.2f}s/frame", flush=True)
            b.close()
    finally:
        server.shutdown()
    tag = a.frames.replace(":", "-") if a.frames else "stills"
    (a.out / f"manifest-{tag}.json").write_text(json.dumps({"renderer": "Three.js r170 WebGL2", "gl_renderer": gl, "fps": a.fps,
        "width": a.width, "height": a.height, "software": a.software, "frames": meta}, indent=1))
    print("done", len(meta), "frames; GL:", gl)


if __name__ == "__main__":
    main()
