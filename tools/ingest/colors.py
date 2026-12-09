"""Colour fingerprint and palette distance.

The fingerprint is a small, deterministic palette in CIELAB plus a hue
histogram. It measures colour, not identity. Two bands (hair/head and outfit)
are coarse on purpose: without landmarks a precise eye colour is a guess.

Use it to catch gross drift (green hair on Lillith) and to check that matting
did not shift the colours. Do not use it as a face recognition score.
"""

from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image

from imgutil import alpha_bbox, alpha_array, load_rgba, rgb_hex

_M = np.array(
    [
        [0.4124564, 0.3575761, 0.1804375],
        [0.2126729, 0.7151522, 0.0721750],
        [0.0193339, 0.1191920, 0.9503041],
    ]
)
_M_INV = np.linalg.inv(_M)
_WHITE = np.array([0.95047, 1.0, 1.08883])


def srgb_to_lab(rgb: np.ndarray) -> np.ndarray:
    values = np.asarray(rgb, dtype=np.float64)
    if values.max(initial=0.0) > 1.0:
        values = values / 255.0
    linear = np.where(values <= 0.04045, values / 12.92, ((values + 0.055) / 1.055) ** 2.4)
    xyz = (linear @ _M.T) / _WHITE
    f = np.where(xyz > 0.008856, np.cbrt(xyz), (7.787 * xyz) + 16.0 / 116.0)
    return np.stack([116.0 * f[..., 1] - 16.0, 500.0 * (f[..., 0] - f[..., 1]), 200.0 * (f[..., 1] - f[..., 2])], axis=-1)


def lab_to_srgb(lab: np.ndarray) -> np.ndarray:
    values = np.asarray(lab, dtype=np.float64)
    fy = (values[..., 0] + 16.0) / 116.0
    fx = fy + values[..., 1] / 500.0
    fz = fy - values[..., 2] / 200.0
    f = np.stack([fx, fy, fz], axis=-1)
    xyz = np.where(f > 0.2068966, f**3, (f - 16.0 / 116.0) / 7.787) * _WHITE
    linear = xyz @ _M_INV.T
    srgb = np.where(linear <= 0.0031308, 12.92 * linear, 1.055 * np.power(np.clip(linear, 0, None), 1.0 / 2.4) - 0.055)
    return np.clip(srgb, 0.0, 1.0)


def _kmeans(samples: np.ndarray, k: int, seed: int = 7, iterations: int = 30) -> tuple[np.ndarray, np.ndarray]:
    if len(samples) == 0:
        raise ValueError("no pixels to cluster")
    k = min(k, len(samples))
    rng = np.random.default_rng(seed)
    centers = [samples[int(rng.integers(len(samples)))]]
    for _ in range(1, k):
        distance = np.min(((samples[:, None, :] - np.array(centers)[None, :, :]) ** 2).sum(axis=-1), axis=1)
        total = float(distance.sum())
        if total <= 0:
            break
        centers.append(samples[int(rng.choice(len(samples), p=distance / total))])
    centers = np.array(centers)
    labels = np.zeros(len(samples), dtype=np.int32)
    for _ in range(iterations):
        distance = ((samples[:, None, :] - centers[None, :, :]) ** 2).sum(axis=-1)
        labels = distance.argmin(axis=1)
        updated = np.array(
            [samples[labels == index].mean(axis=0) if np.any(labels == index) else centers[index] for index in range(len(centers))]
        )
        if np.allclose(updated, centers, atol=1e-4):
            centers = updated
            break
        centers = updated
    counts = np.bincount(labels, minlength=len(centers)).astype(np.float64)
    keep = counts > 0
    return centers[keep], counts[keep]


def _region_boxes(width: int, height: int, top: int, bottom: int) -> dict[str, tuple[int, int, int, int]]:
    band = max(1, bottom - top)
    return {
        "all": (0, top, width, bottom),
        "hair": (0, top, width, top + int(round(band * 0.28))),
        "face": (int(width * 0.25), top + int(round(band * 0.10)), int(width * 0.75), top + int(round(band * 0.42))),
        "outfit": (0, top + int(round(band * 0.55)), width, bottom),
    }


