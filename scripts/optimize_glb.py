"""Optimize a local GLB derivative with explicitly installed glTF Transform CLI."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile


def sha(path):
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        while chunk := stream.read(1024 * 1024):
            digest.update(chunk)
    return digest.hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--ktx2", action="store_true", help="Use UASTC; KTX-Software must be installed")
    args = parser.parse_args()
    if args.source.suffix != ".glb" or args.output.suffix != ".glb" or not args.source.is_file():
        parser.error("existing GLB source and GLB output required")
    if args.output.exists() or args.output.with_suffix(".glb.json").exists():
        parser.error("output already exists")
    version = subprocess.check_output(["gltf-transform","--version"], text=True).strip()
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        first = Path(tmp) / "geometry.glb"
        commands = [["gltf-transform","draco",str(args.source),str(first)]]
        for cmd in commands:
            subprocess.run(cmd, check=True)
        if args.ktx2:
            cmd = ["gltf-transform","uastc",str(first),str(args.output)]
            commands.append(cmd)
            subprocess.run(cmd, check=True)
        else:
            first.replace(args.output)
    record = {"source":str(args.source),"source_sha256":sha(args.source),"output":str(args.output),
              "output_sha256":sha(args.output),"version":version,"commands":commands,
              "status":"compressed; visual/material/animation regression required"}
    with args.output.with_suffix(".glb.json").open("x") as stream:
        json.dump(record,stream,indent=2)


if __name__ == "__main__":
    main()
