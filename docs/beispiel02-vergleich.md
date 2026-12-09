# Beispiel 02 — „Der dritte Stuhl“: Vergleich v1 → v2

Beispielkapitel (kein Abnahme-Schnitt). Fünf Seiten, gebaut mit den 12 vorhandenen Cast-Varianten und den 4 Platten, ohne neue Bilder. v1 und v2 sind dieselbe Story, dieselben Layouts und derselbe Wortlaut — v2 ändert nur Daten (Rects, Variantenwahl, eine Blasensegmentierung, das Finish). `out/abnahme/`, die Abnahme-Contracts, die Baseline und die Budgets bleiben unverändert; `npm run verify` ist grün.

- Story: `chapter01/v2/story-beispiel02.mjs` (parametrisiert über `beispielScenes(version)`)
- Builder: `scripts/build-beispiel.mjs` → `out/beispiel02/<version>/raw|pages`, `analysis.json` je Version
- Nachbau: `node scripts/build-beispiel.mjs --version=v1 --rebuild` (bzw. `v2`)
- GitHub hält nur die neueste Version (v2) als Code + `analysis.json`; v1 und alle gerenderten/rohen Bilder bleiben lokal (`.gitignore`) und sind per Builder regenerierbar — das `out/`-Budget (10 MiB, ~0,6 MiB frei) kann die Bilder nicht aufnehmen, ohne die Decke zu erhöhen.

## Was v1 falsch macht — und was Guard gemessen hat

20 Findings (ohne Baseline, also nichts versteckt): 6× `upscale`, 5× `face-out-of-frame`, 7× `text-over-face`, 1× `slot-mismatch`, 1× `variant-share`. Max-Cutout 2,7162× (377-px-Quelle Lhytaria), Max-Platte 1,9324× (880-px-Platte auf 1600-px-Cover), Top-Anteil Action 75 %, 1 gespiegelte Platzierung.

| Seite | Befund (v1) | Fix in v2 |
|---|---|---|
| `B02-ART-01` Cover | 1600 px aus 880-px-Platte (1,9324×), Lhytaria-Gesicht bei y −721 (944 px außerhalb), Cutout 2,7162× | Cover auf Innenbreite 1080 px (Höhe 1485 statt 2200); beide Rects < 1,25× |
| `B02-EST-01` | Lhytaria `edit-focused` 1,4392×, Shinon `terminal-neutral` 1,4824×; Zelle 4 benutzt eine Action-Variante auf einer Establishing-Seite (`slot-mismatch`) | Wide-Zelle verkleinert; Zelle 4 wechselt auf `shinon-terminal-neutral` (Establishing-Slot) mit Shinon-Zeile |
| `B02-ACT-01` | `lhytaria-arms-crossed` 3/4 Platzierungen (75 %), davon eine gespiegelt und übergroß | Cast rotiert: Shinon/Vannon statt Spiegelung; Top-Anteil 50 % |
| `B02-DLG-01` | 3 Close-ups im Panel-Mittelgrund, lange Blase (>80 Zeichen → 850 px zentriert) über Lhytarias Gesicht, Zellen-4-Blasen über beiden Gesichtern, 2 Gesichter aus dem Rahmen | Lange Zeile in zwei Links-Blasen segmentiert (Wortlaut gleich), Figur rechts aus der Blasenzone; Zell-4-Figuren als Medium-Shots über der Blasenlinie; Gesichter im Rahmen |
| `B02-DLG-02` | Shinon 1,4948×, Gesicht 64 px aus dem Panel, Caption über dem Gesicht | Rect verkleinert/gesetzt, Gesicht im Rahmen, Caption frei |
| Alle Zellen | Per-Cell Vignette+Grain plus Post-Pass = doppeltes Finish | v2: kein Per-Cell-Grain/Vignette; alleiniges Finish ist der Post-Pass |

## Gemessenes Delta

