import tempfile
import unittest
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from sync_skills import sync
from fetch_asset import leaves


class AssetAndSyncTests(unittest.TestCase):
    def test_asset_selection(self):
        data = {"hdr": {"1k": {"hdr": {"url": "https://dl.polyhaven.org/a.hdr", "size": 1}}}}
        self.assertIn("hdr/1k/hdr", dict(leaves(data)))

    def test_sync_and_prune(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            canonical = root / ".agents/skills/current/SKILL.md"
            canonical.parent.mkdir(parents=True)
            canonical.write_text("test")
            stale = root / ".claude/skills/old/SKILL.md"
            stale.parent.mkdir(parents=True)
            stale.write_text("stale")
            self.assertIn(stale, sync(root=root))
            self.assertTrue(stale.exists())
            sync(prune=True, root=root)
            self.assertFalse(stale.exists())
            self.assertEqual((root / ".gemini/skills/current/SKILL.md").read_text(), "test")
