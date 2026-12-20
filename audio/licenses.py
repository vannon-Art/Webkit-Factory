#!/usr/bin/env python3
"""Mechanische Lizenzpruefung: Sample nur nutzbar mit nachgewiesener Lizenz im Pack."""
import pathlib, json
SAMPLES=pathlib.Path(__file__).parent/"samples"
UNVERIFIED={"cat-purring.ogg"}  # Wikimedia, Lizenz nicht verifiziert -> gesperrt
def check():
    ok,blocked=[],[]
    for pack in sorted(d for d in SAMPLES.iterdir() if d.is_dir()):
        lic=pack/"License.txt"
        txt=lic.read_text(errors="ignore") if lic.exists() else ""
        (ok if "CC0" in txt or "Creative Commons Zero" in txt else blocked).append(pack.name)
    for f in sorted(SAMPLES.glob("*.ogg")):
        (blocked if f.name in UNVERIFIED else ok).append(f.name)
    # Bekannt-unverifizierte Samples bleiben gesperrt gemeldet, auch wenn die
    # Datei (noch/wieder) nicht auf Platte liegt - sonst meldet check() ein
    # leeres "gesperrt", waehrend assert_usable zu Recht blockiert.
    for name in sorted(UNVERIFIED):
        if name not in blocked: blocked.append(name)
    return {"nutzbar_cc0":ok,"gesperrt_unverifiziert":blocked}
def assert_usable(name):
    r=check()
    if name in r["gesperrt_unverifiziert"] or name not in r["nutzbar_cc0"]:
        raise SystemExit(f"FEHLER Sample {name} ohne nachgewiesene Lizenz gesperrt")
    return True
if __name__=="__main__": print(json.dumps(check(),ensure_ascii=False,indent=1))
