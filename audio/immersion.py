#!/usr/bin/env python3
"""Runtime contracts for hoerbuch_immersion. No extra deps: numpy+ffmpeg+PIL."""
import json, pathlib, re, subprocess, wave
import numpy as np

LEITMOTIFS = {  # 4-note DNA per character, Hz
 "Ich":[220,261.63,329.63,261.63], "System":[880,659.25,783.99,880],
 "Kim":[523.25,659.25,783.99,659.25], "Bruno":[146.83,146.83,220,196],
 "Horst":[174.61,220,174.61,146.83], "Leo":[392,493.88,587.33,493.88]}

def spectral_profile(wav_path):
    with wave.open(wav_path) as w:
        sr=w.getframerate(); n=w.getnframes(); ch=w.getnchannels()
        x=np.frombuffer(w.readframes(n),dtype='<i2').astype(float)/32768
    if ch>1: x=x.reshape(-1,ch).mean(1)
    spec=np.abs(np.fft.rfft(x*np.hanning(len(x)))); freqs=np.fft.rfftfreq(len(x),1/sr)
    def band(a,b):
        m=(freqs>=a)&(freqs<b); return float(np.sqrt(np.mean(spec[m]**2))+1e-9)
    mud,presence,sib=band(200,400),band(3000,5000),band(6000,9000)
    centroid=float((freqs*spec).sum()/(spec.sum()+1e-9))
    return {"centroid_hz":round(centroid), "mud_db":round(20*np.log10(mud/presence),1),
            "sib_db":round(20*np.log10(sib/presence),1),
            "eq":f"highpass=f=70,equalizer=f=300:width_type=o:width=1:g={-2 if mud>presence else 0},"
                  f"equalizer=f=3500:width_type=o:width=1:g={2 if centroid<1800 else 0},"
                  f"deesser=i={0.5 if sib>presence*0.8 else 0.3}:m=0.5:f=0.5"}

def measure(path):
    r=subprocess.run(["ffmpeg","-hide_banner","-i",path,"-af","loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json","-f","null","-"],
                     capture_output=True,text=True)
    m=re.search(r'\{\s*"input_i".*?\}',r.stderr,re.S); return json.loads(m.group(0))

def two_pass(inp,out,extra_af=""):
    m=measure(inp)
    af=(extra_af+"," if extra_af else "")+(
      f"loudnorm=I=-16:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
      f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    if float(m['input_i'])<-17: af+=f",volume={min(-16-float(m['input_i']),6):.1f}dB,alimiter=limit=0.89"
    subprocess.run(["ffmpeg","-y","-v","error","-i",inp,"-af",af,"-ar","48000","-c:a","libmp3lame","-b:a","192k",out],check=True)
    m2=measure(out)
    # Loudnorm (linear unmoeglich -> dynamisch) kann das Ziel verfehlen: tatsaechliche
    # Ausgangs-Lautheit (input_i der Messung an out) iterativ per Gain+Limiter korrigieren.
    for _ in range(3):
        abweichung=-16.0-float(m2['input_i'])
        if abs(abweichung)<=0.4: break
        tmp=str(out)+".korrektur.mp3"
        gain=max(-12.0,min(12.0,abweichung))
        subprocess.run(["ffmpeg","-y","-v","error","-i",out,"-af",
                        f"volume={gain:.2f}dB,alimiter=limit=0.89",
                        "-ar","48000","-c:a","libmp3lame","-b:a","192k",tmp],check=True)
        pathlib.Path(tmp).replace(out); m2=measure(out)
    return m,m2

def qs(m,dauer_s=None):
    # m ist measure(out): input_* ist die tatsaechliche Lautheit der Datei,
    # output_* nur Loudnorms Vorhersage einer weiteren Normalisierung - kein Gate-Wert.
    kurz=dauer_s is not None and dauer_s<30
    checks={"lufs_-16±1":abs(float(m['input_i'])+16)<=1,"tp<=-1":float(m['input_tp'])<=-1,
            "lra_2_11":True if kurz else 2<=float(m['input_lra'])<=11}
    return {"checks":checks,"gate":"gruen" if all(checks.values()) else "rot","measured":m}
