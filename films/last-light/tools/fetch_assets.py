"""Download the exact CC0 Poly Haven files listed in assets/polyhaven.json.

Every file is checked against the provider MD5 returned by the public API.
Multi-file glTF packages keep their original layout, nothing is unpacked or run.
"""
import argparse
import hashlib
import json
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path, PurePosixPath

FILM = Path(__file__).resolve().parents[1]
AGENT = "AbyStudio/1.0 (Poly Haven asset attribution)"
HOST = "https://dl.polyhaven.org/"


def get(url):
    for attempt in range(4):
        try:
            request = urllib.request.Request(url, headers={"User-Agent": AGENT})
            with urllib.request.urlopen(request, timeout=90) as response:
                return response.read()
        except OSError:
            if attempt == 3:
                raise


def save(job):
    dest, entry = job
    if not entry["url"].startswith(HOST):
        raise ValueError(f"unapproved host: {entry['url']}")
    if not (dest.exists() and hashlib.md5(dest.read_bytes()).hexdigest() == entry["md5"]):
        data = get(entry["url"])
        if hashlib.md5(data).hexdigest() != entry["md5"]:
            raise ValueError(f"MD5 mismatch: {entry['url']}")
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(data)
    return {"path": str(dest.relative_to(FILM)), "url": entry["url"], "bytes": dest.stat().st_size,
            "sha256": hashlib.sha256(dest.read_bytes()).hexdigest()}


def plan(kind, name, res):
    files = json.loads(get(f"https://api.polyhaven.com/files/{name}"))
    base = FILM / "assets/local" / name
    if kind == "hdris":
        return [(base / f"{name}.hdr", files["hdri"][res]["hdr"])]
    if kind == "textures":
        maps = {"diff": "Diffuse", "nor": "nor_gl", "arm": "arm"}
        return [(base / f"{key}.jpg", files[src][res]["jpg"]) for key, src in maps.items()]
    main = files["gltf"][res]["gltf"]
    jobs = [(base / f"{name}.gltf", main)]
    for rel, entry in main["include"].items():
        path = PurePosixPath(rel)
        if path.is_absolute() or ".." in path.parts:
            raise ValueError(f"unsafe path: {rel}")
        jobs.append((base / rel, entry))
    return jobs


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--only", nargs="*", help="subset of asset names")
    args = parser.parse_args()
    listing = json.loads((FILM / "assets/polyhaven.json").read_text())
    wanted = [(kind, name, res) for kind in ("hdris", "textures", "models")
              for name, res in listing[kind].items() if not args.only or name in args.only]
    with ThreadPoolExecutor(12) as pool:
        jobs = [job for group in pool.map(lambda w: plan(*w), wanted) for job in group]
        records = list(pool.map(save, jobs))
    for record in records:
        record["license"] = "CC0-1.0"
    (FILM / "assets/local/manifest.json").write_text(json.dumps(records, indent=1))
    print(f"{len(records)} files, {sum(r['bytes'] for r in records) / 1e6:.0f} MB verified")


if __name__ == "__main__":
    main()
