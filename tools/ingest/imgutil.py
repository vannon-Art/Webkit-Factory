"""Small image helpers shared by the ingest steps.

Pillow and numpy only. No model, no network. Every function takes and returns
plain data so the tests can build images in memory.
"""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
from PIL import Image


def load_rgba(path: str | Path) -> Image.Image:
    return Image.open(path).convert("RGBA")


def load_rgb(path: str | Path) -> Image.Image:
    return Image.open(path).convert("RGB")


def alpha_array(image: Image.Image) -> np.ndarray:
    return np.asarray(image.getchannel("A"), dtype=np.uint8)


def alpha_bbox(alpha: np.ndarray, threshold: int = 8) -> tuple[int, int, int, int] | None:
    """Bounding box (left, top, right, bottom) of pixels above the threshold."""
    ys, xs = np.where(alpha > threshold)
    if len(xs) == 0:
        return None
    return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1


def save_json(path: str | Path, payload: dict | list) -> Path:
    target = Path(path)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return target


def rgb_hex(rgb: tuple[int, int, int] | np.ndarray) -> str:
    r, g, b = (int(round(float(v))) for v in rgb[:3])
    return f"#{max(0, min(255, r)):02x}{max(0, min(255, g)):02x}{max(0, min(255, b)):02x}"
