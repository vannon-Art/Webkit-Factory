# Konsolidierung 2026-12-19 (zwei Nebenchats, ein Projekt)

Zusammengeführt: Ego-/Beat-Pipeline (Chat „Agent factory Rap Diss Track“)
und Veyr-Runtime/Ressourcen (Chat „Lustige Geschichte über fünf Personas“).
Beide arbeiteten bereits im selben Verzeichnis, aber mit getrennten Wahrheiten.

## Gefundene Konflikte und Auflösung

1. **Registry veraltet:** `resources/registry.json` listete 7 Einträge,
   tatsächlich lagen 32 Ressourcendateien im Baum. Registry aus dem
   tatsächlichen Baum neu erzeugt (Version 2): audiobooks 6,
   characterbooks 7, storybooks 8, worldbooks 9, toolkits 7, casts 1,
   examples 4.
2. **FX-Format inkompatibel:** Veyr-Skripte nutzen Freitext
   `[FX: Beschreibung]`, die Pipeline kannte nur `[FX:cue]`.
   `widerspruch-bezahlen-skript.txt` war damit nicht renderbar
   (Abbruch Zeile 1). Parser erweitert: Freitext wird per Schlüsselwort
   auf einen Cue gemappt (Stempel→subdrop, Papier/Münzen/Schritte→keys,
   Wasser/Straße→whoosh, Verlesung/Namensruf→beep), sonst bewusste
   Stille (`silence`) statt Raten. Dry-Run jetzt grün: 122 Turns,
   1323 Wörter, 15 FX-Cues.
3. **Cast-Wahrheit dreigeteilt:** `cast.factory.json` (13 Sprecher,
   Voice-IDs+FX), `cast.ego.json` (+System, +Gedanke),
   `resources/characterbooks/main-cast.json` (Nachtbibliothek,
   Persönlichkeiten ohne Voice-IDs). Neue einzige Wahrheit:
   `cast.json` mit 23 Sprechern. Die alten Cast-Dateien bleiben als
   Legacy-Snapshots liegen, sind aber nicht mehr maßgeblich.
4. **Namenskonflikt System:** Veyr-System (Meta-KI, Shinon-Stimme) und
   Nachtbibliothek-System (Frau Nacht) teilten sich ein Label.
   Getrennt: `System` bleibt Veyr, `Frau Nacht` ist eigener Eintrag.
5. **Clutter:** `__pycache__` und `compose.py.bak-sequenziell` entfernt.

## Offen / UNVERIFIED

- 8 Sprecher ohne Voice-ID (Ich, Kim, Bruno, Horst, Leo, Luna, Nala,
  Frau Nacht), in `cast.json` als UNVERIFIED markiert. Skripte mit
  diesen Sprechern validieren, rendern aber erst nach Voice-Zuordnung.
- `widerspruch-bezahlen-skript.txt` hat keine Story-Beats; die
  Beat-Hüllkurve bleibt dort auf Default 0,45. Beats eintragen, wenn
  die Episode produziert wird.
- `samples/manifest.json` leer und von keinem Code gelesen
  (Befund aus SICHERUNGEN.md, unverändert).
- Katzen-Schnurren lizenzseitig gesperrt (`licenses.py`), Pipeline
  nutzt synthetisiertes Schnurren.

## Verifiziert nach Konsolidierung

- Dry-Runs grün: `examples/kapitel-eins-ego-skript.txt` (61 Turns,
  9 Beats), `examples/kapitel-eins-beats-skript.txt` (31 Turns,
  11 Beats), `resources/storybooks/widerspruch-bezahlen-skript.txt`
  (122 Turns, 15 FX-Cues) — alle gegen `cast.json`.
- Tests grün: `test_runtime_audit.py` 5/5, `test_sicherungen.py` 8/8,
  `test_provenienz.py` OK.

## Architektur in einem Satz

`hoerbuch.py` rendert Skript+`cast.json` agentenunabhängig zu Audio
mit Beat-Mix und Messbericht; `compose.py`/`segment_cache.py`/
`ambience.py`/`immersion.py`/`audio_director.py`/`licenses.py` sind
die Runtime-Module des anderen Chats (Cache-Revision, Foley,
Lizenz-Gate); `resources/` ist das kreative Wissen (Veyr-Kanon,
Cast, Storybooks), registriert in `resources/registry.json`.

