#!/usr/bin/env python3
"""Runtime-Audit-Tests: Cache-Integritaet, Manifest, Foley-Lizenz, Binaural. Kein TTS."""
import pathlib, subprocess, sys, tempfile
sys.path.insert(0,str(pathlib.Path(__file__).parent))
import compose, segment_cache
from audio_director import validate, binaural_status
fails=[]
def check(name,fn):
    try: fn(); print(f"OK   {name}")
    except Exception as e: fails.append(name); print(f"FAIL {name}: {e}")
def make_mp3(path):
    subprocess.run(["ffmpeg","-v","error","-y","-f","lavfi","-i","sine=frequency=440:duration=0.5",
                    "-c:a","libmp3lame","-b:a","64k",str(path)],check=True)
def t_cache():
    with tempfile.TemporaryDirectory() as d:
        out=pathlib.Path(d)/f"{segment_cache.key('Hallo','v1',100)}.mp3"; make_mp3(out)
        assert not segment_cache.verify_hit("Hallo","v1",100,out), "Legacy ohne Sidecar akzeptiert"
        segment_cache._write_sidecar(out,"Hallo","v1",100)
        assert segment_cache.verify_hit("Hallo","v1",100,out)
        assert not segment_cache.verify_hit("Hallo","v2",100,out), "falsche Stimme akzeptiert"
        assert not segment_cache.verify_hit("Hallo","v1",110,out), "falsches Tempo akzeptiert"
        assert not segment_cache.verify_hit("Anderer Text","v1",100,out)
        out.write_bytes(out.read_bytes()+b"x")  # manipuliert
        assert not segment_cache.verify_hit("Hallo","v1",100,out), "Manipulation akzeptiert"
        out.write_bytes(b"kein audio"*200)
        assert not segment_cache.verify_hit("Hallo","v1",100,out), "kaputtes Audio akzeptiert"
def t_manifest():
    turns=[("Shinon","Hallo.",{}),("Vannon","Ja.",{}),("Lillith","Nur.",{})]
    assert validate(compose.build_manifest(turns))["ok"]
    assert not validate(compose.build_manifest([("Aoi","Hallo.",{})]))["ok"]  # kein Profil -> blockiert
    assert not validate({"cues":[{"figur":"Shinon","pan":2}]})["ok"]
    assert not validate({"cues":[{"figur":"Shinon","raum":"keller"}]})["ok"]
    assert not validate({})["ok"]
def t_binaural():
    st=binaural_status()
    if not st["available"]:
        assert not validate({"cues":[{"figur":"Shinon","binaural":True}]})["ok"]
def t_foley():
    audio,off,info=compose.load_foley("rpg-audio/bookFlip1.ogg@0.2")
    assert len(audio)>0 and off==0.2 and info["datei"].endswith("bookFlip1.ogg")
    for bad in ["cat-purring.ogg","rpg-audio/gibtsnicht.ogg","../secret.ogg","unbekannt/x.ogg"]:
        try: compose.load_foley(bad); raise AssertionError(f"Foley nicht blockiert: {bad}")
        except SystemExit: pass
def t_foley_annotation():
    cast={"speakers":{"Shinon":{"voice":"v1"}}}
    with tempfile.NamedTemporaryFile("w",suffix=".txt",delete=False,encoding="utf-8") as f:
        f.write("Shinon: [foley:rpg-audio/doorOpen_1.ogg@0.1] Wir gehen.\n"); p=f.name
    turns=compose.parse(p,cast)
    assert turns[0][1]=="Wir gehen." and turns[0][2]["foley"].startswith("rpg-audio/")
for n,f in [("Cache-Hit-Integritaet/Legacy/Manipulation",t_cache),
            ("Manifest-Validierung fail-closed",t_manifest),
            ("Binaural nicht verfuegbar gekennzeichnet",t_binaural),
            ("Foley Lizenz-Check am Einsatzort",t_foley),
            ("Foley-Annotation nicht im Text",t_foley_annotation)]:
    check(n,f)
print(f"\n{5-len(fails)}/5 Tests gruen"); sys.exit(1 if fails else 0)
