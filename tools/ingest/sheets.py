"""Sheet slicer: find the separators, cut the strips, save a manifest.

Two modes, on purpose:

* auto  — find near-uniform separator lines that differ from their neighbours.
          It refuses to guess when it finds fewer lines than expected. A sheet
          with two identical backgrounds around a seam is a real failure case,
          not a reason to cut at equal thirds.
* regions — read the cuts from a small JSON file. This is the fallback net.

The outputs are reference strips, not final assets. A strip is ~285-305 px
wide on the sheets seen so far; that is a crop source, not a cutout.
"""

from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from PIL import Image

from imgutil import load_rgb, save_json


class SheetError(ValueError):
    """The sheet cannot be cut with the given data. Never guess around it."""


@dataclass
class Candidate:
    position: int
    score: float
    width: int


def _median_filter_1d(values: np.ndarray, size: int) -> np.ndarray:
    pad = size // 2
    padded = np.pad(values, ((pad, pad), (0, 0)), mode="edge")
    windows = np.lib.stride_tricks.sliding_window_view(padded, size, axis=0)
    return np.median(windows, axis=-1)


def _scores_along_axis(rgb: np.ndarray, axis: str) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Per-position median colour, vertical uniformity and contrast to the local baseline."""
    if axis == "x":
        slab = rgb
    elif axis == "y":
        slab = rgb.transpose(1, 0, 2)
    else:
        raise SheetError(f"axis must be 'x' or 'y', got {axis!r}")

    med = np.median(slab, axis=0)
    std = slab.std(axis=0).mean(axis=1)
    positions = med.shape[0]
    # A separator is thin. Compare each column to a local median baseline, not
    # to points 15 px away: two distant samples miss a 3 px line and produce
    # three fake candidates around it.
    size = max(9, min(25, (positions // 60) * 2 + 1))
    contrast = np.linalg.norm(med - _median_filter_1d(med, size), axis=1)
    return med, std, contrast


def detect_candidates(image: Image.Image, axis: str = "x", threshold: float = 0.25) -> list[Candidate]:
    rgb = np.asarray(image.convert("RGB"), dtype=np.float32) / 255.0
    _, std, contrast = _scores_along_axis(rgb, axis)
    positions = len(std)

    uniformity = np.clip(1.0 - std / 0.05, 0.0, 1.0)
    contrast_norm = np.clip((contrast - 0.05) / 0.25, 0.0, 1.0)
    score = uniformity * contrast_norm

    margin = max(2, int(positions * 0.02))
    score[:margin] = 0.0
    score[-margin:] = 0.0

    # A separator is a run of adjacent high-scoring positions. The cut is the
    # weighted centre of the run, not the first pixel of it.
    candidates: list[Candidate] = []
    index = 0
    while index < positions:
        if score[index] <= threshold:
            index += 1
            continue
        end = index
        while end + 1 < positions and score[end + 1] > threshold:
            end += 1
        weights = score[index : end + 1]
        centre = int(round(np.average(np.arange(index, end + 1), weights=weights)))
        candidates.append(Candidate(position=centre, score=float(weights.max()), width=end - index + 1))
        index = end + 1
    candidates.sort(key=lambda item: item.position)
    return candidates


def _select_cuts(candidates: list[Candidate], positions: int, expected: int, min_strip: int) -> list[Candidate]:
    if expected < 2:
        raise SheetError("expectedStrips must be at least 2")
    needed = expected - 1
    chosen: list[Candidate] = []
    for candidate in sorted(candidates, key=lambda item: item.score, reverse=True):
        if candidate.position < min_strip or positions - candidate.position < min_strip:
            continue
        if any(abs(candidate.position - other.position) < min_strip for other in chosen):
            continue
        chosen.append(candidate)
        if len(chosen) == needed:
            break
    if len(chosen) != needed:
        found = ", ".join(f"x={item.position} (score {item.score:.2f})" for item in candidates) or "keine"
        raise SheetError(
            f"{len(chosen)} von {needed} Trennlinien erkannt (Kandidaten: {found}). "
            "Auto-Erkennung rät nicht. Eine regions-Datei mit den Schnitten anlegen."
        )
    return sorted(chosen, key=lambda item: item.position)


def _confidence(image: Image.Image, cuts: list[Candidate], axis: str) -> float:
    if not cuts:
        return 0.0
    length = image.width if axis == "x" else image.height
    bounds = [0] + [cut.position for cut in cuts] + [length]
    widths = np.array([b - a for a, b in zip(bounds, bounds[1:])], dtype=np.float64)
    spread = widths.std() / widths.mean() if widths.mean() else 1.0
    shape = max(0.0, 1.0 - min(1.0, spread * 4.0))
    strength = float(np.mean([cut.score for cut in cuts]))
    return round(strength * shape, 4)


KIND_STRIPS = {"triptych": 3, "expression-4": 4}


def read_regions(path: str | Path) -> dict:
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    if data.get("format") != "agent-factory.ingest-regions/1":
        raise SheetError(f"{path}: format erwartet agent-factory.ingest-regions/1")
    cuts = data.get("cuts")
    if not isinstance(cuts, list) or not all(isinstance(cut, int) and not isinstance(cut, bool) for cut in cuts):
        raise SheetError(f"{path}: cuts muss eine Liste ganzer Zahlen sein")
    if sorted(cuts) != cuts or len(set(cuts)) != len(cuts):
        raise SheetError(f"{path}: cuts müssen aufsteigend und eindeutig sein")
    return data


def read_grid_regions(path: str | Path) -> dict:
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    if data.get("format") != "agent-factory.ingest-grid-regions/1":
        raise SheetError(f"{path}: format erwartet agent-factory.ingest-grid-regions/1")
    for key in ("xCuts", "yCuts"):
        cuts = data.get(key)
        if not isinstance(cuts, list) or not all(isinstance(c, int) and not isinstance(c, bool) for c in cuts):
            raise SheetError(f"{path}: {key} muss eine Liste ganzer Zahlen sein")
        if sorted(cuts) != cuts or len(set(cuts)) != len(cuts):
            raise SheetError(f"{path}: {key} müssen aufsteigend und eindeutig sein")
    return data


def resolve_layout(kind: str | None, expected: int | None, regions: dict | None) -> tuple[str, int]:
    regions_kind = regions.get("kind") if regions else None
    if kind and regions_kind and kind != regions_kind:
        raise SheetError(f"--kind {kind!r} passt nicht zu regions kind {regions_kind!r}")
    resolved_kind = kind or regions_kind or "triptych"
    if resolved_kind not in KIND_STRIPS and resolved_kind != "asset-sheet":
        raise SheetError(f"unbekannter Sheet-Typ {resolved_kind!r}")
    if expected is None:
        if regions is not None:
            cuts = regions.get("cuts")
            expected = len(cuts) + 1 if isinstance(cuts, list) else None
        else:
            expected = KIND_STRIPS.get(resolved_kind)
    if expected is None:
        raise SheetError("kind 'asset-sheet' braucht --expected oder eine regions-Datei mit cuts")
    if expected < 2:
        raise SheetError("expectedStrips muss mindestens 2 sein")
    return resolved_kind, expected


def boxes(length: int, cuts: list[int], bleed: int) -> list[tuple[int, int]]:
    bounds = [0] + sorted(cuts) + [length]
    spans = []
    for index in range(len(bounds) - 1):
        start = bounds[index] + (bleed if index > 0 else 0)
        end = bounds[index + 1] - (bleed if index < len(bounds) - 2 else 0)
        if end - start <= 0:
            raise SheetError(f"Streifen {index + 1} ist nach bleed leer ({start}..{end})")
        spans.append((start, end))
    return spans


def slice_grid(
    path: str | Path,
    out_dir: str | Path,
    cols: int | None = None,
    rows: int | None = None,
    bleed: int = 2,
    regions: str | Path | None = None,
    min_cell: int = 64,
    dry_run: bool = False,
) -> dict:
    """Cut a 2D contact sheet (e.g. 4x4) into named cells.

    Auto mode detects the separator lines on both axes with the same
    scoring as the strip slicer and refuses to guess when too few lines
    are found (regions file instead). Equal-grid mode (--cols/--rows with
    explicit counts and no regions) cuts at exact fractions only when the
    caller asserts the sheet is a true equal grid via ``equal=True``.
    """
    source = Path(path)
    image = load_rgb(source)
    data = read_grid_regions(regions) if regions else None
    if min_cell < 8:
        raise SheetError("min_cell muss mindestens 8 px sein")

    if data:
        x_cuts = [int(c) for c in data["xCuts"]]
        y_cuts = [int(c) for c in data["yCuts"]]
        bleed = int(data.get("bleed", bleed))
        cols = len(x_cuts) + 1
        rows = len(y_cuts) + 1
        mode = "regions"
        scored_x = [Candidate(position=c, score=1.0, width=1) for c in x_cuts]
        scored_y = [Candidate(position=c, score=1.0, width=1) for c in y_cuts]
        confidence = 1.0
    else:
        if not cols or not rows:
            raise SheetError("slice_grid braucht cols+rows (auto) oder eine grid-regions-Datei")
        if cols < 2 or rows < 2:
            raise SheetError("cols/rows müssen mindestens 2 sein")
        scored_x = detect_candidates(image, axis="x")
        scored_y = detect_candidates(image, axis="y")
        chosen_x = _select_cuts(scored_x, image.width, cols, min_cell)
        chosen_y = _select_cuts(scored_y, image.height, rows, min_cell)
        x_cuts = [c.position for c in chosen_x]
        y_cuts = [c.position for c in chosen_y]
        mode = "auto"
        confidence = round(min(_confidence(image, chosen_x, "x"), _confidence(image, chosen_y, "y")), 4)

    x_spans = boxes(image.width, x_cuts, bleed)
    y_spans = boxes(image.height, y_cuts, bleed)
    out_root = Path(out_dir)
    if not dry_run:
        out_root.mkdir(parents=True, exist_ok=True)
    cells = []
    for r, (top, bottom) in enumerate(y_spans):
        for c, (left, right) in enumerate(x_spans):
            box = (left, top, right, bottom)
            cell_img = image.crop(box)
            name = f"{source.stem}-r{r + 1}c{c + 1}.png"
            target = out_root / name
            if not dry_run:
                cell_img.save(target)
            cells.append(
                {
                    "index": r * cols + c + 1,
                    "row": r + 1,
                    "col": c + 1,
                    "file": None if dry_run else str(target),
                    "box": list(box),
                    "width": cell_img.width,
                    "height": cell_img.height,
                }
            )
    manifest = {
        "format": "agent-factory.ingest-grid/1",
        "source": str(source),
        "cols": cols,
        "rows": rows,
        "mode": mode,
        "xCuts": x_cuts,
        "yCuts": y_cuts,
        "bleed": bleed,
        "confidence": confidence,
        "candidatesX": [c.__dict__ for c in scored_x],
        "candidatesY": [c.__dict__ for c in scored_y],
        "cells": cells,
        "dryRun": dry_run,
    }
    if not dry_run:
        save_json(out_root / f"{source.stem}.grid.json", manifest)
    return manifest


def slice_sheet(
    path: str | Path,
    out_dir: str | Path,
    kind: str | None = None,
    expected: int | None = None,
    axis: str = "x",
    bleed: int = 2,
    regions: str | Path | None = None,
    min_strip: int = 64,
    dry_run: bool = False,
) -> dict:
    source = Path(path)
    image = load_rgb(source)
    data = read_regions(regions) if regions else None
    kind, expected = resolve_layout(kind, expected, data)
    length = image.width if axis == "x" else image.height
    if min_strip < 8:
        raise SheetError("min_strip muss mindestens 8 px sein")

    mode = "regions" if data else "auto"
    if data:
        if data.get("axis", axis) != axis:
            raise SheetError(f"regions axis {data.get('axis')!r} passt nicht zu --axis {axis!r}")
        cuts = [int(cut) for cut in data["cuts"]]
        if len(cuts) != expected - 1:
            raise SheetError(f"regions: {len(cuts)} Schnitte für {expected} Streifen erwartet {expected - 1}")
        bleed = int(data.get("bleed", bleed))
        if any(cut <= min_strip or length - cut <= min_strip for cut in cuts):
            raise SheetError(f"regions: ein Schnitt liegt näher als {min_strip} px am Rand")
        candidates = [Candidate(position=cut, score=1.0, width=1) for cut in cuts]
        confidence = 1.0
    else:
        candidates = detect_candidates(image, axis=axis)
        chosen = _select_cuts(candidates, length, expected, min_strip)
        cuts = [item.position for item in chosen]
        confidence = _confidence(image, chosen, axis)

    spans = boxes(length, cuts, bleed)
    if len(spans) != expected:
        raise SheetError(f"{len(spans)} Streifen für expected {expected}")

    strips = []
    out_root = Path(out_dir)
    if not dry_run:
        out_root.mkdir(parents=True, exist_ok=True)
    for index, (start, end) in enumerate(spans):
        if axis == "x":
            box = (start, 0, end, image.height)
        else:
            box = (0, start, image.width, end)
        strip = image.crop(box)
        name = f"{source.stem}-{index + 1:02d}.png"
        target = out_root / name
        if not dry_run:
            strip.save(target)
        strips.append(
            {
                "index": index + 1,
                "file": None if dry_run else str(target),
                "box": list(box),
                "width": strip.width,
                "height": strip.height,
            }
        )

    manifest = {
        "format": "agent-factory.ingest-slices/1",
        "source": str(source),
        "kind": kind,
        "axis": axis,
        "mode": mode,
        "expectedStrips": expected,
        "cuts": cuts,
        "bleed": bleed,
        "confidence": confidence,
        "candidates": [candidate.__dict__ for candidate in candidates],
        "strips": strips,
        "dryRun": dry_run,
    }
    if not dry_run:
        save_json(out_root / f"{source.stem}.slices.json", manifest)
    return manifest
