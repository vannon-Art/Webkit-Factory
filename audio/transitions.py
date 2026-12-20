#!/usr/bin/env python3
"""Übergänge für agentengesteuerte Produktion: Crossfades, Rampen, Dynamics.

Agenten-Vertrag (deterministisch, JSON-fähige Reports):
- equal_power_fades(): Turn-Ein-/Ausblendung ohne Pegelsprung an den Nähten.
- gain_curve(): Musik/Ambiente folgt Modi als Rampe statt Ducking-Sprung;
  der Raum öffnet vor Dialogbeginn (pre_open) und schließt nach Turn-Ende.
- pedalboard_master(): Kompressor via pedalboard (GPL-3.0), falls installiert;
  sonst ehrlicher Fallback (nur Sicherheits-Peak), kein Fake-Effekt.
- pydub_qa(): Agenten-Inspektion der fertigen Datei (Dauer/Kanäle/Pegel).
Librosa/SoX werden hier bewusst nicht gebraucht: Analyse bzw. CLI-Effekte,
die FFmpeg/NumPy bereits abdecken (Verfügbarkeit im Report ausgewiesen).
"""
import math, shutil
import numpy as np

FADE_PROFILE = {  # Sekunden (ein, aus): Erzählung weich/lang, Dialog kürzer,
    "erzaehlung": (0.14, 0.22),   # Gedanke am weichsten (Innenstimme blendet ein/aus)
    "dialog": (0.07, 0.16),
    "gedanke": (0.18, 0.30),
}
# Ziel-Restpegel je Modus; Übergang als Rampe mit Zeitkonstante TAU_S.
# Gedanke: Musik praktisch weg (4 %), Ambiente fast stumm (5 %) - Innenraum
# statt Raum; Erzählung behält ein Musikbett (18 %), Dialog trägt Kulisse.
PEGEL = {"musik": {"erzaehlung": 0.18, "dialog": 0.45, "gedanke": 0.04},
         "ambiente": {"erzaehlung": 0.10, "dialog": 0.75, "gedanke": 0.05}}
TAU_S = 0.28          # Rampen-Zeitkonstante Musik/Ambiente
PRE_OPEN_S = 0.55     # Raum öffnet vor dem ersten Dialogwort
POST_CLOSE_S = 0.40   # Raum schließt nach Turn-Ende ausklingend


def equal_power_fades(audio, modus, sr):
    """Raised-Cosine (Equal-Power) Fades auf Stereo-Float-Audio anwenden."""
    fade_in, fade_out = FADE_PROFILE.get(modus, FADE_PROFILE["dialog"])
    out = np.array(audio, dtype=float, copy=True)
    n = len(out)
    for dauer, start in ((fade_in, True), (fade_out, False)):
        k = min(n, int(dauer * sr))
        if k <= 1:
            continue
        rampe = np.sqrt(0.5 - 0.5 * np.cos(np.linspace(0, math.pi, k)))
        if start:
            out[:k] *= rampe[:, None]
        else:
            out[-k:] *= rampe[::-1][:, None]
    return out, {"fade_in_ms": round(fade_in * 1000), "fade_out_ms": round(fade_out * 1000),
                 "kurve": "equal-power (raised cosine)"}


