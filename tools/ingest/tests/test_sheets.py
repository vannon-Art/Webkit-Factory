import json
import sys
import tempfile
import unittest
from pathlib import Path

from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sheets import SheetError, detect_candidates, slice_sheet  # noqa: E402


def make_sheet(blocks, line=3, background=(255, 255, 255)):
    width = sum(blocks) + line * (len(blocks) - 1)
    height = 240
    image = Image.new("RGB", (width, height), background)
    draw = ImageDraw.Draw(image)
    x = 0
    colors = [(120, 40, 40), (40, 120, 40), (40, 40, 120)]
    for index, block in enumerate(blocks):
        draw.rectangle([x, 0, x + block - 1, height - 1], fill=colors[index % len(colors)])
        x += block
        if index < len(blocks) - 1:
            draw.rectangle([x, 0, x + line - 1, height - 1], fill=background)
            x += line
    return image


class SheetTests(unittest.TestCase):
    def test_clean_triptych_finds_both_separators(self):
        image = make_sheet([300, 285, 285])
        candidates = detect_candidates(image)
        self.assertEqual(len(candidates), 2)
        self.assertLess(abs(candidates[0].position - 301), 4)
        self.assertLess(abs(candidates[1].position - 589), 4)
        with tempfile.TemporaryDirectory() as folder:
            source = Path(folder) / "sheet.png"
            image.save(source)
            manifest = slice_sheet(source, Path(folder) / "out", expected=3, bleed=2)
            self.assertGreater(manifest["confidence"], 0.8)

    def test_expression_four_kind_sets_the_count(self):
        image = make_sheet([220, 220, 220, 220])
        with tempfile.TemporaryDirectory() as folder:
            source = Path(folder) / "sheet.png"
            image.save(source)
            manifest = slice_sheet(source, Path(folder) / "out", kind="expression-4")
            self.assertEqual(manifest["kind"], "expression-4")
            self.assertEqual(manifest["expectedStrips"], 4)
            self.assertEqual(len(manifest["strips"]), 4)

    def test_asset_sheet_requires_an_explicit_count(self):
        image = make_sheet([300, 285, 285])
        with tempfile.TemporaryDirectory() as folder:
            source = Path(folder) / "sheet.png"
            image.save(source)
            with self.assertRaises(SheetError) as caught:
                slice_sheet(source, Path(folder) / "out", kind="asset-sheet")
            self.assertIn("--expected", str(caught.exception))

    def test_regions_kind_sets_the_count_without_expected(self):
        image = make_sheet([220, 220, 220, 220])
        with tempfile.TemporaryDirectory() as folder:
            source = Path(folder) / "sheet.png"
            image.save(source)
            regions = Path(folder) / "sheet.regions.json"
            regions.write_text(
                json.dumps(
                    {
                        "format": "agent-factory.ingest-regions/1",
                        "kind": "expression-4",
                        "axis": "x",
                        "cuts": [221, 444, 667],
                        "bleed": 2,
                    }
                ),
                encoding="utf-8",
            )
            manifest = slice_sheet(source, Path(folder) / "out", regions=regions)
            self.assertEqual(manifest["kind"], "expression-4")
            self.assertEqual(manifest["expectedStrips"], 4)
            self.assertEqual(len(manifest["strips"]), 4)

    def test_slice_writes_three_strips_and_a_manifest(self):
        image = make_sheet([300, 285, 285])
        with tempfile.TemporaryDirectory() as folder:
            source = Path(folder) / "sheet.png"
            image.save(source)
            manifest = slice_sheet(source, Path(folder) / "out", expected=3, bleed=2)
            self.assertEqual(len(manifest["strips"]), 3)
            self.assertTrue(Path(folder, "out", "sheet.slices.json").exists())
            widths = [strip["width"] for strip in manifest["strips"]]
            self.assertEqual(widths[0], manifest["cuts"][0] - 2)
            self.assertEqual(sum(widths), image.width - 8)
            for strip in manifest["strips"]:
                self.assertTrue(Path(strip["file"]).exists())

    def test_a_seam_without_contrast_is_refused_not_guessed(self):
        # Left and middle share the same grey background, so only the right
        # seam exists. This is the Vannon sheet case.
        image = Image.new("RGB", (880, 240), (128, 128, 128))
        draw = ImageDraw.Draw(image)
        draw.rectangle([590, 0, 592, 239], fill=(255, 255, 255))
        self.assertEqual(len(detect_candidates(image)), 1)
        with tempfile.TemporaryDirectory() as folder:
            source = Path(folder) / "vannon.png"
            image.save(source)
            with self.assertRaises(SheetError) as caught:
                slice_sheet(source, Path(folder) / "out", expected=3)
            self.assertIn("regions", str(caught.exception))

    def test_regions_file_is_the_fallback(self):
        image = make_sheet([300, 285, 285])
        with tempfile.TemporaryDirectory() as folder:
            source = Path(folder) / "sheet.png"
            image.save(source)
            regions = Path(folder) / "sheet.regions.json"
            regions.write_text(
                json.dumps(
                    {
                        "format": "agent-factory.ingest-regions/1",
                        "kind": "triptych",
                        "axis": "x",
                        "cuts": [301, 589],
                        "bleed": 2,
                    }
                ),
                encoding="utf-8",
            )
            manifest = slice_sheet(source, Path(folder) / "out", expected=3, regions=regions)
            self.assertEqual(manifest["mode"], "regions")
            self.assertEqual(manifest["cuts"], [301, 589])

    def test_regions_with_the_wrong_count_fail(self):
        image = make_sheet([300, 285, 285])
        with tempfile.TemporaryDirectory() as folder:
            source = Path(folder) / "sheet.png"
            image.save(source)
            regions = Path(folder) / "sheet.regions.json"
            regions.write_text(
                json.dumps({"format": "agent-factory.ingest-regions/1", "axis": "x", "cuts": [301]}),
                encoding="utf-8",
            )
            with self.assertRaises(SheetError):
                slice_sheet(source, Path(folder) / "out", expected=3, regions=regions)

    def test_dry_run_writes_nothing(self):
        image = make_sheet([300, 285, 285])
        with tempfile.TemporaryDirectory() as folder:
            source = Path(folder) / "sheet.png"
            image.save(source)
            out = Path(folder) / "out"
            manifest = slice_sheet(source, out, expected=3, dry_run=True)
            self.assertTrue(manifest["dryRun"])
            self.assertFalse(out.exists())


if __name__ == "__main__":
    unittest.main()
