import json
import sys
import tempfile
import unittest
from pathlib import Path

from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sheets import SheetError, slice_grid  # noqa: E402


def make_grid(cols, rows, cell_w=200, cell_h=200, line=3, background=(255, 255, 255)):
    width = cols * cell_w + (cols - 1) * line
    height = rows * cell_h + (rows - 1) * line
    image = Image.new("RGB", (width, height), background)
    draw = ImageDraw.Draw(image)
    colors = [(120, 40, 40), (40, 120, 40), (40, 40, 120), (120, 120, 40)]
    for r in range(rows):
        for c in range(cols):
            x = c * (cell_w + line)
            y = r * (cell_h + line)
            draw.rectangle([x, y, x + cell_w - 1, y + cell_h - 1], fill=colors[(r * cols + c) % len(colors)])
    return image


class GridTests(unittest.TestCase):
    def test_4x4_auto_grid_cuts_16_cells(self):
        image = make_grid(4, 4)
        with tempfile.TemporaryDirectory() as folder:
            source = Path(folder) / "sheet.png"
            image.save(source)
            manifest = slice_grid(source, Path(folder) / "out", cols=4, rows=4, bleed=2)
            self.assertEqual(manifest["mode"], "auto")
            self.assertEqual(len(manifest["cells"]), 16)
            self.assertEqual(len(manifest["xCuts"]), 3)
            self.assertEqual(len(manifest["yCuts"]), 3)
            self.assertTrue(Path(folder, "out", "sheet.grid.json").exists())
            first = manifest["cells"][0]
            self.assertEqual((first["row"], first["col"]), (1, 1))
            self.assertEqual(manifest["cells"][15]["row"], 4)
            for cell in manifest["cells"]:
                self.assertTrue(Path(cell["file"]).exists())

    def test_4x2_grid(self):
        image = make_grid(4, 2, cell_w=220, cell_h=260)
        with tempfile.TemporaryDirectory() as folder:
            source = Path(folder) / "sheet.png"
            image.save(source)
            manifest = slice_grid(source, Path(folder) / "out", cols=4, rows=2)
            self.assertEqual(len(manifest["cells"]), 8)

    def test_grid_regions_fallback(self):
        image = make_grid(2, 2)
        with tempfile.TemporaryDirectory() as folder:
            source = Path(folder) / "sheet.png"
            image.save(source)
            regions = Path(folder) / "sheet.grid.regions.json"
            regions.write_text(json.dumps({
                "format": "agent-factory.ingest-grid-regions/1",
                "xCuts": [201], "yCuts": [201], "bleed": 2,
            }), encoding="utf-8")
            manifest = slice_grid(source, Path(folder) / "out", regions=regions)
            self.assertEqual(manifest["mode"], "regions")
            self.assertEqual(len(manifest["cells"]), 4)

    def test_missing_seam_is_refused_not_guessed(self):
        # One uniform sheet: no separators at all -> refuse, ask for regions.
        image = Image.new("RGB", (800, 800), (128, 128, 128))
        with tempfile.TemporaryDirectory() as folder:
            source = Path(folder) / "blank.png"
            image.save(source)
            with self.assertRaises(SheetError) as caught:
                slice_grid(source, Path(folder) / "out", cols=2, rows=2)
            self.assertIn("regions", str(caught.exception))

    def test_dry_run_writes_nothing(self):
        image = make_grid(2, 2)
        with tempfile.TemporaryDirectory() as folder:
            source = Path(folder) / "sheet.png"
            image.save(source)
            out = Path(folder) / "out"
            manifest = slice_grid(source, out, cols=2, rows=2, dry_run=True)
            self.assertTrue(manifest["dryRun"])
            self.assertFalse(out.exists())


if __name__ == "__main__":
    unittest.main()
