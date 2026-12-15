"""BH-BUILD-01 preview production (1080p). Every step shells out to render.cjs (Three.js r170 WebGL2, ANGLE/SwiftShader); no other renderer.
usage (from the repo root):  python3 productions/bh-doc/evidence/make_preview.py <step>
steps: stills | closeups | tail | motion | determinism | all
Frames go to productions/bh-doc/preview-frames/ (git-ignored); stills, closeups, mp4 and json are written to review/ and evidence/."""
import hashlib, json, subprocess, sys, shutil
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
HERE = Path(__file__).resolve().parent.parent
PF = HERE / "preview-frames"
W, H = 1920, 1080
CHAPTERS = {  # D13d: one lossless still per ledger shot (17), named <chapter>-f<frame>; includes the two stills preview-review.json cites (f84, f880)
    "ch00-hook": [48],                      # S01
    "ch01-origin": [84, 150, 204],          # S02, S03, S04
    "ch02-where-how-big": [330, 400, 500],  # S05, S06, S07
    "ch03-anatomy": [640, 700, 770],        # S08, S09, S10
    "ch04-size-fate": [880, 985],           # S11, S12
    "ch05-two-views": [1090],               # S13
    "ch06-the-fall": [1140, 1190, 1260, 1380],   # S14, S15, S16, S17
}
CLOSEUPS = {"disk": [790, 990], "star": [100], "galaxy": [300], "refcompare-and-measure": [228, 420, 600, 860, 880, 980, 1000, 1120]}
TAIL = (1100, 1440)       # 1080p frames used for the motion preview (1100-1259) and for the measure_animatic re-check
MOTION = (1100, 1260)     # 160 frames = 6.67 s at 24 fps: S14 dive, the horizon crossing and S15 interior, to just inside S16's lens change at 1254
def render(out, frames=None, rng=None, extra=()):
    cmd = ["node", str(HERE / "render.cjs"), "--out", str(out), "--width", str(W), "--height", str(H), "--fps", "24", *extra]
    cmd += ["--frames", ",".join(map(str, frames))] if frames else ["--start", str(rng[0]), "--end", str(rng[1])]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode: raise SystemExit(f"render failed: {' '.join(cmd)}\n{r.stdout}\n{r.stderr}")
    return " ".join(cmd)
def sha(p): return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def step_stills():
    (PF / "stills").mkdir(parents=True, exist_ok=True); (HERE / "review/stills").mkdir(parents=True, exist_ok=True)
    allf = sorted({f for v in CHAPTERS.values() for f in v})
    chunks = [allf[i::3] for i in range(3)]
    with ThreadPoolExecutor(3) as ex: list(ex.map(lambda c: render(PF / "stills", frames=c), chunks))
    keep = set()
    for ch, fr in CHAPTERS.items():
        for f in fr: shutil.copyfile(PF / f"stills/{f:06d}.png", HERE / f"review/stills/{ch}-f{f:04d}.png"); keep.add(f"{ch}-f{f:04d}.png")
    for p in (HERE / "review/stills").glob("*.png"):
        if p.name not in keep: p.unlink()   # D13d: the stills are regenerable; only the 17 per-shot stills stay
def step_closeups():
    (PF / "closeups").mkdir(parents=True, exist_ok=True)
    fr = sorted({f for v in CLOSEUPS.values() for f in v}); render(PF / "closeups", frames=fr)
def step_tail():
    (PF / "tail").mkdir(parents=True, exist_ok=True)
    cuts = [(1100, 1150), (1150, 1200), (1200, 1320), (1320, 1440)]   # the slow shutter-K=3 shots S14/S15 are split over three processes
    with ThreadPoolExecutor(3) as ex: list(ex.map(lambda r: render(PF / "tail", rng=r), cuts))
def step_motion():
    out = HERE / "review/preview-motion.mp4"
    lst = PF / "motion-frames.txt"
    lst.write_text("".join(f"file '{PF / 'tail' / f'{f:06d}.png'}'\nduration {1/24:.6f}\n" for f in range(*MOTION)) + f"file '{PF / 'tail' / f'{MOTION[1]-1:06d}.png'}'\n")
    cmd = ["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(lst), "-frames:v", str(MOTION[1] - MOTION[0]), "-vf", "fps=24,zscale=min=gbr:rin=full:m=709:r=limited,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "18",
           "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-movflags", "+faststart", str(out)]
    subprocess.run(cmd, check=True); print(" ".join(cmd))
def step_determinism():
    """Re-render frames in two fresh browser processes (and a third time as part of a different frame sequence) and compare bytes."""
    d = PF / "determinism"; shutil.rmtree(d, ignore_errors=True)
    frames = [100, 980, 1128, 1200]   # S02 star, S12 disk + probe body + shutter, S14 dive + shutter, S15 interior + shutter
    rec = {"frames": frames, "width": W, "height": H, "runs": []}
    cmds = []
    for name, fr in (("run1", frames), ("run2", frames), ("run3-different-order", [1200, 5, 1128, 980, 100])):
        cmds.append(render(d / name, frames=fr))
    for f in frames:
        hs = {n: sha(d / n / f"{f:06d}.png") for n in ("run1", "run2", "run3-different-order")}
        rec["runs"].append({"frame": f, "sha256": hs, "byte_identical": len(set(hs.values())) == 1})
    rec["all_identical"] = all(r["byte_identical"] for r in rec["runs"])
    rec["commands"] = cmds
    rec["note"] = "each run is a fresh chromium process (ANGLE/SwiftShader); run3 renders the frames in a different order and after other frames"
    (HERE / "evidence/determinism.json").write_text(json.dumps(rec, indent=1) + "\n")
    print(json.dumps(rec["runs"], indent=1)); assert rec["all_identical"]
if __name__ == "__main__":
    steps = {"stills": step_stills, "closeups": step_closeups, "tail": step_tail, "motion": step_motion, "determinism": step_determinism}
    a = sys.argv[1] if len(sys.argv) > 1 else "all"
    for k, fn in steps.items():
        if a in ("all", k): print("==", k); fn()
