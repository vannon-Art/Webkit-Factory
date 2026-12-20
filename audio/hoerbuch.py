#!/usr/bin/env python3
"""Agentenunabhaengige Hoerbuch-Pipeline.

Skript (Sprecher: Text) + Cast-JSON -> gemischtes, gemastertes Hoerbuch.
Kein Agent im Loop: Validierung, TTS, Segmentpegel, Pausen straffen,
Persona-FX, Atmosphaere ohne Rauschen, Szenen-FX, Adlibs, Loudnorm-Master,
Messbericht als JSON. Fail-closed bei unbekannten Sprechern/FX.

Referenzregeln (Dungeon Crawler Carl / Murderbot / HWFWM):
- Stimme ist das Signal, Bett und FX immer darunter (Sidechain-Ducking).
- System-/Persona-Stimmen konstant und wiedererkennbar (Cast als Daten).
- Effekte zwischen Zeilen oder darunter, nie ueber Woertern.
- Kein Dauer-Hiss; Atmosphaere ueber Raum, Musik, Szenen-Sounds.
"""
import argparse, json, os, re, subprocess, sys, tempfile, wave
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR = 44100
rng = np.random.default_rng(23)
FX_PROFILES = {"none", "presence", "warmth", "slap", "echo", "stereo_double"}
FX_CUES = {"thunder", "whoosh", "subdrop", "beep", "keys", "meow", "purr", "silence"}

