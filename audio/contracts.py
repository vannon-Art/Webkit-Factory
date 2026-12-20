"""Contract-Normalisierung: eine Quelle, zwei Formate.

Einzige Story-Quelle ist der Webkit Scene-Contract
(`agent-factory.scene/2`, panels[].cells[]). Cast kommt aus zwei
Formaten und wird hier auf EINEN normalisierten Cast gebracht:
  - Webkit `agent-factory.cast/1`: characters[].id/name (lowercase IDs)
  - lokal `cast.json` (version 2): speakers{Name:{voice,piper_voice,fx,role,status}}
Normalisiert: {"format":"webkit-audio.cast/1","characters":[
  {"id","name","voices":{"legacy","piper","pocket"},"fx","role","status"}]}
Unbekanntes Format / doppelte ID / fehlender Name = fail-closed (ValueError).
"""
import json, pathlib, re

SCENE_FORMAT = "agent-factory.scene/2"
CAST_FORMAT = "webkit-audio.cast/1"

def _id(name):
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")

def normalize_cast(*quellen):
    """quellen: dicts (Webkit-Cast und/oder lokale cast.json). Webkit-ID/Name
    hat Vorrang, lokale Stimmen fuellen auf. Reihenfolge = erste Quelle zuerst."""
    chars, order = {}, []
    def eintrag(cid, name):
        if cid not in chars:
            chars[cid] = {"id": cid, "name": name, "voices": {}, "fx": None,
                          "role": None, "status": None}
            order.append(cid)
        return chars[cid]
    for q in quellen:
        if not isinstance(q, dict):
            raise ValueError("Cast-Quelle ist kein Objekt")
        if q.get("format") == "agent-factory.cast/1" or "characters" in q:
            for c in q.get("characters") or []:
                cid, name = c.get("id"), c.get("name")
                if not cid or not name:
                    raise ValueError(f"Cast-Eintrag ohne id/name: {c!r}")
                e = eintrag(cid, name)
                for prov in ("legacy", "piper", "pocket"):
                    v = (c.get("voices") or {}).get(prov) or c.get(f"{prov}_voice")
                    if v: e["voices"].setdefault(prov, v)
        elif "speakers" in q:
            for name, s in (q.get("speakers") or {}).items():
                e = eintrag(_id(name), name)
                if s.get("voice"): e["voices"].setdefault("legacy", s["voice"])
                if s.get("piper_voice"): e["voices"].setdefault("piper", s["piper_voice"])
                if s.get("pocket_voice"): e["voices"].setdefault("pocket", s["pocket_voice"])
                e["fx"] = e["fx"] or s.get("fx"); e["role"] = e["role"] or s.get("role")
                e["status"] = e["status"] or s.get("status")
        else:
            raise ValueError(f"unbekanntes Cast-Format: {sorted(q)[:5]}")
    return {"format": CAST_FORMAT, "characters": [chars[i] for i in order]}

def load_cast(*pfade):
    return normalize_cast(*[json.loads(pathlib.Path(p).read_text()) for p in pfade])

def validate_scene(contract, cast=None):
    """Scene-Contract pruefen; gibt Panel-IDs (Cells) in Reihenfolge zurueck.
    fail-closed: falsches Format, keine Panels, doppelte Cell-ID,
    unbekannte Cast-ID in dialogue/thought."""
    if not isinstance(contract, dict) or contract.get("format") != SCENE_FORMAT:
        raise ValueError(f"Scene-Format muss {SCENE_FORMAT} sein")
    panels = contract.get("panels") or []
    if not panels:
        raise ValueError("Scene ohne panels")
    ids, gesehen = [], set()
    bekannt = {c["id"] for c in cast["characters"]} if cast else None
    for p in panels:
        if not p.get("id"): raise ValueError("Panel ohne id")
        for i, cell in enumerate(p.get("cells") or [], 1):
            cid = cell.get("id") or f"{p['id']}-{i:02d}"  # wie webkit.py/story.mjs
            if cid in gesehen: raise ValueError(f"doppelte Cell-ID {cid}")
            gesehen.add(cid); ids.append(cid)
            if bekannt is not None:
                for feld in ("dialogue", "thought"):
                    for t in cell.get(feld) or []:
                        if t.get("speaker") not in bekannt:
                            raise ValueError(f"unbekannte Cast-ID {t.get('speaker')!r} in {cid}")
    if not ids:
        raise ValueError("Scene ohne Cells")
    return ids
