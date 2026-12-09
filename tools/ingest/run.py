#!/usr/bin/env python3
"""C1 ingest CLI: slice sheets, matte, fix edges, fingerprint colours.

    python3 tools/ingest/run.py slice SHEET --out OUT [--kind triptych|expression-4|asset-sheet] [--regions FILE] [--json]
    python3 tools/ingest/run.py matte IMAGE --out OUT [--model u2netp|isnet-anime] [--json]
    python3 tools/ingest/run.py compare-models IMAGE --out OUT [--json]
    python3 tools/ingest/run.py fingerprint IMAGE [--reference REF] --out OUT [--json]
    python3 tools/ingest/run.py cast --cast assets/.../cast.json --out OUT [--json]
    python3 tools/ingest/run.py halo IMAGE [--json]

Every command writes a JSON payload and prints either a short German summary or
the payload itself with --json. No command touches an existing asset.
"""

from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(HERE))
os.environ.setdefault("U2NET_HOME", str(HERE / ".models"))

from colors import compare_regions, fingerprint  # noqa: E402
from edges import fringe_metrics  # noqa: E402
from imgutil import load_rgba, save_json  # noqa: E402
from sheets import SheetError, slice_grid, slice_sheet  # noqa: E402


def resolve(value: str) -> Path:
    path = Path(value)
    if path.is_absolute() or path.exists():
        return path
    candidate = ROOT / path
    return candidate if candidate.exists() else path


def emit(payload: dict, as_json: bool, summary: str) -> None:
    if as_json:
        print(json.dumps(payload, ensure_ascii=False, indent=2))
    else:
        print(summary)


def cmd_slice(args) -> dict:
    manifest = slice_sheet(
        resolve(args.sheet),
        args.out,
        kind=args.kind,
        expected=args.expected,
        axis=args.axis,
        bleed=args.bleed,
        regions=resolve(args.regions) if args.regions else None,
        min_strip=args.min_strip,
        dry_run=args.dry_run,
    )
    lines = [
        f"{len(manifest['strips'])} Streifen · {manifest['mode']} · cuts {manifest['cuts']} · "
        f"confidence {manifest['confidence']:.2f}",
    ]
    for strip in manifest["strips"]:
        lines.append(f"  {strip['index']:02d}  {strip['width']}×{strip['height']}  {strip['file'] or '(dry run)'}")
    if manifest["mode"] == "auto" and manifest["confidence"] < 0.5:
        lines.append("  Hinweis: schwache Erkennung. regions-Datei prüfen.")
    emit(manifest, args.json, "\n".join(lines))
    return manifest


def cmd_grid(args) -> dict:
    manifest = slice_grid(
        resolve(args.sheet),
        args.out,
        cols=args.cols,
        rows=args.rows,
        bleed=args.bleed,
        regions=resolve(args.regions) if args.regions else None,
        min_cell=args.min_cell,
        dry_run=args.dry_run,
    )
    lines = [
        f"{len(manifest['cells'])} Zellen ({manifest['cols']}x{manifest['rows']}) · {manifest['mode']} · "
        f"xCuts {manifest['xCuts']} yCuts {manifest['yCuts']} · confidence {manifest['confidence']:.2f}",
    ]
    for cell in manifest["cells"][:16]:
        lines.append(f"  r{cell['row']}c{cell['col']}  {cell['width']}x{cell['height']}  {cell['file'] or '(dry run)'}")
    emit(manifest, args.json, "\n".join(lines))
    return manifest


def cmd_matte(args) -> dict:
    from matte import matte_file

    image = resolve(args.image)
    payload = matte_file(
        image,
        args.out,
        model=args.model,
        finish=not args.no_edge_fix,
        feather=args.feather,
        pad=args.pad,
    )
    summary = (
        f"{payload['model']} · {payload['seconds']} s · {payload['size'][0]}×{payload['size'][1]}\n"
        f"  Saum {payload['fringeBefore']['ratio']:.4f} → {payload['fringeAfter']['ratio']:.4f} · "
        f"{payload['changedPixels']} Randpixel korrigiert · {payload['transparentFill']} transparente Pixel gefüllt · "
        f"Alpha unverändert {payload['alphaUnchanged']}\n"
        f"  {payload['output']}"
    )
    save_json(Path(args.out) / f"{image.stem}.matte.json", payload)
    emit(payload, args.json, summary)
    return payload


