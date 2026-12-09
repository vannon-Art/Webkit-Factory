"""The matte edge finish, ported from chapter01/v2/matte-finish.mjs.

Why this and not a generic "pull every edge to the nearest solid" fix: the
repo already defines a bright fringe precisely. A pixel is a candidate when it
is inside the 4 px band next to transparency, brighter than 225 luma and almost
neutral (chroma < 48). Only those pixels change. Alpha never changes. A light
hair highlight or a white shirt is not treated as background.

The Python port exists so new rembg cutouts get the same finish before they
enter the cast. The Node pass stays the source of truth for the current pages.
"""

from __future__ import annotations

import hashlib

import numpy as np
from PIL import Image, ImageFilter

from imgutil import alpha_array, alpha_bbox

MATTE_BAND = 4
BRIGHT_LUMA = 225
LOW_CHROMA = 48
INTERIOR_RADIUS = 8
WHITE_INTERIOR_FACTOR = 0.72


def _luma(rgb: np.ndarray) -> np.ndarray:
    return 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]


def _chroma(rgb: np.ndarray) -> np.ndarray:
    return rgb.max(axis=-1).astype(np.int16) - rgb.min(axis=-1).astype(np.int16)


def _array(image: Image.Image) -> np.ndarray:
    return np.asarray(image.convert("RGBA"), dtype=np.uint8)


def distance_from_transparency(rgba: np.ndarray) -> np.ndarray:
    """4-neighbour BFS depth from fully transparent pixels, capped at MATTE_BAND.

    Level-by-level boolean dilation is the same distance as the Node BFS and
    much faster on a 1 MP cutout than a Python queue.
    """
    alpha = rgba[..., 3]
    height, width = alpha.shape
    distance = np.full((height, width), 255, dtype=np.uint8)
    frontier = alpha == 0
    distance[frontier] = 0
    for depth in range(1, MATTE_BAND + 1):
        grown = np.zeros_like(frontier)
        grown[1:, :] |= frontier[:-1, :]
        grown[:-1, :] |= frontier[1:, :]
        grown[:, 1:] |= frontier[:, :-1]
        grown[:, :-1] |= frontier[:, 1:]
        frontier = grown & (distance == 255)
        distance[frontier] = depth
    return distance


