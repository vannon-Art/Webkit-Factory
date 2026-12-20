#!/usr/bin/env python3
"""Cache-basierte Komposition: Turns einzeln, Remix reproduzierbar, fail-closed."""
import hashlib, json, pathlib, re, subprocess, sys, time, wave
import numpy as np
sys.path.insert(0,str(pathlib.Path(__file__).parent))
from segment_cache import segment, CACHE
from audio_director import SPEAKER_PROFILES, ROOMS, validate
import licenses
from immersion import two_pass, qs
SR=48000; PROVIDER="ctts-v1"
def provenance_id(name,voice,speed,pitch,gain,text):
    # TTS-Cache (segment_cache.key) enthaelt voice|speed|text; pitch/gain sind deterministische
    # Nachbearbeitung des gecachten Segments und daher dokumentiert aus dem TTS-Cache ausgeschlossen,
    # aber Teil der Provenienz-Identitaet. pause/reaktion/pan sind Komposition, keine Segmentidentitaet.
    return hashlib.sha256(f"{PROVIDER}|{name}|{voice}|{speed}|{pitch}|{gain}|mp3|{text}".encode()).hexdigest()[:16]
def parse(path,cast):
    turns=[]
    for line in open(path,encoding="utf-8"):
        line=line.strip()
        if not line or re.fullmatch(r"\[(FX|BEAT):[^\]]+\]",line): continue
        name,text=line.split(":",1); name=name.strip(); text=text.strip()
        if name not in cast["speakers"]: raise SystemExit(f"FEHLER Sprecher {name}")
        if not cast["speakers"][name].get("voice"): raise SystemExit(f"FEHLER UNVERIFIED Sprecher {name}: keine Voice-ID, Produktion blockiert")
        ann=dict(re.findall(r"\[(tempo|pause|reaktion|pitch|gain|foley):([^\]]+)\]",text))
        text=re.sub(r"\[(tempo|pause|reaktion|pitch|gain|foley):[^\]]+\]\s*","",text).strip()
        # SICHERUNG fail-closed: keine Annotation darf in gesprochenen Text gelangen
        if "[" in text or "]" in text: raise SystemExit(f"FEHLER unbekannte/kaputte Annotation in: {text!r}")
        if not text: raise SystemExit(f"FEHLER leerer Turn bei {name}")
        turns.append((name,text,ann))
    return turns
def decode(p):
    r=subprocess.run(["ffmpeg","-v","error","-i",str(p),"-ac","1","-ar",str(SR),"-f","s16le","-"],capture_output=True)
    if r.returncode or len(r.stdout)<1000: raise SystemExit(f"FEHLER beschaedigtes Segment {p}")
    return np.frombuffer(r.stdout,dtype='<i2').astype(float)/32768
# --- Prosodie/Interaktion/Reaktionen (Regie pro Turn) ---
def reaction(kind):
    rng=np.random.default_rng(hash(kind)%9999)
    if kind=="atem":
        tt=np.arange(int(SR*0.6))/SR; x=rng.normal(0,1,len(tt))*np.sin(np.pi*np.arange(len(tt))/len(tt))**2*0.04
        return np.stack([x,x],axis=1)
    if kind=="seufzen":
        tt=np.arange(int(SR*0.9))/SR; f=220-80*tt; x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.sin(np.pi*np.arange(len(tt))/len(tt))*0.06
        n=rng.normal(0,1,len(tt))*np.sin(np.pi*np.arange(len(tt))/len(tt))*0.015
        return np.stack([x+n,x+n],axis=1)
    if kind=="lachen":
        out=np.zeros((int(SR*0.8),2))
        for k in range(4):
            tt=np.arange(int(SR*0.12))/SR; x=np.sin(2*np.pi*(300-k*30)*tt)*np.exp(-tt*18)*0.09
            s=int(k*0.18*SR); out[s:s+len(x),0]+=x; out[s:s+len(x),1]+=x
        return out
    if kind in ("schlucken","rae uspern","raeuspern"):
        tt=np.arange(int(SR*0.25))/SR; x=rng.normal(0,1,len(tt))*np.exp(-tt*25)*0.08
        return np.stack([x,x],axis=1)
    raise SystemExit(f"FEHLER unbekannte Reaktion {kind!r}")
