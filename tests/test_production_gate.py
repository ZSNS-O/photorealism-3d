import contextlib
import hashlib
import io
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import production_gate as gate


class ProductionTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.run_dir = Path(tmp.name)
        with contextlib.redirect_stdout(io.StringIO()):
            gate.initialize(self.run_dir, "artist")
        self.rec = gate.read(self.run_dir / "production.json")
        self.rec["target"].update(duration_seconds=4, width=64, height=48)
        self.command = [sys.executable, "-c", "open('launched','w').close()"]
        self.rec.update(asset_manifest="assets.json", scene_inputs=["scene.js"],
                        render_command=self.command, preview_clip="clip.mp4",
                        shot_ledger=[dict(id="haul", start=0, end_exclusive=96, heroes=["crew"])])
        self.asset = dict(id="crew", geometry="final", materials_verified=True, file="rig.glb",
                          reference="photo.jpg", license="fixture", rights_verified=True,
                          material_evidence="surface.png")
        for name in ("rig.glb", "photo.jpg", "surface.png", "clip.mp4", "scene.js", "notes"):
            (self.run_dir / name).write_bytes(name.encode())
        self.steps = {s["id"]: s for s in self.rec["stages"]}
        for key in gate.dependencies("render"):
            self.steps[key].update(status="complete", evidence=["notes"])
        self.rec["skill_log"] = dict.fromkeys(self.rec["skill_log"], "applied in fixture")
        self.save()
        # Real clip decoding is covered separately below.
        self.probe = patch.object(gate, "probe", return_value={"width": 64, "height": 48})
        self.probe.start()
        self.addCleanup(self.probe.stop)

    def save(self):
        (self.run_dir / "production.json").write_text(json.dumps(self.rec))
        (self.run_dir / "assets.json").write_text(json.dumps({"assets": [self.asset]}))

    def review(self, phase="preview", **updates):
        form = gate.Gate(self.run_dir).request(phase)
        form.update(decision="approved", reviewer="other", shot_notes={"haul": "fixture inspection"})
        form["checks"] = dict.fromkeys(form["checks"], True)
        form.update(updates)
        (self.run_dir / f"{phase}-review.json").write_text(json.dumps(form))

    def blocked(self, reason):
        with self.assertRaisesRegex((ValueError, KeyError, OSError), reason):
            gate.render(self.run_dir, self.command)
        self.assertFalse((self.run_dir / "launched").exists())

    def test_giza_hero_proxy_or_unverified_materials(self):
        for key, bad, reason in [("geometry", "proxy", "placeholder"),
                                 ("materials_verified", False, "unverified material"),
                                 ("rights_verified", False, "unverified rights")]:
            original = self.asset[key]
            self.asset[key] = bad
            self.save()
            self.blocked(reason)
            self.asset[key] = original

    def test_no_self_approval_or_technical_only_pass(self):
        self.blocked("preview-review")
        for fields, reason in [({"reviewer": " ARTIST "}, "self-review"),
                               ({"decision": "pending"}, "approval"),
                               ({"blockers": ["floating feet"]}, "approval"),
                               ({"checks": {"ffprobe": True}}, "visual check"),
                               ({"shot_notes": {}}, "review findings")]:
            self.review(**fields)
            self.blocked(reason)

    def test_missing_skills_dependency_or_evidence(self):
        self.rec["skill_log"]["materials-lookdev"] = " "
        self.save()
        self.blocked("materials-lookdev")
        self.rec["skill_log"]["materials-lookdev"] = "verified roughness"
        self.steps["motion"]["status"] = "pending"
        self.save()
        self.blocked("incomplete stage: motion")
        self.steps["motion"].update(status="complete", evidence=["../outside"])
        self.save()
        self.blocked("outside")

    def test_invalid_shot_coverage(self):
        self.rec["shot_ledger"][0]["end_exclusive"] -= 1
        self.save()
        self.blocked("cover")

    def test_approval_invalidated_by_inputs(self):
        self.review()
        for name in ["scene.js", "surface.png", "rig.glb", "photo.jpg", "clip.mp4", "notes"]:
            path = self.run_dir / name
            original = path.read_bytes()
            path.write_bytes(b"edited")
            self.blocked("stale")
            path.write_bytes(original)
        self.rec["target"]["width"] = 1920
        self.save()
        self.blocked("stale")

    @unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"), "requires FFmpeg")
    def test_cli_end_to_end_fixture(self):
        # Exercise the documented CLI with synthetic media, never real approval records.
        def cli(action, *extra, ok=True):
            result = subprocess.run([sys.executable, gate.__file__, action, self.run_dir, *extra],
                                    capture_output=True, text=True)
            self.assertEqual(result.returncode, 0 if ok else 1, result.stderr)
            return result.stderr

        def fixture_review(phase):
            cli("prepare", phase)
            path = self.run_dir / f"{phase}-review.json"
            form = gate.read(path)
            self.assertEqual(form["decision"], "pending")
            form.update(reviewer="test fixture", decision="approved", shot_notes={"haul": "fixture"})
            form["checks"] = dict.fromkeys(form["checks"], True)
            path.write_text(json.dumps(form))

        command = ["ffmpeg", "-v", "error", "-f", "lavfi", "-i",
                   "testsrc2=size=64x48:rate=24:duration=4", "-c:v", "mpeg4", "final.mp4"]
        subprocess.run([*command[:-1], "-y", "clip.mp4"], cwd=self.run_dir, check=True)
        self.rec["render_command"] = command
        self.save()
        self.assertIn("preview-review", cli("render", "--", *command, ok=False))
        self.assertFalse((self.run_dir / "final.mp4").exists())
        fixture_review("preview")
        cli("check")
        cli("render", "--", *command)
        for key in gate.dependencies("release") - gate.dependencies("render"):
            self.steps[key].update(status="complete", evidence=["notes"])
        self.rec["delivery"].update(master="final.mp4", mp4="final.mp4", qc_report="notes",
                                    license_manifest="notes", sha256=gate.digest(self.run_dir / "final.mp4"))
        self.save()
        fixture_review("qc")
        cli("release")
        (self.run_dir / "final.mp4").write_bytes(b"changed")
        self.assertIn("hash mismatch", cli("release", ok=False))

    def test_wrong_command_and_failed_render(self):
        self.review()
        with self.assertRaisesRegex(ValueError, "command differs"):
            gate.render(self.run_dir, ["different"])
        self.command[2] = "raise SystemExit(1)"
        self.save()
        self.review()
        with self.assertRaises(subprocess.CalledProcessError):
            gate.render(self.run_dir, self.command)
        self.assertFalse((self.run_dir / "render-receipt.json").exists())

    def test_launcher_and_delivery_invalidation(self):
        self.review()
        gate.render(self.run_dir, self.command)
        self.assertTrue((self.run_dir / "launched").is_file())
        for key in gate.dependencies("release") - gate.dependencies("render"):
            self.steps[key].update(status="complete", evidence=["notes"])
        self.steps["enhance"].update(status="bypassed", reason="preserve native frames")
        self.rec["delivery"].update(master="notes", mp4="clip.mp4", qc_report="notes",
                                    license_manifest="notes", sha256=hashlib.sha256(b"clip.mp4").hexdigest())
        self.save()
        with patch.object(subprocess, "run"):
            with self.assertRaises(FileNotFoundError):
                gate.Gate(self.run_dir).check("qc")
            self.review("qc")
            gate.Gate(self.run_dir).check("qc")
            self.steps["edit"]["evidence"] = ["surface.png"]
            self.save()
            with self.assertRaisesRegex(ValueError, "stale"):
                gate.Gate(self.run_dir).check("qc")


@unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"), "requires FFmpeg")
class VideoTests(unittest.TestCase):
    def test_real_preview(self):
        with tempfile.TemporaryDirectory() as tmp:
            clip = Path(tmp) / "preview.mp4"
            subprocess.run(["ffmpeg", "-v", "error", "-f", "lavfi", "-i",
                            "testsrc2=size=64x48:rate=24:duration=3", "-c:v", "mpeg4", str(clip)],
                           check=True)
            self.assertEqual(gate.probe(clip, 24, 72)["width"], 64)
            with self.assertRaisesRegex(ValueError, "frames"):
                gate.probe(clip, 24, 73)
            with self.assertRaisesRegex(ValueError, "frame rate"):
                gate.probe(clip, 25, 72)