## Ambiente-Zusammenlegung (2026-12-19, später)

TTS-Pipeline und Ambiente-Runtime sind jetzt ein Renderpfad:
`hoerbuch.py --ambience auto` (Default) legt über Beat-Mix und
Persona-FX zusätzlich: persistente Ambiente-Schicht aus `ambience.py`
(Raumbrummen pan -0,6, fernes Murmeln pan +0,7, Wasser/Straße pan -0,8,
Pegel folgt der Beat-Hüllkurve, Sidechain-Ducking unter der Stimme),
echte CC0-Foley-Samples aus `compose.py`-Logik (Freitext-Cue →
Sample, Lizenz-Check fail-closed über `licenses.py`), Leitmotive aus
`immersion.py` bei Erstauftritt jeder Figur (plus Veyr-Motive) und
Sprecher-Pan-Profile aus `audio_director.py`. Report weist `ambience`,
`foley` und `leitmotifs` aus. `--ambience none` rendert wie vorher.

## Inventar und Struktur (2026-12-20, Teil 1)

Geprüfte Orte (Größen): `hoerbuch-pipeline/` 30 MB (Kern: 9 Module,
3 Tests, `cast.json`, `resources/` 34 Dateien, Samples, Cache),
`audio-geschichten/` 1,1 GB (151 Einträge, 60 MP3, WAV-Mixe, 5 ZIPs,
eigene Skripte), `podcasts/` 69 MB (10 Folgen mit Skript/Cover/
Provenienz), `prototyp-multitrack/` 11 MB (überholt),
`proactivity/audio-sammlung-2026-12-19` 35 MB + ZIP (Snapshot),
`proactivity/foley-ab/` (Foley-A/B), `training/audio-essay/` 1,8 MB.

Neue Struktur in `hoerbuch-pipeline/`:
- `ausgaben/`: Einstieg zu fertigen Audios als relative Symlinks
  (Veyr Episode 1 + Immersive, Gästebuch, Foley-Kapitel, 10 Podcasts,
  Training-Briefing), kleine Dateien kopiert (Katalog, Playlist,
  Podcast-Personen, Trackliste, Report). Keine Duplikate (80 KB).
- `archiv/README.md`: Hinweisdatei für Legacy (Prototyp, alte Casts,
  ZIP-Snapshots, Training). Nichts verschoben oder gelöscht.

Legacy/Parallelwahrheiten: `cast.factory.json`/`cast.ego.json`
(Snapshots), `prototyp-multitrack` (in `compose.py` übernommen),
ZIPs in `audio-geschichten/` und `proactivity/` (Snapshots),
`podcast-personen.md` außerhalb der Cast-Wahrheit (Kopie in
`ausgaben/`, Original bleibt). Arbeitsstände (WAV-Mixe, Zwischen-MP3s)
bleiben in `audio-geschichten/`, nicht in `ausgaben/` verlinkt.

## Projektziel (Felix, 2026-12-20)
Pipeline als wiederverwendbares Tool: Skript+Cast rein, geprüftes immersives Hörbuch raus, agentenunabhängig, mit Gates, Provenienz und ehrlichen Grenzen. Episode ist Beleg, nicht Selbstzweck.
Entscheidungen Felix 2026-12-20: beide Produktionswege behalten klar getrennt; auch fremde Nutzer später; Installation von null Pflicht; Abnahme Gate plus Felix Ohr.
TTS-Strategie Felix 2026-12-20: Piper lokal als Notlösung und Ergänzung zum Legacy-TTS, nicht Ersatz. Legacy bleibt Hauptanbieter, Piper für offline/Notfall und A/B.
Pocket TTS 2026-12-20: Kyutai deutsches Modell lokal installiert (pocket-tts 4.0.1, torch CPU, tokenizers<1.0), Provider pocket: in segment_cache, --tts pocket im Director, Cast Erzähler=anna/Vannon=juergen/Lillith=vera, Demo ausgaben/veyr-pocket-30s.mp3 Gate grün. Lizenzen models/pocket/LIZENZEN.md (Gewichte CC-BY-4.0, juergen-Referenz unbestätigt, NC-Stimmen nicht genutzt). QS-Gate misst jetzt tatsächliche Dateilautheit (input_*) statt Loudnorm-Vorhersage (output_*), two_pass korrigiert iterativ per Gain+Limiter.
