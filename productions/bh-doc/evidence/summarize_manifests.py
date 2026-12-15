"""BH-BUILD-01: summarise every render manifest (render.cjs writes one per range) -> evidence/render-manifests-summary.json.
usage: summarize_manifests.py OUT_JSON LABEL=DIR [LABEL=DIR ...]   (page errors, console errors and a non-WebGL2 context abort render.cjs, so a manifest exists only for error-free runs)"""
import glob, json, sys
from pathlib import Path
out = Path(sys.argv[1]); R = {"note": "render.cjs aborts (non-zero exit, no manifest) on any page error, console error/warning, failed request, HTTP>=400 or non-WebGL2 context; per-frame webgl2 is recorded in each manifest", "sets": {}}
for arg in sys.argv[2:]:
    label, d = arg.split("=", 1); n = bad = 0; ms = []; sizes = set(); gl = set(); ranges = []
    for p in sorted(glob.glob(str(Path(d) / "**/manifest-*.json"), recursive=True)):
        m = json.load(open(p)); ranges.append(Path(p).name); sizes.add(f"{m['W']}x{m['H']}"); gl.add(m["gl"]["renderer"]); R.setdefault("three", m["renderer"]); R.setdefault("chromium", m["chromium"])
        for f in m["frames"]:
            n += 1; bad += 0 if f.get("webgl2") is True else 1; ms.append(f["ms"])
    R["sets"][label] = {"manifests": len(ranges), "frames_rendered": n, "frames_without_webgl2": bad, "sizes": sorted(sizes), "gl_renderer": sorted(gl), "max_ms": max(ms), "mean_ms": round(sum(ms) / len(ms), 1)}
out.write_text(json.dumps(R, indent=1) + "\n"); print(json.dumps(R["sets"], indent=1))