def cmd_compare(args) -> dict:
    from matte import compare_models

    image = resolve(args.image)
    payload = compare_models(image, args.out, feather=args.feather, pad=args.pad)
    lines = [f"Masken-IoU {payload['maskIou']:.3f} · Sieger nach Saum: {payload['winnerByFringe'] or 'Gleichstand'}", ""]
    for model, result in payload["models"].items():
        before = result["fringeBefore"]["ratio"]
        after = result["fringeAfter"]["ratio"]
        lines.append(
            f"  {model:12s} {result['seconds']:>5.2f} s  alpha {result['alphaShare']:.3f}  "
            f"Saum {before:.4f} → {after:.4f}  {result['size'][0]}×{result['size'][1]}"
        )
    lines.append(f"  Kontaktbogen: {payload['contact']}")
    lines.append(f"  Masken-Diff: {payload['maskDiff']} (rot = u2netp, blau = isnet-anime)")
    save_json(Path(args.out) / f"{image.stem}.compare.json", payload)
    emit(payload, args.json, "\n".join(lines))
    return payload


def cmd_fingerprint(args) -> dict:
    image = resolve(args.image)
    reference = resolve(args.reference) if args.reference else None
    if reference:
        payload = compare_regions(image, reference, k=args.k)
        lines = [f"{image.name} gegen {reference.name} · composite {payload['composite']:.3f}"]
        for region, result in payload["regions"].items():
            lines.append(
                f"  {region:7s} ΔE {result['paletteDeltaE']:6.2f}  hue {result['hueDistance']:.3f}  "
                f"mean {result['meanDeltaE']:6.2f}  composite {result['composite']:.3f}"
            )
        save_json(Path(args.out) / f"{image.stem}.vs-{reference.stem}.json", payload)
    else:
        payload = {"regions": {region: fingerprint(image, region=region, k=args.k) for region in ("hair", "face", "outfit")}}
        lines = [f"{image.name}"]
        for region, result in payload["regions"].items():
            colors = ", ".join(entry["hex"] for entry in result["palette"])
            lines.append(f"  {region:7s} {colors}")
        save_json(Path(args.out) / f"{image.stem}.fingerprint.json", payload)
    emit(payload, args.json, "\n".join(lines))
    return payload


def cmd_cast(args) -> dict:
    cast_path = resolve(args.cast)
    cast = json.loads(cast_path.read_text(encoding="utf-8"))
    out = Path(args.out)
    entries = []
    for character in cast["characters"]:
        reference = resolve(character["reference"])
        for variant in character["variants"]:
            image = resolve(variant["file"])
            comparison = compare_regions(image, reference, k=args.k)
            fringe = fringe_metrics(load_rgba(image))
            entry = {
                "character": character["id"],
                "variant": variant["id"],
                "slot": variant.get("slot"),
                "image": str(image),
                "reference": str(reference),
                "composite": comparison["composite"],
                "regions": comparison["regions"],
                "fringe": fringe,
            }
            entries.append(entry)
            save_json(out / "fingerprints" / f"{variant['id']}.json", entry)
    entries.sort(key=lambda entry: entry["composite"], reverse=True)
    payload = {
        "format": "agent-factory.ingest-cast-fingerprints/1",
        "cast": str(cast_path),
        "count": len(entries),
        "ranking": entries,
    }
    save_json(out / "cast-fingerprints.json", payload)
    lines = [f"{len(entries)} Varianten · Abstand zur Referenz (composite, kleiner ist näher)", ""]
    for entry in entries[: args.top]:
        fringe = entry["fringe"]["ratio"]
        lines.append(
            f"  {entry['composite']:.3f}  {entry['character']:9s} {entry['variant']:26s} "
            f"Saum {fringe:.4f}  {entry['slot']}"
        )
    lines.append(f"  Vollständig: {out / 'cast-fingerprints.json'}")
    emit(payload, args.json, "\n".join(lines))
    return payload


