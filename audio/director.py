#!/usr/bin/env python3
"""Auto-Regie-Director: Pipeline ordnet selbst Foley/Musik/Ambiente zu.

Eingabe: Skript (Sprecher: Text, [BEAT:name:intensitaet] als eigene Zeile) + Szene.
'Erzähler:'/'Erzaehler:' = Erzählung (Zentrum, trocken/nah, kein Raum, Musik stark
geduckt, Ambiente fast stumm, kein Foley); 'Name (Gedanke):' = Gedanke derselben
Figur (Zentrum, trocken, nah und leiser als Dialog, kein Raum, Musik praktisch
weg, Ambiente fast stumm, weichste Fades - Innenstimme statt Raum); alle anderen
Sprecher = Dialog im Raum (Pan je Figur, leichter Raum-Echo-Anteil, Ambiente
hörbar). Der Sprechername wird vom Parser abgetrennt und nie an TTS übergeben.
Betonungs-Markup im Turn-Text: *Wort* (sanft: Pedalboard PitchShift
+0,7 Halbton, Gain +1,0 dB, Mini-Pause 0,05 s davor) oder **Wort** (stark:
+1,5 Halbton, Gain +2,0 dB, Mini-Pause 0,12 s davor) = Segment-Trennung an
der Wortgrenze; keine Mini-Pause, wenn das betonte Segment das erste Segment
des Turns ist. FFmpeg rubberband ist Fallback, wenn Pedalboard fehlt.
Markup wird nie an TTS uebergeben, unbalanciertes
Markup ist fail-closed. Keine echte TTS-Prosodie: Regie nach der Synthese.
'[FX:funk]' und '[FX:auftritt:Name]' sind choreografierte Auftritte: Niemand
spawnt - Figuren betreten die Szene hörbar (Tür, annähernde Schritte als CC0-
Foley mit Pan-/Gain-Rampe bis zur Dialog-Position, Tür schließt, Stoff beim
Stehenbleiben; Funk als Klick-Sample + synthetisches Rauschband/Piep).
Der Director entscheidet selbst (kein manuelles Draufhauen):
 1. Keyword-Matching Deutsch -> Sample-Katalog (Dateinamen), Lizenz-Gate CC0 fail-closed.
 2. Beat-Raster: BPM je Szene, Turn-Starts auf Beat-, Story-Beats auf Taktgrenzen quantisiert.
 3. Musik-Bett synthetisch (Akkordfolge + Bass-Puls auf Beats + Leitmotiv-Arpeggio),
    Intensitaet folgt den Story-Beats, Sidechain-Ducking unter der Stimme.
 4. Ambiente-Kulisse in Schichten: Hintergrund-Gespraeche als gefilterte,
    unverstaendliche Murmel-Stimmen (synthetisch, keine Worte/TTS), Markt-/
    Raum-Geraeusche als CC0-Sample-Ereignisse aus dem Katalog (Lizenz-Gate),
    breite Stereo-Raumschicht (synthetisch). Unter Dialog geduckt (Rest 75 %),
    unter Erzaehlung fast stumm (Rest 10 %), in Pausen/Intro voll hoerbar.
 5. Katalog-Luecken -> Sample-Anfrage-Liste (JSON), keine erfundenen Downloads.
Ausgabe: MP3 exakt Ziel-Dauer + Report-JSON (Samples, Raster, Messwerte, Luecken).
"""
import argparse, hashlib, json, math, pathlib, re, subprocess, sys, time, wave
import numpy as np
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from segment_cache import segment
from audio_director import SPEAKER_PROFILES
from compose import decode, reaction
import licenses
from immersion import two_pass, qs
from transitions import (equal_power_fades, gain_curve, pedalboard_master,
                         pydub_qa, dependency_status, TAU_S, PRE_OPEN_S)

SR = 48000
ROOT = pathlib.Path(__file__).parent
SAMPLES = ROOT / "samples"

# --- Szenen-Profile: die Regie-Entscheidungen je Ort, nicht je Sample ---
SCENES = {
 "archiv-nacht": {"bpm": 84, "ambiente": "raum", "tonart": "d-moll",
   "akkorde": [[146.83, 174.61, 220.0], [116.54, 146.83, 174.61],
               [130.81, 164.81, 196.0], [110.0, 130.81, 164.81]],
   "musik_pegel": 0.16, "ambiente_pegel": 0.010, "foley_pegel": 0.30},
 "markt-tag": {"bpm": 104, "ambiente": "markt", "tonart": "G-dur",
   "akkorde": [[196.0, 246.94, 293.66], [164.81, 196.0, 246.94],
               [174.61, 220.0, 261.63], [146.83, 220.0, 293.66]],
   "musik_pegel": 0.15, "ambiente_pegel": 0.016, "foley_pegel": 0.30},
 "sturm-delta": {"bpm": 96, "ambiente": "sturm", "tonart": "a-moll",
   "akkorde": [[110.0, 130.81, 164.81], [87.31, 110.0, 130.81],
               [98.0, 123.47, 146.83], [82.41, 98.0, 123.47]],
   "musik_pegel": 0.18, "ambiente_pegel": 0.022, "foley_pegel": 0.32},
}

# --- Lexikon: deutsches Stichwort im Dialog -> englische Sample-Staemme im Katalog.
# Kein Treffer im Katalog = Luecke -> Sample-Anfrage, kein Fake-Ersatz. ---
LEXIKON = {
 "buch": ["book"], "seite": ["bookflip"], "seiten": ["bookflip"],
 "tür": ["door"], "tor": ["door"], "schlüssel": ["metallatch", "metalclick"],
 "schloss": ["metallatch"], "schritte": ["footstep"], "schritt": ["footstep"],
 "holz": ["footstep_wood", "impactwood"], "stein": ["footstep_concrete"],
 "münzen": ["handlecoins"], "münze": ["handlecoins"], "geld": ["handlecoins"],
 "glocke": ["impactbell", "bong"], "glas": ["impactglass", "glass"],
 "stoff": ["cloth"], "mantel": ["cloth"], "knarren": ["creak"], "knarrt": ["creak"],
 "messer": ["drawknife", "knifeslice"], "kiste": ["impactwood", "drop"],
 "sack": ["dropsoft", "impactsoft"], "säcke": ["dropsoft", "impactsoft"], "korn": ["impactsoft"], "topf": ["metalpot"],
 "uhr": ["tick"], "ticken": ["tick"], "kette": ["belt", "metalclick"],
 "leder": ["dropleather", "handlesmallleather"], "planke": ["impactplank"],
 "regen": ["rain"], "donner": ["thunder"], "wind": ["wind"],
 "menge": ["crowd"], "leute": ["crowd"], "vogel": ["bird"],
 "wasser": ["water", "splash"], "fluss": ["water"], "feuer": ["fire"],
 "pferd": ["horse"], "hund": ["dog"], "katze": ["cat"], "papier": ["paper"],
}
# Ambiente-Bedarf je Szene: was der Katalog nicht hat, wird angefragt statt gefaelscht
# Mehrdeutige Stichwoerter: Erwaehnung ist keine Handlung. "Zeugen beider
# Seiten" darf kein Buch-Flip ausloesen (v5-Fehlgriff); Seite/Seiten zaehlt
# nur mit Buch-/Blaetter-Kontext im selben Satz.
FOLEY_KONTEXT = {
 "seite": {"buch", "blatt", "blättern", "blaettern", "umschlagen",
           "aufschlagen", "liest", "lesen", "gelesen"},
 "seiten": {"buch", "blatt", "blättern", "blaettern", "umschlagen",
            "aufschlagen", "liest", "lesen", "gelesen"},
}

def foley_erlaubt(wort, woerter):
    """True, wenn das Stichwort im Satzkontext eine hoerbare Handlung ist."""
    kontext = FOLEY_KONTEXT.get(wort)
    return kontext is None or bool(kontext & set(woerter))

AMBIENTE_BEDARF = {"raum": ["clock ticking room tone", "distant rain on window"],
                   "markt": ["market crowd murmur loop", "birds morning"],
                   "sturm": ["rain heavy loop", "thunder distant", "wind gusts"]}

def katalog():
    """Alle Samples mit Pack; nutzbar nur bei CC0-Nachweis im Pack (Lizenz-Gate)."""
    stand = licenses.check()
    eintraege = []
    for p in sorted(SAMPLES.rglob("*.ogg")):
        rel = p.relative_to(SAMPLES)
        pack = rel.parts[0] if len(rel.parts) > 1 else rel.name
        eintraege.append({"pfad": str(rel), "pack": pack, "name": p.stem.lower(),
                          "nutzbar": pack in stand["nutzbar_cc0"]})
    return eintraege

def finde_sample(staemme, kat, benutzt):
    """Bestes Keyword-Matching: Stamm im Dateinamen, CC0, moeglichst keine Wiederholung."""
    treffer = []
    for rang, stamm in enumerate(staemme):
        s = stamm.replace("_", "")
        for e in kat:
            if e["nutzbar"] and s in e["name"].replace("_", ""):
                treffer.append((rang, benutzt.count(e["pfad"]), e))
    if not treffer:
        return None
    treffer.sort(key=lambda t: (t[0], t[1], t[2]["pfad"]))
    return treffer[0][2]

ERZAEHLER_NAMEN = {"Erzähler", "Erzaehler"}

# --- Betonungs-Markup: *Wort* / **Wort** im Turn-Text ---
# TTS (Legacy/Piper/Pocket) kann keine Wortbetonung (kein SSML/Prosodie-
# Parameter), also Regie nach der Synthese: Turn an der Wortgrenze in
# Segmente trennen, betontes Segment einzeln synthetisieren und mit
# heruntergeladener Dependency bearbeiten (Pedalboard PitchShift, GPL-3.0,
# in .venv-tts; FFmpeg rubberband als Fallback ohne Pedalboard).
# Zwei echte Stufen: *Wort* sanft, **Wort** stark. Die Mini-Pause entfaellt,
# wenn das betonte Segment das erste Segment des Turns ist (keine Pause vor
# dem ersten Wort); der Report zeigt je Betonung die real angewendeten Werte.
BETONUNG_STUFEN = {
    "*": {"stufe": "sanft", "pitch_halbton": 0.7, "gain_db": 1.0,
          "mini_pause_s": 0.05},
    "**": {"stufe": "stark", "pitch_halbton": 1.5, "gain_db": 2.0,
           "mini_pause_s": 0.12},
}
BETONUNG_RE = re.compile(r"\*\*([^*]+)\*\*|\*([^*]+)\*")