def decode(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1",
                          "-ar", str(SR), "-f", "s16le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(float) / 32768

def parse_script(path, cast):
    turns, cues, beats, words = [], [], [], 0
    for ln, line in enumerate(open(path, encoding="utf-8"), 1):
        line = line.strip()
        if not line:
            continue
        mb = re.fullmatch(r"\[BEAT:([\w-]+):([0-9.]+)\]", line)
        if mb:
            inten = float(mb.group(2))
            if not 0.0 <= inten <= 1.0:
                sys.exit(f"FEHLER Zeile {ln}: Beat-Intensitaet {inten} ausserhalb 0..1")
            beats.append((mb.group(1), inten, words))
            continue
        m = re.fullmatch(r"\[FX:\s*(.+)\]", line)
        if m:
            desc = m.group(1).strip()
            if desc in FX_CUES:
                cues.append((desc, words, desc))
            else:  # Freitext-Szenenbeschreibung (Veyr-Skripte): Schluesselwort-Mapping
                low = desc.lower()
                kind = ("subdrop" if any(k in low for k in ("stempel", "schlag", "donner"))
                        else "keys" if any(k in low for k in ("papier", "münzen", "muenzen", "schritte", "karren"))
                        else "whoosh" if any(k in low for k in ("wasser", "wind", "straße", "strasse"))
                        else "beep" if "verlesung" in low or "namensruf" in low
                        else "silence")
                cues.append((kind, words, desc))
            continue
        if ":" not in line:
            sys.exit(f"FEHLER Zeile {ln}: kein Sprecher-Label")
        name, text = line.split(":", 1)
        name = name.strip()
        if name not in cast["speakers"]:
            sys.exit(f"FEHLER Zeile {ln}: Sprecher {name} nicht im Cast")
        if not cast["speakers"][name].get("voice"):
            sys.exit(f"FEHLER Zeile {ln}: UNVERIFIED Sprecher {name}: keine Voice-ID, Produktion blockiert")
        text = re.sub(r"\[(tempo|pause|reaktion|pitch|gain|foley):[^\]]+\]\s*", "", text).strip()
        if "[" in text or "]" in text:
            sys.exit(f"FEHLER Zeile {ln}: unbekannte/kaputte Annotation in: {text!r}")
        if not text:
            sys.exit(f"FEHLER Zeile {ln}: leerer Turn bei {name}")
        w = len(text.split())
        turns.append((name, words, words + w))
        words += w
    if not turns:
        sys.exit("FEHLER: leeres Skript")
    return turns, cues, beats, words

def tighten_and_level(x):
    win = int(SR * 0.02); m = len(x) // win
    rms = np.sqrt((x[:m*win].reshape(m, win) ** 2).mean(axis=1))
    act = rms > 0.006
    segs, i = [], 0
    while i < m:
        if act[i]:
            j, gap = i, 0
            while j < m and gap < 23:
                gap = gap + 1 if not act[j] else 0; j += 1
            segs.append((i, j - gap)); i = j
        else:
            i += 1
    out = []
    for a, b in segs:
        seg = x[a*win:b*win].copy()
        if len(seg) < SR * 0.2:
            continue
        w2 = int(SR * 0.01); mm = len(seg) // w2
        r = np.sqrt((seg[:mm*w2].reshape(mm, w2) ** 2).mean(axis=1))
        keep = np.ones(mm, bool); i = 0
        while i < mm:
            if r[i] < 0.006:
                j = i
                while j < mm and r[j] < 0.006:
                    j += 1
                if (j - i) * 0.01 > 0.35:
                    keep[i+18:j] = False
                i = j
            else:
                i += 1
        seg = np.concatenate([seg[k*w2:(k+1)*w2] for k in range(mm) if keep[k]] + [seg[mm*w2:]])
        seg = seg / np.sqrt((seg ** 2).mean()) * 0.105
        peak = np.abs(seg).max()
        if peak > 0.72:
            seg *= 0.72 / peak
        f = int(0.008 * SR)
        seg[:f] *= np.linspace(0, 1, f); seg[-f:] *= np.linspace(1, 0, f)
        out.append(seg); out.append(np.zeros(int(SR * 0.32)))
    return np.concatenate(out), len(segs)

def add(buf, sig, start, pan=0.0, gain=1.0):
    s = int(start); e = min(len(buf), s + len(sig))
    if e <= s or s < 0:
        return
    sig = sig[:e-s] * gain
    buf[s:e, 0] += sig * np.sqrt((1 - pan) / 2)
    buf[s:e, 1] += sig * np.sqrt((1 + pan) / 2)

def sting(up=True):
    n = int(2.6 * SR); out = np.zeros((n, 2))
    notes = [146.83, 174.61, 220.0, 293.66] if up else [293.66, 220.0, 174.61, 146.83]
    for i, f in enumerate(notes):
        s = int(i * 0.32 * SR); tt = np.arange(n - s) / SR
        tone = (np.sin(2*np.pi*f*tt) + 0.4*np.sin(4*np.pi*f*tt)) * np.exp(-tt * 1.4) * 0.09
        add(out, tone, s, pan=-0.3 + 0.2 * i)
    return out

def fx_sound(kind):
    if kind == "beep":
        n = int(0.09 * SR); tt = np.arange(n) / SR
        return np.sin(2*np.pi*1320*tt) * np.exp(-tt * 45) * 0.035
    if kind == "keys":
        out = np.zeros(int(1.4 * SR))
        for i in range(12):
            n = int(0.03 * SR); tt = np.arange(n) / SR
            s = int((i * 0.11 + rng.random() * 0.04) * SR)
            out[s:s+n] += np.sin(2*np.pi*2400*tt) * np.exp(-tt * 260) * 0.028
        return out
    if kind == "thunder":
        n = int(3.5 * SR)
        x = sosfilt(butter(2, 110, btype="low", fs=SR, output="sos"), rng.normal(0, 1, n))
        return x / np.abs(x).max() * np.sin(np.pi * np.arange(n) / n) ** 1.5 * 0.09
    if kind == "whoosh":
        n = int(1.6 * SR)
        x = sosfilt(butter(2, [300, 1400], btype="band", fs=SR, output="sos"), rng.normal(0, 1, n))
        return x / np.abs(x).max() * np.sin(np.pi * np.arange(n) / n) ** 2 * 0.05
    if kind == "subdrop":
        n = int(1.4 * SR); tt = np.arange(n) / SR
        f = 90 * np.exp(-tt * 1.6) + 34
        return np.sin(2*np.pi*np.cumsum(f)/SR) * np.sin(np.pi * np.arange(n) / n) * 0.12
    if kind == "meow":
        n = int(0.55 * SR); tt = np.arange(n) / SR
        f = 620 + 380 * np.sin(np.pi * tt / 0.55)
        return np.sin(2*np.pi*np.cumsum(f)/SR) * np.sin(np.pi * np.arange(n) / n) ** 1.5 * 0.045
    if kind == "purr":
        n = int(3.0 * SR); tt = np.arange(n) / SR
        return np.sin(2*np.pi*52*tt) * (0.55 + 0.45*np.sin(2*np.pi*23*tt)) * np.sin(np.pi*np.arange(n)/n) * 0.05
    if kind == "silence":  # Freitext-Cue ohne Klang: bewusste Stille, kein Raten
        return np.zeros(int(0.8 * SR))
    raise ValueError(kind)

def bed(total, env=None):
    out = np.zeros((total, 2), dtype=np.float32)
    sos_room = butter(2, 170, btype="low", fs=SR, output="sos")  # Raumton, kein Hiss
    from scipy.signal import sosfilt_zi
    for ch in range(2):
        zi = sosfilt_zi(sos_room) * 0
        for s in range(0, total, 30*SR):
            e = min(total, s + 30*SR)
            n, zi = sosfilt(sos_room, rng.normal(0, 1, e-s), zi=zi)
            out[s:e, ch] += n / 22.0 * 0.006
    chords = [(73.42, [146.83, 174.61, 220.0, 293.66]), (58.27, [116.54, 146.83, 174.61, 233.08]),
              (87.31, [174.61, 220.0, 261.63, 349.23]), (55.0, [110.0, 138.59, 164.81, 220.0])]
    seg = int(9 * SR)
    for s in range(0, total, seg):
        e = min(total, s + seg); tt = np.arange(e - s) / SR
        fade = np.sin(np.pi * np.arange(e - s) / (e - s)) ** 0.6
        root, notes = chords[(s // seg) % 4]
        drone = np.sin(2*np.pi*root*tt) + 0.25 * np.sin(4*np.pi*root*tt)
        out[s:e, 0] += drone * fade * 0.020; out[s:e, 1] += drone * fade * 0.020
        for k, f in enumerate(notes):
            tone = np.sin(2*np.pi*f*tt) + 0.30*np.sin(4*np.pi*f*tt) + 0.10*np.sin(6*np.pi*f*tt)
            pan = -0.5 + 0.33 * k
            out[s:e, 0] += tone * fade * 0.013 * np.sqrt((1 - pan) / 2)
            out[s:e, 1] += tone * fade * 0.013 * np.sqrt((1 + pan) / 2)
    if env is not None:
        out = out * env[:, None]  # Musik folgt den Story-Beats, nicht durchgaengig
    motif = [293.66, 349.23, 440.0, 349.23, 261.63, 293.66]
    for i, pos in enumerate(range(int(6*SR), total - int(8*SR), int(23*SR))):
        n = int(2.2 * SR); tt = np.arange(n) / SR; f = motif[i % len(motif)]
        pluck = (np.sin(2*np.pi*f*tt) + 0.45*np.sin(4*np.pi*f*tt)) * np.exp(-tt * 1.8)
        g = 0.045 * (1.0 if env is None else float(np.clip(1.2 - env[pos], 0, 1)))
        add(out, pluck, pos, pan=-0.35 if i % 2 else 0.35, gain=g)
    return out

def split_phrases(ad):
    win = int(SR * 0.02); m = len(ad) // win
    rms = np.sqrt((ad[:m*win].reshape(m, win) ** 2).mean(axis=1)); act = rms > 0.008
    phrases, i = [], 0
    while i < m:
        if act[i]:
            j, gap = i, 0
            while j < m and gap < 12:
                gap = gap + 1 if not act[j] else 0; j += 1
            phrases.append(ad[i*win:(j-gap)*win]); i = j
        else:
            i += 1
    return phrases

# --- Ambiente-Schicht (zusammengefuehrt aus ambience.py, immersion.py, compose.py) ---
LEITMOTIFS = {"Ich":[220,261.63,329.63,261.63],"System":[880,659.25,783.99,880],
 "Kim":[523.25,659.25,783.99,659.25],"Bruno":[146.83,146.83,220,196],
 "Horst":[174.61,220,174.61,146.83],"Leo":[392,493.88,587.33,493.88],
 "Shinon":[659.25,783.99,987.77,783.99],"Vannon":[146.83,220,174.61,220],
 "Lhytaria":[440,523.25,659.25,523.25],"Lillith":[466.16,622.25,466.16,311.13],
 "Jenova":[587.33,880,587.33,440]}
FOLEY_MAP = [("stempel","impact-sounds/Audio/impactGeneric_medium_000.ogg"),
 ("münzen","interface-sounds/Audio/drop_001.ogg"),("muenzen","interface-sounds/Audio/drop_001.ogg"),
 ("papier","rpg-audio/Audio/bookFlip1.ogg"),("buch","rpg-audio/Audio/bookOpen.ogg"),
 ("schritte","impact-sounds/Audio/footstep_wood_000.ogg"),
 ("karren","impact-sounds/Audio/footstep_concrete_000.ogg"),
 ("tür","rpg-audio/Audio/doorOpen_1.ogg"),("tuer","rpg-audio/Audio/doorOpen_1.ogg"),
 ("stuhl","rpg-audio/Audio/creak1.ogg"),("metall","impact-sounds/Audio/impactMetal_medium_000.ogg"),
 ("glocke","impact-sounds/Audio/impactBell_heavy_000.ogg")]
def ambience_layer(total, env, level=1.8):
    """Persistente Szenenereignisse, in Bloecken gerechnet (Speicher).
    Raumbrummen, fernes Murmeln, Wasser/Strasse; Pegel folgt Beat-Huellkurve."""
    out = np.zeros((total, 2), dtype=np.float32)
    sos_w = butter(2, 420, btype="low", fs=SR, output="sos")
    from scipy.signal import sosfilt_zi
    zi = sosfilt_zi(sos_w) * 0
    blk = 30 * SR
    for s in range(0, total, blk):
        e = min(total, s + blk); t = np.arange(s, e) / SR; ev = env[s:e]
        hum = np.sin(2*np.pi*50*t) * 0.010 * level * (0.8 + 0.2*np.sin(2*np.pi*0.1*t))
        murmur = sum(np.sin(2*np.pi*f*t*(1+0.02*np.sin(2*np.pi*0.7*t))) for f in (180,240,320)) / 3
        murmur = murmur * 0.014 * level * (0.6 + 0.4*np.sin(2*np.pi*1.7*t)**2) * (0.4 + ev)
        water, zi = sosfilt(sos_w, rng.normal(0, 1, e-s), zi=zi)
        water = water / 18.0 * 0.012 * level * (0.4 + ev)
        out[s:e, 0] += hum * 1.0 + murmur * 0.58 + water * 1.0
        out[s:e, 1] += hum * 0.64 + murmur * 1.0 + water * 0.52
    return out
def foley_for(desc):
    """Freitext-Cue -> echtes CC0-Sample, Lizenz-Check fail-closed (licenses.py)."""
    low = desc.lower()
    for key, rel in FOLEY_MAP:
        if key in low:
            import licenses
            licenses.assert_usable(rel.split("/")[0])
            path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "samples", rel)
            if os.path.exists(path):
                return decode(path), rel
    return None, None
def leitmotif(name):
    notes = LEITMOTIFS.get(name)
    if not notes: return None
    n = int(1.6*SR); out = np.zeros(n)
    for i, f in enumerate(notes):
        s = int(i*0.22*SR); tt = np.arange(n-s)/SR
        out[s:] += np.sin(2*np.pi*f*tt) * np.exp(-tt*2.2) * 0.030
    return out


def main():
    ap = argparse.ArgumentParser(description="Hoerbuch-Pipeline (agentenunabhaengig)")
    ap.add_argument("--script", required=True)
    ap.add_argument("--cast", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--title", default="Hoerbuch")
    ap.add_argument("--voice-audio", help="vorhandene rohe Sprachdatei statt TTS")
    ap.add_argument("--adlibs-audio", help="rohe Adlib-Datei (kurze Reaktionen)")
    ap.add_argument("--tts-bin", default=os.environ.get("HOERBUCH_TTS_BIN", "/opt/hatch/bin/tts"))
    ap.add_argument("--lufs", type=float, default=-16.0)
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--ambience-level", type=float, default=1.8)
    ap.add_argument("--width", type=float, default=1.9, help="Stereo-Breite Bett/Ambiente/FX (Mid-Side)")
    ap.add_argument("--ambience", choices=["auto", "none"], default="auto",
                    help="Ambiente-Schicht: Raumbrummen/Murmeln/Wasser + Foley + Leitmotive")
    args = ap.parse_args()

    cast = json.load(open(args.cast, encoding="utf-8"))
    for name, cfg in cast["speakers"].items():
        if cfg.get("fx", "none") not in FX_PROFILES:
            sys.exit(f"FEHLER: unbekanntes FX-Profil {cfg.get('fx')} bei {name}")
    turns, cues, beats, total_words = parse_script(args.script, cast)
    print(f"Skript ok: {len(turns)} Turns, {total_words} Woerter, {len(cues)} FX-Cues, {len(beats)} Story-Beats")
    if args.dry_run:
        print("Dry-Run: Validierung bestanden, nichts gerendert.")
        return

    with tempfile.TemporaryDirectory() as tmp:
        voice_path = args.voice_audio
        if not voice_path:
            voice_path = os.path.join(tmp, "voice.mp3")
            clean = os.path.join(tmp, "clean.txt")
            with open(clean, "w", encoding="utf-8") as fh:
                for line in open(args.script, encoding="utf-8"):
                    if not re.fullmatch(r"\[(FX|BEAT):[^\]]+\]\s*", line.strip()):
                        fh.write(re.sub(r"\[(tempo|pause|reaktion|pitch|gain|foley):[^\]]+\]\s*", "", line))
            cmd = [args.tts_bin, "synthesize-script", "--script", clean,
                   "--language", cast.get("language", "de"), "--output", voice_path]
            used = sorted({n for n, _, _ in turns})
            for name in used:
                cmd += ["--speaker", f"{name}={cast['speakers'][name]['voice']}"]
            subprocess.run(cmd, check=True)

        voice, nseg = tighten_and_level(decode(voice_path))
        voice = np.tanh(voice * 1.6) / np.tanh(1.6) * 0.55 + voice * 0.45  # subtile Saettigung
        INTRO, OUTRO = int(3.2 * SR), int(4.0 * SR)
        vlen = len(voice)
        total = INTRO + vlen + OUTRO
        voc = np.zeros((total, 2), dtype=np.float32)
        voc[INTRO:INTRO+vlen, 0] = voice
        voc[INTRO:INTRO+vlen, 1] = voice

        sos_hp = butter(2, 3500, btype="high", fs=SR, output="sos")
        sos_lp = butter(2, 900, btype="low", fs=SR, output="sos")
        for name, a, b in turns:  # Persona-FX, Position ueber Wortanteil
            s = INTRO + int(a / total_words * vlen)
            seg = voice[int(a/total_words*vlen):int(b/total_words*vlen)]
            if len(seg) < 1000:
                continue
            fx = cast["speakers"][name].get("fx", "none")
            if fx == "echo":
                add(voc, seg, s + int(0.22*SR), pan=-0.4, gain=0.08)
                add(voc, seg, s + int(0.44*SR), pan=0.4, gain=0.04)
            elif fx == "stereo_double":
                add(voc, seg, s + int(0.018*SR), pan=-0.8, gain=0.28)
                add(voc, seg, s + int(0.027*SR), pan=0.8, gain=0.28)
            elif fx == "warmth":
                add(voc, sosfilt(sos_lp, seg), s, gain=0.35)
            elif fx == "presence":
                add(voc, sosfilt(sos_hp, seg), s, gain=0.18)
            elif fx == "slap":
                add(voc, seg, s + int(0.09*SR), pan=0.3, gain=0.10)

        del voice
        import gc; gc.collect()
        ir_len = int(1.9 * SR); t = np.arange(ir_len) / SR
        ir = sosfilt(butter(2, 3200, btype="low", fs=SR, output="sos"),
                     rng.normal(0, 1, ir_len) * np.exp(-t * 3.2))
        ir /= np.sqrt((ir ** 2).sum())
        for ch, shift in ((0, 0), (1, 211)):
            irch = np.roll(ir, shift)
            for s in range(0, total, 60*SR):
                e = min(total, s + 60*SR)
                seg = voc[max(0, s-ir_len):e, ch]
                wet = fftconvolve(seg, irch)
                off = ir_len if s >= ir_len else s
                voc[s:e, ch] += wet[off:off+(e-s)] * 0.05

        fxbus = np.zeros((total, 2), dtype=np.float32)
        for i, f in enumerate([880, 1174, 1568]):  # Terminal-Boot
            n = int(0.09 * SR); tt = np.arange(n) / SR
            add(fxbus, np.sin(2*np.pi*f*tt) * np.exp(-tt*45) * 0.035, int((0.7 + i*0.35)*SR), pan=-0.2)
        add(fxbus, fx_sound("keys"), int(1.9*SR))
        add(fxbus, fx_sound("thunder"), int(0.2*SR), gain=0.8)
        auto = [(0.16, "whoosh"), (0.38, "subdrop"), (0.55, "whoosh"), (0.72, "thunder"), (0.86, "subdrop")]
        for frac, kind in auto:
            add(fxbus, fx_sound(kind), INTRO + int(frac * vlen) - int(0.5*SR))
        for kind, at_words, _desc in cues:  # explizite [FX:...]-Marker im Skript
            add(fxbus, fx_sound(kind), INTRO + int(at_words / total_words * vlen))
        add(fxbus, fx_sound("meow"), total - int(3.4*SR), pan=0.35)
        add(fxbus, fx_sound("purr"), total - int(3.0*SR), pan=-0.25)

        adlib_count = 0
        if args.adlibs_audio:
            phrases = split_phrases(decode(args.adlibs_audio))
            fracs = np.linspace(0.07, 0.95, max(len(phrases), 1))
            for k, ph in enumerate(phrases):
                ph = ph / np.sqrt((ph ** 2).mean()) * 0.045
                pos = INTRO + int(fracs[k] * vlen)
                add(fxbus, ph, pos, pan=-0.6 if k % 2 else 0.6)
                add(fxbus, ph, pos + int(0.24*SR), pan=0.6 if k % 2 else -0.6, gain=0.35)
            adlib_count = len(phrases)

        # Story-Beat-Huellkurve: Intensitaet pro Abschnitt, geglaettet,
        # Drop (Bett fast weg) kurz vor Intensitaetsspruengen = Reveal-Moment.
        env = np.full(total, 0.45, dtype=np.float32)
        beat_points = [(INTRO + int(w / total_words * vlen), inten) for _, inten, w in beats]
        for k, (pos, inten) in enumerate(beat_points):
            end = beat_points[k+1][0] if k + 1 < len(beat_points) else total
            env[pos:end] = inten
            if k > 0 and inten - beat_points[k-1][1] >= 0.25:
                d0 = max(0, pos - int(1.2*SR))
                env[d0:pos] *= np.linspace(1.0, 0.08, pos - d0)
        win_s = int(1.6 * SR)
        csum = np.concatenate([[0.0], np.cumsum(env)])
        idx = np.arange(total)
        lo = np.maximum(idx - win_s // 2, 0); hi = np.minimum(idx + win_s // 2, total)
        env = (csum[hi] - csum[lo]) / (hi - lo)
        env[:INTRO] = np.linspace(0.25, env[INTRO], INTRO)
        # Puls-Schicht nur in spannenden Beats
        pulse = np.zeros((total, 2), dtype=np.float32)
        pos = INTRO
        while pos < total - int(SR):
            if env[pos] > 0.62:
                n = int(0.28 * SR); tt = np.arange(n) / SR
                f = 82 * np.exp(-tt * 9) + 44
                thump = np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-tt * 11)
                add(pulse, thump, pos, gain=0.16 * float(env[pos]))
                pos += int(1.15 * SR)
            else:
                pos += int(0.4 * SR)
        mono = np.abs(voc).mean(axis=1); win = int(0.06 * SR)
        e = np.clip(np.convolve(mono, np.ones(win)/win, mode="same") * 5, 0, 1)
        # Sprecher im Raum: Pan-Profile aus audio_director.py
        try:
            from audio_director import SPEAKER_PROFILES
        except Exception:
            SPEAKER_PROFILES = {}
        pan_env = np.zeros(total, dtype=np.float32)
        for name, a, b in turns:
            s0 = INTRO + int(a / total_words * vlen); s1 = INTRO + int(b / total_words * vlen)
            pan_env[s0:s1] = SPEAKER_PROFILES.get(name, {}).get("pan", 0)
        csum = np.concatenate([[0.0], np.cumsum(pan_env)]); idx = np.arange(total)
        lo = np.maximum(idx - SR//4, 0); hi = np.minimum(idx + SR//4, total)
        pan_env = (csum[hi] - csum[lo]) / (hi - lo)
        voc[:, 0] *= (1 - np.maximum(pan_env, 0) * 0.55); voc[:, 1] *= (1 + np.minimum(pan_env, 0) * 0.55)
        # Foley-Samples + Leitmotive bei Erstauftritt
        foley_used, motifs_used = [], []
        for kind, at_words, desc in cues:
            sig, rel = foley_for(desc)
            if sig is not None:
                add(fxbus, sig, INTRO + int(at_words / total_words * vlen), gain=0.9)
                foley_used.append(rel)
        scene_foley = ["rpg-audio/Audio/doorOpen_1.ogg", "rpg-audio/Audio/creak1.ogg",
                       "impact-sounds/Audio/footstep_wood_001.ogg", "rpg-audio/Audio/doorClose_1.ogg",
                       "impact-sounds/Audio/impactBell_heavy_001.ogg", "impact-sounds/Audio/footstep_concrete_001.ogg"]
        for bi, (bname, inten, bwords) in enumerate(beats):
            rel = scene_foley[bi % len(scene_foley)]
            import licenses; licenses.assert_usable(rel.split("/")[0])
            sp = os.path.join(os.path.dirname(os.path.abspath(__file__)), "samples", rel)
            if os.path.exists(sp):
                add(fxbus, decode(sp), INTRO + int(bwords / total_words * vlen),
                    pan=-0.4 if bi % 2 else 0.4, gain=0.7)
                foley_used.append(rel)
        seen = set()
        for name, a, b in turns:
            if name not in seen:
                seen.add(name); mot = leitmotif(name)
                if mot is not None:
                    add(fxbus, mot, max(0, INTRO + int(a / total_words * vlen) - int(0.4*SR)),
                        pan=SPEAKER_PROFILES.get(name, {}).get("pan", 0))
                    motifs_used.append(name)
        amb = ambience_layer(total, env, args.ambience_level) if args.ambience == "auto" else np.zeros((total, 2), dtype=np.float32)
        wide = bed(total, env) + amb + fxbus
        mid = (wide[:, 0] + wide[:, 1]) / 2; side = (wide[:, 0] - wide[:, 1]) / 2
        wide[:, 0] = mid + side * args.width; wide[:, 1] = mid - side * args.width
        mix = wide * (1 - 0.45 * e)[:, None] + pulse * (1 - 0.4 * e)[:, None] + voc
        intro, outro = sting(True), sting(False)
        mix[:len(intro)] += intro * 0.9
        mix[-len(outro):] += outro * 0.75
        fi, fo = int(0.6*SR), int(2.8*SR)
        mix[:fi] *= np.linspace(0, 1, fi)[:, None]
        mix[-fo:] *= np.linspace(1, 0, fo)[:, None]
        mix = np.tanh(mix * 1.08) / np.tanh(1.08)
        mix = mix / np.abs(mix).max() * 0.89

        wav = os.path.join(tmp, "mix.wav")
        with wave.open(wav, "wb") as w:
            w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
            w.writeframes((mix * 32767).astype(np.int16).tobytes())
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", wav,
                        "-af", f"loudnorm=I={args.lufs}:TP=-1.5:LRA=11",
                        "-codec:a", "libmp3lame", "-b:a", "192k",
                        "-metadata", f"title={args.title}", "-metadata", "artist=Shinon",
                        args.out], check=True)

    # Messbericht, fail-closed
    probe = subprocess.run(["ffmpeg", "-i", args.out, "-af", "loudnorm=print_format=json",
                            "-f", "null", "-"], capture_output=True, text=True).stderr
    meas = json.loads(probe[probe.rindex("{"):probe.rindex("}")+1])
    report = {"title": args.title, "out": args.out, "duration_s": round(total / SR, 1),
              "segments": nseg, "adlibs": adlib_count,
              "lufs_i": float(meas["input_i"]), "true_peak": float(meas["input_tp"]),
              "loudness_range": float(meas["input_lra"]),
              "stereo_corr": round(float(np.corrcoef(mix[:, 0], mix[:, 1])[0, 1]), 3),
              "hiss_bed": False, "ambience": args.ambience, "ambience_level": args.ambience_level, "width": args.width, "foley": foley_used, "leitmotifs": motifs_used, "story_beats": [{"name": n, "intensity": i} for n, i, _ in beats]}
    ok = abs(report["lufs_i"] - args.lufs) <= 1.5 and report["true_peak"] <= -1.0
    report["gate"] = "gruen" if ok else "ROT"
    json.dump(report, open(args.out + ".report.json", "w"), indent=2, ensure_ascii=False)
    print(json.dumps(report, indent=2, ensure_ascii=False))
    if not ok:
        sys.exit("GATE ROT: Master ausserhalb der Zielwerte")

if __name__ == "__main__":
    main()