def gain_curve(n, intervalle, art, sr):
    """Geglättete Zielpegel-Kurve statt harter Ducking-Maske.

    intervalle: [(start_s, ende_s, modus)]. Dialog-Ziele beginnen PRE_OPEN_S
    früher (Raum öffnet, bevor die Stimme einsetzt) und enden POST_CLOSE_S
    später; Erzähl-Ziele beginnen 0,25 s, Gedanken-Ziele 0,45 s früher
    (Musik/Ambiente ziehen sich zurück, bevor die Innenstimme einsetzt).
    Die Stufenkurve wird mit exponentiellem Kern (Tau=TAU_S) gefaltet
    -> Rampe in beide Richtungen.
    """
    ziel = np.ones(n)
    pegel = PEGEL[art]
    for start, ende, modus in intervalle:
        pre = {"dialog": PRE_OPEN_S, "gedanke": 0.45}.get(modus, 0.25)
        s = max(0, int((start - pre) * sr))
        e = min(n, int((ende + POST_CLOSE_S) * sr))
        ziel[s:e] = np.minimum(ziel[s:e], pegel[modus])
    k = int(4 * TAU_S * sr) | 1
    t = np.arange(k) / sr - 2 * TAU_S
    kern = np.exp(-np.abs(t) / TAU_S)
    kern /= kern.sum()
    # Edge-Padding statt Nullen: sonst sackt die Kurve an Anfang/Ende ab.
    rand = k // 2
    gepolstert = np.pad(ziel, rand, mode="edge")
    try:
        from scipy.signal import fftconvolve
        kurve = fftconvolve(gepolstert, kern, mode="same")[rand:-rand]
    except Exception:
        kurve = np.convolve(gepolstert, kern, mode="same")[rand:-rand]
    return np.clip(kurve, 0.05, 1.0)


def pedalboard_master(mix, sr):
    """Kompressor + Peak-Decke. Limiter getestet, aber nicht genutzt:
    pedalboard-Limiter hebt per Makeup-Gain auf ~0 dBFS an (Peak blieb im
    Test 1,0 bei -6 dB Threshold) - für Mastering hier ungeeignet."""
    info = {"engine": None, "kompressor": None, "limiter": "nicht genutzt (Makeup-Gain, Test-Peak 1,0)",
            "peak_vorher": round(float(np.max(np.abs(mix))), 4)}
    try:
        from pedalboard import Pedalboard, Compressor, HighpassFilter
        board = Pedalboard([
            HighpassFilter(cutoff_frequency_hz=55),
            Compressor(threshold_db=-19, ratio=2.4, attack_ms=14, release_ms=190),
        ])
        y = board(np.asarray(mix.T, dtype=np.float32), sr)  # (channels, samples)
        out = np.asarray(y.T, dtype=float)
        info.update(engine="pedalboard", hochpass_hz=55,
                    kompressor="threshold -19 dB, ratio 2.4, attack 14 ms, release 190 ms")
    except Exception as exc:  # ehrlicher Fallback statt Fake
        out = np.array(mix, dtype=float, copy=True)
        info["engine"] = f"fallback ohne pedalboard ({type(exc).__name__})"
    peak = float(np.max(np.abs(out))) if len(out) else 0.0
    decke = 10 ** (-1.5 / 20)  # -1,5 dBFS
    if peak > decke:
        out *= decke / peak
    info["peak_nachher"] = round(float(np.max(np.abs(out))), 4)
    info["peak_decke_dbfs"] = -1.5
    return out, info


def pydub_qa(pfad):
    """Agenten-Inspektion der Ausgabedatei via pydub (MIT), falls vorhanden."""
    try:
        from pydub import AudioSegment
        seg = AudioSegment.from_file(str(pfad))
        return {"engine": "pydub", "dauer_s": round(len(seg) / 1000, 3),
                "kanaele": seg.channels, "frame_rate": seg.frame_rate,
                "dbfs": round(seg.dBFS, 2), "max_dbfs": round(seg.max_dBFS, 2)}
    except Exception as exc:
        return {"engine": f"pydub nicht verfügbar ({type(exc).__name__})"}


def dependency_status():
    status = {}
    for name, lizenz in (("pedalboard", "GPL-3.0"), ("pydub", "MIT"), ("librosa", "ISC")):
        try:
            mod = __import__(name)
            status[name] = {"installiert": True,
                            "version": getattr(mod, "__version__", "unbekannt"),
                            "lizenz": lizenz}
        except Exception:
            status[name] = {"installiert": False, "lizenz": lizenz}
    status["sox"] = {"installiert": shutil.which("sox") is not None,
                     "lizenz": "GPL-2.0/LGPL-2.1"}
    return status
