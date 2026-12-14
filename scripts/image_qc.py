"""Quantitative diagnostics, not a photorealism classifier."""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image


def load(path):
    with Image.open(path) as image:
        return np.asarray(image.convert("RGB"), dtype=np.float64) / 255.0


def luma(rgb):
    return rgb @ np.array([0.2126, 0.7152, 0.0722])


def measure(rgb, roi=None):
    y = luma(rgb)
    lap = -4*y[1:-1,1:-1]+y[:-2,1:-1]+y[2:,1:-1]+y[1:-1,:-2]+y[1:-1,2:]
    result = {
        "dark_fraction": float(np.mean(y <= 2/255)),
        "bright_fraction": float(np.mean(y >= 253/255)),
        "clipped_channel_fraction": float(np.mean(np.max(rgb, axis=2) >= 254/255)),
        "luma_percentiles": np.percentile(y, [1, 50, 99]).tolist(),
        "laplacian_variance": float(np.var(lap)),
        "mean_luma": float(np.mean(y)),
    }
    if roi:
        x, y0, w, h = roi
        if min(x,y0) < 0 or min(w,h) <= 0 or x+w > rgb.shape[1] or y0+h > rgb.shape[0]:
            raise ValueError("ROI out of frame")
        means = rgb[y0:y0+h,x:x+w].mean(axis=(0,1))
        result["grey_rgb"] = means.tolist()
        result["grey_luma"] = float(luma(means))
        result["grey_channel_spread"] = float(np.max(means)-np.min(means))
    return result


def compare(rgb, reference):
    if rgb.shape != reference.shape:
        raise ValueError("Reference must be aligned with same dimensions")
    mse = float(np.mean((rgb-reference)**2))
    return {"rgb_mae": float(np.mean(np.abs(rgb-reference))),
            "psnr_db": float(-10*np.log10(mse)) if mse else None,
            "identical": mse == 0}


def analyze(paths, rois=None, reference=None, static=False):
    results = []
    changes = []
    previous = None
    for i, path in enumerate(paths):
        rgb = load(path)
        row = measure(rgb, rois[i] if rois else None)
        if reference is not None:
            row["matched_reference"] = compare(rgb, reference)
        if previous is not None:
            if previous.shape != rgb.shape:
                raise ValueError("Inconsistent frame dimensions")
            changes.append(float(np.mean(np.abs(luma(rgb)-luma(previous)))))
        results.append(row)
        previous = rgb
    return {"frames": results, "temporal": {
        "mean_interframe_luma_change": float(np.mean(changes)) if changes else None,
        "max_interframe_luma_change": max(changes) if changes else None,
        "mode": "static flicker check" if static else "motion diagnostic only",
        "flicker_status": "skipped" if not changes or not static else "measured",
        "flicker_reason": "requires at least two frames" if not changes else ("motion sequence" if not static else None)
    }}


def gate(report, limits, static):
    failures = []
    for i, row in enumerate(report["frames"]):
        for key in ("dark_fraction", "bright_fraction", "grey_channel_spread"):
            if key in limits:
                if key not in row:
                    failures.append(f"frame {i}: required {key} missing")
                elif row[key] > limits[key]:
                    failures.append(f"frame {i}: {key} exceeds {limits[key]}")
        for key, bound in (("min_grey_luma", "min"), ("max_grey_luma", "max")):
            if key not in limits:
                continue
            value = row.get("grey_luma")
            if value is None or not np.isfinite(value):
                failures.append(f"frame {i}: required grey_luma missing or invalid")
            elif (bound == "min" and value < limits[key]) or (bound == "max" and value > limits[key]):
                failures.append(f"frame {i}: grey_luma {value:.4f} violates {key} {limits[key]}")
        if "min_laplacian_variance" in limits and row["laplacian_variance"] < limits["min_laplacian_variance"]:
            failures.append(f"frame {i}: below calibrated sharpness floor")
    if static and "max_static_flicker" in limits:
        val = report["temporal"]["max_interframe_luma_change"]
        if val is None:
            report["temporal"]["flicker_status"] = "skipped"
            report["temporal"]["flicker_reason"] = "requires at least two frames"
        elif val > limits["max_static_flicker"]:
            report["temporal"]["flicker_status"] = "fail"
            failures.append("static flicker gate failed")
        else:
            report["temporal"]["flicker_status"] = "pass"
    return failures


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("frames", type=Path)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--reference", type=Path, help="Aligned photo/render only; not arbitrary photo matching")
    parser.add_argument("--limits", type=Path, help="Scene-specific calibrated thresholds")
    parser.add_argument("--static", action="store_true")
    args = parser.parse_args()
    paths = sorted(args.frames.glob("*.png"))
    if not paths:
        parser.error("no PNG frames")
    manifest = args.frames / "manifest.json"
    rois = None
    if manifest.exists():
        data = json.loads(manifest.read_text())
        if data["frame_count"] != len(paths):
            parser.error("frame count differs from manifest")
        rois = [row["grey_roi"] for row in data["frames"]]
    report = analyze(paths, rois, load(args.reference) if args.reference else None, args.static)
    failures = gate(report, json.loads(args.limits.read_text()), args.static) if args.limits else []
    report.update(failures=failures, status=("fail" if failures else "pass") if args.limits else "diagnostics-only",
                  note="Thresholds are scene-specific; visual review remains mandatory. Motion differences are not flicker.")
    with args.out.open("x") as stream:
        json.dump(report, stream, indent=2, allow_nan=False)
    print(report["status"], len(paths), "frames")
    if report["temporal"]["flicker_status"] == "skipped":
        print("Flicker check skipped:", report["temporal"]["flicker_reason"])
    raise SystemExit(1 if failures else 0)


if __name__ == "__main__":
    main()
