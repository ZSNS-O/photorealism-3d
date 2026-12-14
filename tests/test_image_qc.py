import sys
import unittest
from pathlib import Path

import numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from image_qc import measure, compare, gate


class QualityTests(unittest.TestCase):
    def test_black_and_white_clipping(self):
        image = np.zeros((20, 20, 3))
        image[:10] = 1
        metrics = measure(image)
        self.assertAlmostEqual(metrics["dark_fraction"], .5)
        self.assertAlmostEqual(metrics["bright_fraction"], .5)
        self.assertTrue(gate({"frames":[metrics],"temporal":{}},{"bright_fraction":.1},False))

    def test_neutral_and_cast(self):
        image = np.full((20,20,3), .5)
        self.assertAlmostEqual(measure(image, [2,2,5,5])["grey_channel_spread"], 0)
        image[:,:,0] = .8
        self.assertAlmostEqual(measure(image, [2,2,5,5])["grey_channel_spread"], .3)

    def test_reference(self):
        image = np.zeros((20,20,3))
        self.assertTrue(compare(image,image)["identical"])
        with self.assertRaises(ValueError):
            compare(image,image[:10])

    def test_flicker_gate(self):
        report = {"frames": [], "temporal": {"max_interframe_luma_change": .05}}
        self.assertTrue(gate(report, {"max_static_flicker": .01}, True))
        self.assertFalse(gate(report, {"max_static_flicker": .01}, False))
