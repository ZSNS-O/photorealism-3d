"""Mix narration + stems, write SRT/ASS captions, encode the draft MP4 and verify it fully decodes.
Usage: python master.py RUN_DIR   (expects RUN_DIR/frames/000000.png.. and RUN_DIR/audio/*.wav)"""
import hashlib, json, subprocess, sys, textwrap
from pathlib import Path

HERE = Path(__file__).resolve().parent
FPS, FRAMES = 24, 2880
CARDS = [  # (start, end, text) on-screen location/date cards
    (0.8, 6.0, "EUROPE · SUMMER 1939"), (16.4, 21.0, "MUNICH · 29–30 SEPTEMBER 1938"), (30.4, 35.0, "MOSCOW · 23 AUGUST 1939"),
    (44.4, 49.0, "GLEIWITZ · NIGHT OF 31 AUGUST 1939"), (58.4, 63.5, "WESTERPLATTE, DANZIG · 1 SEPTEMBER 1939 · 04:45"),
    (76.4, 81.0, "WIELUŃ, POLAND · 1 SEPTEMBER 1939"), (90.4, 95.0, "THE POLISH BORDER · 1 SEPTEMBER 1939"), (104.4, 109.0, "LONDON & PARIS · 3 SEPTEMBER 1939"),
]


