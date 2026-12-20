# Studio-API — Agenten-Schnittstelle

Ein Einstieg für Agenten, eine Oberfläche für Menschen (`studio.html`).
Beide Produktionswege bleiben klar getrennt. Die Pipeline wird nur
aufgerufen, nie umgangen: Gates, Lizenz-Check und Provenienz gelten immer.

## Start

```sh
cd hoerbuch-pipeline
node scripts/studio-server.mjs  # Menschen: http://127.0.0.1:8765/studio.html
python3 studio.py --help        # Agenten: CLI unten
```

`studio.html` direkt als Datei öffnen geht auch (ansehen); Produktion und
Sample-Wiedergabe brauchen den lokalen Server.

## HTTP-Produktion (`scripts/studio-server.mjs`, nur 127.0.0.1)

```sh
curl -X POST http://127.0.0.1:8765/api/produce -H 'content-type: application/json' \
  -d '{"contractPath":"examples/webkit-faden.scene.json"}'          # -> story.mjs
curl -X POST http://127.0.0.1:8765/api/produce -H 'content-type: application/json' \
  -d '{"contract":{...},"format":"audio","tts":"mix","dauer":78}'  # -> audio.mjs
curl -X POST http://127.0.0.1:8765/api/produce -H 'content-type: application/json' \
  -d '{"script":"Shinon: Hallo.\nLhytaria: Die Seite ist warm.","mode":"beat"}'
# -> studio.py produce (beat|mehrspur)
curl http://127.0.0.1:8765/api/health
```

Genau eine Eingabe (`contract`|`contractPath`|`script`); `contractPath`
muss im Pipeline-Verzeichnis liegen. Ausgaben unter
`ausgaben/studio-jobs/<job>/` (`audio.mp3`, bei story zusätzlich
`storyboard.html`/`panels.json`), abrufbar über die `audio_url` der
Antwort. Erfolg: `{"ok":true,"job":...,"audio_url":...,"ergebnis":{...}}`.
Fehler: `{"ok":false,"fehler":{"code":2|3|4|5|6,"meldung":...}}` mit
HTTP 400/422/422/422/500; dazu 404 Route, 405 Methode, 409 Produktion
läuft bereits, 413 Body >5 MB, 504 Timeout (15 min, `STUDIO_PRODUCE_TIMEOUT_MS`).
Port über `STUDIO_PORT` (Default 8765). Gates der Kindprozesse gelten
unverändert; der Server umgeht nichts.

## Vertrag (alle Befehle)

- stdout = genau ein JSON-Objekt. Erfolg: `{"ok": true, ...}`, Exit 0.
- Fehler: `{"ok": false, "fehler": {"code": "...", "meldung": "..."}}`.
- Kein stiller Fehlschlag, kein Raten: unbekannte Sprecher, Annotationen,
  Samples ohne Lizenz und rotes Gate brechen fail-closed ab.

| Exit | Code | Bedeutung |
|---|---|---|
| 0 | — | ok |
| 2 | `EINGABE`/`USAGE` | Datei fehlt / falscher Aufruf |
| 3 | `VALIDIERUNG` | Skript, Sprecher, Annotation oder Manifest ungültig |
| 4 | `LIZENZ` | Sample ohne nachgewiesene Lizenz (z. B. `cat-purring.ogg`) |
| 5 | `GATE_ROT` | QS-Gate rot (LUFS/True Peak/LRA außerhalb) |
| 6 | `PRODUKTION` | Render/TTS fehlgeschlagen, Meldung enthält Ursache |

## Befehle

```sh
python3 studio.py samples
# {"ok":true,"anzahl":283,"lizenzen":{"nutzbar_cc0":[...],"gesperrt_unverifiziert":[...]},
#  "samples":[{"pfad":"rpg-audio/Audio/bookFlip1.ogg","pack":"rpg-audio","bytes":123,
#              "nutzbar":true,"annotation":"[foley:rpg-audio/Audio/bookFlip1.ogg@0]"}]}

python3 studio.py licenses          # Lizenzstand allein
python3 studio.py cast [--cast cast.json]
# {"ok":true,"anzahl":23,"sprecher":[{"name":"Shinon","role":"orchestrator",
#  "fx":"presence","voice":"avocado_v2:...","unverified":false}]}

python3 studio.py validate --mode beat     --script <skript.txt> [--cast cast.json]
python3 studio.py validate --mode mehrspur --script <skript.txt> [--cast cast.json]
# beat: Dry-Run von hoerbuch.py. mehrspur: compose-Parser + Manifest, kein Rendern.

python3 studio.py lint --script <skript.txt>
# Struktur-Lint (Dialoganteil, Beats, Flaggen) als JSON, kein Kunst-Gate.

python3 studio.py gate --report <out.mp3.report.json>
# {"ok":true,"gate":"gruen","report":{...}}  Exit 5 bei rot.

python3 studio.py produce --mode beat     --script <s> --out <o.mp3> [--title T] [--ambience auto|none]
python3 studio.py produce --mode mehrspur --script <s> --out <o.mp3>
# {"ok":true,"modus":"beat","out":"...","ergebnis":{...Report/Revision...}}
```

## Modi (klar getrennt, Felix-Entscheidung 2026-12-20)

- **beat** (`hoerbuch.py`): Skript + Cast → Beat-Hüllkurve, Musikbett,
  Ambiente (Raum/Murmeln/Wasser, Sidechain-Ducking), Foley aus
  Freitext-Cues, Leitmotive, Persona-FX. Report: `<out>.report.json`,
  Gate LUFS ±1,5 / True Peak ≤ −1,0.
- **mehrspur** (`compose.py`): Turns einzeln aus Cache (Integrität +
  Provenienz), echte Überlappung, Regie pro Turn
  (`[tempo:96] [pause:0.6] [pitch:1.03] [gain:0.9] [reaktion:atem@-0.6]
  [foley:pack/datei.ogg@offset]`), Manifest- und Lizenz-Gate,
  Revision: `<out>.revision.json`, QS LUFS −16±1 / TP ≤ −1 / LRA 2–11.

## Eingabeformat

`Sprecher: Text` pro Zeile, Sprecher muss im Cast stehen.
`[BEAT:name:0.5]` und `[FX: Beschreibung]` als eigene Zeile.
Annotationen landen nie im gesprochenen Text (fail-closed getestet).

## Ehrliche Grenzen

Binaural ohne HRTF-Datei nicht verfügbar. Satzmelodie/Wortbetonung nicht
steuerbar (TTS: Text/Stimme/Speed). 8 Sprecher ohne Voice-ID sind
UNVERIFIED und rendern erst nach Zuordnung. Abnahme = Gate + Felix' Ohr,
kein Befehl ersetzt sie.
