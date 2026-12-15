"""BH-BUILD-01: S17 disclosure panel legibility at 1080p (cap height in px, full visibility over f1320-1439). usage: measure_panel.py TAIL_DIR OUT_JSON"""
import glob, json, sys
from pathlib import Path
import numpy as np
from PIL import Image
d, out = Path(sys.argv[1]), Path(sys.argv[2])
man = {}
for p in glob.glob(str(d / "manifest-*.json")):
    for f in json.load(open(p))["frames"]: man[f["frame"]] = f
W, H = 1920, 1080
vis = [f for f in range(1320, 1440) if f in man and any(g["k"] == "disc" and g["op"] >= 0.99 for g in man[f]["gfx"])]
res = {"frames_with_panel_opacity_ge_0.99_in_1320_1439": len(vis), "all_120_frames": len(vis) == 120, "frames_expected": 120, "panel_boxes": {}}
caps = {}
for f in (1320, 1380, 1439):
    g = next(g for g in man[f]["gfx"] if g["k"] == "disc"); res["panel_boxes"][str(f)] = {k: g[k] for k in ("x0", "y0", "x1", "y1")}
    a = np.asarray(Image.open(d / f"{f:06d}.png").convert("L"), dtype=np.float32)[int(g["y0"] * H):int(g["y1"] * H) + 1, int(g["x0"] * W):int(g["x1"] * W) + 1]
    ink = a > 150; rows = ink.any(axis=1); lines = []; y = 0
    while y < len(rows):
        if rows[y]:
            y0 = y
            while y < len(rows) and rows[y]: y += 1
            lines.append((y0, y))
        y += 1
    lines = [l for l in lines if l[1] - l[0] >= 8]
    heights = []
    for (y0, y1) in lines:   # the first glyph of each line = its leftmost ink column run (capital: 'A' of ABOUT, 'C' of Computed, 'I' of Illustrative)
        cols = ink[y0:y1].any(axis=0); x = int(np.argmax(cols)); x1 = x
        while x1 < len(cols) and cols[x1]: x1 += 1
        glyph = ink[y0:y1, x:x1]; ys = np.nonzero(glyph.any(axis=1))[0]
        heights.append(int(ys.max() - ys.min() + 1))
    caps[f] = {"text_lines_found": len(lines), "first_glyph_cap_heights_px": heights, "line_rows_px": [[int(a_), int(b_)] for a_, b_ in lines]}
res["cap_height_px_by_frame"] = caps
res["body_cap_height_px"] = int(np.median([h for f in caps for h in caps[f]["first_glyph_cap_heights_px"][1:]] or [0]))
res["target"] = "cap height >= about 20 px at 1080p; panel fully visible f1320-1439"
out.write_text(json.dumps(res, indent=1) + "\n"); print(json.dumps(res, indent=1))
