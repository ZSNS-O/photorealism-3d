"""Encode contiguous source PNGs; preserve originals and verify full decode."""
import argparse
import json
from pathlib import Path
import subprocess


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("frames", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    data = json.loads((args.frames / "manifest.json").read_text())
    count = data["frame_count"]
    files = sorted(args.frames.glob("*.png"))
    if [p.name for p in files] != [f"{i:06d}.png" for i in range(count)]:
        parser.error("frames missing or non-contiguous")
    args.output.parent.mkdir(parents=True, exist_ok=True)
    # Canvas screenshot is display sRGB; explicitly convert transfer to Rec.709.
    # Requires an FFmpeg build with zscale and libx264.
    subprocess.run(["ffmpeg","-v","error","-n","-framerate",str(data["fps"]),"-i",
        str(args.frames / "%06d.png"),"-vf",
        "format=gbrpf32le,zscale=primariesin=709:transferin=iec61966-2-1:matrixin=gbr:rangein=full:primaries=709:transfer=709:matrix=709:range=limited,format=yuv420p",
        "-c:v","libx264","-crf","18","-color_primaries","bt709","-color_trc","bt709",
        "-colorspace","bt709","-color_range","tv","-movflags","+faststart",str(args.output)],check=True)
    subprocess.run(["ffmpeg","-v","error","-xerror","-i",str(args.output),"-f","null","-"],check=True)
    probe = subprocess.check_output(["ffprobe","-v","error","-count_frames","-select_streams","v:0",
        "-show_entries","stream=nb_read_frames,width,height,r_frame_rate,duration","-of","json",str(args.output)],text=True)
    if int(json.loads(probe)["streams"][0]["nb_read_frames"]) != count:
        raise RuntimeError("encoded frame count mismatch")
    print(probe)


if __name__ == "__main__":
    main()
