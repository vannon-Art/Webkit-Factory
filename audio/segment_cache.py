#!/usr/bin/env python3
"""Einzelne Turns gezielt neu erzeugen statt ganzes Kapitel. Cache per Hash(Text+Stimme+Speed).

Cache-Hit-Integritaet (fail-closed): Ein Treffer gilt nur mit Sidecar-Provenienz
(<key>.json: key, voice, speed, text_sha256, file_sha256, bytes), deren Angaben
zu Anfrage und Datei passen, und wenn ffprobe die Datei als Audio mit Dauer > 0,1 s
liest. Falsche, manipulierte, beschaedigte oder Legacy-Treffer ohne Sidecar werden
verworfen und neu synthetisiert statt still verwendet.
"""
import hashlib, json, pathlib, subprocess, sys
CACHE=pathlib.Path(__file__).parent/"segment-cache"; CACHE.mkdir(exist_ok=True)
def key(text,voice,speed=100): return hashlib.sha256(f"{voice}|{speed}|{text}".encode()).hexdigest()[:16]
def _sha256(p): return hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
def _probe_ok(p):
    p=pathlib.Path(p)
    if not p.exists() or p.stat().st_size<1000: return False
    r=subprocess.run(["ffprobe","-v","error","-select_streams","a:0",
                      "-show_entries","stream=codec_type","-show_entries","format=duration",
                      "-of","json",str(p)],capture_output=True,text=True)
    if r.returncode: return False
    try:
        d=json.loads(r.stdout)
        return d["streams"][0]["codec_type"]=="audio" and float(d["format"]["duration"])>0.1
    except Exception: return False
def _sidecar(out): return pathlib.Path(str(out)+".json")
def _write_sidecar(out,text,voice,speed):
    meta={"key":key(text,voice,speed),"voice":voice,"speed":speed,
          "text_sha256":hashlib.sha256(text.encode()).hexdigest(),
          "file_sha256":_sha256(out),"bytes":pathlib.Path(out).stat().st_size}
    tmp=pathlib.Path(str(_sidecar(out))+".tmp"); tmp.write_text(json.dumps(meta,ensure_ascii=False))
    tmp.replace(_sidecar(out)); return meta
def verify_hit(text,voice,speed,out):
    """True nur bei vollstaendiger, passender Provenienz + lesbarem Audio."""
    out=pathlib.Path(out); sc=_sidecar(out)
    if not out.exists() or not sc.exists(): return False
    try: meta=json.loads(sc.read_text())
    except Exception: return False
    if meta.get("key")!=key(text,voice,speed) or meta.get("voice")!=voice or meta.get("speed")!=speed: return False
    if meta.get("text_sha256")!=hashlib.sha256(text.encode()).hexdigest(): return False
    if meta.get("bytes")!=out.stat().st_size or meta.get("file_sha256")!=_sha256(out): return False
    return _probe_ok(out)
def segment(text,voice,speed=100,force=False,cache_dir=None):
    cache=pathlib.Path(cache_dir) if cache_dir else CACHE; cache.mkdir(parents=True,exist_ok=True)
    k=key(text,voice,speed); out=cache/f"{k}.mp3"
    if out.exists() and not force:
        if verify_hit(text,voice,speed,out): return out,True
        out.unlink(); _sidecar(out).unlink(missing_ok=True)  # falscher/veralteter Treffer: verwerfen
    if voice.startswith("piper:"):
        # Lokaler Provider, kein API-Call: Piper ONNX in models/piper/, Binary in .venv-tts/
        root=pathlib.Path(__file__).parent; modell=root/"models"/"piper"/f"{voice[6:]}.onnx"
        piper=root/".venv-tts"/"bin"/"piper"
        if not modell.exists() or not piper.exists():
            raise SystemExit(f"FEHLER Piper-Modell/Binary fehlt: {modell} / {piper}")
        wav=pathlib.Path(str(out)+".wav")
        r=subprocess.run([str(piper),"-m",str(modell),"-f",str(wav),
                          "--length-scale",str(round(100/speed,3)),"--sentence-silence","0.25"],
                         input=text,capture_output=True,text=True)
        if r.returncode: raise SystemExit(f"FEHLER Piper: {r.stderr[-500:]}")
        subprocess.run(["ffmpeg","-y","-v","error","-i",str(wav),"-ar","48000",
                        "-c:a","libmp3lame","-b:a","192k",str(out)],check=True)
        wav.unlink(missing_ok=True)
    elif voice.startswith("pocket:"):
        # Lokaler Provider, kein API-Call: Kyutai Pocket TTS, deutsches Modell,
        # Gewichte in models/hf/ (HF_HOME), Binary in .venv-tts/. Kein Speed-Parameter
        # im Modell - speed bleibt nur Teil der Cache-Identitaet, Tempo unveraendert.
        import os
        root=pathlib.Path(__file__).parent; pocket=root/".venv-tts"/"bin"/"pocket-tts"
        if not pocket.exists():
            raise SystemExit(f"FEHLER Pocket-Binary fehlt: {pocket} (Installation: README, Lokale TTS-Provider)")
        hf=root/"models"/"hf"
        if not hf.exists() or not any(hf.rglob("*.safetensors")):
            raise SystemExit(f"FEHLER Pocket-Gewichte fehlen in {hf}: einmalig ohne Offline-Modus laden "
                             f"(HF_HOME={hf} {pocket} generate --language german --voice anna "
                             f"--text Test. --output-path /tmp/test.wav), danach laeuft Pocket offline")
        wav=pathlib.Path(str(out)+".wav")
        env=dict(os.environ, HF_HOME=str(root/"models"/"hf"), HF_HUB_OFFLINE="1")
        r=subprocess.run([str(pocket),"generate","--language","german","--voice",voice[7:],
                          "--text",text,"--output-path",str(wav)],
                         capture_output=True,text=True,env=env)
        if r.returncode or not wav.exists():
            raise SystemExit(f"FEHLER Pocket: {(r.stderr or r.stdout)[-500:]}")
        subprocess.run(["ffmpeg","-y","-v","error","-i",str(wav),"-ar","48000",
                        "-c:a","libmp3lame","-b:a","192k",str(out)],check=True)
        wav.unlink(missing_ok=True)
    else:
        subprocess.run(["/opt/hatch/bin/tts","speak","--text",text,"--voice",voice,"--language","de",
                        "--speed",str(speed),"--output",str(out)],check=True,capture_output=True,text=True)
    if not _probe_ok(out):
        out.unlink(missing_ok=True); raise SystemExit(f"FEHLER TTS lieferte kein gueltiges Audio fuer {k}")
    _write_sidecar(out,text,voice,speed)
    return out,False
if __name__=="__main__":
    text=sys.argv[1]; voice=sys.argv[2]
    p,cached=segment(text,voice,force="--force" in sys.argv)
    print(json.dumps({"segment":str(p),"cache_hit":cached}))
