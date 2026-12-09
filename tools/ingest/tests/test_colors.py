import sys
import tempfile
import unittest
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from colors import compare, fingerprint, lab_to_srgb, srgb_to_lab  # noqa: E402


def solid(color, size=(80, 80)):
    return Image.new("RGBA", size, (*color, 255))


class ColorTests(unittest.TestCase):
    def test_lab_roundtrip(self):
        colors = np.array([[1.0, 0.0, 0.0], [0.0, 1.0, 0.0], [0.2, 0.3, 0.4]], dtype=np.float64)
        back = lab_to_srgb(srgb_to_lab(colors))
        self.assertTrue(np.allclose(colors, back, atol=0.01))

    def test_palette_of_two_halves(self):
        image = Image.new("RGBA", (80, 80), (220, 20, 20, 255))
        image.paste((20, 20, 220, 255), (40, 0, 80, 80))
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "two.png"
            image.save(path)
            result = fingerprint(path, k=2)
        self.assertEqual(len(result["palette"]), 2)
        self.assertTrue(all(abs(entry["share"] - 0.5) < 0.05 for entry in result["palette"]))
        hexes = {entry["hex"] for entry in result["palette"]}
        self.assertEqual(len(hexes), 2)

    def test_self_distance_is_zero(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "red.png"
            solid((200, 20, 20)).save(path)
            one = fingerprint(path)
            two = fingerprint(path)
        self.assertEqual(compare(one, two)["paletteDeltaE"], 0.0)
        self.assertEqual(compare(one, two)["composite"], 0.0)

    def test_hue_shift_increases_distance(self):
        with tempfile.TemporaryDirectory() as folder:
            red_path = Path(folder) / "red.png"
            blue_path = Path(folder) / "blue.png"
            solid((220, 20, 20)).save(red_path)
            solid((20, 20, 220)).save(blue_path)
            red = fingerprint(red_path)
            blue = fingerprint(blue_path)
        self.assertGreater(compare(red, blue)["paletteDeltaE"], 20)
        self.assertGreater(compare(red, blue)["hueDistance"], 0.5)

    def test_fingerprint_is_deterministic(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "solid.png"
            solid((30, 140, 190)).save(path)
            self.assertEqual(fingerprint(path), fingerprint(path))

    def test_region_selects_a_band(self):
        image = Image.new("RGBA", (60, 200), (20, 20, 20, 255))
        image.paste((240, 30, 30, 255), (0, 0, 60, 40))
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "banded.png"
            image.save(path)
            hair = fingerprint(path, region="hair", k=1)
            outfit = fingerprint(path, region="outfit", k=1)
        self.assertGreater(hair["palette"][0]["lab"][1], 30)
        self.assertLess(abs(outfit["palette"][0]["lab"][1]), 10)


if __name__ == "__main__":
    unittest.main()