def parse_betonung(satz):
    """Markup -> (sauberer Text, Segmente, Betonungen). Fail-closed bei
    unbalanciertem/leerem Markup: ein Stern darf nie still an TTS gehen
    oder als Literal vorgelesen werden."""
    segmente, betonungen, cursor = [], [], 0
    for m in BETONUNG_RE.finditer(satz):
        if m.start() > cursor:
            segmente.append({"text": satz[cursor:m.start()], "betont": False})
        wort = (m.group(1) or m.group(2)).strip()
        if not wort or not re.search(r"[\wÄÖÜäöüß]", wort):
            raise SystemExit(f"FEHLER leeres Betonungs-Markup in {satz!r}")
        markup = "**" if m.group(1) else "*"
        segmente.append({"text": wort, "betont": True, "markup": markup})
        betonungen.append({"wort": wort.strip(".,;:!?"),
                           "markup": markup,
                           "stufe": BETONUNG_STUFEN[markup]["stufe"]})
        cursor = m.end()
    if cursor < len(satz):
        segmente.append({"text": satz[cursor:], "betont": False})
    if any("*" in seg["text"] for seg in segmente):
        raise SystemExit(f"FEHLER unbalanciertes Betonungs-Markup in {satz!r}")
    if not segmente:
        segmente = [{"text": satz, "betont": False}]
    sauber = "".join(seg["text"] for seg in segmente)
    # Segment-Texte fuer TTS normalisieren: fuehrendes Satzzeichen eines
    # Folgesegments (z. B. ", wenn ...") faellt weg, die Segmentgrenze
    # selbst ist die Pause; reine Satzzeichen-Segmente entfallen.
    normalisiert = []
    for seg in segmente:
        text = seg["text"].strip()
        if not seg["betont"]:
            text = text.lstrip(",;:").strip()
        if text and re.search(r"[\wÄÖÜäöüß]", text):
            normalisiert.append({"text": text, "betont": seg["betont"],
                                 "markup": seg.get("markup")})
    return sauber, normalisiert, betonungen

def _betonung_pitch(audio, halbton, engine="auto"):
    """Pitch um `halbton` Halbtoene (Stufe sanft 0,7 / stark 1,5), Dauer
    unveraendert. Pedalboard zuerst (heruntergeladene Dependency), FFmpeg
    rubberband als Fallback. Beide weg = fail-closed statt still unbetont
    ausliefern."""
    fehler = []
    if engine in ("auto", "pedalboard"):
        try:
            from pedalboard import Pedalboard, PitchShift
            y = Pedalboard([PitchShift(semitones=halbton)])(
                np.asarray(audio, dtype=np.float32).reshape(1, -1), SR)
            return np.asarray(y, dtype=float).reshape(-1), "pedalboard PitchShift"
        except Exception as exc:
            fehler.append(f"pedalboard: {type(exc).__name__}")
            if engine == "pedalboard":
                raise SystemExit(f"FEHLER Betonung Pedalboard nicht verfuegbar: {exc}")
    if engine in ("auto", "ffmpeg"):
        pitch = 2 ** (halbton / 12)
        r = subprocess.run(
            ["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1",
             "-i", "-", "-af", f"rubberband=pitch={pitch:.6f}", "-f", "f32le", "-"],
            input=np.asarray(audio, dtype="<f4").tobytes(), capture_output=True)
        y = np.frombuffer(r.stdout, dtype="<f4").astype(float)
        if r.returncode == 0 and len(y) >= len(audio) // 2:
            return y, "ffmpeg rubberband (Fallback)"
        fehler.append(f"ffmpeg rubberband rc={r.returncode}")
    raise SystemExit(f"FEHLER Betonung ohne Pitch-Engine ({'; '.join(fehler)})")

def betonung_audio(audio, markup="*", engine="auto"):
    """Betontes Segment je Markup-Stufe: *Wort* sanft (+0,7 Halbton,
    +1,0 dB), **Wort** stark (+1,5 Halbton, +2,0 dB); Peak-Decke 0,98,
    effektiver Gain im Report, falls die Decke greift. Unbekanntes Markup
    ist fail-closed. Die Mini-Pause davor setzt synthetisiere_turn (Stufe
    bzw. 0 als erstes Segment des Turns) und traegt sie real in info ein."""
    if markup not in BETONUNG_STUFEN:
        raise SystemExit(f"FEHLER unbekanntes Betonungs-Markup {markup!r}")
    stufe = BETONUNG_STUFEN[markup]
    y, engine_name = _betonung_pitch(audio, stufe["pitch_halbton"], engine=engine)
    peak_vorher = float(np.max(np.abs(y))) if len(y) else 0.0
    y = y * (10 ** (stufe["gain_db"] / 20))
    peak = float(np.max(np.abs(y))) if len(y) else 0.0
    gain_effektiv = stufe["gain_db"]
    if peak > 0.98:
        y *= 0.98 / peak
        gain_effektiv = round(20 * math.log10(0.98 / peak_vorher), 2) if peak_vorher else 0.0
        peak = 0.98
    return y, {"engine": engine_name, "markup": markup, "stufe": stufe["stufe"],
               "pitch_halbton": stufe["pitch_halbton"],
               "gain_db_ziel": stufe["gain_db"], "gain_db_effektiv": gain_effektiv,
               "peak_vorher": round(peak_vorher, 4), "peak_nachher": round(peak, 4)}

def _trim_silence(audio, schwelle=0.012, rand_s=0.03):
    """TTS-Segment-Raender kuerzen, sonst klingt Segment-Trennung abgehackt
    mit doppelten Pausen an jeder Grenze."""
    idx = np.flatnonzero(np.abs(audio) > schwelle)
    if len(idx) == 0:
        return audio
    rand = int(rand_s * SR)
    return audio[max(0, idx[0] - rand):min(len(audio), idx[-1] + rand)]

