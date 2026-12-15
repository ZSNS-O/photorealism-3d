"""BH-BUILD-01: recreate scene_before/ = scene/ exactly as committed at a350448 (the BH-EDIT-01 lock) plus the measurement-only fields
(ring geometry, HUD text, probe screen position, --nogfx) so the 'before' numbers in evidence/fix-measurements.json come from the old scene.
The old shaders, camera law, overlay and doc.js are untouched. scene_before/ is a scratch dir (delete after use; never ship).  usage: python3 make_scene_before.py"""
import subprocess, shutil
from pathlib import Path
HERE = Path(__file__).resolve().parent.parent
dst = HERE / "scene_before"; shutil.rmtree(dst, ignore_errors=True); dst.mkdir()
for f in ("camera.js", "doc.js", "index.html", "overlay.js", "scene.js", "shaders.js"):
    (dst / f).write_bytes(subprocess.run(["git", "show", f"a350448:productions/bh-doc/scene/{f}"], cwd=HERE, capture_output=True, check=True).stdout)
shutil.copyfile(HERE / "scene/measure.js", dst / "measure.js")
p = dst / "scene.js"; s = p.read_text()
s = s.replace("import { initOverlay, updateOverlay } from './overlay.js';", "import { initOverlay, updateOverlay } from './overlay.js';\nimport { ringVisibility, screenOf } from './measure.js';")
s = s.replace("const NOPROBE = q.get('noprobe') === '1';", "const NOGFX = q.get('nogfx') === '1';\nconst NOPROBE = q.get('noprobe') === '1';")
s = s.replace("  const gfx = updateOverlay(c.overlay,", "  const gfx = updateOverlay(NOGFX ? {} : c.overlay,")
s = s.replace("  return { frame, t, shot: c.id, chapter: c.chapter, r: c.r, beta: traceU.uBeta.value, inside: traceU.uInside.value, fov: c.fov, webgl2, gfx };",
 "  const ringOld = 0.86 * 3.3 * (1 - Math.pow(Math.max(traceU.uInside.value, 1e-3), 0.75));   // old law: W = 3.3 (1 - p^0.75), ring at 0.86 W\n"
 "  const rv = traceU.uMix.value > 0.5 ? ringVisibility(c.pos, f, r2, u2, traceU.uTanHalf.value, W / H, ringOld) : null;\n"
 "  return { frame, t, shot: c.id, chapter: c.chapter, r: c.r, beta: traceU.uBeta.value, inside: traceU.uInside.value, fov: c.fov, webgl2, hudText: [...document.querySelectorAll('#ov .hud .v')].map((e) => e.textContent), probeScreen: c.probe ? screenOf(c.probe.pos, c.pos, f, r2, u2, traceU.uTanHalf.value, W / H) : null, ring: rv && { angle: ringOld, vis: +rv.vis.toFixed(4), axisInCap: rv.axisInCap }, gfx };")
assert "ringOld" in s and "NOGFX" in s
p.write_text(s)
print("scene_before ready (old scene + measurement fields)")
