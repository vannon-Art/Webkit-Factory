# Runtime-Sicherungen und Konsistenz

Stand: 2026-12-19. Geprüft: `compose.py`, `segment_cache.py`, `ambience.py`,
`immersion.py`, `audio_director.py`. Nur nachweislich nötige Änderungen.

## Befunde und Behebungen

1. **Annotationen im gesprochenen Text (behoben, war realer Fehler).**
   `compose.parse()` kannte nur tempo/pause/reaktion/pitch/gain. Unbekannte oder
   kaputte Annotationen wie `[foo:1]` oder `[pitch]` blieben im Text und wurden
   vorgelesen. Jetzt fail-closed: verbleibende `[`/`]` im Text oder leerer Turn
   → `SystemExit`, kein Render.
2. **Unbekannte Reaktion wurde still (behoben).** `reaction()` gab für unbekannte
   Arten 0,1 s Stille zurück. Jetzt `SystemExit`.
3. **Provenienz unvollständig (behoben).** Revision-JSON enthielt weder Text,
   Annotationen, Startzeit noch Pan; die Identitäts-Hash ignorierte pitch/gain.
   Jetzt: `provenance_id(name, voice, speed, pitch, gain, text)` plus pro Segment
   `text`, `annotationen`, `start_s`, `pan` in der Provenienz.
4. **QS-Gate in ambience.py nicht fail-closed (behoben).** `ambience.py` schrieb
   die Ausgabedatei direkt und meldete QS nur. Jetzt wie `compose.py`: erst
   `.tmp.mp3`, Gate prüfen (LUFS −16±1, True Peak ≤ −1, LRA 2–11), dann ersetzen.
   Bei rotem Gate bleibt die alte Datei bestehen.
5. **Lizenzprüfung fehlte mechanisch (neu: `licenses.py`).** Prüft `License.txt`
   je Sample-Pack auf CC0-Nachweis. Ergebnis: `rpg-audio`, `impact-sounds`,
   `interface-sounds` nutzbar (CC0); `cat-purring.ogg` gesperrt (Wikimedia,
   Lizenz unverifiziert). `assert_usable(name)` bricht sonst ab.
   `samples/manifest.json` ist leer (`[]`) und wird von keinem Code gelesen.

## Cache-Identität (dokumentierter Ausschluss)

- TTS-Cache `segment_cache.key`: `voice|speed|text`. Tempo ist enthalten
  (Regressionstest vorhanden).
- pitch/gain sind deterministische Nachbearbeitung des gecachten Segments
  (Rubberband/Volume in `compose.render`) und daher bewusst **nicht** im
  TTS-Cache, aber in der Provenienz-Identität enthalten.
- pause/reaktion/pan sind Komposition, keine Segmentidentität; sie stehen in
  der Provenienz (`annotationen`, `start_s`, `pan`).

## Tests

`test_sicherungen.py` (kein TTS, kein Netz), 8/8 grün:
Annotationen nicht im Text; unbekannte Annotation fail-closed; Cache-Identität
(Tempo/Text/Stimme); Provenienz-Identität (Tempo/Pitch/Gain); unbekannte
Reaktion fail-closed; QS-Gate grün/rot; Lizenzprüfung CC0/gesperrt;
Gate-fail-closed im Code von compose/ambience.
`test_provenienz.py` auf funktionalen Test umgestellt (vorher String-Match im
Quelltext, brach durch Refactor; jetzt stärker, prüft `provenance_id` direkt).

## Runtime-Audit 2026-12-19 (Fertigstellung)

- **Cache-Hit-Integrität (geschlossen).** `segment_cache.verify_hit()` verlangt
  Sidecar-Provenienz (`<key>.json`: key/voice/speed/text_sha256/file_sha256/bytes),
  Übereinstimmung mit Anfrage und Datei sowie ffprobe-lesbares Audio (Dauer > 0,1 s).
  Falsche, manipulierte, beschädigte und Legacy-Treffer ohne Sidecar werden verworfen
  und neu synthetisiert. Folge: Die 102 Alt-Cache-Dateien ohne Sidecar werden bei
  nächster Verwendung einmalig neu erzeugt, nicht still vertraut.
- **Manifest-Validierung (geschlossen).** `compose.render()` baut ein Manifest aus
  den Turns und ruft `audio_director.validate()` fail-closed auf. Sprecher ohne
  Profil blockieren den Render (kein stilles Pan 0); Veyr-Hauptcast
  (Shinon/Vannon/Lhytaria/Lillith/Jenova) hat jetzt Profile. Übrige Cast-Factory-
  Sprecher (Aoi/Fenn/…) brauchen vor Einsatz ein Profil.
- **Foley-Verdrahtung (geschlossen).** Annotation `[foley:pack/datei.ogg@offset_s]`
  in `compose.load_foley()`: `licenses.assert_usable()` am Einsatzort, Pfad-/
  Traversal- und Existenzprüfung fail-closed, Platzierung relativ zum Turn-Start
  ohne Cursor-Verschiebung, Foley-Ereignis in der Provenienz. `cat-purring.ogg`
  bleibt gesperrt. `ambience.py` bleibt synthetisch (keine Samples, kein Lizenzfall).
- **Binaural: NICHT VERFÜGBAR.** Keine HRTF/SOFA-Datei in der Pipeline
  (`audio_director.binaural_status()` prüft das Dateisystem). Binaural-Cues werden
  von `validate()` abgelehnt; es gibt keine vorgetäuschte binaurale Ausgabe.
  Stereo-Pan ist Amplituden-Pan, kein HRTF.
- **Satzmelodie/Wortbetonung: NICHT STEUERBAR (echte Grenze).** Die TTS-CLI
  (`/opt/hatch/bin/tts speak --help`, geprüft) bietet nur Text, Stimme, Sprache,
  Format und Speed (1–200) — kein SSML, keine Pitch-Kontur, keine Emphasis,
  keine Emotion. Nachbearbeitung kann pro Turn global Tempo (TTS-Speed),
  Pitch (Rubberband) und Gain ändern, aber keine Satzmelodie formen und kein
  einzelnes Wort betonen. Satzzeichen/Pausen/ getrennte Turns beeinflussen die
  Prosodie nur indirekt und ohne Garantie. Diese Eigenschaften werden nicht als
  vorhandene Fähigkeiten ausgegeben.
- Tests: `test_runtime_audit.py` 5/5 grün (Cache/Legacy/Manipulation, Manifest,
  Binaural, Foley-Lizenz, Foley-Annotation), `test_sicherungen.py` 8/8,
  `test_provenienz.py` OK. Keine Audio-Produktion in diesem Audit.

## Verbleibende Grenzen (nicht kaschiert)

- `hoerbuch.py` (älterer Gesamtlauf) war nicht Teil dieser Prüfung und hat
  keine dieser Sicherungen.
- Binaural und Satzmelodie/Wortbetonung siehe oben: technisch nicht verfügbar,
  erst mit HRTF-Datei bzw. prosodiefähigem TTS-Provider schließbar.