def synthetisiere_turn(ev):
    """Turn-Audio; ohne Betonung ein Segment wie bisher, mit Betonung
    Segment-Trennung: jedes Teilstueck einzeln synthetisiert (Cache je
    Segment), betontes mit Pitch/Gain je Stufe (* sanft, ** stark) und
    Mini-Pause davor (sanft 0,05 s, stark 0,12 s) - ausser als erstes
    Segment des Turns, da gibt es keine Pause vor dem ersten Wort.
    10-ms-Kanten-Fades gegen Klicks an den Naehten."""
    if not ev.get("betonungen"):
        p, cached = segment(ev["text"], ev["voice"], speed=95)
        return decode(p), (0 if cached else 1), (1 if cached else 0), []
    teile, segment_report, synth, hits, offset = [], [], 0, 0, 0.0
    for seg_idx, seg in enumerate(ev["segmente"]):
        p, cached = segment(seg["text"], ev["voice"], speed=95)
        synth += 0 if cached else 1; hits += 1 if cached else 0
        audio = _trim_silence(decode(p))
        info = None
        if seg["betont"]:
            markup = seg.get("markup")
            if markup not in BETONUNG_STUFEN:
                raise SystemExit(f"FEHLER betontes Segment ohne gueltiges "
                                 f"Markup: {seg!r}")
            pause_s = (0.0 if seg_idx == 0
                       else BETONUNG_STUFEN[markup]["mini_pause_s"])
            if pause_s > 0:
                teile.append(np.zeros(int(pause_s * SR))); offset += pause_s
            audio, info = betonung_audio(audio, markup=markup)
            info["mini_pause_davor_s"] = pause_s
        fade = min(int(0.01 * SR), len(audio) // 2)
        if fade > 0:
            rampe = np.linspace(0, 1, fade)
            audio = np.array(audio, dtype=float, copy=True)
            audio[:fade] *= rampe; audio[-fade:] *= rampe[::-1]
        segment_report.append({"text": seg["text"], "betont": seg["betont"],
                               "markup": seg.get("markup"),
                               "start_offset_s": round(offset, 3),
                               "dauer_s": round(len(audio) / SR, 3),
                               "cache_hit": cached, "betonung": info})
        teile.append(audio); offset += len(audio) / SR
    return np.concatenate(teile), synth, hits, segment_report

def parse_skript(text, cast):
    """Turns + Story-Beats; unbekannte Annotation/Sprecher fail-closed wie compose.py.

    Sprechername und Text werden hier getrennt; nur der Text geht an TTS,
    Namen werden also nie vorgelesen. Erzähler-Zeilen bekommen modus='erzaehlung',
    'Name (Gedanke):' modus='gedanke' (gleiche Figur/Stimme, eigene Akustik),
    alle anderen modus='dialog'. [FX:funk]/[FX:auftritt:Name] sind eigene
    Ereignisse (hörbarer Auftritt statt Spawn), unbekanntes FX fail-closed."""

    ereignisse = []
    for line in text.splitlines():
        line = line.strip()
        if not line:
            continue
        m = re.fullmatch(r"\[BEAT:([\w-]+):([\d.]+)\]", line)
        if m:
            ereignisse.append({"typ": "beat", "name": m.group(1),
                               "intensitaet": min(max(float(m.group(2)), 0.0), 1.0)})
            continue
        m = re.fullmatch(r"\[PAUSE:([\d.]+)\]", line)
        if m:
            ereignisse.append({"typ": "pause", "dauer_s": min(max(float(m.group(1)),0.0),3.0)})
            continue
        m = re.fullmatch(r"\[REAKTION:([\wÄÖÜäöüß-]+):(atem|seufzen|lachen|schlucken|raeuspern)\]", line)
        if m:
            if m.group(1) not in cast["speakers"]:
                raise SystemExit(f"FEHLER Reaktion Sprecher {m.group(1)}")
            ereignisse.append({"typ": "reaktion", "sprecher": m.group(1), "art": m.group(2)})
            continue
        m = re.fullmatch(r"\[FX:(funk|auftritt)(?::([\wÄÖÜäöüß-]+))?\]", line)
        if m:
            art, wer = m.group(1), m.group(2)
            if art == "auftritt" and wer not in cast["speakers"]:
                raise SystemExit(f"FEHLER FX-Auftritt Sprecher {wer}")
            if art == "funk" and wer:
                raise SystemExit("FEHLER FX funk ohne Sprecher-Argument")
            ereignisse.append({"typ": "fx", "art": art, "sprecher": wer})
            continue
        if line.startswith("[FX"):
            raise SystemExit(f"FEHLER unbekanntes FX (nur [FX:funk]/[FX:auftritt:Name]): {line!r}")
        if ":" not in line:
            raise SystemExit(f"FEHLER Zeile ohne Sprecher: {line!r}")
        name, satz = line.split(":", 1)
        name, satz = name.strip(), satz.strip()
        gedanke = re.fullmatch(r"([\wÄÖÜäöüß-]+)\s*\(Gedanke\)", name)
        if gedanke:
            name, modus = gedanke.group(1), "gedanke"
        elif name == "Gedanke":
            modus = "gedanke"
        else:
            modus = "erzaehlung" if name in ERZAEHLER_NAMEN else "dialog"
        if modus == "erzaehlung":
            name = "Erzähler"
            # Eigene Erzähler-Stimme im Cast hat Vorrang; sonst Shinons Stimme als
            # trockene Erzählstimme (kein erfundener Cast-Eintrag, im Report ausgewiesen).
            voice = (cast["speakers"].get("Erzähler", {}).get("voice")
                     or cast["speakers"].get("Shinon", {}).get("voice"))
            if not voice:
                raise SystemExit("FEHLER Erzähler ohne Voice-ID: Produktion blockiert")
        else:
            if name not in cast["speakers"]:
                raise SystemExit(f"FEHLER Sprecher {name}")
            voice = cast["speakers"][name].get("voice")
            if not voice:
                raise SystemExit(f"FEHLER UNVERIFIED Sprecher {name}: Produktion blockiert")
        if "[" in satz or "]" in satz:
            raise SystemExit(f"FEHLER Annotation im Director-Skript nicht erlaubt: {satz!r}")
        if not satz:
            raise SystemExit(f"FEHLER leerer Turn bei {name}")
        sauber, segmente, betonungen = parse_betonung(satz)
        ereignisse.append({"typ": "turn", "sprecher": name, "text": sauber,
                           "text_markup": satz, "segmente": segmente,
                           "betonungen": betonungen,
                           "modus": modus, "voice": voice})
    if not any(e["typ"] == "turn" for e in ereignisse):
        raise SystemExit("FEHLER Skript ohne Turns")
    return ereignisse

def dauer_turn_voice(audio):
    return len(audio) / SR

def quantisiere(t, raster):
    return math.ceil(t / raster - 1e-9) * raster

def stimme_stereo(audio, modus, pan):
    """Akustische Trennung Erzählung/Gedanke/Dialog.

    Erzählung: Zentrum (Pan 0), trocken/nah (Gain 1.06), kein Raumanteil.
    Gedanke: Zentrum, trocken, nah aber leiser (Gain 0.88), kein Raumanteil -
    Innenstimme derselben Figur; Musik/Ambiente ziehen sich fast ganz zurück
    (transitions.PEGEL gedanke 4 %/5 %), Fades am weichsten.
    Dialog: Pan je Figur, Gain 0.94, leichter Raum als zwei tiefpassgefilterte,
    verzögerte Mischungen (70/140 ms, Pegel 0.16/0.08, Pan gespiegelt)."""
    if modus == "erzaehlung":
        return np.stack([audio * 1.06, audio * 1.06], axis=1)
    if modus == "gedanke":
        return np.stack([audio * 0.88, audio * 0.88], axis=1)
    links_w, rechts_w = 1 - max(pan, 0) * 0.5, 1 + min(pan, 0) * 0.5
    tail = int(0.18 * SR)
    stereo = np.zeros((len(audio) + tail, 2))
    stereo[:len(audio), 0] += audio * 0.94 * links_w
    stereo[:len(audio), 1] += audio * 0.94 * rechts_w
    kern = np.ones(24) / 24  # einfacher Tiefpass: Raum klingt dumpfer als Direktstimme
    dumpf = np.convolve(audio, kern, mode="same")
    for delay_s, pegel in ((0.07, 0.16), (0.14, 0.08)):
        d = int(delay_s * SR)
        stereo[d:d + len(audio), 0] += dumpf * pegel * rechts_w
        stereo[d:d + len(audio), 1] += dumpf * pegel * links_w
    return stereo

def musik_bett(szene, dauer, beat_s, beat_kurve, bogen=None):
    """Pad-Akkorde je Takt + Bass auf Beat 1/3 + Arpeggio; Intensitaet aus Story-Beats."""
    n = int(dauer * SR); t = np.arange(n) / SR
    takt_s = beat_s * 4
    intens = np.interp(t, [p[0] for p in beat_kurve], [p[1] for p in beat_kurve])
    links = np.zeros(n); rechts = np.zeros(n)
    for takt in range(math.ceil(dauer / takt_s)):
        akkord = szene["akkorde"][takt % len(szene["akkorde"])]
        s, e = int(takt * takt_s * SR), min(n, int((takt + 1) * takt_s * SR))
        tt = t[s:e] - takt * takt_s
        huelle = np.minimum(1, tt / 0.8) * np.minimum(1, np.maximum(0, (takt_s - tt) / 0.8))
        for i, f in enumerate(akkord):
            ton = (np.sin(2 * np.pi * f * tt) + 0.35 * np.sin(2 * np.pi * 2 * f * tt)
                   + 0.12 * np.sin(2 * np.pi * 3 * f * tt))
            pan = [-0.35, 0.0, 0.35][i % 3]
            links[s:e] += ton * huelle * (1 - max(pan, 0) * 0.5) / 3
            rechts[s:e] += ton * huelle * (1 + min(pan, 0) * 0.5) / 3
        # Bass-Puls exakt auf Beat 1 und 3 des Takts
        for beat in (0, 2):
            bs = int((takt * takt_s + beat * beat_s) * SR)
            bl = min(n - bs, int(beat_s * 1.8 * SR))
            if bl <= 0:
                continue
            bt = np.arange(bl) / SR
            bass = np.sin(2 * np.pi * (akkord[0] / 2) * bt) * np.exp(-bt * 3.2)
            links[bs:bs + bl] += bass * 0.55; rechts[bs:bs + bl] += bass * 0.55
        # Arpeggio auf jedem Beat, Lautstaerke folgt Intensitaet (spaeter skaliert)
        for beat in range(4):
            bs = int((takt * takt_s + beat * beat_s) * SR)
            bl = min(n - bs, int(beat_s * 0.95 * SR))
            if bl <= 0:
                continue
            bt = np.arange(bl) / SR
            f = akkord[beat % len(akkord)] * 2
            pluck = (np.sin(2 * np.pi * f * bt) + 0.3 * np.sin(2 * np.pi * 2 * f * bt)) * np.exp(-bt * 6)
            pan = -0.4 + 0.27 * beat
            links[bs:bs + bl] += pluck * 0.22 * (1 - max(pan, 0) * 0.5)
            rechts[bs:bs + bl] += pluck * 0.22 * (1 + min(pan, 0) * 0.5)
    # Story-Beat-Akzent: tiefer Puls exakt auf der Taktgrenze
    for zeit, wert in beat_kurve[1:]:
        bs = int(zeit * SR); bl = min(n - bs, int(0.7 * SR))
        if bl <= 0:
            continue
        bt = np.arange(bl) / SR
        thump = np.sin(2 * np.pi * 55 * bt) * np.exp(-bt * 7) * (0.25 + 0.55 * wert)
        links[bs:bs + bl] += thump; rechts[bs:bs + bl] += thump
    # Musik-Bogen: Intro-Motiv -> Steigerung -> Drop/Stille vor Entscheidung -> Aufloesung.
    # bogen: [{name, start_s, intensitaet}]; Multiplikator als weiche Kurve, kein Schalter.
    bogen_mult = np.ones(n); bogen_info = []
    for punkt in (bogen or []):
        name, start = punkt["name"], punkt["start_s"]
        if name == "intro":
            # Motiv traegt allein: Pegel moderat, Arpeggio bleibt hoerbar (Ducking spaeter)
            ziel, fenster = 0.85, (start, start + takt_s)
        elif name in ("konflikt", "steigerung"):
            ziel, fenster = 1.35, (start, dauer)
        elif name == "entscheidung":
            ziel, fenster = 1.0, (start, dauer)
        elif name in ("aufloesung", "ende"):
            ziel, fenster = 0.75, (start, dauer)
        else:
            ziel, fenster = 1.0, (start, dauer)
        s_i, e_i = int(fenster[0]*SR), min(n, int(fenster[1]*SR))
        if e_i > s_i:
            rampe = np.minimum(1, np.arange(e_i-s_i)/SR/1.2)
            bogen_mult[s_i:e_i] = bogen_mult[s_i:e_i]*(1-rampe) + ziel*rampe
        bogen_info.append({"phase": name, "start_s": round(start,3), "ziel_mult": ziel})
        if name == "entscheidung":
            # Drop: Musik faellt 1.4s vor der Entscheidung fast auf Stille,
            # damit Atem/Zoegern und der Satz selbst den Moment tragen.
            d0, d1 = max(0,int((start-1.4)*SR)), min(n,int((start+0.25)*SR))
            if d1 > d0:
                tt = np.arange(d1-d0)/SR
                dip = 0.06 + 0.94*np.abs(np.linspace(-1,1,d1-d0))**2
                bogen_mult[d0:d1] *= dip
            bogen_info[-1]["drop"] = {"von_s": round(max(0,start-1.4),3),
                                      "bis_s": round(start+0.25,3), "min_mult": 0.06,
                                      "zweck": "Stille vor Entscheidung, Atem traegt"}
    # Leitmotiv: gleiche Tonfolge im Intro und in der Aufloesung (Wiedererkennung)
    motiv = [392.0, 493.88, 587.33, 493.88]
    for punkt in (bogen or []):
        if punkt["name"] not in ("intro", "aufloesung", "ende"):
            continue
        for i, f in enumerate(motiv):
            bs = int((punkt["start_s"] + i*beat_s) * SR)
            bl = min(n-bs, int(beat_s*1.6*SR))
            if bl <= 0: continue
            bt = np.arange(bl)/SR
            ton = (np.sin(2*np.pi*f*bt)+0.25*np.sin(2*np.pi*2*f*bt))*np.exp(-bt*2.2)*0.16
            pan = -0.2 + 0.13*i
            links[bs:bs+bl] += ton*(1-max(pan,0)*0.5)
            rechts[bs:bs+bl] += ton*(1+min(pan,0)*0.5)
    pegel = szene["musik_pegel"] * (0.45 + 0.85 * intens) * bogen_mult
    return np.stack([links * pegel, rechts * pegel], axis=1), bogen_info

# --- Ambiente-Kulisse: Schichten statt eines Rauschbetts ---
# Pegel als Ziel-RMS (linear) vor Ducking; Dialog-Rest 75 %, Erzaehlung 10 %
# (transitions.PEGEL). Markt-Gesamtziel ~0,052 RMS (-25,7 dBFS): hoerbare Kulisse
# unter dem Dialog, ohne ihn zu maskieren. Ehrlich getrennt: Murmel/Raum sind
# Synthese, Ereignis-Geraeusche sind echte CC0-Samples aus dem Katalog.
KULISSE = {
 "markt": {"murmel_stimmen": 6, "murmel_rms": 0.045, "raum_rms": 0.026,
           "sample_peak": 0.17, "ereignis_abstand_s": (2.4, 4.2)},
 "raum":  {"murmel_stimmen": 2, "murmel_rms": 0.011, "raum_rms": 0.014,
           "sample_peak": 0.07, "ereignis_abstand_s": (5.0, 8.0)},
 "sturm": {"murmel_stimmen": 0, "murmel_rms": 0.0, "raum_rms": 0.038,
           "sample_peak": 0.10, "ereignis_abstand_s": (4.0, 7.0)},
}
# Kulissen-Ereignisse: Typ -> Sample-Staemme im CC0-Katalog (Kenney-Packs).
# Kein Treffer = Ereignis faellt aus und wird als Luecke gemeldet, kein Fake.
KULISSEN_EREIGNISSE = {
 "markt": [("schritte", ["footstep_concrete", "footstep_wood"]),
           ("stoff", ["cloth"]), ("holz_kiste", ["impactwood_light"]),
           ("muenzen", ["handlecoins"]), ("schritte", ["footstep_concrete", "footstep_wood"]),
           ("knarren", ["creak"]), ("leder", ["handlesmallleather", "dropleather"]),
           ("metall_topf", ["metalpot", "metalclick"]),
           ("sack", ["impactsoft_medium"]), ("stoff", ["cloth"])],
 "raum": [("buch", ["bookflip", "bookplace"]), ("knarren", ["creak"]),
          ("stoff", ["cloth"]), ("schritte", ["footstep_wood"])],
 "sturm": [("knarren", ["creak"]), ("planke", ["impactplank"]),
           ("holz", ["impactwood_medium"]), ("kette", ["belt", "metalclick"])],
}

def _rms_db(x):
    rms = float(np.sqrt(np.mean(np.asarray(x, dtype=float) ** 2))) if len(x) else 0.0
    return round(20 * math.log10(rms), 2) if rms > 0 else None

def _auf_rms(x, ziel_rms):
    rms = float(np.sqrt(np.mean(np.asarray(x, dtype=float) ** 2))) if len(x) else 0.0
    return x * (ziel_rms / rms) if rms > 0 and ziel_rms > 0 else x * 0.0

def _bandpass(x, unten_hz, oben_hz):
    """FFT-Bandpass mit weichen Flanken: macht Murmel dumpf/unverstaendlich
    und Sample-Ereignisse zu ferner Kulisse statt Nah-Foley."""
    spektrum = np.fft.rfft(x)
    freqs = np.fft.rfftfreq(len(x), 1 / SR)
    def flanke(f, kante, breite):
        return 0.5 - 0.5 * np.cos(np.clip((f - (kante - breite)) / (2 * breite), 0, 1) * math.pi)
    maske = flanke(freqs, unten_hz, unten_hz * 0.6) * (1 - flanke(freqs, oben_hz, oben_hz * 0.5))
    return np.fft.irfft(spektrum * maske, n=len(x))

def _murmel_stimme(rng, dauer):
    """Eine ferne Stimme ohne Worte: Formant-Buzz + Atemrauschen, Silben- und
    Phrasen-Huelle, hart bandbegrenzt (220-980 Hz). Kein TTS, kein Text -
    Verstaendlichkeit ist konstruktiv ausgeschlossen, nur Gespraechs-Rhythmus."""
    n = int(dauer * SR); t = np.arange(n) / SR
    # Grundton-Kontur als langsamer Zufallslauf (Frage/Antwort-Gefuehl ohne Worte)
    stuetz = np.arange(0, dauer + 0.25, 0.25)
    f0_werte = np.clip(np.cumsum(rng.normal(0, 9, len(stuetz))) + rng.uniform(95, 165), 82, 185)
    f0 = np.interp(t, stuetz, f0_werte)
    phase = 2 * math.pi * np.cumsum(f0) / SR
    buzz = sum(np.sin(k * phase + rng.uniform(0, 6.28)) * a
               for k, a in ((1, 1.0), (2, 0.55), (3, 0.38), (4, 0.22), (5, 0.12), (6, 0.07)))
    atem = _bandpass(rng.normal(0, 1, n), 450, 1400)
    # Silben-Huelle: Stuetzpunkte alle ~90 ms, Phrasen mit echten Pausen
    huelle = np.zeros(n); cursor = rng.uniform(0, 0.8)
    while cursor < dauer:
        phrase = rng.uniform(0.9, 2.6); ende = min(dauer, cursor + phrase)
        punkte = np.arange(cursor, ende + 0.09, 0.09)
        werte = rng.uniform(0.2, 1.0, len(punkte))
        s, e = int(cursor * SR), min(n, int(ende * SR))
        if e > s:
            seg = np.interp(np.arange(s, e) / SR, punkte, werte)
            fade = min(int(0.09 * SR), (e - s) // 2)
            if fade > 0:
                rampe = 0.5 - 0.5 * np.cos(np.linspace(0, math.pi, fade))
                seg[:fade] *= rampe; seg[-fade:] *= rampe[::-1]
            huelle[s:e] = seg
        cursor = ende + rng.uniform(0.35, 1.6)
    stimme = (buzz * 0.8 + atem * 0.30) * huelle
    return _bandpass(stimme, 220, 980)

def _stereo_breit(mono, pan, delay_samples=16):
    """Pan + Haas-Verzoegerung auf der fernen Seite: Kulisse sitzt breit
    aussen, Dialog/Erzähler bleiben innen (Pan -0,45/+0,45 bzw. Zentrum)."""
    links = mono * (1 - max(pan, 0) * 0.55)
    rechts = mono * (1 + min(pan, 0) * 0.55)
    if pan > 0:
        links = np.roll(links, delay_samples); links[:delay_samples] = 0
    elif pan < 0:
        rechts = np.roll(rechts, delay_samples); rechts[:delay_samples] = 0
    return np.stack([links, rechts], axis=1)

def kulisse(szene, dauer, seed, kat):
    """Ambiente-Kulisse in drei Schichten + Report (synthetisch vs. Sample).

    1. Hintergrund-Gespraeche: synthetische Murmel-Stimmen, stereo breit.
    2. Ereignis-Geraeusche: CC0-Samples (Markt: Schritte/Stoff/Muenzen/Holz/
       Knarren/Leder/Topf/Sack), fern gefiltert, deterministisch gestreut.
    3. Raumschicht: dekorreliertes, tiefpassgefiltertes Rauschen L/R (synthetisch;
       Sturm: Boeen/Regen statt Raumton)."""
    cfg = KULISSE[szene["ambiente"]]
    n = int(dauer * SR); rng = np.random.default_rng(seed)
    schichten = []
    # 1) Hintergrund-Gespraeche
    murmel = np.zeros((n, 2)); pans = []
    if cfg["murmel_stimmen"]:
        pan_pool = [-0.9, -0.65, -0.38, 0.38, 0.65, 0.9]
        for i in range(cfg["murmel_stimmen"]):
            pan = pan_pool[i % len(pan_pool)] + rng.uniform(-0.06, 0.06)
            pans.append(round(float(pan), 2))
            stimme = _murmel_stimme(np.random.default_rng(seed + 101 * (i + 1)), dauer)
            # Ferne: eigener kleiner Raum-Tail, gespiegelt wie beim Dialog
            tail = int(0.25 * SR); mit_tail = np.zeros(n + tail)
            mit_tail[:n] += stimme
            dumpf = _bandpass(stimme, 200, 700)
            for delay_s, pegel in ((0.09, 0.18), (0.17, 0.09)):
                d = int(delay_s * SR); mit_tail[d:d + n] += dumpf * pegel
            murmel += _stereo_breit(mit_tail[:n], pan) * rng.uniform(0.75, 1.1)
        # Soft-Clip vor Pegel-Normierung: dichtere Menge, keine Murmel-Peaks
        # die ueber den Dialog stechen (Crest-Faktor senken, dann RMS-Ziel).
        murmel = _auf_rms(np.tanh(murmel * 2.2) / 2.2, cfg["murmel_rms"])
    schichten.append({"schicht": "hintergrund_gespraeche", "art": "synthetisch",
                      "beschreibung": f"{cfg['murmel_stimmen']} ferne Murmel-Stimmen, bandbegrenzt "
                                      "220-980 Hz, Silben/Phrasen-Huelle, keine Worte, kein TTS",
                      "stimmen": cfg["murmel_stimmen"], "pans": pans,
                      "rms_dbfs_vor_ducking": _rms_db(murmel),
                      "peak_vor_ducking": round(float(np.max(np.abs(murmel))), 4) if n else 0.0})
    # 2) CC0-Sample-Ereignisse, deterministisch gestreut, fern gefiltert
    ereignisse = np.zeros((n, 2)); ereignis_report, luecken = [], []
    typen = KULISSEN_EREIGNISSE[szene["ambiente"]]
    decode_cache = {}
    def lade(pfad):
        if pfad not in decode_cache:
            decode_cache[pfad] = _bandpass(decode(SAMPLES / pfad), 90, 3200)
        return decode_cache[pfad]
    def setze(zeit, pfad, typ, pan, peak):
        audio = lade(pfad); spitze = np.max(np.abs(audio)) + 1e-9
        audio = audio / spitze * peak
        fade = min(int(0.015 * SR), len(audio) // 2)
        if fade > 0:
            rampe = np.linspace(0, 1, fade); audio[:fade] *= rampe; audio[-fade:] *= rampe[::-1]
        i = int(zeit * SR); ende = min(n, i + len(audio))
        if ende > i:
            ereignisse[i:ende] += _stereo_breit(audio, pan)[:ende - i]
        ereignis_report.append({"zeit_s": round(zeit, 3), "typ": typ, "sample": pfad,
                                "pan": round(float(pan), 2), "peak": round(float(peak), 3),
                                "art": "sample", "lizenz": "CC0 (Pack-Nachweis)"})
    zeit, idx = rng.uniform(0.3, 0.9), 0
    while zeit < dauer - 1.2:
        typ, staemme = typen[idx % len(typen)]; idx += 1
        kandidaten = [e for e in kat if e["nutzbar"] and any(
            st.replace("_", "") in e["name"].replace("_", "") for st in staemme)]
        if not kandidaten:
            luecken.append({"kulissen_typ": typ, "anfrage": f"CC0-Sample fuer Kulisse '{typ}'",
                            "lizenz_anforderung": "CC0 / Public Domain, Nachweis erforderlich"})
        else:
            richtung = 1 if idx % 2 else -1
            if typ == "schritte":  # Passant: 4 Schritte, Pan wandert durch die Kulisse
                for schritt in range(4):
                    e = kandidaten[int(rng.integers(len(kandidaten)))]
                    licenses.assert_usable(e["pack"])
                    pan = richtung * (-0.85 + 0.22 * schritt)
                    setze(zeit + schritt * 0.38, e["pfad"], typ, pan,
                          cfg["sample_peak"] * rng.uniform(0.55, 0.85))
            else:
                e = kandidaten[int(rng.integers(len(kandidaten)))]
                licenses.assert_usable(e["pack"])
                setze(zeit, e["pfad"], typ, richtung * rng.uniform(0.55, 0.9),
                      cfg["sample_peak"] * rng.uniform(0.6, 1.0))
        zeit += rng.uniform(*cfg["ereignis_abstand_s"])
    schichten.append({"schicht": "kulissen_ereignisse", "art": "sample (CC0)",
                      "beschreibung": "Markt-/Raum-Geraeusche aus Kenney-CC0-Packs, fern "
                                      "bandbegrenzt 90-3200 Hz, stereo aussen gesetzt",
                      "ereignisse": ereignis_report, "anzahl": len(ereignis_report),
                      "rms_dbfs_vor_ducking": _rms_db(ereignisse),
                      "peak_vor_ducking": round(float(np.max(np.abs(ereignisse))), 4) if n else 0.0})
    # 3) Breite Raumschicht: unabhaengiges Rauschen L/R, kein Mono-Bett
    t = np.arange(n) / SR
    if szene["ambiente"] == "sturm":
        boee = 0.55 + 0.45 * np.sin(2 * np.pi * 0.11 * t) * np.sin(2 * np.pi * 0.043 * t + 2)
        links = _bandpass(rng.normal(0, 1, n), 60, 900) * boee + _bandpass(rng.normal(0, 1, n), 900, 6000) * 0.35
        rechts = _bandpass(rng.normal(0, 1, n), 60, 900) * np.roll(boee, SR // 3) \
            + _bandpass(rng.normal(0, 1, n), 900, 6000) * 0.35
        raum_beschreibung = "synthetischer Sturm: Boeen + Regen-Rauschen, L/R dekorreliert"
    elif szene["ambiente"] == "markt":
        links = _bandpass(rng.normal(0, 1, n), 70, 650) * (0.85 + 0.15 * np.sin(2 * np.pi * 0.09 * t))
        rechts = _bandpass(rng.normal(0, 1, n), 70, 650) * (0.85 + 0.15 * np.sin(2 * np.pi * 0.07 * t + 1.7))
        raum_beschreibung = "synthetische Markt-Raumschicht: tiefes, dekorreliertes Rauschen L/R, langsame Pegelbewegung"
    else:
        links = _bandpass(rng.normal(0, 1, n), 60, 420) + np.sin(2 * np.pi * 50 * t) * 0.2
        rechts = _bandpass(rng.normal(0, 1, n), 60, 420) + np.sin(2 * np.pi * 50 * t) * 0.2
        raum_beschreibung = "synthetischer Raumton: tiefes Rauschen + 50-Hz-Brummen, L/R dekorreliert"
    raum = _auf_rms(np.tanh(np.stack([links, rechts], axis=1) * 2.0) / 2.0, cfg["raum_rms"])
    schichten.append({"schicht": "raumschicht", "art": "synthetisch",
                      "beschreibung": raum_beschreibung, "stereo": "breit, L/R dekorreliert",
                      "rms_dbfs_vor_ducking": _rms_db(raum),
                      "peak_vor_ducking": round(float(np.max(np.abs(raum))), 4) if n else 0.0})
    gesamt = murmel + ereignisse + raum
    # Intro/Outro: Kulisse oeffnet/schliesst weich statt hart einzusetzen
    fade_in = min(n, int(1.2 * SR)); fade_out = min(n, int(1.5 * SR))
    gesamt[:fade_in] *= (0.5 - 0.5 * np.cos(np.linspace(0, math.pi, fade_in)))[:, None]
    gesamt[-fade_out:] *= (0.5 + 0.5 * np.cos(np.linspace(0, math.pi, fade_out)))[:, None]
    report = {"schichten": schichten, "luecken": luecken,
              "gesamt_rms_dbfs_vor_ducking": _rms_db(gesamt),
              "gesamt_peak_vor_ducking": round(float(np.max(np.abs(gesamt))), 4) if n else 0.0,
              "ducking": {"dialog_rest": 0.75, "erzaehlung_rest": 0.10, "gedanke_rest": 0.05,
                          "pausen_intro_rest": 1.0, "rampe_tau_s": TAU_S,
                          "regel": "Kulisse unter Dialog geduckt, unter Erzaehlung/Gedanke fast "
                                   "stumm, in Intro/Pausen voll hoerbar (transitions.gain_curve)"},
              "ehrlich": "Murmel-Gespraeche und Raumschicht sind Synthese (keine Worte, kein "
                         "echter Crowd-Loop im Katalog - Anfrage bleibt offen); "
                         "Ereignis-Geraeusche sind echte CC0-Samples mit Lizenz-Gate."}
    return gesamt, report

def ambiente(szene, dauer, seed):
    """Kompatibilitaets-Wrapper: nur Audio der Kulisse (Report via kulisse())."""
    return kulisse(szene, dauer, seed, katalog())[0]

PIPER_CAST={"Erzähler":"piper:de_DE-kerstin-low","Vannon":"piper:de_DE-thorsten-medium",
            "Lillith":"piper:de_DE-eva_k-x_low","Shinon":"piper:de_DE-kerstin-low",
            # Lhytaria: eigene Frauenstimme ramona (einzige noch freie Piper-
            # Stimme im Bestand, distinkt von kerstin/eva_k). Lizenz ehrlich:
            # M-AILABS "See URL", nicht als CC0 belegt (wie eva_k), siehe
            # models/piper/LIZENZEN.md - vor kommerzieller Nutzung klaeren.
            "Lhytaria":"piper:de_DE-ramona-low"}
# Pocket: Erzähler/Lillith VCTK (CC-BY-4.0), Vannon juergen (deutsche Referenz,
# Lizenz der Referenzaufnahme nicht bestaetigt, siehe models/pocket/LIZENZEN.md).
# cosette/jean bewusst nicht genutzt (CC-BY-NC).
# Lhytaria: anna (CC-BY-4.0). Nur anna/vera sind lizenzsauber nutzbar, eine
# dritte distinkte Pocket-Frauenstimme gibt es nicht - Kollision mit
# Erzähler/Shinon im Pocket-Einzelmodus ist ehrlich markiert; im Mix spricht
# Lhytaria Legacy (unten), dort kollidiert nichts.
POCKET_CAST={"Erzähler":"pocket:anna","Vannon":"pocket:juergen",
             "Lillith":"pocket:vera","Shinon":"pocket:anna",
             "Lhytaria":"pocket:anna"}
# Mix: Staerken logisch kombiniert, Schwaechen gegenseitig ausgeglichen.
# Legacy (hatch) = Hauptstimme Erzaehler (staerkste Prosodie/Naehe, Zentrum trocken);
# Piper Thorsten = Vannon (Felix abgenommen, CC0, offline; flachere Prosodie wird
# durch Pausen-Raster + Crossfades + Raum getragen); Pocket vera = Lillith
# (natuerlichere Satzmelodie als Piper-Frauenstimme, CC-BY; englische Referenz ->
# kurze, klare Saetze statt langer Komposita). Kein Provider muss alles koennen.
# Lhytaria = eigene Legacy-Stimme aus cast.json (voice=None hier heisst:
# zur Laufzeit aus cast.json lesen, nie hartkodiert doppeln; fehlt sie oder
# ist sie keine Legacy-ID, bricht die Produktion fail-closed ab statt still
# auf eine fremde Stimme zu fallen). Begruendung: ihre cast-Stimme ist die
# etablierte Figur-Stimme (Editor, bewusst/presence); Piper ramona waere
# Lizenz-offen und Pocket anna kollidiert mit Erzähler/Shinon - beides nur
# in den Einzel-Provider-Modi, nicht im Mix.
MIX_CAST={"Vannon":("piper","piper:de_DE-thorsten-medium",
                     "Felix abgenommen, CC0, offline; Prosodie-Schwaeche durch Beat-Pausen/Crossfades/Raum ausgeglichen"),
          "Lillith":("pocket","pocket:vera",
                     "Pocket-Satzmelodie statt Piper low; kurze Saetze gegen Akzent/Komposita-Schwaeche der englischen Referenz"),
          "Lhytaria":("legacy-hatch",None,
                     "Eigene Legacy-Stimme aus cast.json (Lhytaria), etablierte Figur-Stimme; "
                     "Piper ramona Lizenz offen und Pocket anna Kollision mit Erzähler/Shinon, "
                     "darum im Mix Legacy statt Einzel-Provider-Ersatz")}
MIX_PAN={"Vannon":-0.45,"Lillith":0.45,"Lhytaria":-0.2}  # Stereo-Buehne: Vannon links, Lillith rechts, Lhytaria links-der-Mitte (ihr Profil-Pan), Erzähler Zentrum

def stimme_zuweisen(ev, tts, cast):
    """Provider+Stimme je Turn zuweisen, fail-closed.

    mix: MIX_CAST-Eintrag gewinnt; voice=None darin = Legacy-Stimme aus
    cast.json (fehlt sie / ist sie piper:/pocket:, Abbruch statt Ersatz).
    piper/pocket: nur explizites Mapping, sonst Abbruch. Sonst Legacy aus
    cast.json (parse_skript hat fehlende Voice-IDs schon blockiert)."""
    name = ev["sprecher"]
    if tts == "mix" and name in MIX_CAST:
        provider, voice, begruendung = MIX_CAST[name]
        if voice is None:
            voice = (cast.get("speakers", {}).get(name) or {}).get("voice")
            if not voice or voice.startswith(("piper:", "pocket:")):
                raise SystemExit(
                    f"FEHLER Mix-Mapping {name}: Legacy-Stimme in cast.json fehlt "
                    f"oder ist keine Legacy-ID ({voice!r}) - Produktion blockiert")
        ev["provider"], ev["voice"] = provider, voice
        ev["provider_begruendung"] = begruendung
    elif tts in ("piper", "pocket"):
        mapping = PIPER_CAST if tts == "piper" else POCKET_CAST
        if name not in mapping:
            raise SystemExit(f"FEHLER kein {tts}-Mapping fuer {name}")
        ev["voice"] = mapping[name]; ev["provider"] = tts
        ev["provider_begruendung"] = "Einzel-Provider-Modus"
    else:
        ev["provider"] = "legacy-hatch"
        ev["provider_begruendung"] = (
            "Hauptstimme: staerkste Naehe/Prosodie, Erzähler Zentrum trocken"
            if tts == "mix" and name in ("Erzähler", "Shinon")
            else "Legacy-Stimme aus cast.json" if tts == "mix"
            else "Legacy-Hauptprovider")
    return ev

def _fx_sample(staemme, kat, benutzt, peak, pan):
    """CC0-Sample ueber Katalog+Lizenz-Gate als Stereo (Pan-Gewichte wie Foley).
    Kein Treffer = fail-closed: ein Auftritt ohne Schritte ist ein Spawn."""
    gesetzt = finde_sample(staemme, kat, benutzt)
    if gesetzt is None:
        raise SystemExit(f"FEHLER FX-Sample fehlt im CC0-Katalog: {staemme}")
    licenses.assert_usable(gesetzt["pack"])
    fa = decode(SAMPLES / gesetzt["pfad"])
    fa = fa / (np.max(np.abs(fa)) + 1e-9) * peak
    benutzt.append(gesetzt["pfad"])
    return (np.stack([fa * (1 - max(pan, 0) * 0.6),
                      fa * (1 + min(pan, 0) * 0.6)], axis=1), gesetzt["pfad"])

def fx_choreografie(ev, start, kat, benutzt, szene, ziel_pan):
    """Hoerbarer Auftritt statt Spawn. Rueckgabe: (dauer_s, spur, report).

    auftritt: Tuer oeffnet auf der Buehnenseite der Figur, 5 Schritte naehern
    sich (Pan wandert Tuer -> Dialog-Position, Pegel steigt 0,35 -> 1,0),
    Tuer schliesst hinter der Figur, Stoff beim Stehenbleiben. Alle Samples
    CC0 aus dem Katalog (Kenney), Lizenz-Gate je Einsatz.
    funk: Klick-Sample (CC0) + synthetisches Rauschband/Piep + Stuhl-Knarren
    (CC0) - die Figur am Arbeitsplatz wird etabliert, bevor sie spricht;
    kein Funk-Sample im Katalog, Rauschen/Piep ehrlich als Synthese ausgewiesen."""
    spur, report = [], []
    def setze(offset, audio, was, pan, peak, art, sample=None):
        spur.append((start + offset, audio))
        eintrag = {"fx": ev["art"], "sprecher": ev.get("sprecher"), "was": was,
                   "start_s": round(start + offset, 3), "pan": round(float(pan), 2),
                   "peak": round(float(peak), 3), "art": art}
        if sample:
            eintrag["sample"] = sample; eintrag["lizenz"] = "CC0 (Pack-Nachweis)"
        report.append(eintrag)
    if ev["art"] == "funk":
        pan = 0.30  # Funkgeraet rechts neben der Schichtleitung
        audio, pfad = _fx_sample(["click"], kat, benutzt, 0.16, pan)
        setze(0.0, audio, "funk klick ein", pan, 0.16, "sample", pfad)
        rng = np.random.default_rng(20261220)
        for offset, laenge, pegel in ((0.12, 0.38, 0.055), (0.95, 0.22, 0.04)):
            n = int(laenge * SR)
            rauschen = _bandpass(rng.normal(0, 1, n), 800, 2400)
            huelle = np.sin(np.pi * np.arange(n) / n) ** 2
            rauschen = rauschen / (np.max(np.abs(rauschen)) + 1e-9) * pegel * huelle
            setze(offset, np.stack([rauschen * (1 - max(pan, 0) * 0.6),
                                    rauschen * (1 + min(pan, 0) * 0.6)], axis=1),
                  "funk rauschen (kein Sample im Katalog)", pan, pegel, "synthetisch")
        tt = np.arange(int(0.09 * SR)) / SR
        piep = np.sin(2 * np.pi * 1240 * tt) * np.exp(-tt * 22) * 0.045
        setze(0.52, np.stack([piep * (1 - max(pan, 0) * 0.6),
                              piep * (1 + min(pan, 0) * 0.6)], axis=1),
              "funk piep", pan, 0.045, "synthetisch")
        audio, pfad = _fx_sample(["creak"], kat, benutzt, 0.10, -0.20)
        setze(0.68, audio, "stuhl knarrt (Figur am Arbeitsplatz)", -0.20, 0.10, "sample", pfad)
        audio, pfad = _fx_sample(["click"], kat, benutzt, 0.13, pan)
        setze(1.20, audio, "funk klick aus", pan, 0.13, "sample", pfad)
        return 1.45, spur, report
    # auftritt
    tuer_pan = -0.85 if ziel_pan <= 0 else 0.85
    audio, pfad = _fx_sample(["dooropen"], kat, benutzt, 0.30, tuer_pan)
    setze(0.0, audio, "tuer oeffnet", tuer_pan, 0.30, "sample", pfad)
    schritte = 5
    for i in range(schritte):
        anteil = i / (schritte - 1)
        pan = tuer_pan + (ziel_pan - tuer_pan) * anteil
        peak = szene["foley_pegel"] * (0.35 + 0.65 * anteil)  # Annaeherung wird lauter
        audio, pfad = _fx_sample(["footstep_wood", "footstep"], kat, benutzt, peak, pan)
        setze(0.55 + i * 0.42, audio, f"schritt {i + 1}/{schritte} annaehernd",
              pan, peak, "sample", pfad)
        if i == 1:  # Tuer faellt hinter der Figur ins Schloss
            audio, pfad = _fx_sample(["doorclose"], kat, benutzt, 0.18, tuer_pan)
            setze(1.05, audio, "tuer schliesst hinter figur", tuer_pan, 0.18, "sample", pfad)
    audio, pfad = _fx_sample(["cloth"], kat, benutzt, 0.12, ziel_pan)
    setze(0.55 + schritte * 0.42, audio, "stoff, figur bleibt stehen",
          ziel_pan, 0.12, "sample", pfad)
    return 0.55 + schritte * 0.42 + 0.35, spur, report

def produziere(skript_text, szenen_name, out, dauer_ziel=30.0, cast_pfad=None, tts="hatch"):
    t0 = time.time()
    if szenen_name not in SCENES:
        raise SystemExit(f"FEHLER unbekannte Szene {szenen_name!r}, bekannt: {sorted(SCENES)}")
    szene = SCENES[szenen_name]
    cast = json.load(open(cast_pfad or ROOT / "cast.json"))
    ereignisse = parse_skript(skript_text, cast)
    for ev in ereignisse:
        if ev["typ"]!="turn": continue
        stimme_zuweisen(ev, tts, cast)
    kat = katalog()
    beat_s = 60.0 / szene["bpm"]; takt_s = beat_s * 4
    # 1 Takt Musik-Intro, dann Dialog; Story-Beats quantisieren auf Taktgrenzen
    cursor = takt_s; intensitaet = 0.35
    beat_kurve = [(0.0, 0.25)]
    stimmen, foley_spur, turns_report, luecken, intervalle = [], [], [], [], []
    bogen, reaktionen_report, pausen_report, fx_report = [], [], [], []
    betonungen_report = []
    pending_pause = None; turn_idx = 0
    benutzt, synth, hits = [], 0, 0
    for ev in ereignisse:
        if ev["typ"] == "beat":
            start = quantisiere(cursor, takt_s)
            cursor = start; intensitaet = ev["intensitaet"]
            beat_kurve.append((round(start, 3), intensitaet))
            bogen.append({"name": ev["name"], "start_s": round(start,3), "intensitaet": intensitaet})
            turns_report.append({"story_beat": ev["name"], "intensitaet": intensitaet,
                                 "takt_start_s": round(start, 3),
                                 "takt_nr": round(start / takt_s)})
            continue
        if ev["typ"] == "pause":
            pending_pause = ev["dauer_s"]; continue
        if ev["typ"] == "fx":
            # Niemand spawnt: Auftritt beginnt hoerbar, bevor die Figur spricht.
            # Schritte ueberlappen den Ausklang der vorherigen Zeile (1,3 s),
            # Funk laeuft im Intro-Takt vor der ersten Zeile.
            ziel_pan = (MIX_PAN.get(ev["sprecher"],
                        SPEAKER_PROFILES.get(ev["sprecher"], {}).get("pan", 0))
                        if ev["sprecher"] else 0.0)
            if ev["art"] == "auftritt" and turn_idx > 0:
                fx_start = max(0.0, cursor - 1.3)
            elif ev["art"] == "funk" and turn_idx == 0:
                fx_start = max(0.3, cursor - 1.6)
            else:
                fx_start = cursor
            fx_dauer, fx_spur, fx_eintraege = fx_choreografie(
                ev, fx_start, kat, benutzt, szene, ziel_pan)
            foley_spur.extend(fx_spur); fx_report.extend(fx_eintraege)
            cursor = fx_start + fx_dauer
            pending_pause = 0.15  # angekommen/etabliert, dann spricht die Figur
            continue
        if ev["typ"] == "reaktion":
            audio_r = reaction(ev["art"])
            pan_r = MIX_PAN.get(ev["sprecher"], SPEAKER_PROFILES.get(ev["sprecher"], {}).get("pan", 0))
            stereo_r = np.stack([audio_r[:,0]*(1-max(pan_r,0)*0.5),
                                 audio_r[:,1]*(1+min(pan_r,0)*0.5)], axis=1) * 1.6
            r_start = cursor + 0.08
            stimmen.append({"start": r_start, "audio": stereo_r, "sprecher": ev["sprecher"],
                            "modus": "dialog", "ende": r_start + len(audio_r)/SR,
                            "fade": {"fade_in_ms": 20, "fade_out_ms": 60}})
            intervalle.append((r_start, r_start + len(audio_r)/SR, "dialog"))
            reaktionen_report.append({"sprecher": ev["sprecher"], "art": ev["art"],
                "start_s": round(r_start,3), "dauer_s": round(len(audio_r)/SR,2), "pan": pan_r,
                "art_ereignis": "eigene Reaktion, synthetisch (compose.reaction), kein TTS-Wort"})
            cursor = r_start + len(audio_r)/SR * 0.75
            continue
        # Variable Pausen statt starrem Beat-Raster: explizite [PAUSE:x] hat Vorrang,
        # sonst aus Satzform abgeleitet (Frage kurz, langer Satz laenger Luft),
        # deterministisch variiert, Turn-Start NICHT auf Beat quantisiert.
        if pending_pause is not None:
            pause_vor = pending_pause; pending_pause = None; pause_quelle = "skript [PAUSE]"
        elif turn_idx == 0:
            pause_vor = 0.0; pause_quelle = "intro-takt"
        else:
            basis = 0.32 if ev["text"].rstrip().endswith("?") else 0.48
            basis += 0.22 if len(ev["text"]) > 110 else 0.0
            pause_vor = round(basis + [0.0,0.17,-0.09,0.28,0.05][turn_idx % 5], 2)
            pause_quelle = "satzform+variation"
        start = cursor + pause_vor
        pausen_report.append({"vor_satz": ev["text"][:60], "pause_s": pause_vor,
                              "quelle": pause_quelle, "start_s": round(start,3),
                              "raster_abweichung_s": round(start - quantisiere(start, beat_s),3)})
        turn_idx += 1
        # Nur ev["text"] (Markup entfernt) geht an TTS - Sprechername und
        # Betonungs-Sterne werden nie vorgelesen. Mit Betonung: Segment-
        # Trennung + Pitch/Gain/Mini-Pause (synthetisiere_turn).
        audio, synth_turn, hits_turn, segment_report = synthetisiere_turn(ev)
        synth += synth_turn; hits += hits_turn
        cached = hits_turn > 0 and synth_turn == 0
        modus = ev["modus"]
        pan = 0.0 if modus in ("erzaehlung", "gedanke") else (MIX_PAN.get(ev["sprecher"], SPEAKER_PROFILES.get(ev["sprecher"], {}).get("pan", 0)) if tts=="mix" else SPEAKER_PROFILES.get(ev["sprecher"], {}).get("pan", 0))
        stereo = stimme_stereo(audio, modus, pan)
        stereo, fade_info = equal_power_fades(stereo, modus, SR)
        stimmen.append({"start": start, "audio": stereo, "sprecher": ev["sprecher"],
                        "modus": modus, "ende": start + dauer_turn_voice(audio),
                        "fade": fade_info})
        dauer_turn = len(audio) / SR
        intervalle.append((start, start + dauer_turn, modus))
        # Auto-Foley nur im Dialog (Erzählung/Gedanke bleiben trocken/raumlos):
        # Stichwoerter im Satz -> Katalog, Position anteilig, auf Beat quantisiert
        woerter = re.findall(r"[a-zäöüß]+", ev["text"].lower()) if modus == "dialog" else []
        gesetzte = []
        for wort in woerter:
            if wort not in LEXIKON or wort in gesetzte:
                continue
            if not foley_erlaubt(wort, woerter):
                gesetzte.append(wort)
                turns_report.append({"foley_unterdrueckt": wort,
                                     "grund": "Erwaehnung ohne Handlungs-Kontext",
                                     "satz": ev["text"]})
                continue
            gesetzt = finde_sample(LEXIKON[wort], kat, benutzt)
            if gesetzt is None:
                luecken.append({"stichwort": wort, "sprecher": ev["sprecher"],
                                "satz": ev["text"], "anfrage": f"CC0-Sample fuer '{wort}'",
                                "lizenz_anforderung": "CC0 / Public Domain, Nachweis erforderlich"})
                gesetzte.append(wort)
                continue
            licenses.assert_usable(gesetzt["pack"])  # Lizenz-Gate am Einsatzort
            anteil = woerter.index(wort) / max(len(woerter), 1)
            foley_start = quantisiere(start + anteil * dauer_turn, beat_s / 2)
            fa = decode(SAMPLES / gesetzt["pfad"])
            spitze = np.max(np.abs(fa)) + 1e-9
            fa = fa / spitze * szene["foley_pegel"]
            foley_pan = -0.55 if len(benutzt) % 2 == 0 else 0.55
            foley_spur.append((foley_start, np.stack(
                [fa * (1 - max(foley_pan, 0) * 0.6), fa * (1 + min(foley_pan, 0) * 0.6)], axis=1)))
            benutzt.append(gesetzt["pfad"]); gesetzte.append(wort)
            turns_report.append({"foley_auto": gesetzt["pfad"], "stichwort": wort,
                                 "start_s": round(foley_start, 3), "pan": foley_pan,
                                 "lizenz": "CC0 (Pack-Nachweis)"})
        akustik = {"erzaehlung": "zentrum, trocken/nah, kein Raum, Musik stark geduckt, "
                                 "Ambiente fast stumm",
                   "gedanke": "gedanke: zentrum, trocken, nah und leiser (gain 0.88), kein Raum, "
                              "Musik praktisch weg (rest 4%), Ambiente fast stumm (rest 5%), "
                              "weichste fades - innenstimme statt raum",
                   "dialog": f"dialog im raum, pan {pan}, raum-echo 70/140ms, ambiente hoerbar"}[modus]
        raum = {"erzaehlung": "zentrum trocken, kein Raumanteil",
                "gedanke": "innenraum: zentrum trocken, kein Raumanteil, musik/ambiente zurueckgezogen",
                "dialog": f"stereo-buehne pan {pan}, raum-echo 70/140ms gespiegelt, ambiente hoerbar"}[modus]
        turns_report.append({"sprecher": ev["sprecher"], "modus": modus, "text": ev["text"],
                             "akustik": akustik,
                             "pan": pan, "provider": ev["provider"], "stimme": ev["voice"],
                             "provider_begruendung": ev["provider_begruendung"],
                             "raum": raum,
                             "uebergang": (f"crossfade ein {fade_info['fade_in_ms']}ms / aus {fade_info['fade_out_ms']}ms "
                                           f"equal-power, musik/ambiente-rampe tau {TAU_S}s"
                                           + (f", raum oeffnet {PRE_OPEN_S}s vor dialog" if modus == "dialog"
                                              else ", musik/ambiente ziehen sich 0.45s vorher zurueck" if modus == "gedanke"
                                              else "")),
                             "start_s": round(start, 3), "pause_vor_s": pause_vor,
                             "beat_nr": round(start / beat_s),
                             "dauer_s": round(dauer_turn, 2), "cache_hit": cached,
                             "text_markup": ev.get("text_markup", ev["text"]),
                             "betonungen": [
                                 {"wort": b["wort"], "markup": b["markup"],
                                  "stufe": b["stufe"],
                                  "start_s": round(start + seg["start_offset_s"], 3),
                                  # real angewendete Werte aus synthetisiere_turn/
                                  # betonung_audio (inkl. mini_pause_davor_s, 0 als
                                  # erstes Segment), keine Konstante
                                  **(seg["betonung"] or {})}
                                 for b, seg in zip(ev.get("betonungen", []),
                                                   [x for x in segment_report if x["betont"]])],
                             "segmente": segment_report})
        betonungen_report.extend(
            {"sprecher": ev["sprecher"], "modus": modus, "satz": ev["text"], **b}
            for b in turns_report[-1]["betonungen"])
        cursor = start + dauer_turn  # Pause vor naechstem Turn ist variabel (s.o.)
    if cursor > dauer_ziel - takt_s:
        raise SystemExit(f"FEHLER Dialog endet {cursor:.1f}s, passt nicht in {dauer_ziel}s "
                         f"mit Outro-Takt - Skript kuerzen")
    beat_kurve.append((round(dauer_ziel - takt_s, 3), 0.3))
    beat_kurve.append((dauer_ziel, 0.15))
    beat_kurve = sorted(dict(beat_kurve).items())
    n = int(dauer_ziel * SR)
    stimme = np.zeros((n, 2))
    for eintrag in stimmen:
        a = eintrag["audio"]; i = int(eintrag["start"] * SR)
        ende = min(n, i + len(a)); stimme[i:ende] += a[:ende - i]
    # Übergangs-Report: Naht je Turn-Wechsel (Crossfade + Raum-Rampe)
    uebergaenge = []
    for vorher, nachher in zip(stimmen, stimmen[1:]):
        uebergaenge.append({
            "von": f"{vorher['sprecher']} ({vorher['modus']})",
            "nach": f"{nachher['sprecher']} ({nachher['modus']})",
            "naht_s": round(nachher["start"], 3),
            "luecke_s": round(nachher["start"] - vorher["ende"], 3),
            "crossfade": f"aus {vorher['fade']['fade_out_ms']} ms / ein "
                         f"{nachher['fade']['fade_in_ms']} ms, equal-power",
            "raum_rampe": (f"Musik/Ambiente Rampe Tau {TAU_S}s, Raum oeffnet "
                           f"{PRE_OPEN_S}s vor Dialog" if nachher["modus"] == "dialog"
                           else f"Musik/Ambiente Rampe Tau {TAU_S}s")})
    foley = np.zeros((n, 2))
    for start, a in foley_spur:
        i = int(start * SR); ende = min(n, i + len(a)); foley[i:ende] += a[:ende - i]
    musik, bogen_info = musik_bett(szene, dauer_ziel, beat_s, beat_kurve, bogen=bogen)
    # Stabiler Seed (hash() ist pro Prozess randomisiert -> nicht reproduzierbar)
    amb_seed = int(hashlib.sha256(szenen_name.encode()).hexdigest()[:8], 16)
    amb, amb_report = kulisse(szene, dauer_ziel, seed=amb_seed, kat=kat)
    # Ducking je Modus (geglättete Turn-Masken):
    # Erzählung: Musik stark geduckt (Rest 18 %), Ambiente fast stumm (Rest 10 %).
    # Gedanke: Musik praktisch weg (Rest 4 %), Ambiente fast stumm (Rest 5 %).
    # Dialog: Musik mäßig geduckt (Rest 45 %), Ambiente bleibt hörbar (Rest 75 %).
    # Rampen statt Ducking-Sprünge: Zielpegel je Modus, exponentiell geglättet,
    # Raum öffnet vor Dialogbeginn (transitions.gain_curve).
    musik_duck = gain_curve(n, intervalle, "musik", SR)
    amb_duck = gain_curve(n, intervalle, "ambiente", SR)
    amb_geduckt = amb * amb_duck[:, None]
    amb_report["gesamt_rms_dbfs_nach_ducking"] = _rms_db(amb_geduckt)
    amb_report["duck_kurve"] = {"min": round(float(np.min(amb_duck)), 3),
                                "max": round(float(np.max(amb_duck)), 3),
                                "mittel": round(float(np.mean(amb_duck)), 3)}
    mix = stimme + foley + musik * musik_duck[:, None] + amb_geduckt
    # Outro-Fade im letzten Takt, kein hartes Ende
    fade = np.ones(n); fs = int((dauer_ziel - takt_s) * SR)
    fade[fs:] = np.linspace(1, 0.25, n - fs)
    mix = mix * fade[:, None]
    mix, dynamics_info = pedalboard_master(mix, SR)
    out = pathlib.Path(out); out.parent.mkdir(parents=True, exist_ok=True)
    wav = str(out.with_suffix(".director.wav"))
    with wave.open(wav, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((mix * 32767).astype("<i2").tobytes())
    tmp = str(out.with_suffix(".tmp.mp3"))
    m1, m2 = two_pass(wav, tmp)
    q = qs(m2, dauer_s=dauer_ziel)
    if q["gate"] != "gruen":
        raise SystemExit(f"FEHLER QS rot {q}")
    pathlib.Path(tmp).replace(out)
    ambiente_luecken = [{"ambiente_bedarf": b, "szene": szenen_name,
                         "anfrage": f"CC0-Loop: {b}",
                         "lizenz_anforderung": "CC0 / Public Domain, Nachweis erforderlich",
                         "ersatz_bis_dahin": "synthetische Murmel-/Raumschicht + CC0-Ereignis-"
                                            "Samples (ambiente_kulisse im Report), kein echter Loop"}
                        for b in AMBIENTE_BEDARF[szene["ambiente"]]]
    report = {"szene": szenen_name, "datei": str(out), "dauer_s": dauer_ziel,
              "beat_raster": {"bpm": szene["bpm"], "beat_s": round(beat_s, 4),
                              "takt_s": round(takt_s, 4), "tonart": szene["tonart"],
                              "regel": "Turn-Start auf Beat, Story-Beat auf Takt, Foley auf Halb-Beat"},
              "story_beats": [r for r in turns_report if "story_beat" in r],
              "turns": [r for r in turns_report if "sprecher" in r],
              "foley_auto_gewaehlt": [r for r in turns_report if "foley_auto" in r],
              "foley_unterdrueckt": [r for r in turns_report if "foley_unterdrueckt" in r],
              "erzaehlung_dialog_trennung": "Erzähler: Zentrum, trocken/nah, kein Raum/Foley, "
                       "Musik-Rest 18%, Ambiente-Rest 10%; Gedanke (Name (Gedanke):): Zentrum, "
                       "trocken, nah und leiser, kein Raum/Foley, Musik-Rest 4%, Ambiente-Rest 5%, "
                       "weichste Fades; Dialog: Pan je Figur, Raum-Echo 70/140ms, Musik-Rest 45%, "
                       "Ambiente-Rest 75%; Sprechername wird vom Parser abgetrennt und nie an "
                       "TTS übergeben",
              "fx_auftritte": {"regel": "Niemand spawnt: [FX:funk] etabliert die Figur am "
                       "Arbeitsplatz (Klick CC0 + synthetisches Funk-Rauschen/Piep + Stuhl-"
                       "Knarren CC0), [FX:auftritt:Name] = Tuer oeffnet, 5 Schritte naehern sich "
                       "(Pan Tuer -> Dialog-Position, Pegel steigt), Tuer schliesst, Stoff beim "
                       "Stehenbleiben; Schritte/Tuer/Stoff CC0-Samples mit Lizenz-Gate, "
                       "Auftritt ueberlappt den Ausklang der vorherigen Zeile",
                       "ereignisse": fx_report},
              "gedanken": {"regel": "Eigener Modus 'gedanke' (Name (Gedanke):): gleiche Figur/"
                       "Stimme wie im Dialog, aber Zentrum statt Buehnen-Pan, trocken statt "
                       "Raum-Echo, Gain 0.88 statt 0.94/1.06, Musik-Rest 4% statt 45%/18%, "
                       "Ambiente-Rest 5%, Fades 180/300ms; erkennbar unterschieden von "
                       "Dialog (Raum) und Erzaehlung (lauter, Musikbett bleibt)",
                       "turns": [r for r in turns_report if r.get("modus") == "gedanke"]},
              "musik": "synthetisch: Pad-Akkorde je Takt, Bass Beat 1/3, Arpeggio je Beat, "
                       "Akzent auf Story-Beat-Taktgrenze, Ducking je Modus (s. Trennung)",
              "ambiente": "Kulisse in Schichten (Details ambiente_kulisse): synthetische "
                          "Murmel-Gespraeche ohne Worte + CC0-Sample-Ereignisse + synthetische "
                          "breite Raumschicht; kein echter Crowd-Loop im Katalog",
              "ambiente_kulisse": amb_report,
              "sample_luecken_anfragen": luecken + amb_report["luecken"] + ambiente_luecken,
              "uebergaenge": uebergaenge,
              "musik_bogen": {"phasen": bogen_info,
                              "regel": "Intro-Motiv (Leitmotiv 392/494/587/494 Hz) -> Steigerung "
                                       "Konflikt (Mult 1.35) -> Drop/Stille 1.4s vor Entscheidung "
                                       "(Min-Mult 0.06) -> Aufloesung Motiv-Wiederkehr (Mult 0.75); "
                                       "synthetische Musik, kein echtes Instrument"},
              "betonungen": {"regel": "*Wort* (sanft) /**Wort** (stark) im Skript = Segment-"
                              "Trennung an der Wortgrenze, betontes Segment einzeln synthetisiert, "
                              "Pedalboard PitchShift sanft +0,7 Halbton/Gain +1,0 dB/Mini-Pause "
                              "0,05 s davor, stark +1,5 Halbton/Gain +2,0 dB/Mini-Pause 0,12 s "
                              "davor; keine Mini-Pause, wenn das betonte Segment das erste "
                              "Segment des Turns ist (mini_pause_davor_s dann real 0); je "
                              "Ereignis stehen die tatsaechlich angewendeten Werte im Report. "
                              "FFmpeg rubberband Fallback ohne Pedalboard; Markup nie an TTS, "
                              "unbalanciert fail-closed. Keine echte TTS-Prosodie (kein SSML "
                              "bei Legacy/Piper/Pocket): Regie nach der Synthese, Segmentnaehte "
                              "mit 10-ms-Fades und Silence-Trim gegen Abgehacktheit",
                             "ereignisse": betonungen_report},
              "reaktionen": reaktionen_report,
              "pausen": {"regel": "variabel statt Beat-Raster starr: [PAUSE:x] im Skript oder "
                                  "Satzform+deterministische Variation; Story-Beats/Foley bleiben rastergebunden",
                         "ereignisse": pausen_report},
              "dynamics": dynamics_info,
              "dependencies": dependency_status(),
              "tts": {"provider": tts, "synthetisiert": synth, "cache_treffer": hits,
                      "mix_logik": ("Legacy Erzähler Hauptstimme + Piper Thorsten Vannon (Felix, CC0) + "
                                    "Pocket vera Lillith + Legacy Lhytaria (eigene cast.json-Stimme, "
                                    "fail-closed); Schwaechen durch kurze Saetze, Beat-Pausen, "
                                    "Crossfades, Raum/Pan und Ducking-Rampen ausgeglichen" if tts=="mix" else None)},
              "qs": q, "render_s": round(time.time() - t0, 1)}
    report["pydub_qa"] = pydub_qa(out)
    pathlib.Path(str(out) + ".report.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=1))
    return report

# --- 3 Szenarien, je 30s: Skript ist Eingabe, Regie macht der Director ---
SZENARIEN = {
 "archiv-nacht": ("director-archiv-nacht-30s.mp3", """\
[BEAT:ankunft:0.35]
Shinon: Die Tür zum Archiv war offen. Kein Schloss, kein Siegel.
Vannon: Meine Schritte auf dem Holz sind zu laut.
[BEAT:fund:0.65]
Lhytaria: Das Buch liegt falsch herum. Die Seite ist warm.
Jenova: Warm heißt gelesen. Jemand war vor uns hier.
[BEAT:widerspruch:0.9]
Lillith: Oder das Archiv liest sich selbst.
Shinon: Dann zahlen wir den Widerspruch. Mit Beleg.
"""),
 "markt-tag": ("director-markt-tag-30s.mp3", """\
[BEAT:marktstart:0.4]
Vannon: Die Glocke läutet, mein Sack Korn ist zu schwer.
Shinon: Zähl die Münzen, nicht die Hoffnung.
[BEAT:streit:0.7]
Lillith: Drei Zeugen, ein Sack, drei Wahrheiten.
Jenova: Dann prüfen wir das Glas und das Korn.
[BEAT:urteil:0.9]
Lhytaria: Der Stoff trägt das Siegel des Händlers.
Shinon: Widerspruch bezahlt. Markt gerettet.
"""),
 "sturm-delta": ("director-sturm-delta-30s.mp3", """\
[BEAT:sturm:0.55]
Jenova: Der Wind trägt den Fluss über die Planke.
Vannon: Schritte im Stein, Kette in der Hand, kein Rückweg.
[BEAT:entscheidung:0.85]
Shinon: Vorwärts. Das Tor steht offen, der Regen entscheidet nicht.
Lillith: Mutig. Dumm, aber mutig.
[BEAT:ankunft:0.6]
Lhytaria: Die Glocke der Fähre. Wir sind angekommen.
Shinon: Bezeugt heißt stabil. Rest ist Wetter.
"""),
}

if __name__ == "__main__":
    ap = argparse.ArgumentParser(description="Auto-Regie-Director")
    ap.add_argument("--szene", choices=sorted(SCENES))
    ap.add_argument("--skript", help="Skriptdatei statt eingebautem Szenario")
    ap.add_argument("--out")
    ap.add_argument("--dauer", type=float, default=30.0)
    ap.add_argument("--alle-szenarien", action="store_true")
    ap.add_argument("--tts", choices=["hatch","piper","pocket","mix"], default="hatch")
    a = ap.parse_args()
    if a.alle_szenarien:
        ergebnisse = []
        for name, (datei, skript) in SZENARIEN.items():
            r = produziere(skript, name, ROOT / "ausgaben" / datei, dauer_ziel=a.dauer, tts=a.tts)
            ergebnisse.append({"szene": name, "datei": r["datei"], "gate": r["qs"]["gate"],
                               "foley": len(r["foley_auto_gewaehlt"]),
                               "luecken": len(r["sample_luecken_anfragen"])})
        anfragen = []
        for name, (datei, _) in SZENARIEN.items():
            rep = json.loads(pathlib.Path(str(ROOT / "ausgaben" / datei) + ".report.json").read_text())
            anfragen += rep["sample_luecken_anfragen"]
        (ROOT / "ausgaben" / "director-sample-anfragen.json").write_text(
            json.dumps({"anfragen": anfragen,
                        "regel": "Nur CC0/Public Domain mit Nachweis; kein Download ohne Lizenz-Gate"},
                       ensure_ascii=False, indent=1))
        print(json.dumps(ergebnisse, ensure_ascii=False, indent=1))
    elif a.szene and a.out:
        skript = pathlib.Path(a.skript).read_text() if a.skript else SZENARIEN[a.szene][1]
        print(json.dumps(produziere(skript, a.szene, a.out, dauer_ziel=a.dauer, tts=a.tts),
                         ensure_ascii=False, indent=1))
    else:
        ap.error("--alle-szenarien oder --szene + --out erforderlich")
