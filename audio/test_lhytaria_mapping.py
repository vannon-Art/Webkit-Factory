#!/usr/bin/env python3
"""Lhytaria-Stimmen-Mapping: Mix=Legacy aus cast.json, Piper/Pocket explizit,
fail-closed statt stiller Ersatzstimme. Kein TTS, kein Netz."""
import copy, json, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import director

ROOT = pathlib.Path(__file__).parent
cast = json.loads((ROOT / "cast.json").read_text())
lhytaria = cast["speakers"]["Lhytaria"]

def turn(name="Lhytaria"):
    return {"typ": "turn", "sprecher": name, "text": "Die Seite ist warm.",
            "modus": "dialog", "voice": lhytaria["voice"]}

# Mix: eigenes Mapping, Legacy-Stimme exakt aus cast.json, eigener Pan,
# Begruendung nennt Lhytaria (nicht mehr falsch "Erzähler Hauptstimme").
ev = director.stimme_zuweisen(turn(), "mix", cast)
assert ev["provider"] == "legacy-hatch", ev
assert ev["voice"] == lhytaria["voice"], ev
assert "Lhytaria" in ev["provider_begruendung"], ev
assert "Hauptstimme" not in ev["provider_begruendung"], ev
assert director.MIX_PAN["Lhytaria"] == -0.2
assert director.MIX_CAST["Lhytaria"][1] is None  # nie hartkodiert doppeln

# Piper/Pocket: explizite, passende Stimmen, identisch zu cast.json
# (Drift zwischen director-Mapping und cast.json faellt hier auf).
ev = director.stimme_zuweisen(turn(), "piper", cast)
assert ev["provider"] == "piper" and ev["voice"] == "piper:de_DE-ramona-low", ev
assert lhytaria["piper_voice"] == ev["voice"]
ev = director.stimme_zuweisen(turn(), "pocket", cast)
assert ev["provider"] == "pocket" and ev["voice"] == "pocket:anna", ev
assert lhytaria["pocket_voice"] == ev["voice"]
# Piper-Stimme distinkt von den anderen Frauenstimmen im Piper-Cast.
assert len({director.PIPER_CAST[n] for n in ("Erzähler", "Lillith", "Lhytaria")}) == 3

# Fail-closed: Legacy-Stimme fehlt / ist keine Legacy-ID -> Abbruch im Mix,
# kein stiller Fallback auf Piper/Pocket/fremde Figur.
for kaputt in (None, "", "piper:de_DE-ramona-low", "pocket:anna"):
    c = copy.deepcopy(cast)
    c["speakers"]["Lhytaria"]["voice"] = kaputt
    try:
        director.stimme_zuweisen(turn(), "mix", c)
        raise AssertionError(f"Mix ohne Legacy-Stimme nicht blockiert: {kaputt!r}")
    except SystemExit:
        pass

# Fail-closed bleibt: Sprecher ohne Piper/Pocket-Mapping bricht ab.
for tts in ("piper", "pocket"):
    try:
        director.stimme_zuweisen(turn("Jenova"), tts, cast)
        raise AssertionError(f"{tts} ohne Mapping nicht blockiert")
    except SystemExit:
        pass

# Bestehende Mix-Zuordnung unveraendert.
assert director.stimme_zuweisen(turn("Vannon"), "mix", cast)["voice"] == "piper:de_DE-thorsten-medium"
assert director.stimme_zuweisen(turn("Lillith"), "mix", cast)["voice"] == "pocket:vera"

print("OK   Lhytaria Mix=Legacy(cast.json)/Piper ramona/Pocket anna, fail-closed")