| Metrik | v1 | v2 | Δ |
|---|---:|---:|---|
| Guard-Findings (Summe / stärkste Klasse) | 20 (text-over-face 7, upscale 6, face-out-of-frame 5) | 0 | −20 |
| Max-Cutout-Skala (Limit 1,25×) | 2,7162× (217 % des Limits) | 1,1214× (90 %) | −59 % |
| Max-Platten-Skala (Limit 1,6×) | 1,9324× (121 %) | 1,4043× (88 %) | −27 % |
| Varianten gesamt / Spiegelungen | 8 / 1 | 9 / 0 | +1 / −1 |
| Top-Anteil Action (Limit 50 %) | 75 % (3/4) | 50 % (2/4) | −25 Pp. |
| Matte-Ratio (vorher→nachher, Cutouts) | 0,2717 → 0,0005 (8) | 0,2626 → 0,0005 (9) | sauber, Alpha unverändert |
| Post-Pass: mittleres \|Δ\| / max Δ / Seiten geändert | 6,838 / 70 / 5 | 7,124 / 71 / 5 | vergleichbar, alle Seiten geändert |
| Dateigröße gesamt (final / roh) | 2.928.251 / 2.261.448 B | 2.863.337 / 2.246.708 B | −64.914 B (−2,2 %) |
| Determinismus (Byte-Vergleich Rebuild) | 5/5 gleich | 5/5 gleich | ✓ |

Interpretation der Post-Zahlen: Der Post-Pass stärker zu fahren (höheres meanAbsDiff in v2) ist kein Qualitätsgewinn, denn v1 bekam schon ein doppelt angelegtes Finish (Grain+Vignette in jeder Zelle plus Post). Die Kalibrierung ist also: ein Finish-Ort statt zwei, bei annähernd gleichem Endsignal und ohne doppelte Körnung auf den Zellen.

## Richtungsentscheidung

1. **v2 ist der neue Arbeitsstand für neue Kapitel — der Abnahme01-Stand bleibt gefroren.** Die Geometrie-Regeln (Cover in Innenbreite statt Platten-Upscale, Figuren nie in die Blasenzone, lange Zeilen segmentieren statt eine 850-px-Zentralblase zu erzwingen, Cast rotieren statt spiegeln/überstrecken) kamen im v2-Schnitt auf 0 Findings, ohne Story, Texte oder Layouts zu ändern.
2. **Das „lange Zeile“-Verhalten des Composers bleibt ein dokumentierter Fallstrick:** Eine Einzelblase über 80 Zeichen wird zentriert 850 px breit gemalt. Wer sie braucht, muss die Figur aus der Zone bewegen oder die Zeile auf zwei Blasen schneiden — beides ist ein Daten-Fix, kein Composer-Fix.
3. **Kein neuer Cast, keine neuen Platten.** Die 12 Varianten und 4 Platten reichen für eine vollständige Fünf-Seiten-Story mit allen Rhythmen (peak, establishing, action, dialogue, rest). Erweitert wird erst, wenn ein neues Kapitel ein Motiv braucht, das hier nicht abbildbar ist.
4. **Nächster Schritt (wenn gewünscht):** eine *dritte* Beispiel-Variante v3, die dieselben Beats mit dem anderen Extreme bebildert — große Typografie/negative Flächen statt Figuren —, um zu prüfen, ob die Guard-Regeln auch für textlose Seiten halten. Nicht Teil dieses Vergleichs.

## Verifikation

- `node scripts/build-beispiel.mjs --version=v1 --rebuild` und `--version=v2 --rebuild`: beide 5 Seiten, Determinismus 5/5 bytegleich.
- `npm run verify` grün (Scenes, Layouts 19, Layout-Tests 10/10, Abnahme-Proof 44/44, Layout-Check 3 akzeptierte UpScales / Decke 3/3). Das `abnahme:check`-Gate schreibt `generatedAt` in `out/abnahme/proof.json` neu — inhaltlich unverändert.
- Abnahme01 nicht angefasst: `story-abnahme01.mjs`, `scene-abnahme-*.json`, `layout-baseline.json` (Decke 3), `quality-budget.json`, `repo-budget.json` diff-frei.
