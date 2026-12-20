#!/usr/bin/env python3
"""Medien-Pool fuer Posts: echtes Material aus Webkit-Factory und factory-assets.

Deterministisch, Zeit vom Aufrufer. Listet Kandidaten mit Quelle und Lizenz,
generiert nichts. Nutzung: media_pool.py --now <ISO> [--liste]
"""
import argparse, json
from pathlib import Path

QUELLEN = [
    (Path.home() / "workspace/webkit-factory/docs", "Webkit-Factory", "CC BY 4.0, Nennung Vannon"),
    (Path.home() / "workspace/webkit-factory/dist/release", "Webkit-Factory Render", "CC BY 4.0, Nennung Vannon"),
    (Path.home() / "workspace/webkit-factory/assets", "Webkit-Factory Assets", "CC BY 4.0, KI-generiert, Nennung Vannon"),
    (Path(__file__).resolve().parent.parent / "media", "Shinon generiert", "Illustration, generiert"),
]
ENDUNGEN = {".png", ".jpg", ".jpeg", ".webp", ".mp4"}

def kandidaten():
    out = []
    for wurzel, quelle, lizenz in QUELLEN:
        if not wurzel.exists():
            out.append({"quelle": quelle, "status": "unknown", "grund": f"{wurzel} fehlt"})
            continue
        for p in sorted(wurzel.rglob("*")):
            if p.is_file() and p.suffix.lower() in ENDUNGEN:
                out.append({"pfad": str(p), "quelle": quelle, "lizenz": lizenz,
                            "bytes": p.stat().st_size, "status": "bereit"})
    return out

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--now", required=True)
    ap.add_argument("--liste", action="store_true"); a = ap.parse_args()
    ks = kandidaten()
    ziel = Path(__file__).resolve().parent.parent / "media" / "pool-index.json"
    ziel.parent.mkdir(exist_ok=True)
    ziel.write_text(json.dumps({"stand": a.now, "kandidaten": ks}, ensure_ascii=False, indent=1))
    bereit = [k for k in ks if k.get("status") == "bereit"]
    print(f"Medien-Pool: {len(bereit)} bereit, Index {ziel}")
    if a.liste:
        for k in bereit: print(k["quelle"], k["pfad"], k["bytes"])

if __name__ == "__main__":
    main()
