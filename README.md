<p align="center">
  <img src="https://github.com/vannon-Art/Webkit-Factory/releases/download/kapitel-01-teil-01/contact-sheet.jpg" alt="Abnahme 01 — sieben fertige Seiten: Key Art, fünf Action-Seiten und eine Dialogseite" width="100%">
</p>

<h1 align="center">ZERO — v0.01</h1>
<p align="center"><strong>ZERO · v0.01</strong> · neue Story, harte Cuts, offenes Ende — und die Fabrik, die es baut</p>
<p align="center">Vannon / <a href="https://github.com/vannon-Art">vannon-Art</a> · Webkit Factory (Manhwa-Kit zu <a href="https://github.com/vannon091118/agent-factory.git"><strong>Agent Factory</strong></a>)</p>

> **Agent Factory:** <https://github.com/vannon091118/agent-factory.git> — der Daemon/Swarm, zu dem dieses Repo das Manga-Kit ist. Klare Benennung: **Agent Factory** dort, **Webkit Factory / ZERO v0.01** hier.

> **Vier Seiten. Ein Forum. Eine Kopie, die es nicht geben dürfte.**
>
> 03:00, Serverraum. Shinon steht schon im Forum. Vannon stolpert zufällig
> herein — und der Thread zählt drei Teilnehmer, obwohl nur zwei da sind.
> Vorstellung des Evil Twin: dieselbe Silhouette, gespiegelt, ohne Namen.
> Harte Cuts statt Überblendungen, offenes Ende statt Urteil.
>
> ZERO ist der neue Standard (v0.01). Der eingefrorene Abnahme-01-Schnitt
> bleibt als Golden-Fixture im selben Release erhalten, unverändert.
> Kein Bild wurde neu generiert — nur die 12 offiziellen Cast-Cutouts,
> mechanisch komponiert.

<p align="center">
  <img src="https://github.com/vannon-Art/Webkit-Factory/releases/download/kapitel-01-teil-01/00-artwork-hd.jpg" alt="Key Art: Vannon und Lillith im Treppenhaus, 03:14" width="46%">
  <img src="https://github.com/vannon-Art/Webkit-Factory/releases/download/kapitel-01-teil-01/06-dialogue.jpg" alt="Dialogseite: vier Zeilen, vier Blicke" width="46%">
</p>

---

## Das Kapitel — ZERO v0.01 (neu)

ZERO liegt als Primärartefakt im Release „Kapitel 01 Teil 01“ (`zero.pdf`,
`zero-contact-sheet.jpg`, `zero-report.json`, `zero-proof.json`); der
Scroll-`index.html` des Releases zeigt weiterhin den Abnahme-01-Schnitt.
Lokal: `node scripts/build-zero.mjs` → `out/zero/`.

| Seite | Beat | Was sie leistet |
|---|---|---|
| ZERO-ART-01 | Vorstellung | Cover: Shinon und Vannon im Forum, leere Mitte für die Kopie. |
| ZERO-FOR-01 | Zufällige Begegnung | Vannon öffnet das Forum, Shinon war nie weg. Thread zählt 3. |
| ZERO-TWN-01 | Evil Twin | `splash-silhouette`: echte Shinon (`shinon-command`) links, die Kopie (`shinon-terminal-neutral`) als Schatten rechts. |
| ZERO-END-01 | Offenes Ende | `split-torn`: Riss, gespiegelte Shinon als Frage. „Der Thread bleibt offen.“ |

Story: [`chapter01/v2/story-zero.mjs`](chapter01/v2/story-zero.mjs) · Build:
`scripts/build-zero.mjs` (`npm run zero` / `npm run zero:check`). Guard:
0 Findings. 12 Platzierungen, 6 Varianten, 1 Spiegelung (die Kopie unter dem Riss).

## Das Kapitel — Abnahme 01 (eingefroren, Golden)

