"""BH-EDIT-01: build captions, placeholder voice mix, the proxy animatic MP4 and the contact sheet.
Inputs : edit/shot-ledger.json, narration.json (measured durations), animatic-frames/%06d.png (rendered by render.cjs), animatic/Lxx.wav
Outputs: edit/captions.ass, review/animatic.srt, animatic/voice-placeholder.wav (git-ignored), review/animatic.mp4, review/animatic-contact.png
usage  : python3 edit/build_animatic.py   (run from anywhere)"""
import json, re, subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent.parent
FPS = 24
led = json.loads((HERE / "edit/shot-ledger.json").read_text())
narr = json.loads((HERE / "narration.json").read_text())
(HERE / "review").mkdir(exist_ok=True)

def split_cues(text, maxc=58):
    """split a narration line into caption cues at sentence/comma boundaries, then by width"""
    parts = re.split(r"(?<=[.,?!:;])\s+", text)
    cues, cur = [], ""
    for p in parts:
        if cur and len(cur) + 1 + len(p) > maxc:
            cues.append(cur); cur = p
        else:
            cur = (cur + " " + p).strip()
    if cur: cues.append(cur)
    out = []
    for c in cues:                      # still too long -> split at the middle word
        if len(c) > maxc + 8:
            w = c.split(); h = len(w) // 2; out += [" ".join(w[:h]), " ".join(w[h:])]
        else: out.append(c)
    return out

def ts_srt(s): ms = round(s * 1000); return f"{ms//3600000:02d}:{ms//60000%60:02d}:{ms//1000%60:02d},{ms%1000:03d}"
def ts_ass(s): cs = round(s * 100); return f"{cs//360000}:{cs//6000%60:02d}:{cs//100%60:02d}.{cs%100:02d}"

cues = []
for ln in narr["lines"]:
    a = ln["start_s"] + ln["lead_silence_s"]; b = ln["end_s"] - ln["trail_silence_s"]
    parts = split_cues(ln["text"]); tot = sum(len(p) for p in parts); t = a
    for p in parts:
        d = (b - a) * len(p) / tot
        cues.append({"line": ln["id"], "start_s": round(t, 3), "end_s": round(t + d, 3), "text": p}); t += d
# Round 3 (N4): the 'spaghetti' cue ends where sentence 1 of L07 ends in the placeholder WAV (largest mid-line silence, RMS < 1 % FS),
# not at the proportional estimate. Caption text is unchanged.
import wave
import numpy as np
with wave.open(str(HERE / "animatic/L07.wav")) as wv:
    sr_ = wv.getframerate(); x_ = np.frombuffer(wv.readframes(wv.getnframes()), dtype=np.int16).astype(float) / 32768
w10 = int(0.01 * sr_); env = np.array([np.sqrt((x_[i:i + w10] ** 2).mean()) for i in range(0, len(x_) - w10, w10)])
runs, st_ = [], None
for i, v in enumerate(env < 0.01):
    if v and st_ is None: st_ = i
    if not v and st_ is not None: runs.append((st_ * 0.01, i * 0.01)); st_ = None
gap0 = max((r for r in runs if 1.0 < r[0] < len(x_) / sr_ - 1.0), key=lambda r: r[1] - r[0])[0]
l07_start = next(l for l in narr["lines"] if l["id"] == "L07")["start_s"]
for c in cues:
    if c["line"] == "L07" and c["text"].endswith("before the horizon."):
        c["end_s_proportional"] = c["end_s"]; c["end_s"] = round(l07_start + gap0, 3)
json.dump(cues, open(HERE / "edit/caption-cues.json", "w"), indent=1)

(HERE / "review/animatic.srt").write_text("".join(f"{i+1}\n{ts_srt(c['start_s'])} --> {ts_srt(c['end_s'])}\n{c['text']}\n\n" for i, c in enumerate(cues)))
ass = ["[Script Info]", "ScriptType: v4.00+", "PlayResX: 480", "PlayResY: 270", "WrapStyle: 0", "ScaledBorderAndShadow: yes", "",
       "[V4+ Styles]", "Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding",
       # bottom-centre, 12 px at 270 p (4.4 % of height), margin 10 px, translucent black box (BorderStyle 3)
       "Style: Cap,Inter,12,&H00FFFFFF,&H00FFFFFF,&H99000000,&H00000000,0,0,0,0,100,100,0,0,3,3,0,2,40,40,10,1", "",
       "[Events]", "Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text"]
