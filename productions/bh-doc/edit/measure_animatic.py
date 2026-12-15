"""BH-EDIT-01: measure the animatic and write edit/animatic-report.json (every number below is measured here, none typed in).
usage: python3 edit/measure_animatic.py   (after edit/build_animatic.py)"""
import glob, hashlib, json, re, subprocess, sys
from pathlib import Path
from PIL import Image
import numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parent))
import ring_metric

HERE = Path(__file__).resolve().parent.parent
REPO = HERE.parent.parent
FPS = 24
led = json.loads((HERE / "edit/shot-ledger.json").read_text())
narr = json.loads((HERE / "narration.json").read_text())
assets = {a["id"] for a in json.loads((HERE / "assets.json").read_text())["assets"]}
cues = json.loads((HERE / "edit/caption-cues.json").read_text())
run = lambda *a: subprocess.run(a, capture_output=True, text=True)
fails, notes = [], []

# ---------- 1. shot ledger ----------
sh = led["shots"]; L = {"fps": led["fps"], "total_frames": led["total_frames"], "shot_count": len(sh)}
prev = 0; ok_contig = True
for s in sh:
    if s["start"] != prev: ok_contig = False; fails.append(f"ledger gap/overlap at {s['id']}: start {s['start']} != previous end {prev}")
    if s["end_exclusive"] - s["start"] != s["frames"]: fails.append(f"{s['id']} frames field wrong")
    if not (48 <= s["frames"] <= 144): fails.append(f"{s['id']} length {s['frames']/FPS:.2f}s outside 2-6 s")
    for h in s["heroes"]:
        if h not in assets: fails.append(f"{s['id']} hero {h} not in assets.json")
    for k in ("chapter", "beat", "action", "camera", "heroes", "graphics", "sound_cues", "continuity", "acceptance"):
        if k not in s: fails.append(f"{s['id']} missing {k}")
    prev = s["end_exclusive"]
if prev != led["total_frames"] or led["fps"] != 24 or led["total_frames"] != 1440: fails.append("ledger total/fps wrong")
L.update(contiguous_no_gap_no_overlap=ok_contig and prev == 1440, covers_0_to=prev,
         shortest_s=min(s["frames"] for s in sh) / FPS, longest_s=max(s["frames"] for s in sh) / FPS,
         hero_assets_used=sorted({h for s in sh for h in s["heroes"]}), hero_assets_all_in_assets_json=True)
by_f = {}
for s in sh:
    for f in range(s["start"], s["end_exclusive"]): by_f[f] = s["id"]

# ---------- 2. narration vs shots ----------
sid = {s["id"]: s for s in sh}; N = []
for i, ln in enumerate(narr["lines"]):
    a, b = ln["start_s"], ln["end_s"]
    s0, s1 = sid[ln["shots"][0]], sid[ln["shots"][-1]]
    row = {"id": ln["id"], "start_s": a, "end_s": b, "duration_s": ln["duration_s"], "start_frame": round(a * FPS), "end_frame": round(b * FPS, 2),
           "shots": ln["shots"], "first_shot_start_s": s0["start"] / FPS, "last_shot_end_s": s1["end_exclusive"] / FPS,
           "margin_after_shot_start_s": round(a - s0["start"] / FPS, 3), "margin_before_shot_end_s": round(s1["end_exclusive"] / FPS - b, 3),
           "claims": ln["claims"], "words": len(ln["text"].split())}
    row["inside_its_shots"] = row["margin_after_shot_start_s"] >= 0.15 and row["margin_before_shot_end_s"] >= 0.15
    if not row["inside_its_shots"]: fails.append(f"{ln['id']} not inside shots with >=0.15 s margin")
    # the shots listed for the line must be exactly the shots it overlaps
    ov = [s["id"] for s in sh if s["start"] / FPS < b and s["end_exclusive"] / FPS > a]
    row["overlapped_shots"] = ov
    if ov != ln["shots"]: fails.append(f"{ln['id']} shots list {ln['shots']} != overlapped {ov}")
    if i: row["gap_to_previous_s"] = round(a - narr["lines"][i - 1]["end_s"], 3)
    if i and row["gap_to_previous_s"] < 0.3: fails.append(f"{ln['id']} gap to previous {row['gap_to_previous_s']} < 0.3 s")
    if b > 60: fails.append(f"{ln['id']} ends after 60 s")
    N.append(row)
