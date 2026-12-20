#!/usr/bin/env python3
"""Gap-Closer fuer den Asset-Store: Story-Bedarf gegen keep-Index abgleichen.

Nur visuell abgenommene Assets (keep) zaehlen als Deckung. Prototypen,
drop, regenerate und superseded sind keine Deckung und kein Ersatz.
Deterministisch: gleiche Eingabe, gleiche Ausgabe. Zeit kommt vom Aufrufer.

Bedarf-Format (JSON): {"bedarf": [{"id": "...", "familie": "cutouts",
"figur": "jenova", "beschreibung": "...", "stichworte": ["close","wary"],
"prioritaet": 1, "szene": "01-03"}]}
Prioritaet 1 = blockiert Kapitel, 2 = wichtig, 3 = nett.

Nutzung: gap_closer.py --now <ISO> --bedarf novelle/kapitel-01.json \
    [--index media/asset-sortierung.json] [--out novelle/gaps-kapitel-01.json]
"""
import argparse
import json
import re
import sys
from pathlib import Path

WURZEL = Path(__file__).resolve().parent.parent
ERSATZ_SCHWELLE = 2  # Mindest-Treffer an Stichworten fuer einen Ersatzvorschlag


def tokens(pfad):
    name = Path(pfad).stem.lower()
    return [t for t in re.split(r"[-_]", name) if t]


def keep_liste(index_pfad):
    daten = json.loads(Path(index_pfad).read_text(encoding="utf-8"))
    keep = daten.get("keep")
    if not isinstance(keep, list) or not keep:
        raise ValueError(f"{index_pfad}: keine keep-Liste, fail-closed")
    return sorted(keep)


def bedarf_liste(bedarf_pfad):
    daten = json.loads(Path(bedarf_pfad).read_text(encoding="utf-8"))
    bedarf = daten.get("bedarf")
    if bedarf is None and isinstance(daten.get("szenen"), list):
        bedarf = []
        for szene in daten["szenen"]:
            bedarf.extend(szene.get("bedarf", []))
    if not isinstance(bedarf, list):
        raise ValueError(f"{bedarf_pfad}: kein bedarf-Array, fail-closed")
    return bedarf


def ersatz_kandidaten(eintrag, keep):
    """Ersatz nur aus keep, gleiche Familie, Figur muss passen wenn gesetzt."""
    familie = eintrag.get("familie", "")
    figur = (eintrag.get("figur") or "").lower()
    stichworte = [s.lower() for s in eintrag.get("stichworte", [])]
    treffer = []
    for pfad in keep:
        if familie and not pfad.startswith(familie + "/"):
            continue
        toks = tokens(pfad)
        if figur and figur not in toks:
            continue
        punkte = sum(1 for s in stichworte if s in toks)
        if punkte >= ERSATZ_SCHWELLE:
            treffer.append((-punkte, pfad))
    treffer.sort()
    return [pfad for _, pfad in treffer[:3]]


def pruefe(bedarf, keep):
    keep_set = set(keep)
    ergebnisse = []
    for eintrag in bedarf:
        wunsch = eintrag.get("wunsch_pfad")
        if wunsch and wunsch in keep_set:
            status, ersatz = "gedeckt", []
        else:
            ersatz = ersatz_kandidaten(eintrag, keep)
            status = "ersatz" if ersatz else "neu_generieren"
        ergebnisse.append({
            "id": eintrag.get("id", "unbenannt"),
            "szene": eintrag.get("szene"),
            "familie": eintrag.get("familie"),
            "figur": eintrag.get("figur"),
            "beschreibung": eintrag.get("beschreibung", ""),
            "prioritaet": eintrag.get("prioritaet", 3),
            "status": status,
            "wunsch_pfad": wunsch,
            "ersatz": ersatz,
        })
    ergebnisse.sort(key=lambda e: (e["prioritaet"], e["id"]))
    return ergebnisse


def bericht(now, ergebnisse, keep_anzahl):
    zaehler = {"gedeckt": 0, "ersatz": 0, "neu_generieren": 0}
    for e in ergebnisse:
        zaehler[e["status"]] += 1
    return {
        "stand": now,
        "keep_bestand": keep_anzahl,
        "bedarf_gesamt": len(ergebnisse),
        "zaehler": zaehler,
        "luecken": [e for e in ergebnisse if e["status"] != "gedeckt"],
        "alle": ergebnisse,
    }


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--now", required=True, help="ISO-Zeit vom Aufrufer")
    ap.add_argument("--bedarf", required=True)
    ap.add_argument("--index", default=str(WURZEL / "media" / "asset-sortierung.json"))
    ap.add_argument("--out")
    args = ap.parse_args(argv)
    try:
        keep = keep_liste(args.index)
        bedarf = bedarf_liste(args.bedarf)
    except (OSError, ValueError, json.JSONDecodeError) as fehler:
        print(f"GAP-CLOSER FAIL: {fehler}", file=sys.stderr)
        return 1
    ergebnis = bericht(args.now, pruefe(bedarf, keep), len(keep))
    text = json.dumps(ergebnis, ensure_ascii=False, indent=1)
    if args.out:
        Path(args.out).write_text(text + "\n", encoding="utf-8")
    z = ergebnis["zaehler"]
    print(f"Gap-Closer: {ergebnis['bedarf_gesamt']} Bedarf, {z['gedeckt']} gedeckt, "
          f"{z['ersatz']} mit Ersatz, {z['neu_generieren']} neu generieren "
          f"(keep-Bestand {ergebnis['keep_bestand']})")
    for luecke in ergebnis["luecken"]:
        zusatz = ("Ersatz: " + ", ".join(luecke["ersatz"])) if luecke["ersatz"] else "NEU GENERIEREN"
        print(f"  P{luecke['prioritaet']} [{luecke['szene']}] {luecke['id']}: {zusatz}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
