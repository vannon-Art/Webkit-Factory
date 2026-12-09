import sys
import unittest
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from edges import feather_alpha, fill_transparent_rgb, finalize_matte  # noqa: E402


class TransparentFillTests(unittest.TestCase):
    def test_black_transparent_pixels_do_not_bleed_into_the_feather(self):
        image = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
        ImageDraw.Draw(image).rectangle([30, 30, 49, 49], fill=(200, 20, 20, 255))
        filled, stats = fill_transparent_rgb(image, radius=4)
        self.assertGreater(stats["filledPixels"], 0)
        soft = feather_alpha(filled, 2.0)
        array = np.asarray(soft)
        # A pixel just outside the block is now semi-transparent and must not
        # carry the black from the transparent background.
        edge = array[29, 40]
        self.assertGreater(int(edge[3]), 0)
        self.assertGreater(int(edge[0]), 100)
        self.assertLess(int(edge[1]), 80)

    def test_finalize_matte_fills_before_the_feather(self):
        image = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
        ImageDraw.Draw(image).rectangle([30, 30, 49, 49], fill=(200, 20, 20, 255))
        final, detail = finalize_matte(image, trim=False, feather=2.0, finish=False, pad=0)
        self.assertGreater(detail["fill"]["filledPixels"], 0)
        edge = np.asarray(final)[29, 40]
        self.assertGreater(int(edge[3]), 0)
        self.assertGreater(int(edge[0]), 100)
        self.assertLess(int(edge[1]), 80)

    def test_fill_keeps_alpha_and_solid_pixels(self):
        image = Image.new("RGBA", (60, 60), (0, 0, 0, 0))
        ImageDraw.Draw(image).rectangle([20, 20, 39, 39], fill=(10, 200, 80, 255))
        filled, _ = fill_transparent_rgb(image, radius=4)
        np.testing.assert_array_equal(
            np.asarray(image.getchannel("A")), np.asarray(filled.getchannel("A"))
        )
        np.testing.assert_array_equal(np.asarray(filled)[30, 30, :3], np.array([10, 200, 80], dtype=np.uint8))


if __name__ == "__main__":
    unittest.main()
