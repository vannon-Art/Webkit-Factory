"""Matting with rembg, a model comparison and the repo's edge finish.

The model is loaded lazily: the slicer, the fringe metric and the colour
fingerprint must work without rembg installed. Model files go to
tools/ingest/.models (U2NET_HOME), not to the user's home directory.
"""

from __future__ import annotations

import os
import time
from pathlib import Path

import numpy as np
from PIL import Image

from edges import finalize_matte, finish_cutout, fringe_metrics, pad_transparent
from imgutil import load_rgba

HERE = Path(__file__).resolve().parent
os.environ.setdefault("U2NET_HOME", str(HERE / ".models"))

MODELS = ("u2netp", "isnet-anime")


def _backend():
    try:
        from rembg import new_session, remove
    except ImportError as error:  # pragma: no cover - depends on the environment
        raise RuntimeError(
            "rembg fehlt. Installation: .venv/bin/pip install -r tools/ingest/requirements.txt"
        ) from error
    return new_session, remove


def _prepare(raw: Image.Image, feather: float) -> tuple[Image.Image, dict]:
    prepared, detail = finalize_matte(raw, trim=True, feather=feather, finish=False, pad=0)
    return prepared, detail.get("fill", {"filledPixels": 0})


def _mask(raw: Image.Image) -> np.ndarray:
    return np.asarray(raw.convert("RGBA").getchannel("A")) > 128


def matte_file(
    image_path: str | Path,
    out_dir: str | Path,
    model: str = "u2netp",
    *,
    finish: bool = True,
    feather: float = 1.1,
    pad: int = 12,
) -> dict:
    if model not in MODELS:
        raise ValueError(f"model must be one of {MODELS}, got {model!r}")
    new_session, remove = _backend()
    source = Path(image_path)
    image = load_rgba(source)
    session = new_session(model)
    started = time.perf_counter()
    raw = remove(image, session=session)
    seconds = round(time.perf_counter() - started, 3)

    prepared, fill_stats = _prepare(raw, feather)
    before = fringe_metrics(prepared)
    fixed, stats = finish_cutout(prepared) if finish else (prepared, {"changedPixels": 0, "alphaUnchanged": True})
    after = fringe_metrics(fixed)
    final = pad_transparent(fixed, pad)

    target = Path(out_dir)
    target.mkdir(parents=True, exist_ok=True)
    output = target / f"{source.stem}.{model}{'.fringe' if finish else ''}.png"
    final.save(output)
    return {
        "format": "agent-factory.ingest-matte/1",
        "source": str(source),
        "model": model,
        "output": str(output),
        "seconds": seconds,
        "finish": finish,
        "changedPixels": stats.get("changedPixels", 0),
        "transparentFill": fill_stats.get("filledPixels", 0),
        "alphaUnchanged": stats.get("alphaUnchanged", True),
        "alphaShare": round(float(_mask(raw).mean()), 4),
        "size": [final.width, final.height],
        "fringeBefore": before,
        "fringeAfter": after,
    }


def _checker(width: int, height: int, tile: int = 24) -> Image.Image:
    rows = int(np.ceil(height / tile))
    cols = int(np.ceil(width / tile))
    grid = ((np.indices((rows, cols)).sum(axis=0) % 2) * 45 + 175).astype(np.uint8)
    array = np.kron(grid, np.ones((tile, tile), dtype=np.uint8))[:height, :width]
    return Image.fromarray(np.stack([array] * 3, axis=-1), "RGB").convert("RGBA")


def _contact(images: list[Image.Image], height: int = 720) -> Image.Image:
    resized = []
    for image in images:
        scale = height / image.height
        resized.append(image.resize((max(1, round(image.width * scale)), height), Image.LANCZOS))
    gap = 16
    width = sum(image.width for image in resized) + gap * (len(resized) - 1)
    canvas = _checker(width, height + gap * 2)
    x = 0
    for image in resized:
        canvas.alpha_composite(image, (x, gap))
        x += image.width + gap
    return canvas


def compare_models(image_path: str | Path, out_dir: str | Path, *, feather: float = 1.1, pad: int = 12) -> dict:
    new_session, remove = _backend()
    source = Path(image_path)
    image = load_rgba(source)
    target = Path(out_dir)
    target.mkdir(parents=True, exist_ok=True)

    results: dict[str, dict] = {}
    finals: list[Image.Image] = []
    masks: dict[str, np.ndarray] = {}
    for model in MODELS:
        session = new_session(model)
        started = time.perf_counter()
        raw = remove(image, session=session)
        seconds = round(time.perf_counter() - started, 3)
        prepared, fill_stats = _prepare(raw, feather)
        before = fringe_metrics(prepared)
        fixed, stats = finish_cutout(prepared)
        after = fringe_metrics(fixed)
        final = pad_transparent(fixed, pad)
        output = target / f"{source.stem}.{model}.fringe.png"
        final.save(output)
        finals.append(final)
        masks[model] = _mask(raw)
        results[model] = {
            "output": str(output),
            "seconds": seconds,
            "alphaShare": round(float(masks[model].mean()), 4),
            "changedPixels": stats.get("changedPixels", 0),
            "transparentFill": fill_stats.get("filledPixels", 0),
            "alphaUnchanged": stats.get("alphaUnchanged", True),
            "fringeBefore": before,
            "fringeAfter": after,
            "size": [final.width, final.height],
        }

    left, right = (masks[model] for model in MODELS)
    union = np.logical_or(left, right).sum()
    iou = float(np.logical_and(left, right).sum() / union) if union else 0.0
    contact = _contact([image] + finals)
    contact_path = target / f"{source.stem}.compare.png"
    contact.save(contact_path)

    diff = np.zeros((image.height, image.width, 4), dtype=np.uint8)
    both = left & right
    diff[both] = (120, 120, 120, 90)
    diff[left & ~right] = (255, 90, 90, 230)
    diff[~left & right] = (80, 150, 255, 230)
    diff_canvas = _checker(image.width, image.height)
    diff_canvas.alpha_composite(Image.fromarray(diff, "RGBA"))
    diff_path = target / f"{source.stem}.mask-diff.png"
    diff_canvas.save(diff_path)

    ranking = sorted(
        MODELS,
        key=lambda model: (results[model]["fringeAfter"]["ratio"], results[model]["fringeBefore"]["ratio"]),
    )
    tie = len(ranking) > 1 and all(
        results[model]["fringeAfter"]["ratio"] == results[ranking[0]]["fringeAfter"]["ratio"] for model in MODELS
    )
    return {
        "format": "agent-factory.ingest-matte-compare/1",
        "source": str(source),
        "models": results,
        "maskIou": round(iou, 4),
        "contact": str(contact_path),
        "maskDiff": str(diff_path),
        "winnerByFringe": None if tie else ranking[0],
    }