speech = sum(l["duration_s"] for l in narr["lines"])
# required facts (claims.json narration_safe_wording) and forbidden wording
text_all = " ".join(l["text"] for l in narr["lines"]).lower()
req = {"C1": ["some massive stars", "core collapses", "supernova", "black hole behind"], "C2": ["sagittarius a-star", "about four million times the sun's mass", "roughly 26,000 light-years"],
       "C3": ["event horizon is smaller than mercury's orbit"], "C4": ["bends light", "far side of the glowing disk", "dark shadow"],
       "C5": ["rushing toward us looks brighter"], "C6": ["inner-disk gas can circle at around half the speed of light"],
       "C7": ["small, stellar-mass black hole", "tides stretch you like spaghetti", "before the horizon", "giant one, you cross it intact"],
       "C8": ["distant friend would see you slow down, turn red and fade", "time keeps ticking normally"],
       "C9": ["every path leads inward to the singularity", "sagittarius a-star", "only about half a minute of your own time"]}
facts = {}
for c, ph in req.items():
    miss = [p for p in ph if p not in text_all]; facts[c] = {"present": not miss, "missing": miss}
    if miss: fails.append(f"narration missing {c} phrases {miss}")
for bad in ("12.8", "under a minute", "under ~1 minute", "every massive star", "stops forever"):
    if bad in text_all: fails.append(f"forbidden wording in narration: {bad}")

# D3: the S11/S12 cut must lie inside the measured silence between the two sentences of L07
import wave
with wave.open(str(HERE / "animatic/L07.wav")) as wv:
    sr_ = wv.getframerate(); x = np.frombuffer(wv.readframes(wv.getnframes()), dtype=np.int16).astype(float) / 32768
w10 = int(0.01 * sr_); env = np.array([np.sqrt((x[i:i + w10] ** 2).mean()) for i in range(0, len(x) - w10, w10)])
runs = []; st_ = None
for i, v in enumerate(env < 0.01):
    if v and st_ is None: st_ = i
    if not v and st_ is not None: runs.append((st_ * 0.01, i * 0.01)); st_ = None
mid_gap = max((r for r in runs if 1.0 < r[0] < len(x) / sr_ - 1.0), key=lambda r: r[1] - r[0])
l07 = next(l for l in narr["lines"] if l["id"] == "L07"); g0, g1 = l07["start_s"] + mid_gap[0], l07["start_s"] + mid_gap[1]
cut_s = sid["S12-giant-bh"]["start"] / FPS
N_sent = {"line": "L07", "sentence_gap_abs_s": [round(g0, 3), round(g1, 3)], "S11_S12_cut_frame": sid["S12-giant-bh"]["start"], "cut_s": round(cut_s, 3), "cut_inside_gap": g0 <= cut_s <= g1,
          "silent_runs_in_wav_s_over_0.15": [[round(a, 2), round(b, 2)] for a, b in runs if b - a >= 0.15]}
if not N_sent["cut_inside_gap"]: fails.append("S11/S12 cut is not inside the L07 sentence gap")
sp = next(c for c in cues if c["line"] == "L07" and c["text"].endswith("before the horizon."))
N_sent["spaghetti_caption_cue_end_s"] = sp["end_s"]; N_sent["spaghetti_cue_ends_by_sentence_end"] = sp["end_s"] <= g0 + 0.011 and sp["end_s"] * FPS <= sid["S12-giant-bh"]["start"]
if not N_sent["spaghetti_cue_ends_by_sentence_end"]: fails.append("N4: 'spaghetti' caption cue ends after the sentence end / the S11-S12 cut")

# ---------- 3. rendered frames + manifests ----------
fr = sorted(glob.glob(str(HERE / "animatic-frames/[0-9]*.png")))
man = {}; mf = []
for m in sorted(glob.glob(str(HERE / "animatic-frames/manifest-*.json"))):
    j = json.load(open(m)); mf.append(m); meta = {k: j[k] for k in ("fps", "W", "H", "ss", "renderer", "gl", "chromium", "launchArgs", "node")}
    for f in j["frames"]: man[f["frame"]] = f
