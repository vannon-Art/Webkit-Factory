# Webkit Audio Studio — ein Produkt, zwei Formate

Webkit (Webtoon-Engine, Contract→Plan→Canvas→PDF, Node, kein Daemon)
und Audio-Pipeline aus einem Guss: **eine Story-Quelle** (Webkit
Scene-Contract `agent-factory.scene/2`) erzeugt **zwei Formate** —
Storyboard/Panel-Vorschau und Kapitel-Audio mit Panel-Timing.
Fail-closed Gates, Messwerte statt Behauptung, Abnahme = Gate + Ohr.

## Gemeinsames Setup (ein Installer)

Voraussetzungen: Node 24, Python ≥3.11, `ffmpeg`/`ffprobe` im PATH.

```sh
npm run setup          # .venv-tts + torch-CPU + requirements.txt (gepinnt)
npm run setup:core     # Kern ohne lokale TTS-Provider
npm run setup:check    # nur pruefen, JSON, nichts installieren
npm test
```

Modelle sind nicht im Repo (`models/` gitignored, nur `LIZENZEN.md`
versioniert): Piper-Stimmen nach `models/piper/` (`.onnx`+`.onnx.json`,
deutsch: kerstin/thorsten CC0, eva_k Lizenz offen), Pocket-Gewichte
einmalig nach `models/hf/` laden (danach `HF_HUB_OFFLINE=1`, offline).
Fehlendes Modell = klare Fehlermeldung, keine stille Produktion.
Legacy-TTS ist externer Vertrag (`HOERBUCH_TTS_BIN`), Voice-IDs in
`cast.json` gehoeren zu diesem Provider; lokal `piper:`/`pocket:`-Praefixe.

## Oberflaechen (einheitliche Befehle)

| Wer | Befehl | Zweck |
|---|---|---|
| alle | `npm run setup[:core\|:check]` | Installation/Pruefung |
| Agenten+Menschen | `npm run story -- --contract scene.json --out-dir out/kapitel` | Storyboard + Audio + panels.json, Konsistenz fail-closed |
| Agenten | `npm run audio -- --contract scene.json --out out/kapitel.mp3` | nur Audio + Panel-Manifest |
| Agenten | `npm run studio -- samples\|cast\|validate\|produce\|story\|audio …` | JSON-CLI (`studio-api.md`), story/audio reichen an Node durch |
| Menschen | `npm run studio:ui` → 127.0.0.1:8765/studio.html | Studio-UI mit Produktion (`POST /api/produce`, nur localhost) |

Alle CLI-Ausgaben: genau ein JSON-Objekt, Exit 2 Eingabe,
3 Validierung/Konsistenz, 4 Lizenz, 5 Gate rot, 6 Produktion.

## Speicher-Contract (ein Verzeichnislayout)

```
contracts/     Scene-/Cast-Schemas + Normalisierung (contracts.py)
examples/      Beispiel-Contracts (einzige Story-Quelle im Repo)
scripts/       setup.mjs story.mjs audio.mjs (Node, wie Webkit scripts/)
cast.json      lokale Stimmen je Provider (Cast-Wahrheit lokal)
samples/       CC0-Foley-Packs + LICENSES.md (Lizenz-Gate am Einsatzort)
models/        Piper/Pocket-Modelle, gitignored ausser LIZENZEN.md
segment-cache/ TTS-Segment-Cache mit Sidecar-Provenienz, gitignored
ausgaben/      Produkte + Reports + panels.json, gitignored (MP3/WAV)
legacy/        Altlasten-Liste, markiert statt geloescht
.venv-tts/     einzige Python-Umgebung, gitignored
```
Cache/Modelle/Ausgaben sind reproduzierbar bzw. Download, nie Wahrheit.
Wahrheit sind Contract + Cast + Code + Samples-Lizenzen.

## Hierarchie (Module ohne Altlasten)

`scripts/story.mjs` → `webkit.py` (Contract→Director-Skript, Manifest)
→ `director.py` (Regie: Erzaehlung/Dialog/Gedanke, Musik-Bogen,
Kulisse, Foley, Uebergaenge) → `segment_cache.py` (TTS-Provider
Legacy/Piper/Pocket, Cache/Provenienz) + `transitions.py`
(Crossfade/Dynamics) + `immersion.py` (Loudnorm/QS-Gate) +
`licenses.py` (CC0-Gate). `contracts.py` normalisiert Cast/Scene.
Deprecated, nur noch ueber Studio-Altmodi erreichbar: `hoerbuch.py`
(beat), `compose.py` (mehrspur) — siehe `legacy/README.md`.

---
## Zwei Modi, klar getrennt

**`beat` (`hoerbuch.py`)**: Gesamtlauf, Musikbett folgt
`[BEAT:name:0.0-1.0]`, Szenen-FX `[FX:cue]`/`[FX: Freitext]`,
Persona-FX, Ambiente-Ducking, Loudnorm, `<out>.report.json`.

