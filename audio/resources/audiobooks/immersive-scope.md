# Full-Immersive-Scope (nur belegte Fähigkeiten, Stand 2026-12-20)
## Produktiv nutzbar (implementiert + getestet)
- Mehrspur-Komposition compose.py: echte Überlappung, Unterbrechung, Zwischenrufe, Pausen/Stille pro Turn
- Regie pro Turn: tempo, pitch (Rubberband), gain, pause, reaktion mit Offset; Annotationen fail-closed, nie im Text
- Ambiente ambience.py: persistente Raumereignisse, Sidechain-Ducking unter Stimmen, EQ-Pocket 3kHz
- Foley: 281 Kenney-CC0-Samples (RPG/Impact/Interface, License.txt je Pack), licenses.assert_usable am Einsatzort, cat-purring gesperrt
- Musik: synthetische Leitmotive/Bett mit Beat-Hüllkurve (hoerbuch.py/immersion.py), fragmentiert statt Dauerbett
- Cache segment_cache.py: Hash-Identität, Sidecar-Provenienz, Hit-Integrität, Legacy verworfen
- Manifest-Validierung audio_director.validate fail-closed im Produktionspfad
- QS-Gate immersion.py: LUFS -16±1, True Peak ≤-1, LRA 2-11, Two-Pass-Loudnorm, rot = kein Output
- Tests: test_runtime_audit 5/5, test_sicherungen 8/8, test_provenienz OK
- Beleg Episode: Widerspruch bezahlen 9:38, 122 Turns, Gate grün -16.3 LUFS
## Grenzen (nicht behaupten)
- Binaural: Filter vorhanden, keine HRTF/SOFA-Datei, Modus nicht verfügbar gekennzeichnet
- Satzmelodie/Wortbetonung: TTS nur Text/Stimme/Sprache/Format/Speed, kein SSML; Nachbearbeitung nur pro Turn global
- Keine echten Sprecheraufnahmen, Reaktionen synthetisiert
- Ambiente-Raumquellen teils synthetisch (Kühlschrank/Radio/TV ohne verifiziertes Sample)
- hoerbuch.py Altpfad ohne alle Sicherungen
## Abnahmekriterien Episode
1. Geschichte funktioniert ohne Effekte; Figuren ohne Musik unterscheidbar
2. Gate grün mit Messwerten, Provenienz vollständig, Cache reproduzierbar
3. Foley/Ambiente nur dramaturgisch, Lizenz je Einsatz geprüft
4. Pausen/Stille aus Situation, keine Dauer-Kulisse, kein Effektfeuerwerk
5. Felix-Abnahme Dramaturgie/Stimmen/Timing/Atmosphäre/Verständlichkeit vor Private-Repo-Übernahme