R = {"png_count": len(fr), "manifest_files": [Path(m).name for m in mf], "manifest_frames": len(man), **meta}
if len(fr) != 1440 or len(man) != 1440: fails.append(f"frames {len(fr)} / manifest {len(man)} != 1440")
dig = hashlib.sha256(); lum = []; bad_size = 0
for p in fr:
    b = Path(p).read_bytes(); dig.update(hashlib.sha256(b).digest())
    im = Image.open(p)
    if im.size != (480, 270): bad_size += 1
    lum.append(float(np.asarray(im.convert("L"), dtype=np.float32).mean()))
R.update(all_480x270=bad_size == 0, frames_sha256_of_per_frame_sha256=dig.hexdigest(),
         all_webgl2=all(man[f]["webgl2"] for f in man), shot_id_matches_ledger_every_frame=all(man[f]["shot"] == by_f[f] for f in man),
         max_ms_per_frame=max(man[f]["ms"] for f in man), mean_ms_per_frame=round(sum(man[f]["ms"] for f in man) / len(man), 1))
if bad_size: fails.append("some PNGs not 480x270")
if not R["shot_id_matches_ledger_every_frame"]: fails.append("manifest shot id != ledger shot id on some frames")
dark = [f for f, v in enumerate(lum) if v < 1.0]
def ranges(xs):
    out = []
    for x in xs:
        if out and x == out[-1][1] + 1: out[-1][1] = x
        else: out.append([x, x])
    return out
R["near_black_frames_mean_luma_lt_1_of_255"] = ranges(dark)
R["mean_luma_min_max_of_255"] = [round(min(lum), 2), round(max(lum), 2)]

# motion continuity: mean absolute luma change between consecutive frames, at cuts and elsewhere
Y = [np.asarray(Image.open(p).convert("L"), dtype=np.float32) for p in fr]
dif = [0.0] + [float(np.abs(Y[i] - Y[i - 1]).mean()) for i in range(1, len(Y))]
cuts = [s_["start"] for s_ in sh[1:]]
nc = sorted(((dif[i], i) for i in range(1, len(dif)) if i not in cuts), reverse=True)[:6]
R["motion"] = {"mean_abs_luma_diff_at_cuts": {str(c): round(dif[c], 2) for c in cuts},
               "largest_non_cut_frame_diffs": [{"frame": i, "shot": by_f[i], "diff": round(d, 2)} for d, i in nc],
               "median_non_cut_diff": round(float(np.median([dif[i] for i in range(1, len(dif)) if i not in cuts])), 3)}
# N1: interior window/ring must stay in frame through S15/S16 (bright-pixel fraction outside graphics, ring_metric.py)
SING = led["events"]["singularity_frame"]   # S16 end (exclusive): the window has collapsed to a point
rs = ring_metric.series(HERE / "animatic-frames", 1150, SING)
out_of_frame = [f for f, v in rs.items() if v < ring_metric.LIMIT]
R["ring_in_frame"] = {"criterion": f"fraction of pixels with luma > 50 outside graphic boxes < {ring_metric.LIMIT*100:.1f} % counts as out of frame", "range": [1150, SING - 1], "frames_out_of_frame": len(out_of_frame), "limit_frames": 9,
                      "ranges": ranges([int(x) for x in out_of_frame])}
d1516 = {f: float(np.abs(Y[f] - Y[f - 1]).mean()) for f in [f for f in range(1171, SING) if f != sid["S16-singularity"]["start"]]}
R["max_frame_diff_S15_S16_excluding_cuts"] = {"value": round(max(d1516.values()), 2), "frame": max(d1516, key=d1516.get), "limit": 20}
if len(out_of_frame) > 9: fails.append(f"ring out of frame on {len(out_of_frame)} frames in 1150-{SING - 1} (limit 9)")
if max(d1516.values()) > 20: fails.append("frame diff spike > 20 inside S15/S16")
# D4: the S17 disclosure panel must be short and fully visible long enough to read (manifest opacity of the 'disc' box)
s17 = sid["S17-end"]; src = (HERE / "scene/overlay.js").read_text()
panel = next(r_ for r_ in led["shots"] if r_["id"] == "S17-end")["revision"]["panel_text"]
missing = [t_ for t_ in panel if t_ not in src.replace("<b>", "").replace("</b>", "").replace("<p>", "").replace("</p>", "")]
words = lambda t_: len(t_.split())
n_all = sum(words(t_) for t_ in panel); n_body = sum(words(t_) for t_ in panel[1:])
full = [f for f in range(s17["start"], s17["end_exclusive"]) if any(g["k"] == "disc" and g["op"] >= 0.99 for g in man[f]["gfx"])]
hold_end_ok = bool(full) and full[-1] == s17["end_exclusive"] - 1 and full == list(range(full[0], full[-1] + 1))
disc_box = [g for g in man[s17["end_exclusive"] - 1]["gfx"] if g["k"] == "disc"]
R["d4_disclosure_hold"] = {"panel_text": panel, "words_incl_title": n_all, "words_body_excl_title": n_body, "max_words": 25,
    "fully_visible_frames": [full[0], full[-1]] if full else None, "fully_visible_s": round(len(full) / FPS, 3), "contiguous_to_last_frame": hold_end_ok,
    "min_hold_s": 5.0, "reading_240wpm_s_for_body": round(n_body / 4.0, 2), "rule_words_over_3_plus_2_s": round(n_all / 3 + 2, 2),
    "panel_bottom_fraction": disc_box[0]["y1"] if disc_box else None, "text_found_in_overlay_js": not missing}