**`mehrspur` (`compose.py`)**: Turns einzeln aus Segment-Cache
(Hash Stimme|Tempo|Text, Sidecar-Provenienz, Hit-Integrität),
echte Überlappung, Regie pro Turn `[tempo:96] [pause:0.6]
[pitch:1.03] [gain:0.95] [reaktion:atem@-0.6]
[foley:rpg-audio/doorOpen_1.ogg@0]`, `<out>.revision.json`.

```sh
python3 studio.py validate --mode beat     --script examples/kapitel-eins-beats-skript.txt
python3 studio.py validate --mode mehrspur --script resources/storybooks/widerspruch-bezahlen-skript.txt
python3 studio.py produce  --mode mehrspur --script <skript> --out ausgaben/episode.mp3
```

Annotationen landen nie im gesprochenen Text. Unbekannte
Annotationen/Sprecher und Sprecher ohne Voice-ID (UNVERIFIED,
aktuell 8) blockieren fail-closed — in beiden Modi.

## Studio

Menschen: `node scripts/studio-server.mjs` (oder `npm run studio:ui`) →
`http://127.0.0.1:8765/studio.html` (Skript/Cast/Samples/Gate ansehen,
Foley-Annotation kopieren, Skript direkt produzieren). Der Server bindet
nur 127.0.0.1; `POST /api/produce` nimmt genau eine Eingabe:
`{"contract": {...}}`/`{"contractPath": "examples/…"}` → `story.mjs`
(Storyboard+Audio, `format:"audio"` → `audio.mjs`) oder
`{"script": "...", "mode": "beat"|"mehrspur"}` → `studio.py produce`.
Ausgaben unter `ausgaben/studio-jobs/<job>/`, Antwort JSON mit
`audio_url`; Fehlercodes wie CLI (2/3/4/5/6 → HTTP 400/422/422/422/500).
Eine Produktion zur Zeit (sonst HTTP 409). Details: `studio-api.md`.
Agenten: `studio.py`, JSON-Vertrag in `studio-api.md`
(`samples|licenses|cast|validate|lint|gate|produce`, Exit 2–6).

## Gates

QS: LUFS −16±1, True Peak ≤ −1, LRA 2–11 (entfällt < 30 s),
geprüft am Ausgang; rot = keine Auslieferung, alte Datei bleibt.
Manifest-Validierung (Mehrspur), Lizenz-Gate am Foley-Einsatzort
(nur nachgewiesenes CC0, `samples/LICENSES.md`;
`cat-purring.ogg` gesperrt). Abnahme = Gate grün plus Ohr.
Grünes Gate ist kein gutes Hörbuch.

## Ehrliche Grenzen

Binaural ohne HRTF-Datei nicht verfügbar (gekennzeichnet, nicht
vorgetäuscht). Satzmelodie/Wortbetonung nicht steuerbar (TTS nur
Text/Stimme/Speed; Nachbearbeitung pro Turn global). Reaktionen
synthetisiert, Ambiente-Raumquellen teils synthetisch.
`cast.factory.json`/`cast.ego.json` Legacy; Cast-Wahrheit ist
`cast.json`. Kein Dauer-Hiss, Effekte nur dramaturgisch.

## Bestand

Code `studio.py director.py hoerbuch.py compose.py segment_cache.py
ambience.py immersion.py audio_director.py licenses.py
struktur_lint.py`, Tests `test_*.py` (alle grün Pflicht),
Wissen `resources/`, Samples `samples/` (283 Kenney-CC0-OGG).
Cache, ZIPs, MP3/WAV-Ausgaben per `.gitignore` ausgeschlossen.

## Webkit-Factory-Integration

Die Audio-Pipeline ist als Teil der Webkit-Factory (Webtoon-Engine,
Contract→Plan→Canvas→PDF, Node, kein Daemon) nutzbar: ein Prozess pro
Kapitel, wie die übrigen `scripts/*.mjs`. Ausgerichtet an der echten
Struktur (live geprüft 2026-12-20, `vannon-Art/Webkit-Factory`):
`chapter.config.mjs` exportiert `CHAPTER` mit `cast.catalog`
(`assets/chapter01/v2/cast/cast.json`, Format `agent-factory.cast/1`,
`characters[].id/name`), Scene-Contracts sind
`agent-factory.scene/2` mit `panels[].cells[]`, darin
`caption`, `dialogue:[{speaker:'vannon',text,side}]` (lowercase
Cast-IDs) und `sfx:[{text}]`. `story/beats.json` trägt dort noch
keine Dialoge (`payloadStatus: partial`), Audio liest den Contract.

```sh
node scripts/audio.mjs --contract scene.json --out out/kapitel.mp3
node scripts/audio.mjs --chapter-config ../Webkit-Factory/chapter.config.mjs \
     --contract scene.json            # Cast + CHAPTER.out aus der Config
node scripts/audio.mjs --contract scene.json --out /tmp/x.mp3 --script-only
```

