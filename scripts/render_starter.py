"""Capture actual deterministic Three.js frames; fail if browser/render fails."""
import argparse
import functools
import http.server
import json
import os
import io
from pathlib import Path
import threading
from urllib.parse import urlencode

from playwright.sync_api import sync_playwright
from PIL import Image
import numpy as np
from image_qc import measure

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--seconds", type=float, default=10)
    parser.add_argument("--fps", type=int, default=24)
    parser.add_argument("--width", type=int, default=960)
    parser.add_argument("--height", type=int, default=540)
    parser.add_argument("--hdri", default="", help="Local URL relative to repository server, e.g. /assets/local/sky.hdr")
    parser.add_argument("--variant", choices=["corrected", "overexposed"], default="corrected")
    parser.add_argument("--exposure", type=float, help="Override the initial exposure")
    parser.add_argument("--lens", action="store_true", help="Add depth of field, vignette, lateral fringing and seeded grain")
    parser.add_argument("--calibrate", action="store_true", help="Measure the neutral grey sphere and lock exposure before capture")
    parser.add_argument("--motion", action="store_true")
    parser.add_argument("--software", action="store_true", help="Use SwiftShader for CI; not a GPU performance benchmark")
    args = parser.parse_args()
    count = round(args.seconds * args.fps)
    if count < 1 or args.fps < 1:
        parser.error("positive frame count and FPS required")
    if args.exposure is not None and (not np.isfinite(args.exposure) or args.exposure <= 0):
        parser.error("exposure must be finite and positive")
    if args.calibrate and args.variant != "corrected":
        parser.error("calibrate the corrected variant only")
    if args.hdri and (not args.hdri.startswith("/") or args.hdri.startswith("//")):
        parser.error("HDRI must be a local server path")
    args.out.mkdir(parents=True, exist_ok=False)
    if not (ROOT / "node_modules/three/build/three.module.js").is_file():
        raise SystemExit("Three.js missing: run npm install from repository root")
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    metadata = []
    errors = []
    calibration = None
    try:
        with sync_playwright() as playwright:
            flags = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] if args.software else []
            options = {"headless": True, "args": flags}
            if os.environ.get("CHROMIUM_PATH"):
                options["executable_path"] = os.environ["CHROMIUM_PATH"]
            browser = playwright.chromium.launch(**options)
            page = browser.new_page(viewport={"width": args.width, "height": args.height}, device_scale_factor=1)
            page.on("pageerror", lambda exc: errors.append(str(exc)))
            page.on("response", lambda resp: errors.append(f"HTTP {resp.status}: {resp.url}") if resp.status >= 400 and not resp.url.endswith("/favicon.ico") else None)
            query = urlencode({"width": args.width, "height": args.height, "variant": args.variant,
                               "motion": int(args.motion), "lens": int(args.lens), **({"hdri": args.hdri} if args.hdri else {}),
                               **({"exposure": args.exposure} if args.exposure is not None else {})})
            page.goto(f"http://127.0.0.1:{server.server_port}/starter/?{query}")
            page.wait_for_function("window.studioReady === true", timeout=60000)
            if args.calibrate:
                # A bounded, measured search, not per-frame automatic exposure.
                target = 0.46
                lower, upper = 0.02, 4.0
                attempts = []
                for _ in range(12):
                    exposure = (lower + upper) / 2
                    page.evaluate("(x) => window.setCalibrationExposure(x)", exposure)
                    info = page.evaluate("window.renderFrame(0)")
                    if errors or not info["webgl2"]:
                        raise RuntimeError(f"WebGL2 render failed: {errors}")
                    pixels = page.locator("canvas").screenshot(timeout=60000)
                    with Image.open(io.BytesIO(pixels)) as image:
                        rgb = np.asarray(image.convert("RGB"), dtype=np.float64) / 255.0
                    grey = measure(rgb, info["grey_roi"])["grey_luma"]
                    attempts.append({"exposure": exposure, "grey_luma": grey})
                    if abs(grey - target) <= 0.02:
                        break
                    if grey > target:
                        upper = exposure
                    else:
                        lower = exposure
                calibration = {"target": target, "exposure": exposure, "grey_luma": grey, "attempts": attempts}
                (args.out / "calibration.json").write_text(json.dumps(calibration, indent=2))
                print(f"Calibration: {json.dumps(calibration)}", flush=True)
                if not 0.40 <= grey <= 0.50:
                    raise RuntimeError("Unable to calibrate grey sphere to 0.40–0.50")
            for i in range(count):
                info = page.evaluate("(t) => window.renderFrame(t)", i / args.fps)
                if errors or not info["webgl2"]:
                    raise RuntimeError(f"WebGL2 render failed: {errors}")
                page.locator("canvas").screenshot(path=str(args.out / f"{i:06d}.png"), timeout=60000)
                metadata.append(info)
            browser.close()
        (args.out / "manifest.json").write_text(json.dumps({"fps": args.fps, "frame_count": count,
            "seconds": count / args.fps, "renderer": "Three.js r170 WebGL2", "frames": metadata,
            "software": args.software, "hdri": args.hdri or None, "lens": args.lens, "calibration": calibration}, indent=2))
    finally:
        server.shutdown()
        server.server_close()
    print(f"Captured {count} actual frames to {args.out}")


if __name__ == "__main__":
    main()