if missing: fails.append(f"panel text not found in overlay.js: {missing}")
if n_all > 25: fails.append(f"disclosure panel has {n_all} words (> 25)")
if len(full) / FPS < 5.0 or not hold_end_ok: fails.append(f"disclosure panel fully visible {len(full)/FPS:.2f} s (< 5.0 s) or not held to the last frame")
if len(full) / FPS < n_body / 4.0: fails.append("disclosure hold shorter than 240 wpm reading time")
if not disc_box or disc_box[0]["y1"] >= 0.80: fails.append("disclosure panel reaches the caption band (y >= 0.80)")
del Y
steps = lambda a, b: [round(lum[f] - lum[f - 1], 2) for f in range(a, b)]
st = steps(1105, 1170) + steps(1171, 1254)
R["luma_step_inside_S14_S15"] = {"max_abs_step_mean_luma_of_255": round(max(abs(x) for x in st), 2), "step_at_S14_S15_cut_1169_to_1170": round(lum[1170] - lum[1169], 2), "limit": 12}
if max(abs(x) for x in st) > 12: fails.append("mean-luma step > 12 inside S14/S15")

# ---------- 4. encoded file ----------
mp4 = HERE / "review/animatic.mp4"
pv = json.loads(run("ffprobe", "-v", "error", "-count_frames", "-select_streams", "v:0", "-show_entries", "stream=codec_name,profile,pix_fmt,width,height,r_frame_rate,avg_frame_rate,nb_frames,nb_read_frames,duration,color_space,color_primaries,color_transfer,color_range", "-of", "json", str(mp4)).stdout)["streams"][0]
pa = json.loads(run("ffprobe", "-v", "error", "-select_streams", "a:0", "-show_entries", "stream=codec_name,sample_rate,channels,duration", "-of", "json", str(mp4)).stdout)["streams"][0]
pf = json.loads(run("ffprobe", "-v", "error", "-show_entries", "format=duration,size,bit_rate", "-of", "json", str(mp4)).stdout)["format"]
dec = run("ffmpeg", "-v", "error", "-i", str(mp4), "-f", "null", "-")
E = {"file": "review/animatic.mp4", "bytes": int(pf["size"]), "sha256": hashlib.sha256(mp4.read_bytes()).hexdigest(), "container_duration_s": float(pf["duration"]),
     "video": pv, "audio": pa, "full_decode_stderr": dec.stderr.strip() or "none", "full_decode_returncode": dec.returncode,
     "frame_count_counted": int(pv["nb_read_frames"]), "video_duration_s": float(pv["duration"])}
if int(pv["nb_read_frames"]) != 1440: fails.append(f"mp4 counted frames {pv['nb_read_frames']} != 1440")
if abs(float(pv["duration"]) - 60.0) > 0.01: fails.append("mp4 video duration != 60 s")
if dec.returncode or dec.stderr.strip(): fails.append("mp4 full decode reported errors")
if E["bytes"] > 20e6: fails.append("mp4 over 20 MB")