def cmd_fringe(args) -> dict:
    image = resolve(args.image)
    metrics = fringe_metrics(load_rgba(image))
    payload = {"image": str(image), **metrics}
    summary = (
        f"{image.name} · Saum {metrics['ratio']:.4f} · "
        f"{metrics['brightEdge']} von {metrics['semiPixels']} halbtransparenten Randpixeln"
    )
    emit(payload, args.json, summary)
    return payload


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="ingest", description="Sheet slicer, matte comparison, colour fingerprint")
    sub = parser.add_subparsers(dest="command", required=True)

    def common(p):
        p.add_argument("--json", action="store_true", help="vollständigen JSON-Payload ausgeben")
        return p

    p = common(sub.add_parser("slice", help="Dreier-Sheet in Streifen schneiden"))
    p.add_argument("sheet")
    p.add_argument("--out", default=str(HERE / "out" / "slices"))
    p.add_argument("--kind", choices=("triptych", "expression-4", "asset-sheet"), default=None)
    p.add_argument("--expected", type=int, default=None)
    p.add_argument("--axis", choices=("x", "y"), default="x")
    p.add_argument("--bleed", type=int, default=2)
    p.add_argument("--regions")
    p.add_argument("--min-strip", type=int, default=64)
    p.add_argument("--dry-run", action="store_true")
    p.set_defaults(func=cmd_slice)

    p = common(sub.add_parser("grid", help="2D-Sheet (z. B. 4x4) in Zellen schneiden"))
    p.add_argument("sheet")
    p.add_argument("--out", default=str(HERE / "out" / "grid"))
    p.add_argument("--cols", type=int, default=None)
    p.add_argument("--rows", type=int, default=None)
    p.add_argument("--bleed", type=int, default=2)
    p.add_argument("--regions")
    p.add_argument("--min-cell", type=int, default=64)
    p.add_argument("--dry-run", action="store_true")
    p.set_defaults(func=cmd_grid)

    p = common(sub.add_parser("matte", help="freistellen und Rand korrigieren"))
    p.add_argument("image")
    p.add_argument("--out", default=str(HERE / "out" / "matte"))
    p.add_argument("--model", choices=("u2netp", "isnet-anime"), default="u2netp")
    p.add_argument("--no-edge-fix", "--no-finish", dest="no_edge_fix", action="store_true")
    p.add_argument("--feather", type=float, default=1.1)
    p.add_argument("--pad", type=int, default=12)
    p.set_defaults(func=cmd_matte)

    p = common(sub.add_parser("compare-models", help="u2netp gegen isnet-anime"))
    p.add_argument("image")
    p.add_argument("--out", default=str(HERE / "out" / "compare"))
    p.add_argument("--feather", type=float, default=1.1)
    p.add_argument("--pad", type=int, default=12)
    p.set_defaults(func=cmd_compare)

    p = common(sub.add_parser("fingerprint", help="Farbpalette messen oder vergleichen"))
    p.add_argument("image")
    p.add_argument("--reference")
    p.add_argument("--out", default=str(HERE / "out" / "fingerprints"))
    p.add_argument("--k", type=int, default=3)
    p.set_defaults(func=cmd_fingerprint)

    p = common(sub.add_parser("cast", help="alle Cast-Varianten gegen ihre Referenz messen"))
    p.add_argument("--cast", default="assets/chapter01/v2/cast/cast.json")
    p.add_argument("--out", default=str(HERE / "out"))
    p.add_argument("--k", type=int, default=3)
    p.add_argument("--top", type=int, default=12)
    p.set_defaults(func=cmd_cast)

    p = common(sub.add_parser("fringe", aliases=["halo"], help="hellen Saum einer PNG messen"))
    p.add_argument("image")
    p.set_defaults(func=cmd_fringe)
    return parser


def main() -> int:
    parser = build_parser()
    args = parser.parse_args()
    try:
        args.func(args)
    except (SheetError, ValueError, RuntimeError, FileNotFoundError, json.JSONDecodeError) as error:
        print(f"FEHLER: {error}", file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
