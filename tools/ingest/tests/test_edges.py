import json
import sys
import unittest
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from edges import (
    alpha_array,
    feather_alpha,
    finish_cutout,
    finalize_matte,
    fringe_metrics,
)

ROOT = Path(__file__).resolve().parents[3]


def repo_synthetic():
    """The same 48x48 case as chapter01/v2/matte-finish.test.mjs."""
    image = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    draw.rectangle([15, 15, 32, 32], fill=(255, 255, 255, 160))
    draw.rectangle([16, 16, 31, 31], fill=(190, 20, 20, 255))
    return image


class FringeTests(unittest.TestCase):
    def test_bright_fringe_is_measured(self):
        metrics = fringe_metrics(repo_synthetic())
        self.assertTrue(metrics["valid"])
        self.assertGreater(metrics["ratio"], 0.9)
        self.assertGreater(metrics["brightEdge"], 0)

    def test_finish_removes_the_fringe_and_keeps_alpha(self):
        image = repo_synthetic()
        before = fringe_metrics(image)
        fixed, stats = finish_cutout(image)
        after = fringe_metrics(fixed)
        self.assertGreater(stats["changedPixels"], 0)
        self.assertTrue(stats["alphaUnchanged"])
        self.assertEqual(after["ratio"], 0.0)
        np.testing.assert_array_equal(
            np.asarray(image.getchannel("A")), np.asarray(fixed.getchannel("A"))
        )
        self.assertGreater(before["ratio"], after["ratio"])

    def test_the_ring_takes_the_interior_colour(self):
        fixed, _ = finish_cutout(repo_synthetic())
        ring = np.asarray(fixed)[15, 24, :3]
        np.testing.assert_array_equal(ring, np.array([190, 20, 20], dtype=np.uint8))

    def test_a_white_interior_is_not_touched(self):
        image = Image.new("RGBA", (100, 100), (0, 0, 0, 0))
        draw = ImageDraw.Draw(image)
        draw.rectangle([10, 10, 89, 89], fill=(190, 20, 20, 255))
        draw.rectangle([45, 45, 54, 54], fill=(255, 255, 255, 255))
        fixed, stats = finish_cutout(image)
        self.assertEqual(stats["changedPixels"], 0)
        np.testing.assert_array_equal(np.asarray(fixed)[50, 50, :3], np.array([255, 255, 255], dtype=np.uint8))

    def test_feather_softens_alpha(self):
        image = Image.new("RGBA", (60, 60), (0, 0, 0, 0))
        ImageDraw.Draw(image).rectangle([20, 20, 40, 40], fill=(200, 20, 20, 255))
        soft = feather_alpha(image, 2.0)
        alpha = alpha_array(soft)
        self.assertTrue(((alpha > 0) & (alpha < 255)).any())

    def test_finalize_runs_fill_finish_and_pad(self):
        final, detail = finalize_matte(repo_synthetic(), trim=False, feather=1.1, finish=True, pad=12)
        self.assertIn("fill", detail)
        self.assertGreater(detail["finish"]["changedPixels"], 0)
        self.assertEqual(final.size, (72, 72))
        self.assertEqual(fringe_metrics(final)["ratio"], 0.0)

    def test_trim_and_pad(self):
        image = Image.new("RGBA", (100, 100), (0, 0, 0, 0))
        ImageDraw.Draw(image).rectangle([20, 20, 49, 49], fill=(200, 20, 20, 255))
        final, detail = finalize_matte(image, feather=0, pad=12, finish=False)
        self.assertEqual(final.size, (30 + 24, 30 + 24))
        self.assertEqual(detail["trimBox"], [20, 20, 50, 50])


class ProductionParityTests(unittest.TestCase):
    """The Python port must reproduce out/abnahme/report.json exactly.

    The report is the Node pass. If a cast asset changes, both change together;
    the test reads the report instead of keeping a second copy.
    """

    def test_all_six_matted_cutouts_match_the_report(self):
        report = json.loads((ROOT / "out/abnahme/report.json").read_text(encoding="utf-8"))
        items = report["matte"]["items"]
        self.assertEqual(len(items), 6)
        for item in items:
            with self.subTest(source=item["source"]):
                image = Image.open(ROOT / item["source"]).convert("RGBA")
                metrics = fringe_metrics(image)
                self.assertEqual(metrics["semiPixels"], item["semiPixels"])
                self.assertEqual(metrics["brightEdge"], item["brightEdgeBefore"])
                self.assertEqual(metrics["ratio"], item["ratioBefore"])
                fixed, stats = finish_cutout(image)
                self.assertEqual(stats["changedPixels"], item["changedPixels"])
                self.assertEqual(stats["ratioAfter"], item["ratioAfter"])
                self.assertTrue(stats["alphaUnchanged"])
                self.assertEqual(stats["alphaHashBefore"], item["alphaHashBefore"])
                self.assertEqual(stats["alphaHashAfter"], item["alphaHashAfter"])
                self.assertEqual(
                    fixed.getchannel("A").tobytes(), image.getchannel("A").tobytes()
                )


if __name__ == "__main__":
    unittest.main()