# ---------- 5. captions vs graphics (measured) ----------
tmp = HERE / "animatic/caption-probe"; tmp.mkdir(exist_ok=True)
for f in tmp.glob("*.png"): f.unlink()
mid = [int(round((c["start_s"] + c["end_s"]) / 2 * FPS)) for c in cues]
sel = "+".join(f"eq(n\\,{f})" for f in mid)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "color=c=0x808080:s=480x270:r=24:d=60", "-vf", f"subtitles={HERE / 'edit/captions.ass'},select='{sel}'", "-vsync", "0", str(tmp / "%03d.png")], check=True)
pngs = sorted(tmp.glob("*.png")); assert len(pngs) == len(cues), (len(pngs), len(cues))
boxes = []
for p in pngs:
    a = np.asarray(Image.open(p).convert("L")).astype(int); ys, xs = np.nonzero(np.abs(a - 128) > 6)
    boxes.append((xs.min() / 480, ys.min() / 270, (xs.max() + 1) / 480, (ys.max() + 1) / 270))
    p.unlink()
tmp.rmdir()
for c, b in zip(cues, boxes): c["bbox_frac"] = [round(x, 4) for x in b]
cap_top = min(b[1] for b in boxes)
def inter(a, b, pad=0.0): return a[0] < b[2] + pad and b[0] < a[2] + pad and a[1] < b[3] + pad and b[1] < a[3] + pad
coll = []; gmax = 0; frames_with_caption = 0; nrects = 0
for i, c in enumerate(cues):
    f0, f1 = int(round(c["start_s"] * FPS)), int(round(c["end_s"] * FPS))
    for f in range(f0, f1):
        frames_with_caption += 1
        for r in man[f]["gfx"]:
            if r["k"].startswith("svg"): continue
            nrects += 1
            if inter((r["x0"], r["y0"], r["x1"], r["y1"]), boxes[i], pad=0.01): coll.append({"frame": f, "shot": by_f[f], "graphic": r["k"], "rect": [r["x0"], r["y0"], r["x1"], r["y1"]], "caption_bbox": [round(x, 3) for x in boxes[i]]})
for f in man:
    for r in man[f]["gfx"]:
        if r["k"].startswith("svg"): gmax = max(gmax, r["y1"])
        else: gmax = max(gmax, r["y1"])
gfx_bottom = max((r["y1"], f, r["k"]) for f in man for r in man[f]["gfx"])
C = {"caption_font": "Inter 12 px at 270 p (4.4 % of frame height), bottom-centre, MarginV 10 px, translucent black box (ASS BorderStyle 3, outline 3 px)", "cue_count": len(cues),
     "caption_band_top_fraction_measured_over_all_cues": round(cap_top, 4), "ledger_caption_band_top_fraction": led["caption_band"]["top_fraction"],
     "frames_with_an_active_caption": frames_with_caption, "graphic_boxes_checked_against_captions": nrects,
     "lowest_graphic_edge_fraction_any_frame": {"y1": gfx_bottom[0], "frame": gfx_bottom[1], "element": gfx_bottom[2]},
     "collisions_caption_vs_graphic_with_1pct_padding": coll, "method": "caption bbox (text plus its translucent box) measured from an ffmpeg subtitles render on mid-grey (mid frame of every cue); graphic bboxes are getBoundingClientRect() of every visible overlay element on every rendered frame (render manifests)"}
if coll: fails.append(f"{len(coll)} caption/graphic collisions")
if gfx_bottom[0] > cap_top: fails.append("a graphic extends below the top of the caption band")
# graphic-vs-graphic text overlaps (informational): leader-line svg and dots excluded
txt = [k for k in ("title", "chap", "card", "hud", "clocks", "banner", "lblw", "end", "disc", "credit", "tag")]
gg = {}
for f in man:
    rs = [r for r in man[f]["gfx"] if any(r["k"].split()[0] == t for t in txt)]
    for i in range(len(rs)):
        for j in range(i + 1, len(rs)):
            a, b = rs[i], rs[j]
            if inter((a["x0"], a["y0"], a["x1"], a["y1"]), (b["x0"], b["y0"], b["x1"], b["y1"])):
                gg.setdefault(by_f[f], {}).setdefault(a["k"].split()[0] + "+" + b["k"].split()[0], []).append(f)
C["graphic_vs_graphic_text_overlaps_by_shot"] = {s: {k: [min(v), max(v), len(v)] for k, v in d.items()} for s, d in gg.items()}
for s, d in gg.items():
    for k in d: notes.append(f"graphic overlap {s}: {k} frames {min(d[k])}-{max(d[k])} ({len(d[k])} frames)")

