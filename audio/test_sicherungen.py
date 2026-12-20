#!/usr/bin/env python3
"""Regressionstests Sicherungen. Kein TTS, kein Netz."""
import json, pathlib, tempfile, sys
sys.path.insert(0,str(pathlib.Path(__file__).parent))
import compose, licenses
from immersion import qs
from segment_cache import key
cast={"speakers":{"Shinon":{"voice":"v1"},"Vannon":{"voice":"v2"}}}
def parse_txt(t):
    with tempfile.NamedTemporaryFile("w",suffix=".txt",delete=False,encoding="utf-8") as f:
        f.write(t); p=f.name
    return compose.parse(p,cast)
fails=[]
def check(name,fn):
    try: fn(); print(f"OK   {name}")
    except Exception as e: fails.append(name); print(f"FAIL {name}: {e}")
def t_ann_stripped():
    turns=parse_txt("Shinon: [tempo:92][pitch:0.97][gain:0.95][pause:1.0] Wir gehen.\nVannon: [reaktion:atem@-0.5] Ja.\n")
    assert turns[0][1]=="Wir gehen." and "[" not in turns[0][1] and turns[0][2]["pitch"]=="0.97"
    assert turns[1][1]=="Ja."
def t_unknown_ann_failclosed():
    for bad in ["Shinon: [foo:1] Hallo.\n","Shinon: [pitch] Hallo.\n","Shinon: [tempo:90]\n"]:
        try: parse_txt(bad); raise AssertionError(f"nicht abgelehnt: {bad}")
        except SystemExit: pass
def t_cache_identity():
    assert key("Hallo","v1",90)!=key("Hallo","v1",110)  # Tempo im TTS-Cache
    assert key("Hallo","v1",100)!=key("Hallo!","v1",100)
    assert key("Hallo","v1",100)!=key("Hallo","v2",100)
def t_provenance_identity():
    base=compose.provenance_id("Shinon","v1",100,1.0,1.0,"Hallo")
    assert base!=compose.provenance_id("Shinon","v1",90,1.0,1.0,"Hallo")
    assert base!=compose.provenance_id("Shinon","v1",100,0.97,1.0,"Hallo")  # pitch in Provenienz
    assert base!=compose.provenance_id("Shinon","v1",100,1.0,0.9,"Hallo")   # gain in Provenienz
def t_unknown_reaction():
    try: compose.reaction("husten"); raise AssertionError("stille statt Fehler")
    except SystemExit: pass
    assert len(compose.reaction("atem"))>0
def t_qs_gate():
    assert qs({"input_i":"-16.2","input_tp":"-1.7","input_lra":"4.9"})["gate"]=="gruen"
    assert qs({"input_i":"-10","input_tp":"-0.2","input_lra":"4.9"})["gate"]=="rot"
    assert qs({"input_i":"-16","input_tp":"-1.5","input_lra":"1"})["gate"]=="rot"
def t_licenses():
    r=licenses.check()
    assert set(r["nutzbar_cc0"])>={"rpg-audio","impact-sounds","interface-sounds"}
    assert "cat-purring.ogg" in r["gesperrt_unverifiziert"]
    try: licenses.assert_usable("cat-purring.ogg"); raise AssertionError("unverifiziert nutzbar")
    except SystemExit: pass
    assert licenses.assert_usable("rpg-audio")
def t_gate_failclosed_code():
    src=pathlib.Path("compose.py").read_text(); amb=pathlib.Path("ambience.py").read_text()
    assert 'q["gate"]!="gruen"' in src and ".tmp.mp3" in src  # erst QS, dann replace
    assert 'q["gate"]!="gruen"' in amb and ".tmp.mp3" in amb
for n,f in [("Annotationen nicht im Text",t_ann_stripped),("Unbekannte Annotation fail-closed",t_unknown_ann_failclosed),
 ("Cache-Identitaet",t_cache_identity),("Provenienz-Identitaet pitch/gain/tempo",t_provenance_identity),
 ("Unbekannte Reaktion fail-closed",t_unknown_reaction),("QS-Gate gruen/rot",t_qs_gate),
 ("Lizenzpruefung CC0/gesperrt",t_licenses),("Gate fail-closed im Code",t_gate_failclosed_code)]:
    check(n,f)
print(f"\n{8-len(fails)}/8 Tests gruen")
sys.exit(1 if fails else 0)
