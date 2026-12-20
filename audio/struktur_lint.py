#!/usr/bin/env python3
"""Erzählstruktur-Lint gegen die Referenzregeln (DCC/Murderbot/HWFWM/Wandering Inn).

Misst statt behauptet: Dialoganteil, Ego-/Gedanken-/System-Anteil,
Beat-Bogen, Szenenlängen, Hook am Anfang, offene Konsequenz am Ende,
Sprecherverteilung, FX-Dichte. Kein Gate über Kunst, aber rote Flaggen
werden benannt, bevor TTS-Zeit verbrannt wird.
"""
import re, sys, json, collections

def lint(path):
    turns, beats, cues, scenes = [], [], 0, []
    for line in open(path, encoding="utf-8"):
        line = line.strip()
        if not line:
            continue
        mb = re.fullmatch(r"\[BEAT:([\w-]+):([0-9.]+)\]", line)
        if mb:
            beats.append((mb.group(1), float(mb.group(2)), len(turns))); continue
        if re.fullmatch(r"\[FX:\s*.+\]", line):
            cues += 1
            if "Szene" in line: scenes.append(len(turns))
            continue
        if ":" in line:
            name, text = line.split(":", 1)
            turns.append((name.strip(), text.strip()))
    words = collections.Counter()
    for name, text in turns:
        words[name] += len(text.split())
    total = sum(words.values()) or 1
    ego = words.get("Vannon", 0) + words.get("Ich", 0)
    thought = words.get("Gedanke", 0)
    system = words.get("System", 0)
    speakers = len(words)
    # Dialog = kurze Turns (<25 Wörter) gelten als Gespräch, lange als Erzählung
    dialog_words = sum(len(t.split()) for _, t in turns if len(t.split()) < 25)
    intensities = [i for _, i, _ in beats]
    flags = []
    if dialog_words / total < 0.35: flags.append("Dialoganteil niedrig: Erzähler trägt zu viel (DCC-Regel)")
    if ego / total < 0.15 and thought == 0: flags.append("Kaum Ego-Perspektive/Gedanken (Murderbot-Regel)")
    if system == 0: flags.append("Keine System-/Meta-Stimme im Cast")
    if len(beats) < 4: flags.append("Weniger als 4 Story-Beats: Musik kann nicht folgen")
    if intensities and max(intensities) - min(intensities) < 0.25: flags.append("Beat-Bogen flach: keine Dynamik")
    if intensities and intensities[-1] > 0.6: flags.append("Ende auf Hochspannung ohne Landung (Outro-Beat fehlt)")
    first3 = " ".join(t for _, t in turns[:3])
    if len(first3.split()) > 120: flags.append("Hook zu langsam: erste 3 Turns über 120 Wörter")
    last = turns[-1][1] if turns else ""
    if not any(k in last for k in ("?", "…", "morgen", "Tür", "offen", "nächste", "bleibt", "schauen")):
        flags.append("Ende ohne offene Konsequenz/Frage prüfen (Sogkompass)")
    top = words.most_common(1)[0] if words else ("-", 0)
    if top[1] / total > 0.55: flags.append(f"Ein Sprecher dominiert: {top[0]} {top[1]/total:.0%}")
    return {
        "skript": path, "turns": len(turns), "woerter": total, "sprecher": speakers,
        "dialog_anteil": round(dialog_words / total, 2),
        "ego_anteil": round(ego / total, 2), "gedanken_anteil": round(thought / total, 2),
        "system_anteil": round(system / total, 2),
        "beats": [{"name": n, "intensitaet": i} for n, i, _ in beats],
        "fx_cues": cues, "szenen": len(scenes),
        "sprecher_woerter": dict(words.most_common()),
        "flaggen": flags,
        "urteil": "struktur ok" if not flags else f"{len(flags)} Flagge(n) prüfen",
    }

if __name__ == "__main__":
    for p in sys.argv[1:]:
        print(json.dumps(lint(p), ensure_ascii=False, indent=1))
