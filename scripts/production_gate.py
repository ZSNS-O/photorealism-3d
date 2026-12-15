"""Evidence checks for the production workflow. Calibration is a separate tool."""
import argparse
import hashlib
import json
import subprocess
from fractions import Fraction
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WORKFLOW = json.loads((ROOT / "production/workflow.json").read_text())
STAGES = {item["id"]: item for item in WORKFLOW["stages"]}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def text(value, field):
    require(isinstance(value, str) and value.strip(), f"missing {field}")
    return value.strip()


def items(value, field):
    require(isinstance(value, list) and value, f"missing {field}")
    return value


def digest(path):
    h = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def fingerprint(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, allow_nan=False).encode()).hexdigest()


def read(path):
    data = json.loads(path.read_text(encoding="utf-8"))
    require(isinstance(data, dict), f"expected object in {path}")
    return data


def write(path, data):
    with path.open("x", encoding="utf-8") as file:
        json.dump(data, file, indent=2, ensure_ascii=False)
        file.write("\n")


def dependencies(stage):
    result = set()
    for parent in STAGES[stage]["depends_on"]:
        result.add(parent)
        result.update(dependencies(parent))
    return result


def skills_for(stage):
    names = {"photorealistic-studio", "materials-lookdev", "cinematography-export"}
    return names | {STAGES[key]["skill"] for key in dependencies(stage) | {stage}}


def initialize(run, author):
    record = read(ROOT / "templates/production.json")
    record.update(production_id=run.resolve().name, author=text(author, "author"))
    run.mkdir(parents=True, exist_ok=True)
    write(run / "production.json", record)
    for name in sorted(skills_for("release")):
        print(f".agents/skills/{name}/SKILL.md")


def probe(path, fps, frames, exact=False):
    """Count decoded video frames, including when container counts are absent."""
    result = subprocess.run([
        "ffprobe", "-v", "error", "-protocol_whitelist", "file", "-select_streams", "v:0", "-count_frames",
        "-show_entries", "stream=width,height,nb_read_frames,avg_frame_rate,duration",
        "-of", "json", str(path)
    ], check=True, capture_output=True, text=True)
    require(not result.stderr, f"decode errors in {path}")
    stream = items(json.loads(result.stdout)["streams"], f"video in {path}")[0]
    count = int(stream["nb_read_frames"])
    require(Fraction(stream["avg_frame_rate"]) == fps, f"wrong frame rate in {path}")
    require(count == frames if exact else count >= frames,
            f"{path}: got {count} frames, expected {'exactly' if exact else 'at least'} {frames}")
    require(abs(Fraction(stream["duration"]) * fps - count) <= 1, f"timing mismatch in {path}")
    return stream


