#!/usr/bin/env python3
"""Webkit-Factory Adapter: scene contract -> director script + panel timing.

Echte Webkit-Struktur (live geprueft 2026-12-20, vannon-Art/Webkit-Factory):
- chapter.config.mjs exportiert CHAPTER {id, story, sourceGlob, cast:{catalog:
  'assets/chapter01/v2/cast/cast.json'}, out, ...}; Einstieg fuer Node-Wrapper.
- Scene-Contract format 'agent-factory.scene/2': {id, chapter, scene, title,
  panels:[{id, cells:[{caption, dialogue:[{speaker:'vannon',text,side}],
  sfx:[{text}], layers:[...]}]}]}; Panels ohne cells tragen dialogue/caption
  direkt. Speaker sind lowercase Cast-IDs aus cast.json
  (format 'agent-factory.cast/1', characters:[{id:'vannon',name:'Vannon'}]).
- story/beats.json dialogue/caption/sfx sind dort leer (payloadStatus partial);
  Audio liest deshalb den Scene-Contract, nicht beats.json.

Audio-Erweiterung (optional, additiv, Renderer ignoriert sie):
  contract.audio = {scene:'archiv-nacht'|'markt-tag'|'sturm-delta',
                    tts:'hatch'|'piper'|'pocket'|'mix', dauer_s:<float>}
  cell.audio = {beat:{name,intensitaet}, fx:'funk'|'auftritt:<cast-id>',
                pause_s:<float>, reaction:{speaker,art}}
  cell.thought = [{speaker, text}]  (Gedanke, eigene Akustik)
sfx-Text (KLIRR/NEIN) wird nie gesprochen; er ist Bildsprache, kein Dialog.
Ausgabe: MP3 + <out>.panels.json Manifest (Panel-ID, Start, Dauer, Turns)
fuer synchrones Scrollen + Director-Report <out>.report.json.
Fehlercodes: 2 Eingabe, 3 Validierung, 5 Gate rot, 6 Produktion.
"""
import json, pathlib, sys
ROOT = pathlib.Path(__file__).parent
sys.path.insert(0, str(ROOT))

class WebkitError(Exception):
    def __init__(self, code, msg): super().__init__(msg); self.code = code

def load_cast_names(cast_path=None):
    """Cast-ID -> Anzeigename. Webkit cast.json wenn gegeben, sonst lokale cast.json."""
    names = {}
    if cast_path and pathlib.Path(cast_path).exists():
        d = json.loads(pathlib.Path(cast_path).read_text())
        for c in d.get("characters", []):
            if c.get("id") and c.get("name"): names[c["id"].lower()] = c["name"]
    local = json.loads((ROOT / "cast.json").read_text())["speakers"]
    for name in local: names.setdefault(name.lower(), name)
    return names

def units(contract):
    """Panel-Einheiten in Lesereihenfolge: cells eines Panels, sonst Panel selbst."""
    out = []
    for panel in contract.get("panels") or []:
        if not isinstance(panel, dict) or not panel.get("id"):
            raise WebkitError(3, "Panel ohne id")
        cells = panel.get("cells")
        if cells:
            for i, cell in enumerate(cells, 1):
                out.append((f"{panel['id']}-{i:02d}", panel, cell))
        else:
            out.append((panel["id"], panel, panel))
    if not out: raise WebkitError(3, "Contract ohne Panels")
    return out

def convert(contract, cast_path=None):
    """Scene-Contract -> (director-Skript, Panel-Plan mit Turn-Indizes)."""
    if contract.get("format") != "agent-factory.scene/2":
        raise WebkitError(3, f"format muss agent-factory.scene/2 sein, ist {contract.get('format')!r}")
    names = load_cast_names(cast_path)
    lines, plan, turn_idx = [], [], 0
    def speaker(sid):
        name = names.get(str(sid).lower())
        if not name: raise WebkitError(3, f"Unbekannte Cast-ID {sid!r} (nicht in cast.json)")
        return name
    def text_ok(t, was):
        t = " ".join(str(t or "").split())
        if not t or "[" in t or "]" in t:
            raise WebkitError(3, f"{was}: leer oder Annotation im Text: {t!r}")
        return t
    for pid, panel, cell in units(contract):
        audio = cell.get("audio") or {}
        turns = []
        beat = audio.get("beat")
        if beat: lines.append(f"[BEAT:{beat['name']}:{float(beat.get('intensitaet',0.5))}]")
        fx = audio.get("fx")
        if fx:
            if fx.startswith("auftritt:"):
                fx = "auftritt:" + speaker(fx.split(":",1)[1])
            lines.append(f"[FX:{fx}]")
        r = audio.get("reaction")
        if r: lines.append(f"[REAKTION:{speaker(r['speaker'])}:{r['art']}]")
        if cell.get("caption"):
            lines.append(f"Erzähler: {text_ok(cell['caption'],'caption')}")
            turns.append(turn_idx); turn_idx += 1
        for d in cell.get("dialogue") or []:
            lines.append(f"{speaker(d.get('speaker'))}: {text_ok(d.get('text'),'dialogue')}")
            turns.append(turn_idx); turn_idx += 1
        for th in cell.get("thought") or []:
            lines.append(f"{speaker(th.get('speaker'))} (Gedanke): {text_ok(th.get('text'),'thought')}")
            turns.append(turn_idx); turn_idx += 1
        if audio.get("pause_s"): lines.append(f"[PAUSE:{float(audio['pause_s'])}]")
        plan.append({"panel_id": pid, "page_id": panel["id"], "turns": turns,
                     "sfx_bildsprache": [s.get("text") for s in cell.get("sfx") or []]})
    if turn_idx == 0: raise WebkitError(3, "Contract ohne caption/dialogue/thought")
    return "\n".join(lines) + "\n", plan