ass += [f"Dialogue: 0,{ts_ass(c['start_s'])},{ts_ass(c['end_s'])},Cap,,0,0,0,,{c['text']}" for c in cues]
(HERE / "edit/captions.ass").write_text("\n".join(ass) + "\n")

# ---- voice mix: each placeholder WAV delayed to its start, mono 48 kHz, 60.000 s ----
lines = narr["lines"]; cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error"]
for ln in lines: cmd += ["-i", str(HERE / ln["wav"])]
fc = "".join(f"[{i}:a]aresample=48000,adelay={round(ln['start_s']*1000)}:all=1[a{i}];" for i, ln in enumerate(lines))
fc += "".join(f"[a{i}]" for i in range(len(lines))) + f"amix=inputs={len(lines)}:normalize=0,apad=whole_dur=60,atrim=0:60,aresample=48000[out]"
cmd += ["-filter_complex", fc, "-map", "[out]", "-ac", "1", "-c:a", "pcm_s16le", str(HERE / "animatic/voice-placeholder.wav")]
subprocess.run(cmd, check=True)

# ---- encode ----
frames = HERE / "animatic-frames"
n = len(list(frames.glob("[0-9]*.png")))
if n != led["total_frames"]: sys.exit(f"expected {led['total_frames']} frames, found {n}")
enc = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-framerate", str(FPS), "-i", str(frames / "%06d.png"), "-i", str(HERE / "animatic/voice-placeholder.wav"),
       "-vf", f"subtitles={HERE / 'edit/captions.ass'},scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
       "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-color_range", "tv",
       "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-movflags", "+faststart", "-t", "60", str(HERE / "review/animatic.mp4")]
print(" ".join(enc)); subprocess.run(enc, check=True)

# ---- contact sheet: one decoded frame of the finished MP4 per shot, labelled ----
pick = []
for s in led["shots"]:
    pick.append(s["start"] + int(round(s["frames"] * (0.85 if s["id"] == "S17-end" else 0.62))))
tmp = HERE / "animatic/contact-tmp"; tmp.mkdir(exist_ok=True)
for f in tmp.glob("*.png"): f.unlink()
sel = "+".join(f"eq(n\\,{f})" for f in pick)
subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(HERE / "review/animatic.mp4"), "-vf", f"select='{sel}'", "-vsync", "0", str(tmp / "%02d.png")], check=True)
imgs = sorted(tmp.glob("*.png")); assert len(imgs) == len(pick), (len(imgs), len(pick))
cols = 4; rows = (len(imgs) + cols - 1) // cols; w, h, lab = 480, 270, 22
sheet = Image.new("RGB", (cols * w, rows * (h + lab)), (18, 18, 18)); d = ImageDraw.Draw(sheet)
try: font = ImageFont.truetype("/usr/share/fonts/opentype/inter/Inter-Medium.otf", 13)
except Exception: font = ImageFont.load_default()
for i, (p, s, f) in enumerate(zip(imgs, led["shots"], pick)):
    x, y = (i % cols) * w, (i // cols) * (h + lab)
    sheet.paste(Image.open(p).convert("RGB"), (x, y))
    d.text((x + 6, y + h + 3), f"{s['id']}  f{f}  {f/FPS:.2f}s  [{s['start']}-{s['end_exclusive']})  {s['beat']}", fill=(235, 215, 170), font=font)
sheet.save(HERE / "review/animatic-contact.png")
json.dump({"picked_frames": pick, "shots": [s["id"] for s in led["shots"]]}, open(HERE / "edit/contact-frames.json", "w"), indent=1)
for f in imgs: f.unlink()
tmp.rmdir()
print("done", HERE / "review/animatic.mp4")