SAMPLES=pathlib.Path(__file__).parent/"samples"
def load_foley(spec):
    """[foley:pack/datei.ogg@offset_s] - Lizenz-Check am Einsatzort, fail-closed.
    Offset relativ zum Turn-Start, Foley verschiebt den Dialog-Cursor nicht."""
    rel,_,off=spec.partition("@"); offset=float(off or 0)
    parts=pathlib.PurePosixPath(rel).parts
    if not parts or ".." in parts or rel.startswith("/"): raise SystemExit(f"FEHLER Foley-Pfad {spec!r}")
    licenses.assert_usable(parts[0])  # Pack- bzw. Dateiname, Lizenz am Einsatzort
    path=SAMPLES.joinpath(*parts)
    if len(parts)>1 and not path.exists():  # Pack-Layout: <pack>/Audio/<datei>
        path=SAMPLES/parts[0]/"Audio"/pathlib.Path(*parts[1:])
    if not path.exists(): raise SystemExit(f"FEHLER Foley-Datei fehlt: {rel}")
    audio=decode(path)
    return np.stack([audio,audio],axis=1),offset,{"foley":rel,"offset_s":offset,"datei":str(path.relative_to(SAMPLES))}
def build_manifest(turns):
    return {"cues":[{"figur":name,"pan":SPEAKER_PROFILES.get(name,{}).get("pan",0)} for name,_,_ in turns]}
def render(script,cast_path,out):
    t0=time.time(); cast=json.load(open(cast_path)); turns=parse(script,cast)
    v=validate(build_manifest(turns))  # Manifest-Validierung im Produktionspfad, fail-closed
    if not v["ok"]: raise SystemExit(f"FEHLER Manifest ungueltig: {v['fehler']}")
    segs=[]; synth=0; hits=0; prov=[]; cursor=0.0
    for i,(name,text,ann) in enumerate(turns):
        voice=cast["speakers"][name]["voice"]
        speed=int(ann.get("tempo",100)); pitch=float(ann.get("pitch",1.0)); gain=float(ann.get("gain",1.0))
        ident=provenance_id(name,voice,speed,pitch,gain,text)
        p,cached=segment(text,voice,speed=speed)
        # segment_cache key differs; provenance uses full identity, file never overwritten (force only new take file)
        audio=decode(p); synth+=0 if cached else 1; hits+=1 if cached else 0
        if pitch!=1.0 or gain!=1.0:
            import subprocess,tempfile,os
            fd,tmp=tempfile.mkstemp(suffix=".wav"); os.close(fd)
            subprocess.run(["ffmpeg","-v","error","-y","-i",str(p),"-af",f"rubberband=pitch={pitch},volume={gain}","-ar",str(SR),"-ac","1",tmp],check=True)
            audio=decode(tmp); os.unlink(tmp)
        pan=SPEAKER_PROFILES.get(name,{}).get("pan",0)
        stereo=np.stack([audio*(1-max(pan,0)*0.5),audio*(1+min(pan,0)*0.5)],axis=1)
        pause=float(ann.get("pause",0.35))
        start=max(cursor+pause,0)  # Mehrspur: negativer Offset = echte Ueberlappung
        segs.append((start,stereo)); cursor=start+len(stereo)/SR
        foley_info=None
        if "foley" in ann:
            fa,foff,foley_info=load_foley(ann["foley"]); segs.append((max(start+foff,0),fa))
        if "reaktion" in ann:
            kind,_,off=ann["reaktion"].partition("@"); r=reaction(kind)
            rstart=max(cursor+float(off or 0),0); segs.append((rstart,r))
            if float(off or 0)>=0: cursor=rstart+len(r)/SR
        prov.append({"segment_id":i,"cache_hash":ident,"sprecher":name,"stimme":voice,
                     "provider":PROVIDER,"text":text,"annotationen":ann,"start_s":round(start,3),"pan":pan,
                     "dauer_s":round(len(audio)/SR,2),"cache_hit":cached,"datei":p.name,"foley":foley_info})
    total=max(s+len(a)/SR for s,a in segs)+0.5; mix=np.zeros((int(total*SR),2))
    for start,a in segs:
        i=int(start*SR); mix[i:i+len(a)]+=a
    mix=np.clip(mix,-0.92,0.92)
    wav=str(pathlib.Path(out).with_suffix(".mix.wav"))
    with wave.open(wav,'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype('<i2').tobytes())
    tmp=str(pathlib.Path(out).with_suffix(".tmp.mp3"))
    m1,m2=two_pass(wav,tmp); q=qs(m2,dauer_s=len(mix)/SR)
    if q["gate"]!="gruen": raise SystemExit(f"FEHLER QS rot {q}")
    pathlib.Path(tmp).replace(out)  # erst nach QS, alte Revision bleibt bei Fehler
    rev={"revision":hashlib.sha256(json.dumps(prov,sort_keys=True).encode()).hexdigest()[:12],
         "segmente":prov,"synthetisiert":synth,"cache_treffer":hits,
         "render_s":round(time.time()-t0,1),"qs":q}
    pathlib.Path(str(out)+".revision.json").write_text(json.dumps(rev,ensure_ascii=False,indent=1))
    return rev
if __name__=="__main__":
    print(json.dumps(render(sys.argv[1],sys.argv[2],sys.argv[3]),ensure_ascii=False,indent=1))