def produce(contract_path, out, cast_path=None, scene=None, tts=None, dauer=None):
    p = pathlib.Path(contract_path)
    if not p.exists(): raise WebkitError(2, f"Contract fehlt: {contract_path}")
    try: contract = json.loads(p.read_text())
    except Exception as e: raise WebkitError(2, f"Contract kein JSON: {e}")
    script, plan = convert(contract, cast_path)
    a = contract.get("audio") or {}
    scene = scene or a.get("scene", "archiv-nacht")
    tts = tts or a.get("tts", "mix")
    dauer = float(dauer or a.get("dauer_s") or 0) or None
    if dauer is None:  # Schaetzung: ~2.2 Woerter/s + Panel-/Intro-Puffer
        words = len(script.split()); dauer = round(words / 2.2 + len(plan) * 2 + 12)
    import director
    try:
        report = director.produziere(script, scene, out, dauer_ziel=dauer, tts=tts)
    except SystemExit as e:
        msg = str(e)
        raise WebkitError(5 if "QS rot" in msg else 6, msg)
    turns = report["turns"]
    panels = []
    for entry in plan:
        ts = [turns[i] for i in entry["turns"] if i < len(turns)]
        if ts:
            start = min(t["start_s"] for t in ts)
            end = max(t["start_s"] + t["dauer_s"] for t in ts)
        else:
            start = end = panels[-1]["end_s"] if panels else 0.0
        panels.append({**entry, "start_s": round(start,3), "end_s": round(end,3),
                       "dauer_s": round(end-start,3)})
    manifest = {"format": "webkit.audio-panels/1", "contract": contract.get("id"),
                "chapter": contract.get("chapter"), "audio": str(out),
                "dauer_s": report["dauer_s"], "gate": report["qs"]["gate"],
                "qs": report["qs"], "panels": panels,
                "scroll_regel": "Panel aktiv wenn start_s <= audio.currentTime < end_s; "
                                "Luecken (FX/Pause) gehoeren zum vorherigen Panel."}
    mpath = str(out) + ".panels.json"
    pathlib.Path(mpath).write_text(json.dumps(manifest, ensure_ascii=False, indent=1))
    return {"ok": True, "audio": str(out), "manifest": mpath,
            "report": str(out) + ".report.json", "dauer_s": report["dauer_s"],
            "gate": report["qs"]["gate"], "panels": panels}

if __name__ == "__main__":
    import argparse
    ap = argparse.ArgumentParser(description="Webkit Scene-Contract -> Kapitel-Audio")
    ap.add_argument("--contract", required=True); ap.add_argument("--out", required=True)
    ap.add_argument("--cast"); ap.add_argument("--scene"); ap.add_argument("--tts")
    ap.add_argument("--dauer", type=float); ap.add_argument("--script-only", action="store_true")
    a = ap.parse_args()
    try:
        if a.script_only:
            contract = json.loads(pathlib.Path(a.contract).read_text())
            script, plan = convert(contract, a.cast)
            print(json.dumps({"ok": True, "script": script, "panels": plan}, ensure_ascii=False))
        else:
            print(json.dumps(produce(a.contract, a.out, a.cast, a.scene, a.tts, a.dauer),
                             ensure_ascii=False))
    except WebkitError as e:
        print(json.dumps({"ok": False, "fehler": {"code": e.code, "meldung": str(e)}},
                         ensure_ascii=False)); sys.exit(e.code)