class Gate:
    def __init__(self, run):
        self.run = run.resolve()
        self.record = read(self.run / "production.json")
        self.author = text(self.record["author"], "author")
        text(self.record["production_id"], "production_id")
        self.files = {}
        self.stages = {s["id"]: s for s in self.record["stages"]}
        require(list(self.stages) == list(STAGES) and len(self.record["stages"]) == len(STAGES),
                "stage list must match production/workflow.json")
        target = self.record["target"]
        self.fps = target["fps"]
        require(type(self.fps) is int and self.fps > 0, "positive integer fps required")
        require(type(target["duration_seconds"]) in (int, float), "set target.duration_seconds")
        for field in ("width", "height"):
            require(type(target[field]) is int and target[field] > 0, f"invalid {field}")
        frames = Fraction(str(target["duration_seconds"])) * self.fps
        require(frames > 0 and frames.denominator == 1, "target must have a whole number of frames")
        self.frames = int(frames)

    def file(self, name):
        path = (self.run / text(name, "evidence path")).resolve(strict=True)
        require(not Path(name).is_absolute() and path.is_relative_to(self.run) and path.is_file() and path.stat().st_size,
                f"expected nonempty file inside run: {name}")
        if name not in self.files:
            self.files[name] = digest(path)
        return path

    def inspect_shots(self):
        manifest = read(self.file(self.record["asset_manifest"]))
        assets = {}
        for asset in items(manifest.get("assets"), "assets"):
            key = text(asset["id"], "asset id")
            require(key not in assets, f"duplicate asset {key}")
            assets[key] = asset
            text(asset["license"], f"{key} license")
            require(asset["rights_verified"] is True, f"unverified rights: {key}")
            self.file(asset["file"])
            require(asset["geometry"] in ("final", "proxy"), f"unknown geometry: {key}")
            self.file(asset["reference"])
        cursor = 0
        self.shots = []
        for shot in items(self.record["shot_ledger"], "shot ledger"):
            key = text(shot["id"], "shot id")
            require(key not in self.shots, f"duplicate shot {key}")
            self.shots.append(key)
            end = shot["end_exclusive"]
            require(type(shot["start"]) is int and type(end) is int and shot["start"] == cursor < end,
                    f"gap or overlap at {key}")
            cursor = end
            for name in items(shot["heroes"], f"{key} hero list"):
                require(name in assets, f"{key}: undeclared hero {name}")
                asset = assets[name]
                require(asset["geometry"] == "final", f"{key}: placeholder geometry for {name}")
                require(asset["materials_verified"] is True, f"{key}: unverified material for {name}")
                self.file(asset["material_evidence"])
        require(cursor == self.frames, "shots do not cover the target")

    def snapshot(self, phase):
        rec = self.record
        self.inspect_shots()
        for name in items(rec["scene_inputs"], "scene source files"):
            self.file(name)
        for arg in items(rec["render_command"], "render command"):
            text(arg, "render argument")
        scope = "render" if phase == "preview" else "release"
        required = dependencies(scope)
        require(self.stages[scope]["blockers"] == [], f"unresolved blockers at {scope}")
        skills = {}
        for name in sorted(skills_for(scope)):
            skill = ROOT / ".agents/skills" / name / "SKILL.md"
            note = text(rec["skill_log"].get(name), f"{name} application or documented exception")
            skills[name] = [digest(skill), note]
        for key in STAGES:
            if key not in required:
                continue
            step = self.stages[key]
            require(step["blockers"] == [], f"unresolved blockers at {key}")
            if key == "enhance" and step["status"] == "bypassed":
                text(step["reason"], "enhancement bypass reason")
            else:
                require(step["status"] == "complete", f"incomplete stage: {key}")
            for name in items(step["evidence"], f"{key} evidence"):
                self.file(name)
        clip = self.file(rec["preview_clip"])
        probe(clip, self.fps, min(self.frames, 3 * self.fps))
        content = {k: rec[k] for k in ("author", "production_id", "target", "shot_ledger",
                   "scene_inputs", "render_command", "preview_clip", "asset_manifest", "source_claims")}
        content.update(workflow=WORKFLOW, skills=skills, stages={k: self.stages[k] for k in required})
        if phase == "qc":
            preview = Gate(self.run).check("preview")
            require(read(self.run / "render-receipt.json") == {"preview": fingerprint(preview)},
                    "render receipt does not match approval")
            content["preview"] = preview
            delivery = rec["delivery"]
            if delivery.get("captions"):
                self.file(delivery["captions"])
            for field in ("master", "mp4", "qc_report", "license_manifest"):
                self.file(delivery[field])
            video = self.file(delivery["mp4"])
            require(self.files[delivery["mp4"]] == delivery["sha256"], "delivery hash mismatch")
            stream = probe(video, self.fps, self.frames, exact=True)
            require(all(stream[k] == rec["target"][k] for k in ("width", "height")), "wrong resolution")
            subprocess.run(["ffmpeg", "-v", "error", "-xerror", "-nostdin", "-protocol_whitelist", "file", "-i", str(video),
                            "-map", "0:v:0", "-map", "0:a?", "-f", "null", "-"], check=True)
            content["delivery"] = delivery
        content["files"] = self.files
        return fingerprint(content)

    def request(self, phase):
        stamp = self.snapshot(phase)
        return {"sha256": stamp, "reviewer": "", "decision": "pending", "blockers": [],
                "checks": {key: False for key in WORKFLOW["reviews"][phase]},
                "shot_notes": dict.fromkeys(self.shots, "")}

    def check(self, phase):
        expected = self.request(phase)
        review = read(self.run / f"{phase}-review.json")
        require(review["sha256"] == expected["sha256"], f"stale {phase} review")
        reviewer = text(review["reviewer"], "independent reviewer")
        require(reviewer.casefold() != self.author.casefold(), "self-review cannot approve production")
        require(review["decision"] == "approved" and review["blockers"] == [],
                f"{phase} needs independent approval with no blockers")
        for key in expected["checks"]:
            require(review["checks"].get(key) is True, f"missing visual check: {key}")
        for key in self.shots:
            text(review["shot_notes"].get(key), f"review findings for {key}")
        return review


def render(run, command):
    gate = Gate(run)
    approval = gate.check("preview")
    require(command == gate.record["render_command"], "command differs from reviewed render_command")
    receipt = run / "render-receipt.json"
    require(not receipt.exists(), "use a fresh run for a new render")
    subprocess.run(command, cwd=run, check=True)
    require(Gate(run).check("preview") == approval, "approved inputs changed during render")
    write(receipt, {"preview": fingerprint(approval)})


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="action", required=True)
    for action in ("init", "prepare", "check", "render", "release"):
        sub = commands.add_parser(action)
        sub.add_argument("run", type=Path)
        if action == "init":
            sub.add_argument("--author", required=True)
        if action == "prepare":
            sub.add_argument("phase", choices=("preview", "qc"))
        if action == "render":
            sub.add_argument("command", nargs=argparse.REMAINDER)
    args = parser.parse_args()
    try:
        if args.action == "init":
            initialize(args.run, args.author)
        elif args.action == "prepare":
            review = Gate(args.run).request(args.phase)
            write(args.run / f"{args.phase}-review.json", review)
            print("Pending independent review. Inspect the files before recording a decision.")
        elif args.action == "render":
            render(args.run, args.command)
        else:
            Gate(args.run).check("qc" if args.action == "release" else "preview")
            print("Evidence and review records verified. No upload performed.")
    except (OSError, ValueError, TypeError, KeyError, AttributeError, ZeroDivisionError,
            subprocess.CalledProcessError) as exc:
        parser.exit(1, f"BLOCKED: {exc}\n")


if __name__ == "__main__":
    main()