def ts(x, srt=True):
    h, m, s = int(x // 3600), int(x % 3600 // 60), x % 60
    return f"{h:02d}:{m:02d}:{s:06.3f}".replace(".", ",") if srt else f"{h}:{m:02d}:{s:05.2f}"


def run(cmd):
    print("+", " ".join(map(str, cmd))[:300], flush=True); subprocess.run(cmd, check=True)


def main(rd):
    rd = Path(rd); au = rd / "audio"; out = rd / "delivery"; out.mkdir(exist_ok=True)
    frames = sorted((rd / "frames").glob("*.png"))
    if [p.name for p in frames] != [f"{i:06d}.png" for i in range(FRAMES)]:
        raise SystemExit(f"frames missing or non-contiguous: {len(frames)} of {FRAMES}")
    nar = json.loads((HERE / "narration.json").read_text())["lines"]
    # captions: split each line into ~2-line chunks spread over its spoken duration
    srt, ass_ev, k = [], [], 1
    for l in nar:
        chunks = textwrap.wrap(l["text"], 84); words = sum(len(c.split()) for c in chunks); t0 = l["at"]
        for c in chunks:
            d = l["duration"] * len(c.split()) / words
            srt.append(f"{k}\n{ts(t0)} --> {ts(t0 + d)}\n{textwrap.fill(c, 46)}\n"); k += 1
            ass_ev.append(f"Dialogue: 0,{ts(t0, False)},{ts(t0 + d, False)},Cap,,0,0,0,,{textwrap.fill(c, 46).replace(chr(10), '\\N')}")
            t0 += d
    (out / "captions.srt").write_text("\n".join(srt), encoding="utf-8")
    head = """[Script Info]\nScriptType: v4.00+\nPlayResX: 1280\nPlayResY: 720\n\n[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,DejaVu Sans,28,&H00F2F2F2,&H000000FF,&H50000000,&H00000000,0,0,0,0,100,100,0,0,3,5,0,2,80,80,36,1
Style: Card,DejaVu Serif,24,&H00E8DCC0,&H000000FF,&H40000000,&H00000000,1,0,0,0,100,100,3,0,3,7,0,7,60,60,48,1
Style: Title,DejaVu Serif,54,&H00F0E6D0,&H000000FF,&H38000000,&H00000000,1,0,0,0,100,100,2,0,3,14,0,5,60,60,60,1
Style: Draft,DejaVu Sans,16,&H90FFFFFF,&H000000FF,&H00000000,&H00000000,0,0,0,0,100,100,1,0,1,0.6,0,9,24,24,20,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"""
    ev = [f"Dialogue: 1,{ts(a, False)},{ts(b, False)},Card,,0,0,0,,{{\\fad(400,500)}}{txt}" for a, b, txt in CARDS]
    ev.append("Dialogue: 2,0:00:06.50,0:00:11.50,Title,,0,0,0,,{\\fad(800,800)}1939\\N{\\fs30}How the Second World War Began")
    ev.append("Dialogue: 2,0:01:56.50,0:01:59.90,Title,,0,0,0,,{\\fad(600,900)}{\\fs34}1 September 1939 – 2 September 1945")
    ev.append(f"Dialogue: 3,0:00:00.00,{ts(120, False)},Draft,,0,0,0,,DRAFT TEST FILM · procedural proxy assets · independent review pending")
    (out / "film.ass").write_text(head + "\n" + "\n".join(ev + ass_ev) + "\n", encoding="utf-8")
    # audio: narration placed at its cue, mixed over music and effects; two-pass loudness to -14 LUFS, -1 dBTP
    inputs, labels = [], []
    for i, l in enumerate(nar):
        inputs += ["-i", str(au / f"vo_{i + 1:02d}.wav")]
        ms = int(l["at"] * 1000); labels.append(f"[{i}:a]aresample=48000,highpass=f=80,pan=stereo|c0=c0|c1=c0,adelay={ms}|{ms},apad=whole_dur=120[v{i}]")
    n = len(nar)
    graph = ";".join(labels) + ";" + "".join(f"[v{i}]" for i in range(n)) + f"amix=inputs={n}:normalize=0,volume=1.6[vo];" \
        f"[{n}:a]volume=0.22[mu];[{n + 1}:a]volume=0.55[fx];[vo][mu][fx]amix=inputs=3:normalize=0,atrim=0:120[mix]"
    pre = out / "mix_pre.wav"
    run(["ffmpeg", "-v", "error", "-y", *inputs, "-i", str(au / "music.wav"), "-i", str(au / "sfx.wav"), "-filter_complex", graph, "-map", "[mix]", "-ar", "48000", "-c:a", "pcm_s24le", str(pre)])
    meas = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(pre), "-af", "loudnorm=I=-14:TP=-1:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
    m = json.loads(meas[meas.rindex("{"):meas.rindex("}") + 1])
    ln = f"loudnorm=I=-14:TP=-1:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true"
    mix = out / "mix.wav"
    run(["ffmpeg", "-v", "error", "-y", "-i", str(pre), "-af", ln + ",aresample=48000", "-c:a", "pcm_s24le", str(mix)])
    # picture: native frames -> Rec.709 H.264 with burned-in cards/captions; original PNGs are preserved
    mp4 = out / "ww2-1939-draft.mp4"
    ass = str(out / "film.ass").replace(":", "\\:")
    vf = f"format=gbrpf32le,zscale=primariesin=709:transferin=iec61966-2-1:matrixin=gbr:rangein=full:primaries=709:transfer=709:matrix=709:range=limited,format=yuv420p,ass='{ass}'"
    run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", str(rd / "frames/%06d.png"), "-i", str(mix), "-vf", vf,
         "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-color_range", "tv",
         "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(mp4)])
    run(["ffmpeg", "-v", "error", "-xerror", "-i", str(mp4), "-f", "null", "-"])
    probe = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-count_frames", "-show_entries", "stream=codec_type,codec_name,width,height,r_frame_rate,nb_read_frames,duration,sample_rate", "-of", "json", str(mp4)], text=True))
    vs = [s for s in probe["streams"] if s["codec_type"] == "video"][0]
    if int(vs["nb_read_frames"]) != FRAMES: raise RuntimeError("encoded frame count mismatch")
    fin = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(mp4), "-af", "loudnorm=print_format=json", "-vn", "-f", "null", "-"], capture_output=True, text=True).stderr
    fm = json.loads(fin[fin.rindex("{"):fin.rindex("}") + 1])
    report = {"mp4": str(mp4.relative_to(rd)), "sha256": hashlib.sha256(mp4.read_bytes()).hexdigest(), "probe": probe,
              "loudness_first_pass": m, "final_integrated_lufs": fm["input_i"], "final_true_peak_dbtp": fm["input_tp"], "full_decode": "ffmpeg -xerror: no errors"}
    (out / "qc-technical.json").write_text(json.dumps(report, indent=1)); print(json.dumps({k: report[k] for k in ("sha256", "final_integrated_lufs", "final_true_peak_dbtp")}))


if __name__ == "__main__":
    main(sys.argv[1])