stdout ist genau ein JSON-Objekt, Fehler als
`{"ok":false,"fehler":{code,meldung}}`, Exit 2 Eingabe,
3 Validierung, 5 Gate rot, 6 Produktion. Ausgabe: MP3,
`<out>.report.json` (Director) und `<out>.panels.json`
(`webkit.audio-panels/1`: Panel-ID, `start_s`, `end_s`, `dauer_s`,
Turns) für synchrones Scrollen — Panel aktiv bei
`start_s <= currentTime < end_s`, FX-/Pausen-Lücken gehören zum
vorherigen Panel.

Optionale, additive Audio-Erweiterung im Contract (Renderer
ignoriert sie): `audio:{scene,tts,dauer_s}` am Contract,
`cell.audio:{beat,fx:'funk'|'auftritt:<cast-id>',pause_s,reaction}`
und `cell.thought:[{speaker,text}]` je Zelle. `caption` wird
Erzählung, `dialogue` Dialog im Raum, `thought` Innenstimme.
`sfx`-Text (KLIRR/NEIN) ist Bildsprache und wird nie gesprochen.
Unbekannte Cast-ID, falsches Format oder Annotation im Text
blockieren fail-closed.

Beispiel: `examples/webkit-faden.scene.json` (Shinon Schicht,
Vannon, Lhytaria) → `ausgaben/webkit-faden-demo-lhytaria.mp3` +
`.panels.json`, Gate grün. Lhytaria hat ein eigenes Mix-Mapping:
Legacy-Stimme aus `cast.json` (fail-closed, wenn sie fehlt), Pan −0,2;
Piper-Einzelmodus `de_DE-ramona-low` (Lizenz offen wie eva_k),
Pocket-Einzelmodus `anna` (CC-BY, Kollision mit Erzähler/Shinon -
keine dritte lizenzsaubere Pocket-Frauenstimme). Grenzen:
Musik/Ambiente synthetisch, Panel-Start
ist der erste Turn des Panels (Auftritts-FX davor gehört zeitlich
noch zum vorherigen Panel), Dauer ohne `dauer_s` ist Schätzung und
kann am Director scheitern statt still zu kürzen.

### Ein Quelle, zwei Formate (`scripts/story.mjs`)

Dieselbe Scene-Contract-Datei erzeugt Storyboard-Vorschau und Audio:

```sh
node scripts/story.mjs --contract scene.json --out-dir out/kapitel
# optional: --chapter-config ../Webkit-Factory/chapter.config.mjs
#           --cast cast.json --scene archiv-nacht --tts mix --dauer 78
```

Ausgaben im `--out-dir`: `storyboard.html` (Panel-Liste als
Canvas-Vorstufe mit Caption/Dialog/Gedanke/SFX, Audio-Player,
Panel-Klick springt zur Panel-Zeit, laufendes Panel markiert),
`audio.mp3`, `panels.json` (`webkit.audio-panels/1`, Panel-Timing)
und `audio.mp3.report.json` (Director). stdout ist genau ein
JSON-Objekt mit `konsistenz`-Ergebnis; Exit 2 Eingabe,
3 Validierung/Konsistenz, 5 Gate rot, 6 Produktion.

Konsistenzprüfung vor Auslieferung, fail-closed: jedes Panel
(Cell) in beiden Formaten in gleicher Reihenfolge, gesprochene
Texte (caption/dialogue/thought) im Audio-Report exakt wie im
Contract und im Storyboard, Turn-Abdeckung lückenlos, Timing
monoton und in der Audiodauer, Gate grün. Produktion läuft in
einem Staging-Verzeichnis; bei Abweichung wird es verworfen und
keine neue Ausgabe übernommen (alte Ausgaben bleiben unberührt).

Beispiel: `examples/webkit-faden.scene.json` →
`ausgaben/story-faden/` (9 Panels, 10 Turns, 78 s, Gate grün).
Grenzen ehrlich: Storyboard ist Vorschau, kein echtes Webkit
Canvas/PDF (keine Layer-Komposition, keine Bilder); SFX-Text
erscheint nur im Storyboard und wird nie gesprochen.

## Modell-Download (einmalig, danach offline)
Piper-Stimmen von Hugging Face `rhasspy/piper-voices` nach `models/piper/`
(thorsten-medium, kerstin-low, eva_k-x_low, ramona-low, je .onnx + .onnx.json).
Pocket: `HF_HOME=models/hf .venv-tts/bin/pocket-tts generate --language german`
einmalig je Stimme (anna/vera/juergen), danach `HF_HUB_OFFLINE=1` im Code.
Setup setzt TMPDIR auf `.tmp/` (kleines /tmp bricht Torch-Entpacken sonst ab).
Python-Default ist `.venv-tts/bin/python` wenn vorhanden (`HOERBUCH_PYTHON` überschreibt).