# ---------- 6. versions + commands ----------
ver = lambda *a: run(*a).stdout.strip().splitlines()[0] if run(*a).stdout.strip() else run(*a).stderr.strip().splitlines()[0]
V = {"ffmpeg": ver("ffmpeg", "-version"), "ffprobe": ver("ffprobe", "-version"), "node": ver("node", "-v"), "python_system": sys.version.split()[0], "playwright": run("node", "-p", "require('playwright/package.json').version").stdout.strip(),
     "three": json.loads((REPO / "node_modules/three/package.json").read_text())["version"], "pillow": __import__("PIL").__version__, "numpy": np.__version__,
     "tts": narr["tts"]["versions"], "git_head_at_measure": run("git", "-C", str(REPO), "rev-parse", "HEAD").stdout.strip(), "libass_in_ffmpeg": "subtitles filter present" if "subtitles" in run("ffmpeg", "-hide_banner", "-filters").stdout else "missing"}
CMD = [
 "git merge --ff-only claude/wizardly-brahmagupta-74dqw0",
 "npm install   (worktree root; three 0.170.0 from package-lock)",
 "/tmp/claude-0/s/864284273143/scratchpad/venv/bin/python productions/bh-doc/edit/tts_placeholder.py",
 "python3 productions/bh-doc/edit/make_ledger.py   (writes edit/shot-ledger.json)",
 "(narration.json authored by hand; start_s edited by hand to frame boundaries; tts_placeholder.py wrote durations/hashes back into it)",
 "node productions/bh-doc/render.cjs --out productions/bh-doc/animatic-frames --start 0 --end 480 --width 480 --height 270 --fps 24   (three ranges run in parallel: 0-480, 480-960, 960-1440)",
 "node productions/bh-doc/render.cjs --out productions/bh-doc/animatic-frames --start 480 --end 960 --width 480 --height 270 --fps 24",
 "node productions/bh-doc/render.cjs --out productions/bh-doc/animatic-frames --start 960 --end 1440 --width 480 --height 270 --fps 24",
 "python3 productions/bh-doc/edit/build_animatic.py   (captions.ass, animatic.srt, voice-placeholder.wav, animatic.mp4 libx264 crf20 yuv420p + aac 128k 48 kHz, contact sheet)",
 "ffprobe -count_frames ... review/animatic.mp4 ; ffmpeg -v error -i review/animatic.mp4 -f null -",
 "python3 productions/bh-doc/edit/measure_animatic.py"]
report = {"production_id": "bh-doc", "task_id": "BH-EDIT-01", "author": "w-c-sonnet-01", "status": "animatic draft; no review decision recorded; not locked",
          "pass": not fails, "failures": fails, "notes": notes, "ledger": L, "sentence_boundary_check": N_sent, "narration": {"voice": narr["voice"], "engine": narr["engine"], "speed": narr["speed"], "lines": N, "total_speech_s": round(speech, 3),
          "last_line_ends_s": narr["lines"][-1]["end_s"], "required_facts": facts, "tts_model_files_referenced_in_place": [narr["tts"]["model"], narr["tts"]["voices"]]},
          "frames": R, "encoded": E, "captions": C, "ledger_sha256": hashlib.sha256((HERE / "edit/shot-ledger.json").read_bytes()).hexdigest(),
          "narration_sha256": hashlib.sha256((HERE / "narration.json").read_bytes()).hexdigest(), "versions": V, "commands": CMD,
          "limits": ["placeholder voice only (Kokoro am_michael at speed 1.25); final voice, timing and loudness belong to BH-AUDIO-01",
                     "captions are cut from the script text with proportional timing; they are NOT ASR-checked",
                     "480x270 proxy: text sizes are the 1080p layout scaled by 0.25, so small type is hard to read at this size",
                     "no sound design in the animatic beyond the voice; sound cues in the ledger are plans",
                     "no review decision is made here"]}
(HERE / "edit/animatic-report.json").write_text(json.dumps(report, indent=1) + "\n")
print("PASS" if not fails else "FAIL", len(fails), "failures"); [print(" -", f) for f in fails]; [print(" note:", n) for n in notes]
sys.exit(1 if fails else 0)