def fingerprint(path: str | Path, region: str = "all", k: int = 3, use_alpha: bool = True, seed: int = 7) -> dict:
    image = load_rgba(path)
    alpha = alpha_array(image)
    top, bottom = 0, image.height
    width = image.width
    if use_alpha and (alpha < 250).any():
        box = alpha_bbox(alpha, threshold=8)
        if box is None:
            raise ValueError(f"{path}: no visible pixels")
        left, top, right, bottom = box
    else:
        left = 0
        right = image.width
    if region not in {"all", "hair", "face", "outfit"}:
        raise ValueError(f"unknown region {region!r}")
    boxes = _region_boxes(right - left, bottom - top, 0, bottom - top)
    rx, ry, rr, rb = boxes[region]
    box = (left + rx, top + ry, left + rr, top + rb)

    rgb = np.asarray(image.convert("RGB"), dtype=np.float64) / 255.0
    crop_rgb = rgb[box[1] : box[3], box[0] : box[2]]
    crop_alpha = alpha[box[1] : box[3], box[0] : box[2]]
    pixels = crop_rgb.reshape(-1, 3)
    if use_alpha:
        mask = crop_alpha.reshape(-1) > 128
        pixels = pixels[mask]
    if len(pixels) < 20:
        raise ValueError(f"{path}: too few pixels in region {region!r}")

    stride = max(1, int(np.ceil(len(pixels) / 40000)))
    samples = pixels[::stride]
    lab = srgb_to_lab(samples)
    centers, counts = _kmeans(lab, k, seed=seed)
    order = np.argsort(-counts)
    centers, counts = centers[order], counts[order]
    share = counts / counts.sum()
    palette = []
    for center, part in zip(centers, share):
        srgb = lab_to_srgb(center)
        palette.append(
            {
                "hex": rgb_hex(srgb * 255.0),
                "rgb": [int(round(value * 255.0)) for value in srgb],
                "lab": [round(float(value), 2) for value in center],
                "share": round(float(part), 4),
            }
        )

    chroma = np.linalg.norm(lab[:, 1:3], axis=1)
    hue = (np.degrees(np.arctan2(lab[:, 2], lab[:, 1])) + 360.0) % 360.0
    histogram = np.zeros(12, dtype=np.float64)
    bins = np.minimum((hue / 30.0).astype(int), 11)
    for index in range(12):
        histogram[index] += float(chroma[bins == index].sum())
    total = histogram.sum()
    if total > 0:
        histogram /= total

    return {
        "format": "agent-factory.ingest-fingerprint/1",
        "image": str(path),
        "region": region,
        "box": list(box),
        "pixels": int(len(pixels)),
        "palette": palette,
        "meanLab": [round(float(value), 2) for value in lab.mean(axis=0)],
        "meanChroma": round(float(chroma.mean()), 2),
        "hueHistogram": [round(float(value), 4) for value in histogram],
    }


def palette_distance(left: dict, right: dict) -> float:
    a = np.array([entry["lab"] for entry in left["palette"]], dtype=np.float64)
    b = np.array([entry["lab"] for entry in right["palette"]], dtype=np.float64)
    wa = np.array([entry["share"] for entry in left["palette"]], dtype=np.float64)
    wb = np.array([entry["share"] for entry in right["palette"]], dtype=np.float64)
    forward = np.array([np.sqrt(((b - color) ** 2).sum(axis=1)).min() for color in a])
    backward = np.array([np.sqrt(((a - color) ** 2).sum(axis=1)).min() for color in b])
    return float((np.sum(forward * wa) + np.sum(backward * wb)) / 2.0)


def hue_distance(left: dict, right: dict) -> float:
    a = np.array(left["hueHistogram"], dtype=np.float64)
    b = np.array(right["hueHistogram"], dtype=np.float64)
    return float(np.abs(a - b).sum() / 2.0)


def compare(left: dict, right: dict) -> dict:
    delta = palette_distance(left, right)
    hue = hue_distance(left, right)
    mean_delta = float(np.sqrt(((np.array(left["meanLab"]) - np.array(right["meanLab"])) ** 2).sum()))
    return {
        "paletteDeltaE": round(delta, 2),
        "hueDistance": round(hue, 4),
        "meanDeltaE": round(mean_delta, 2),
        "composite": round(0.75 * min(1.0, delta / 100.0) + 0.25 * hue, 4),
    }


def compare_regions(image: str | Path, reference: str | Path, k: int = 3, reference_alpha: bool = False) -> dict:
    regions = ("hair", "face", "outfit")
    detail = {}
    for region in regions:
        left = fingerprint(image, region=region, k=k, use_alpha=True)
        right = fingerprint(reference, region=region, k=k, use_alpha=reference_alpha)
        detail[region] = {"referencePixels": right["pixels"], **compare(left, right)}
    return {
        "format": "agent-factory.ingest-compare/1",
        "image": str(image),
        "reference": str(reference),
        "regions": detail,
        "composite": round(sum(entry["composite"] for entry in detail.values()) / len(detail), 4),
    }
