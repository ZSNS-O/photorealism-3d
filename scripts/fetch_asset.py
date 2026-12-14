"""Explicit one-file Poly Haven download with provenance; no executable or archive extraction."""
import argparse
import hashlib
import json
import re
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
AGENT = "AbyStudio/1.0 (Poly Haven asset attribution)"
ALLOWED = {".hdr", ".exr", ".png", ".jpg", ".jpeg", ".glb", ".gltf"}


def request(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": AGENT}), timeout=45)


def leaves(node, prefix=()):
    if isinstance(node, dict):
        if isinstance(node.get("url"), str):
            yield "/".join(prefix), node
        else:
            for key, value in node.items():
                yield from leaves(value, (*prefix, key))


def download(asset, choice, dest, max_bytes):
    if not re.fullmatch(r"[a-z0-9_-]+", asset):
        raise ValueError("invalid asset ID")
    api = f"https://api.polyhaven.com/files/{asset}"
    with request(api) as response:
        entries = dict(leaves(json.load(response)))
    if choice is None:
        print(json.dumps({key: value.get("size") for key,value in entries.items()}, indent=2))
        return
    if choice not in entries:
        raise ValueError(f"unknown choice {choice!r}; valid keys: {', '.join(sorted(entries))}")
    entry = entries[choice]
    url = entry["url"]
    parsed = urlparse(url)
    suffix = Path(parsed.path).suffix.lower()
    if parsed.scheme != "https" or not parsed.hostname or not (parsed.hostname == "polyhaven.com" or parsed.hostname.endswith(".polyhaven.com") or parsed.hostname == "dl.polyhaven.org") or suffix not in ALLOWED:
        raise ValueError("unapproved download host or file type")
    if suffix == ".gltf" or entry.get("include"):
        raise ValueError("multi-file glTF not supported; acquire referenced files manually and package to GLB")
    if entry.get("size", 0) > max_bytes:
        raise ValueError("asset exceeds size limit")
    dest = dest.resolve()
    if not dest.is_relative_to((ROOT / "assets/local").resolve()):
        raise ValueError("output must be inside assets/local")
    if dest.suffix.lower() != suffix:
        raise ValueError("output extension must match selected file")
    dest.parent.mkdir(parents=True, exist_ok=True)
    manifest = dest.with_suffix(dest.suffix + ".json")
    if dest.exists() or manifest.exists():
        raise FileExistsError("asset or manifest already exists")
    digest = hashlib.sha256()
    md5 = hashlib.md5(usedforsecurity=False)
    total = 0
    partial = dest.with_suffix(dest.suffix + ".partial")
    try:
        with request(url) as response, partial.open("xb") as stream:
            final = urlparse(response.geturl())
            if final.scheme != "https" or not final.hostname or not (final.hostname == "polyhaven.com" or final.hostname.endswith(".polyhaven.com") or final.hostname == "dl.polyhaven.org"):
                raise ValueError("download redirected outside provider")
            while chunk := response.read(1024 * 1024):
                total += len(chunk)
                if total > max_bytes:
                    raise ValueError("download exceeded limit")
                digest.update(chunk)
                md5.update(chunk)
                stream.write(chunk)
        if entry.get("size") and total != entry["size"]:
            raise ValueError("download size mismatch")
        if entry.get("md5") and md5.hexdigest() != entry["md5"].lower():
            raise ValueError("provider MD5 mismatch")
        record = {"provider": "Poly Haven", "asset_id": asset, "selection": choice, "source_url": url,
            "asset_page": f"https://polyhaven.com/a/{asset}", "license": "CC0-1.0",
            "license_source": "https://polyhaven.com/license", "api_terms": "https://polyhaven.com/our-api",
            "retrieved_utc": datetime.now(timezone.utc).isoformat(), "sha256": digest.hexdigest(),
            "bytes": total, "path": str(dest.relative_to(ROOT)), "status": "acquired; validate contents before use"}
        partial.rename(dest)
        with manifest.open("x") as stream:
            json.dump(record, stream, indent=2)
    finally:
        if partial.exists():
            partial.unlink()
    print(manifest)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("asset")
    parser.add_argument("--choice", help="Exact slash-separated key from listing")
    parser.add_argument("--out", type=Path)
    parser.add_argument("--max-mib", type=int, default=256)
    args = parser.parse_args()
    if args.choice and not args.out:
        parser.error("--out required when downloading")
    try:
        download(args.asset, args.choice, args.out, args.max_mib * 1024 * 1024)
    except (ValueError, OSError) as exc:
        parser.exit(1, f"error: {exc}\n")
