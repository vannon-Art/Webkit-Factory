#!/usr/bin/env python3
import json, pathlib, contracts
ROOT = pathlib.Path(__file__).parent
webkit = {"format": "agent-factory.cast/1", "characters": [
    {"id": "shinon", "name": "Shinon"}, {"id": "vannon", "name": "Vannon"}]}
lokal = json.loads((ROOT / "cast.json").read_text())
cast = contracts.normalize_cast(webkit, lokal)
assert cast["format"] == "webkit-audio.cast/1"
shinon = next(c for c in cast["characters"] if c["id"] == "shinon")
assert shinon["voices"].get("legacy"), shinon
vannon = next(c for c in cast["characters"] if c["id"] == "vannon")
assert vannon["voices"].get("piper"), vannon
scene = json.loads((ROOT / "examples/webkit-faden.scene.json").read_text())
ids = contracts.validate_scene(scene, cast)
assert len(ids) == 9, ids
for kaputt in ({"format": "x", "panels": []},
               {"format": contracts.SCENE_FORMAT, "panels": []},
               {"format": contracts.SCENE_FORMAT, "panels": [{"id": "P1", "cells": [
                   {"id": "A", "dialogue": [{"speaker": "niemand", "text": "x"}]}]}]}):
    try:
        contracts.validate_scene(kaputt, cast); raise AssertionError(kaputt)
    except ValueError:
        pass
try:
    contracts.normalize_cast({"foo": 1}); raise AssertionError("format")
except ValueError:
    pass
print("OK   Contract-Normalisierung Cast+Scene, fail-closed")
