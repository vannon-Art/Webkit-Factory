#!/usr/bin/env python3
"""Ambiente-Spur: persistente Szenenereignisse, unabhaengig von Dialogsegmenten."""
import numpy as np, wave, json, subprocess, sys, pathlib
sys.path.insert(0,str(pathlib.Path(__file__).parent))
from immersion import two_pass, qs
SR=48000
EVENTS=[ # Muse inszeniert: Start, Ende, Position, Pegel, Funktion
 {"quelle":"kuehlschrank","start":0,"ende":185,"pan":-0.6,"pegel":0.012},
 {"quelle":"radio_kueche","start":5,"ende":70,"pan":0.7,"pegel":0.02},
 {"quelle":"geschirr","start":30,"ende":34,"pan":0.4,"pegel":0.05},
 {"quelle":"flur_fern","start":90,"ende":120,"pan":-0.8,"pegel":0.015},
 {"quelle":"tv_nebenraum","start":125,"ende":175,"pan":0.85,"pegel":0.018}]
def build(dur=185):
    out=np.zeros((SR*dur,2)); rng=np.random.default_rng(9); t=np.arange(SR*dur)/SR
    for ev in EVENTS:
        s,e=int(ev["start"]*SR),min(len(out),int(ev["ende"]*SR)); n=e-s; tt=np.arange(n)/SR
        fade=np.minimum(1,np.minimum(tt/3,(ev["ende"]-ev["start"]-tt)/3+0.3))
        if ev["quelle"]=="kuehlschrank": sig=np.sin(2*np.pi*50*t[s:e])*ev["pegel"]*(0.8+0.2*np.sin(2*np.pi*0.1*tt))
        elif ev["quelle"] in ("radio_kueche","tv_nebenraum"):
            # bandbegrenztes Murmeln: modulierte Toene, keine Worte
            sig=sum(np.sin(2*np.pi*f*tt*(1+0.02*np.sin(2*np.pi*0.7*tt))) for f in [180,240,320])/3
            sig*=ev["pegel"]*(0.6+0.4*np.sin(2*np.pi*1.7*tt)**2)
        elif ev["quelle"]=="geschirr":
            sig=np.zeros(n)
            for k in range(5):
                ss=int(k*0.7*SR); m=min(n-ss,int(SR*0.3)); t2=np.arange(m)/SR
                sig[ss:ss+m]+=(np.sin(2*np.pi*2600*t2)+0.4*np.sin(2*np.pi*3900*t2))*np.exp(-t2*20)*ev["pegel"]
        else:
            sig=rng.normal(0,1,n)*ev["pegel"]*0.3; sig=np.convolve(sig,np.ones(200)/200,mode='same')*8
        sig*=fade; pan=ev["pan"]
        out[s:e,0]+=sig*(1-max(pan,0)*0.6); out[s:e,1]+=sig*(1+min(pan,0)*0.6)
    return np.clip(out,-0.92,0.92)
if __name__=="__main__":
    amb=build()
    with wave.open('/tmp/ambience.wav','wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((amb*32767).astype('<i2').tobytes())
    subprocess.run(["ffmpeg","-y","-v","error","-i",sys.argv[1],"-i","/tmp/ambience.wav","-filter_complex",
     "[0:a]asplit=2[voice][sc];[1:a]equalizer=f=3000:width_type=o:width=1:g=-3[amb];"
     "[amb][sc]sidechaincompress=threshold=0.02:ratio=6:attack=20:release=400[ducked];"
     "[voice][ducked]amix=inputs=2:duration=first:dropout_transition=0[out]",
     "-map","[out]","-c:a","pcm_s16le","/tmp/ab-mix.wav"],check=True)
    tmp=sys.argv[2]+".tmp.mp3"; m1,m2=two_pass("/tmp/ab-mix.wav",tmp); q=qs(m2)
    if q["gate"]!="gruen": raise SystemExit(f"FEHLER QS rot {q}")  # fail-closed, alte Datei bleibt
    pathlib.Path(tmp).replace(sys.argv[2])
    print(json.dumps({"events":EVENTS,"qs":q},ensure_ascii=False,indent=1))
