#!/usr/bin/env python3
"""Immersion Director: Muse inszeniert (Manifest), Runtime rendert reproduzierbar."""
import json, pathlib
ROOT=pathlib.Path(__file__).parent/"resources"
SPEAKER_PROFILES={
 "Ich":{"tempo":1.0,"naehe":0.9,"pan":0.0,"pause":"kurz","eq":"presence"},
 "System":{"tempo":0.95,"naehe":0.6,"pan":0.0,"pause":"gesetzt","eq":"echo-reduziert"},
 "Kim":{"tempo":1.08,"naehe":0.8,"pan":-0.25,"pause":"kurz","eq":"presence"},
 "Bruno":{"tempo":1.05,"naehe":0.85,"pan":0.3,"pause":"keine","eq":"slap"},
 "Horst":{"tempo":0.9,"naehe":0.75,"pan":-0.15,"pause":"lang","eq":"warmth"},
 "Leo":{"tempo":1.02,"naehe":0.8,"pan":0.2,"pause":"zoegernd","eq":"none"},
 # Veyr-Hauptcast: ohne Profil blockiert validate() den Render (kein stilles Pan 0 mehr)
 "Shinon":{"tempo":0.97,"naehe":0.85,"pan":-0.1,"pause":"gesetzt","eq":"presence"},
 "Vannon":{"tempo":1.03,"naehe":0.9,"pan":0.15,"pause":"kurz","eq":"warmth"},
 "Lhytaria":{"tempo":0.98,"naehe":0.8,"pan":-0.2,"pause":"bewusst","eq":"presence"},
 "Lillith":{"tempo":0.96,"naehe":0.75,"pan":0.25,"pause":"pointiert","eq":"none"},
 "Jenova":{"tempo":0.95,"naehe":0.8,"pan":0.0,"pause":"denkend","eq":"none"}}
ROOMS={"kueche":{"wet":0.05,"decay":1.2},"flur":{"wet":0.12,"decay":1.9},
       "treppenhaus":{"wet":0.18,"decay":2.6},"wand":{"wet":0.25,"decay":3.2}}
def binaural_status():
    """Binaural nur mit echter HRTF/SOFA-Datei. Ohne Datei: nicht verfuegbar, kein Fake."""
    sofa=sorted(pathlib.Path(__file__).parent.rglob("*.sofa"))
    if sofa: return {"available":True,"sofa":str(sofa[0])}
    return {"available":False,"grund":"keine HRTF/SOFA-Datei in der Pipeline vorhanden"}
def validate(manifest):
    errs=[]
    if not isinstance(manifest,dict) or not isinstance(manifest.get("cues"),list):
        return {"ok":False,"fehler":["Manifest ohne cues-Liste"]}
    for cue in manifest["cues"]:
        if cue.get("raum") and cue.get("raum") not in ROOMS: errs.append(f"unbekannter Raum {cue.get('raum')}")
        if cue.get("figur") and cue["figur"] not in SPEAKER_PROFILES: errs.append(f"unbekannte Figur {cue['figur']} (kein Sprecherprofil)")
        pan=cue.get("pan",0)
        if not isinstance(pan,(int,float)) or not -1<=pan<=1: errs.append("pan ausserhalb -1..1")
        if cue.get("start",0)<0: errs.append("start negativ")
        if cue.get("binaural") and not binaural_status()["available"]:
            errs.append("binaural angefordert, aber nicht verfuegbar: "+binaural_status()["grund"])
    return {"ok":not errs,"fehler":errs}
def load_world_state():
    p=ROOT/"audiobooks/audio-world-state.json"
    return json.loads(p.read_text()) if p.exists() else {}
if __name__=="__main__":
    print(json.dumps({"profile":SPEAKER_PROFILES,"raeume":ROOMS},ensure_ascii=False,indent=1))