| Seite | Beat | Was sie leistet |
|---|---|---|
| [01](https://github.com/vannon-Art/Webkit-Factory/releases/download/kapitel-01-teil-01/00-artwork-hd.jpg) | Key Art | Titel, zwei Figuren, ein Ausgang. Verkauf des Kapitels in einem Bild. |
| [02](https://github.com/vannon-Art/Webkit-Factory/releases/download/kapitel-01-teil-01/01-action-01.jpg) | Aufstellung | Weiter Hof, kleine Figur, Caption: Zeit, Ort, Auftrag. Der Satz fällt. |
| [03](https://github.com/vannon-Art/Webkit-Factory/releases/download/kapitel-01-teil-01/01-action-02.jpg) | Der Riss | Ihr Satz, das Papier reißt, sein Gesicht, die Tasse — die Antwort fällt erst auf der leeren Gasse. |
| [04](https://github.com/vannon-Art/Webkit-Factory/releases/download/kapitel-01-teil-01/01-action-03.jpg) | Reaktion | Vannons Gesicht, dann das Terminal: die dritte Person im Streit. |
| [05](https://github.com/vannon-Art/Webkit-Factory/releases/download/kapitel-01-teil-01/01-action-04.jpg) | Die Tür | Weite, Insert, Nahaufnahme. Sie nimmt ihm den Fluchtweg. |
| [06](https://github.com/vannon-Art/Webkit-Factory/releases/download/kapitel-01-teil-01/01-action-05.jpg) | Nachhall | Werkstatt, eine Rechnung, Lillith als Schatten über dem Raum. |
| [07](https://github.com/vannon-Art/Webkit-Factory/releases/download/kapitel-01-teil-01/06-dialogue.jpg) | Der Peak | Vier Zeilen, zwei Gesichter, kein Ausweg. |

Die Abnahme-Story liegt in [`chapter01/v2/story-abnahme01.mjs`](chapter01/v2/story-abnahme01.mjs):
Bänder als Daten, Texte als Daten, Figuren als benannte Plates. `npm run scenes:build`
schreibt daraus die drei Contracts. Wer die Story ändert, baut das Kapitel neu, ohne
in JSON zu greifen. ZERO daneben: [`chapter01/v2/story-zero.mjs`](chapter01/v2/story-zero.mjs) → `npm run zero`.

Die Schicht darüber liegt in [`story/`](story/README.md): Beats, offene Fäden, Weltzustand und
geparkte Ideen als JSON. `npm run story:status` sagt, was die Story als Nächstes braucht —
und ob ein Beat im Sweet Spot seines Abschnitts liegt. Der Kapitelvertrag hält fest,
welcher Faden beantwortet oder vertagt wird und welcher Zustand am Ende gilt.
Deterministisch, ohne Modell und ohne Renderer. `npm run story:parse -- <datei>` liest den
Kapiteltext mit Markern und schreibt die Beats. Testdaten sind dieses Kapitel: Intro P00 und
Abnahme 01.

## Neueste Ergebnisse

<!-- LATEST-RESULTS:START -->
### Abnahme 01 · 7 Seiten

_Automatisch aus out/abnahme/report.json und out/abnahme/proof.json erzeugt. Ein grüner Abnahme-Proof aktualisiert diesen Block. Die gebauten Seiten liegen im Release „Kapitel 01 Teil 01“ (lokale Vorschau: npm run preview)._

| Ergebnis | Wert | Beleg |
|---|---:|---|
| **Abnahme-Seiten** | **7/7** | fertig, post-finished, hash-geprüft |
| **Abnahme-Proof** | **45/45 PASS** | separat nach dem Build geprüft: Dateien + Geometrie |
| **Post-Finish** | **7/7 PASS** | eine globale Finish-Stage, Quellen unverändert |
| **Matte-Finish** | **6 Cutouts** | 23.9% → 0.1% heller Saum |
| **Nutzung** | **17 Platzierungen** | 6 Varianten · Caps im Budget |
| **Quality-Gate** | **PASS** | 2 offene Ziele |
| **Freigabe** | **vannon · 2026-12-09** | 7 Seiten im Review-Record |
| **Layout-Guard** | **0 neu / 3 akzeptiert** | 3 Findings im Baseline |
| **Cast-Matrix** | **4 × 3 = 12** | establishing / action / dialogue |
| **Artwork** | **1600 × 2200** | 3 Upscale-Findings im Baseline |
| **Action** | **5 Seiten · 13 Panels** | ein Contract, jede Seite Guard-geprüft |
| **Dialog** | **4 Zeilen** | emotionale Reibung, kein Info-Dump |

[![Abnahme 01 contact sheet](https://github.com/vannon-Art/Webkit-Factory/releases/download/kapitel-01-teil-01/contact-sheet.jpg)](https://github.com/vannon-Art/Webkit-Factory/releases/download/kapitel-01-teil-01/contact-sheet.jpg)

[PDF öffnen](https://github.com/vannon-Art/Webkit-Factory/releases/download/kapitel-01-teil-01/kapitel-01-teil-01.pdf) · [Report](https://github.com/vannon-Art/Webkit-Factory/releases/download/kapitel-01-teil-01/report.json) · [Proof](https://github.com/vannon-Art/Webkit-Factory/releases/download/kapitel-01-teil-01/proof.json) · [Alle Teile](https://github.com/vannon-Art/Webkit-Factory/releases)
<!-- LATEST-RESULTS:END -->

## Warum das kein Einzelbild-Ordner ist

Ein Kapitel ist kein Poster. Deshalb ist die kleinste Einheit eine **Seite mit Bändern**:
jede Zelle clippt ihr eigenes Bild, ihre eigene Kamera, ihre eigene Figur. Der Composer
rendert jede Zelle auf ein Canvas und setzt sie in die Seite — mit Gutter, Kante, Radius.
Der Guard prüft das Gesicht gegen den Clip der Zelle, nicht gegen die Seite: ein
Close-up darf die Kante berühren, aber nicht das Panel verlassen.

Vier Dinge waren die häufigsten Fehler in V0 und sind jetzt Regeln:

1. **Kein zweites Panel mit derselben Figur in derselben Box.** Der Duplicate-Shot-Check
   vergleicht normalisierte Boxen über Zellen hinweg.
2. **Kein Upscale über 1,25×** bei Cutouts, 1,6× bei Platten. Die Innenseiten liegen
   jetzt darunter; nur die Cover-Platte ist zu klein und steht mit Grund im Baseline.
3. **Kein Text auf einem Gesicht.** Die Platzierung wird gegen den Gesichtsanker der
   Cast-Variante geprüft, nicht nach Augenmaß.
4. **Kein Ein-Panel-Kapitel.** Der Proof verlangt zwei oder mehr Panels auf jeder
   Innenseite (`cells-per-page`) — oder eine deklarierte volle Seite mit Riss oder
   Silhouette.

Die zwölf Regeln und ihre Tests: [`layout-guard.mjs`](chapter01/v2/layout-guard.mjs) ·
[`layout-guard.test.mjs`](chapter01/v2/layout-guard.test.mjs) (19 Tests).

## Die Pipeline

<p align="center">
  <a href="docs/abnahme-architecture.svg"><img src="docs/abnahme-architecture.png" alt="Pipeline: Story, Contracts, Cast-Matrix, Layer-Composer, Post-Finish, Proof" width="100%"></a>
</p>

1. **Story** — `story-abnahme01.mjs`: Seiten, Bänder, Figuren, Texte, Licht.
2. **Contracts** — `npm run scenes:build` schreibt drei Szenen: Key Art, Action, Dialog.
3. **Cast-Matrix** — vier Figuren, je drei feste Slots: `establishing`, `action`, `dialogue`.
4. **Layer-Composer** — Platte, Cutout mit Alpha und Soft-Light-Saum, prozedurale Effekte,
   Terminal, Props, Text als letzter Layer.
5. **Matte-Finish** — entfernt den hellen, halbtransparenten Saum am Cutout. Alpha und
   Silhouette bleiben unverändert.
6. **Post-Finish** — Grade, Unsharp, Vignette, ein globaler Grain-Pass. Quellen bleiben unverändert.
7. **Quality-Gate** — Nutzungszähler, harte Caps, Finish-Schwellen je Szene und Seite.
8. **Layout-Guard + Proof** — 45 Checks auf Dateien, Hashes, Dimensionen, Verträge,
   Nutzung, Finish, Matte-Metrik und Geometrie. Die Geometrie wird aus den Contracts
   neu berechnet, nicht aus dem Report übernommen.

## 19 feste Seiten-Layouts

<p align="center">
  <a href="https://github.com/vannon-Art/Webkit-Factory/releases/download/kapitel-01-teil-01/19-layouts.jpg"><img src="https://github.com/vannon-Art/Webkit-Factory/releases/download/kapitel-01-teil-01/19-layouts.jpg" alt="19 feste Seiten-Layouts als Kontaktbogen: 17 Panel-Raster, 2 volle Seiten mit Riss oder Silhouette" width="100%"></a>
</p>

Jedes Layout ist Geometrie, kein Bild: Zellen als normalisierte Rechtecke, feste Ränder,
feste Spalten. Die Story nennt die ID und darf nur die Gewichte verschieben, nie die
Struktur. Eine Action-Seite baut ihre Bänder schon aus `three-stack` — die Gewichte
kommen aus dem Beat, die Seite ist pixelgleich zu vorher. Volle Seiten beschreiben eine
Silhouette über dem Raum oder einen Riss quer durch das Papier. Der Composer liest
dieselben Felder: `break` (Achse, Position, Seed, 0,03 Gap) schneidet die Seite mit einem
gezackten, seeded Riss, `overlay` + `shade` legen die Figur als Silhouette über den Raum.
Gerissen wird in [`page-dressing.mjs`](chapter01/v2/page-dressing.mjs) — der Bogen und die
Seiten rufen dieselbe Funktion, es gibt keine zweite Zeichenlogik. Der Bogen zeichnet
den Riss in Seitenauflösung (1080 × 48) und tastet ihn ohne Glättung in die Kachel ab:
derselbe Seed, dieselbe Zacke, rund zwei bis drei Pixel Papier pro Kante statt acht. Faserlagen
und Papierkorn zeigt nur die Seite. `pageDressing()` ist
die einzige Stelle, die aus `break` ein Band rechnet (normalisiert und in Pixeln); der
Renderer malt es, `layoutPanel` schreibt es. Die Silhouette markiert der Bogen als
Fläche, die Seite füllt sie mit einer echten Figur.

Seite [03](https://github.com/vannon-Art/Webkit-Factory/releases/download/kapitel-01-teil-01/01-action-02.jpg) und Seite
[06](https://github.com/vannon-Art/Webkit-Factory/releases/download/kapitel-01-teil-01/01-action-05.jpg) sind die Belege: 0,03 der Seitenhöhe als Gap
(48 px bei 1600 px) mit Papierkante und Fasern, daneben ein Schatten mit Gesicht statt
eines Aufklebers.

| Nr. | Layout | Panels | Wofür |
|---:|---|---:|---|
| 01 | `three-stack` | 3 | Ruhiger Beat: Aufstellung, Antwort, Reaktion |
| 02 | `four-grid` | 4 | Zwei Blicke, zwei Antworten |
| 03 | `five-classic` | 5 | Weit, zwei Reaktionen, zwei Details |
| 04 | `six-grid` | 6 | Hektik, Streit, kein Atem |
| 05 | `wide-open` | 4 | Ein Raum, drei Köpfe |
| 06 | `three-crown` | 4 | Drei Reaktionen, dann der Schlag |
| 07 | `tall-left` | 4 | Eine Figur besitzt die Seite |
| 08 | `tall-right` | 4 | Derselbe Besitz, Blick läuft zurück |
| 09 | `letterbox` | 3 | Zwei Balken, ein breites Bild |
| 10 | `staircase` | 4 | Versetzter Mittelsteg, Blick steigt |
| 11 | `spotlight` | 5 | Ein Zentrum, vier Blicke am Rand |
| 12 | `climax-six` | 6 | Der Peak, Zentrum doppelt hoch |
| 13 | `speed-strip` | 5 | Fünf Streifen: Regen, Hetze |
| 14 | `split-torn` | 4 | Riss in der Mitte, Zeitsprung |
| 15 | `splash-silhouette` | 1 | Volle Seite, Figur über dem Raum, schattiert |
| 16 | `splash-torn` | 1 | Volle Seite, Papier reißt quer |
| 17 | `cutaway` | 5 | Ein Schnitt, vier Folgen |
| 18 | `triptych` | 3 | Drei senkrechte Bahnen, Mitte breiter |
| 19 | `beat-five` | 5 | Dialog als Takt |

Der Bogen ist aus derselben Datei gezeichnet, aus der die Seiten kommen:
[`page-layouts.mjs`](chapter01/v2/page-layouts.mjs) → `npm run layouts:sheet`.
Die Tests prüfen 19 IDs, 3–6 Panels oder eine volle Seite, Ränder, Spalten und Risse:
`npm run layouts:test`.

## V1 ist eine kleine Ergänzung, kein Neubau

Die Basis ist absichtlich größer als eine Demo:

- **Figuren:** 4 × 3 Varianten, alle mit Gesichts- und Schulterankern. Neue Szenen
  brauchen keine neuen Bilder, solange sie mit diesen Slots erzählbar sind.
- **Hintergründe:** Hof, Tür, Werkstatt, Treppenhaus — vier Locations, die das Kapitel
  trägt. Weitere Locations sind ein Asset, kein Code.
- **Effekte:** Kamera, Speedlines, Rim, Glow, Regen, Scanlines, Vignette, Grain sind
  Parameter, keine neuen Bilder.
- **Text:** Dialog, Caption, SFX und Szenenlabel sitzen in den Daten. Eine neue Seite
  ist ein Eintrag in der Story-Datei.

Für eine neue Seite gilt: Bandhöhen wählen, Figur mit Slot wählen, Text schreiben,
`npm run scenes:build && npm run abnahme && npm run abnahme:check`. Der Guard sagt,
ob die Komposition hält. Wenn nicht, korrigiert man die Daten, nicht das Gate.

## Cast

| | establishing | action | dialogue |
|---|---|---|---|
| **Vannon** | `vannon-desk-guarded` | `vannon-stand-wary` | `vannon-close-defensive` |
| **Shinon** | `shinon-terminal-neutral` | `shinon-command` | `shinon-close-concerned` |
| **Lhytaria** | `lhytaria-edit-focused` | `lhytaria-arms-crossed` | `lhytaria-close-skeptical` |
| **Lillith** | `lillith-lean-smirk` | `lillith-challenge` | `lillith-close-amused` |

Jede Variante trägt `slot`, `pose`, `emotion`, `framing`, `anchors`, `file`, `raw`, `source`.
`cast-matrix.mjs` prüft die Vollständigkeit. Die Abnahme nutzt sechs der zwölf Varianten;
die establishing-Varianten sind jetzt im Kapitel, nicht nur im Katalog.

**Bildregel:** Kein neues Bild, nur weil es einfacher wäre. Ein neues Bild ist erlaubt,
wenn kein Slot die Situation darstellen kann. Deshalb wurde für diese Abnahme kein
neues Artwork generiert.

## Produktionsbefehle

```bash
npm install

npm run scenes:build      # Story -> drei Contracts
npm run scenes:check      # Contracts = Story? (Drift blockiert)
npm run layouts:sheet     # 19 Layouts als Kontaktbogen zeichnen
npm run layouts:check     # Bogen = Katalog? (Drift blockiert)
npm run layouts:test      # 19 Layouts gegen Raster, Rand, Spalt und Riss prüfen
npm run dressing:test     # Riss seeded und im Band, Schatten begrenzt, Silhouette
npm run abnahme           # sieben Seiten bauen: Contract -> Composer -> Post-Finish
npm run abnahme:check     # Proof + Golden-Snapshot + Repo-Gewicht + Docs (45 Checks)
npm run review:sign -- "Name"  # Freigabe: Reviewer, Datum, sieben Seiten-IDs
npm run golden:check      # Seiten-Hashes, Report und Proof gegen die Fixture
npm run golden:freeze     # Fixture bewusst neu einfrieren (nur mit gewolltem Diff)

npm run layout:check      # nur die Geometrie gegen Baseline
npm run repo:size:check   # nur das Repo-Gewicht
npm run readme:update     # Ergebnisblock in dieser README neu schreiben
npm run preview           # lokale Vorschau (Prebuild) unter dist/release/ (inkl. ZERO)
npm run zero              # ZERO v0.01 bauen -> out/zero/
npm run zero:check        # ZERO-Geometrie + Hashes neu ableiten (Proof)
npm run verify            # alle Gates in einem Lauf
```

Es gibt GitHub-CI: `.github/workflows/release.yml` baut bei jedem Push auf `main` (Build → `npm run verify` → Packaging) und veröffentlicht das Ergebnis als Release „Kapitel X Teil Y“. Lokal erzeugt `npm run preview` dieselbe Vorschau unter `dist/release/<slug>/index.html`. `npm run verify` bleibt das lokale Gate.

Der Build schreibt `report.json` und `proof.json` mit einem festen `generatedAt`
(`chapter.config.mjs`; `SOURCE_DATE_EPOCH` kann es überschreiben). Die sieben Seiten-Hashes,
der Report ohne `generatedAt` und der Proof liegen eingefroren in
[`chapter01/golden/abnahme01.json`](chapter01/golden/abnahme01.json). `npm run golden:check`
blockiert jede Abweichung; `npm run golden:freeze` setzt die Fixture bewusst neu.
Kapitel-Datenpfade stehen in [`chapter.config.mjs`](chapter.config.mjs), nicht in den Skripten.

Der Layout-Guard prüft Geometrie, nicht Geschmack: derselbe Shot zweimal, ein Cutout
über 1,25× skaliert, Text auf einem Gesicht, Text außerhalb der Seite, ein Rhythm ohne
passenden Slot, eine Variante über 50 % einer Szene. Neue Fälle blockieren. Bekannte
Fälle stehen mit Grund, Besitzer und Ablaufdatum in
[`chapter01/layout-baseline.json`](chapter01/layout-baseline.json); die Decke darf nur sinken.

**Prozedurale Effekte:** `speedlines`, `wind` mit variabler Strichbreite, `bulb`, `rim`, `mechanical` für kurze Linsenreflexe aus Contract-Punkten und `silhouette` als gefüllte Alpha-Form. Jeder Effekt wird im Renderer aus dem Contract gebaut; Geometrie und Seed, wo der Effekt Zufall nutzt, bleiben im Layer-Plan.

## Was auf GitHub liegt

Auf GitHub liegen **das Kapitel und die Fabrik**, nicht die Altlasten:

| Pfad | Inhalt |
|---|---|
| Releases („Kapitel X Teil Y“) | ZERO v0.01 als Primärartefakt (`zero.pdf` usw.) + die sieben Abnahme-Seiten, PDF, Kontaktbogen, Report, Proof — gebaut von CI, nicht getrackt |
| `chapter01/v2/` | Story, Contracts, Composer, Cast, Guard, Tests |
| `chapter01/post-production.mjs` | gemeinsame Finish-Stage |
| `assets/chapter01/` | Hintergründe, Cast-Cutouts, Rohbilder, Fonts |
| `docs/` | Produktionsgraph, Repo-Audit, Gate-Doku |
| `archive/` | **nur lokal**, per `.gitignore` aus dem Index: alte Seiten, PDFs, Prototypen |

Das Archiv bleibt auf der Platte, damit nichts verloren geht. Es ist nicht Teil des
Produktionspfads und nicht Teil des öffentlichen Stands. Wer das Kapitel sehen will,
öffnet das neueste Release „Kapitel X Teil Y“ (Seiten von oben nach unten wie ein Manga);
wer es lokal sehen will, startet `npm run preview` und öffnet `dist/release/<slug>/index.html`;
wer es nachbauen will, liest die Story-Datei.

## Stand

**ZERO v0.01 (neu, Standard):** 4 Seiten (`ZERO-ART-01` Cover, `ZERO-FOR-01`
Forum-Begegnung, `ZERO-TWN-01` Evil Twin als `splash-silhouette`,
`ZERO-END-01` offenes Ende per `split-torn`), Guard 0 Findings, 12
Platzierungen / 6 Varianten / 1 Spiegelung, Matte 6 Cutouts clean.
Story `chapter01/v2/story-zero.mjs`, Build `scripts/build-zero.mjs`
(`npm run zero`), Proof `out/zero/proof.json`. Kein neues Artwork.

**Fertig (Abnahme 01, eingefroren):** 7 Seiten mit 16 Panels, 45/45 Proof, 0 neue Layout-Findings, 3 begründete
Cover-Upscales im Baseline, 7/7 Post-Finish, sechs genutzte Cast-Varianten, ein
Ausgabeordner, Story als einzige Quelle für die Contracts, 19 feste Seiten-Layouts
mit Kontaktbogen und Tests. Riss und Silhouette sind keine Zeichnungen im Katalog
mehr: zwei Kapitelseiten rendern sie aus `pageLayout()`-Daten.

**Nächster Ausbau:** Seite 8 und 9 als echte Fortsetzung — dieselbe Story-Datei, dieselben
Slots. Neue Assets nur, wenn eine Szene mit den zwölf Varianten nicht erzählbar ist.
Für ZERO als Nächstes: die offene Session auflösen (wer kopiert hat) — oder bewusst offen lassen.