def _neighbour_mean(values: np.ndarray, known: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    height, width = known.shape
    acc = np.zeros(values.shape, dtype=np.float32)
    count = np.zeros((height, width), dtype=np.float32)
    padded_values = np.pad(values, ((1, 1), (1, 1), (0, 0)), mode="edge")
    padded_known = np.pad(known.astype(np.float32), 1, mode="constant")
    for dy in range(3):
        for dx in range(3):
            if dy == 1 and dx == 1:
                continue
            window_values = padded_values[dy : dy + height, dx : dx + width]
            window_known = padded_known[dy : dy + height, dx : dx + width]
            acc += window_values * window_known[..., None]
            count += window_known
    return acc, count


def fill_transparent_rgb(image: Image.Image, radius: int = 4) -> tuple[Image.Image, dict]:
    """Give fully transparent pixels the colour of the nearest visible pixel.

    rembg writes RGB=0 where alpha is 0. A later alpha feather would blend that
    black into the silhouette and create a dark rim. Filling the transparent
    pixels first keeps the feather neutral. Alpha is untouched.
    """
    if radius < 0:
        raise ValueError("radius must be >= 0")
    rgba = _array(image)
    alpha = rgba[..., 3]
    rgb = rgba[..., :3].copy()
    known = alpha > 0
    if not known.any() or radius == 0:
        return image.copy(), {"filledPixels": 0}

    filled = rgb.copy()
    source = known.copy()
    for _ in range(radius):
        acc, count = _neighbour_mean(filled, source)
        fresh = (~source) & (count > 0)
        if not fresh.any():
            break
        filled[fresh] = acc[fresh] / count[fresh][..., None]
        source |= fresh

    target = (alpha == 0) & source
    rgb[target] = filled[target]
    result = np.concatenate([rgb, alpha[..., None]], axis=-1)
    return Image.fromarray(result, "RGBA"), {"filledPixels": int(target.sum())}


def _masks(rgba: np.ndarray) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    rgb = rgba[..., :3]
    alpha = rgba[..., 3]
    distance = distance_from_transparency(rgba)
    band = (alpha > 0) & (distance <= MATTE_BAND)
    bright = (alpha > 0) & (_luma(rgb) > BRIGHT_LUMA) & (_chroma(rgb) < LOW_CHROMA)
    interior = (alpha >= 250) & (distance > MATTE_BAND)
    return band, bright, interior, distance


def _ratio(count: int, total: int) -> float:
    if total <= 0:
        return 0.0
    return int((count / total) * 10000 + 0.5) / 10000


def fringe_metrics(image: Image.Image) -> dict:
    rgba = _array(image)
    band, bright, _, _ = _masks(rgba)
    semi = band & (rgba[..., 3] < 255)
    before = int((band & bright).sum())
    semi_count = int(semi.sum())
    return {
        "valid": semi_count > 0,
        "bandPixels": int(band.sum()),
        "semiPixels": semi_count,
        "brightEdge": before,
        "ratio": _ratio(before, semi_count),
        "clean": before == 0 or _ratio(before, semi_count) < 0.01,
    }


def finish_cutout(image: Image.Image) -> tuple[Image.Image, dict]:
    """Replace the RGB of bright neutral edge pixels with a nearby interior colour.

    The interior search is limited to a 8 px window, exactly like the Node pass.
    A bright interior source would leave a bright edge, so it is penalised and,
    if nothing else is available, dimmed by 0.72.
    """
    rgba = _array(image)
    height, width = rgba.shape[:2]
    rgb = rgba[..., :3]
    alpha = rgba[..., 3]
    band, bright, interior, distance = _masks(rgba)
    candidates = band & bright
    semi_before = band & (alpha < 255)
    semi_count = int(semi_before.sum())

    output = rgb.copy()
    changed = 0
    for y, x in zip(*np.where(candidates)):
        best: tuple[int, int] | None = None
        best_score = 1e9
        for ny in range(max(0, y - INTERIOR_RADIUS), min(height, y + INTERIOR_RADIUS + 1)):
            for nx in range(max(0, x - INTERIOR_RADIUS), min(width, x + INTERIOR_RADIUS + 1)):
                if not interior[ny, nx]:
                    continue
                score = (nx - x) ** 2 + (ny - y) ** 2 + (1000 if bright[ny, nx] else 0)
                if score < best_score:
                    best_score = score
                    best = (ny, nx)
        if best is None:
            continue
        factor = WHITE_INTERIOR_FACTOR if bright[best[0], best[1]] else 1.0
        value = rgb[best[0], best[1]].astype(np.float64) * factor
        output[y, x] = np.clip(np.floor(value + 0.5), 0, 255).astype(np.uint8)
        changed += 1

    result = np.concatenate([output, alpha[..., None]], axis=-1)
    before_bright = int(candidates.sum())
    # Alpha and the silhouette did not change, so the band is the same band.
    after_bright_mask = (alpha > 0) & (_luma(output) > BRIGHT_LUMA) & (_chroma(output) < LOW_CHROMA)
    after_bright = int((band & after_bright_mask).sum())

    alpha_before = hashlib.sha256(alpha.tobytes()).hexdigest()
    alpha_after = hashlib.sha256(result[..., 3].tobytes()).hexdigest()
    stats = {
        "bandPixels": int(band.sum()),
        "semiPixels": semi_count,
        "brightEdgeBefore": before_bright,
        "brightEdgeAfter": after_bright,
        "ratioBefore": _ratio(before_bright, semi_count),
        "ratioAfter": _ratio(after_bright, semi_count),
        "changedPixels": changed,
        "alphaUnchanged": alpha_before == alpha_after,
        "alphaHashBefore": alpha_before,
        "alphaHashAfter": alpha_after,
        "clean": after_bright == 0 or _ratio(after_bright, semi_count) < 0.01,
    }
    return Image.fromarray(result, "RGBA"), stats


def feather_alpha(image: Image.Image, radius: float = 1.1) -> Image.Image:
    if radius <= 0:
        return image.copy()
    rgba = image.convert("RGBA")
    alpha = rgba.getchannel("A").filter(ImageFilter.GaussianBlur(radius))
    rgba.putalpha(alpha)
    return rgba


def trim_to_alpha(image: Image.Image, threshold: int = 8) -> tuple[Image.Image, tuple[int, int, int, int]]:
    rgba = image.convert("RGBA")
    box = alpha_bbox(alpha_array(rgba), threshold)
    if box is None:
        raise ValueError("image has no visible pixels above the alpha threshold")
    return rgba.crop(box), box


def pad_transparent(image: Image.Image, pixels: int = 12) -> Image.Image:
    if pixels <= 0:
        return image.copy()
    rgba = image.convert("RGBA")
    canvas = Image.new("RGBA", (rgba.width + pixels * 2, rgba.height + pixels * 2), (0, 0, 0, 0))
    canvas.paste(rgba, (pixels, pixels))
    return canvas


def finalize_matte(
    image: Image.Image,
    *,
    trim: bool = True,
    feather: float = 1.1,
    pad: int = 12,
    finish: bool = True,
) -> tuple[Image.Image, dict]:
    """Trim, fill transparent RGB, feather, finish, pad. One order, one owner.

    The fill must come before the feather. rembg leaves RGB=0 at alpha 0, so a
    direct feather would pull black into the silhouette and make a dark rim.
    """
    step = image.convert("RGBA")
    detail: dict = {}
    if trim:
        step, box = trim_to_alpha(step)
        detail["trimBox"] = list(box)
    if feather > 0:
        step, fill = fill_transparent_rgb(step, radius=max(2, int(feather * 2) + 1))
        detail["fill"] = fill
        step = feather_alpha(step, feather)
        detail["feather"] = feather
    if finish:
        step, detail["finish"] = finish_cutout(step)
    if pad > 0:
        step = pad_transparent(step, pad)
        detail["pad"] = pad
    return step, detail
