<p align="center">
  <img src="docs/banner-hero.jpg" alt="Agent Factory — Vertical Webtoon Engine, Kapitel 01: Ein Muster namens Zufall" width="100%">
</p>

<h1 align="center">AGENT FACTORY</h1>
<p align="center"><strong>Vertical Webtoon Engine</strong> · Vannon / <a href="https://github.com/vannon-Art">vannon-Art</a></p>

> **Ein Contract. Ein Plan. Ein Kapitel.**  
> Agent Factory verwandelt strukturierte Story-Daten in vertikale, full-color Webtoon-Seiten — reproduzierbar, ohne Bildmodell im Renderer.

---

## Neueste Ergebnisse

<!-- LATEST-RESULTS:START -->
### V2 · Session Zero + P05

_Automatisch aus den aktuellen Proof-Berichten erzeugt. Der Final-Proof aktualisiert diesen Block selbst._

| Gate | Ergebnis | Was es belegt | Beleg |
|---|---:|---|---|
| **Final Proof** | **14/14 PASS** | aktueller Gesamtlauf | [Datei](out/final-proof/final-proof-report.json) |
| **Re-Compose** | **73/73 PASS** | 53 V1 pixelgleich + 20 V2 byte-identisch | [Datei](out/recompose-all/recompose-all-report.json) |
| **Cast-Basis** | **28/28 PASS** | Cutouts, Anker, Alpha, Szenen-Nutzung | [Datei](out/chapter01-v2/evidence/cast-tests.json) |
| **P05-QA** | **35/35 PASS** | Regie, Kamera, Text, Reparaturen | [Datei](out/chapter01-v2/p05/qa-report.json) |
| **Intro-QA** | **47/47 PASS** | vier Figuren, Rollen, Sichtbarkeit | [Datei](out/chapter01-v2/intro/qa-report.json) |
| **Post-Finish** | **10/10 PASS / 10/10 PASS** | Grade, Unsharp, Vignette, ein Grain | [Datei](out/chapter01-v2/intro/post/report.json) |
| **Produktions-Assets** | **171 unverändert** | Hash vor/nach dem Proof | [Datei](out/chapter01/asset-hashes-after.json) |

<table>
  <tr>
    <th width="50%">Session Zero · Intro · Post-Finish</th>
    <th width="50%">P05 · Werkstatt · Post-Finish</th>
  </tr>
  <tr>
    <td><a href="out/chapter01-v2/intro/post/intro-post.pdf"><img src="out/chapter01-v2/intro/post/contact-sheet.jpg" alt="Intro contact sheet with ten post-finished pages" width="100%"></a></td>
    <td><a href="out/chapter01-v2/p05/post/p05-post.pdf"><img src="out/chapter01-v2/p05/post/contact-sheet.jpg" alt="P05 contact sheet with ten post-finished pages" width="100%"></a></td>
  </tr>
  <tr>
    <td><strong>10 Panels</strong> · vier Figuren · <a href="out/chapter01-v2/intro/qa-report.json">47/47 QA</a> · <a href="out/chapter01-v2/intro/post/report.json">Post-Report</a></td>
    <td><strong>10 Panels</strong> · Werkstatt · <a href="out/chapter01-v2/p05/qa-report.json">35/35 QA</a> · <a href="out/chapter01-v2/p05/post/report.json">Post-Report</a></td>
  </tr>
</table>

**Kantenblend-Beleg:** [kontrollierter Vorher/Nachher-Vergleich](out/edge-blend-evidence/controlled-diff-p00-06-crop.jpg) · [Messbericht](out/edge-blend-evidence/edge-blend-p00-06.json). Der Saum wird vor dem einzigen globalen Grain-Pass eingeblendet.
<!-- LATEST-RESULTS:END -->

## Aufbau in einem Bild

<p align="center">
  <a href="docs/architecture-v2.svg"><img src="docs/architecture-v2.png" alt="V2 architecture: contract inputs, layer composer, page output, post finish and proof gates" width="100%"></a>
</p>

Der Graph ist die kurze Wahrheit: **Contract → Layer-Composer → Seite → Finish → Proof**. Die Inputs sind Daten, der Composer ist der einzige Ort, an dem sichtbare Ebenen entstehen, und der Post-Pass schreibt einen separaten `post/`-Baum. Der Proof löscht abgeleitete Evidenz, baut sie neu und hasht alle Produktions-Assets vor und nach dem Lauf.

- **Links:** `scene-intro.json` und `scene-p05.json` liefern Regie, Kamera, Continuity und die Layer-Reihenfolge; `cast.json` und `library.json` liefern Figuren und Assets.
- **Mitte:** Hintergrund → Cutout mit gefederter Alpha-Kante und Soft-Light-Saum → Effekte → Welt-Layer → Text. Text ist immer der letzte Layer; der Composer hat keine Panel-ID-Sonderfälle.
- **Rechts:** JPEG, Manifest und Layer-Plan bleiben Quellen; der Finish-Pass legt Grade, Unsharp, Vignette und genau einen Grain-Pass darüber. `--check` vergleicht Quell- und Output-Hashes.

[Architektur als SVG](docs/architecture-v2.svg) · [als PNG](docs/architecture-v2.png)

## Was hier wirklich passiert

Agent Factory ist keine Sammlung von Einzelbildern und kein Prompt-Ordner. Die Engine liest einen **Story-Contract**, normalisiert ihn, erzeugt einen deterministischen **Plan** und rendert daraus echte Seiten: Panels, Bubbles, Captions, SFX, Game-of-Life-Raster, Terminalfenster, Task-UI und Notizbuch-Seiten.

Kapitel 01 ist die **V1-Baseline**: **52 Story-Panels plus Cover**, **53 Seiten**, **54.900 px** vertikale Höhe, acht Story-Szenen (der Graph zählt neun inklusive Cover). Das PDF wird aus genau diesen Seiten gebaut. Der aktuelle **V2-Vertikalschnitt** steht oben: **20 Panels** aus Intro und P05, **20/20 byte-identisch** re-composed und **73/73** Seiten im Gesamtbeweis. Der Story-Graph wird aus demselben Contract erzeugt.

<p align="center">
  <img src="docs/banner-engine.jpg" alt="Pipeline: Contract, Plan, Canvas, Output" width="100%">
</p>

## Die Pipeline

| Stufe | Was passiert | Datei |
|---|---|---|
| **01 · Contract** | Panels, Dialog, Assets und Zustände werden als Daten gelesen. JSON, YAML und XML normalisieren auf dasselbe Objekt. | `chapter01/chapter.json`, `webtoon/story.*` |
| **02 · Plan** | Layout, Panelzahl, Effekte und Bubbles werden mit Seed und Begründung geplant. | `webtoon/shuffle.mjs`, `out/webtoon/plan.json` |
| **03 · Canvas** | Der Renderer komponiert Seiten. Prozedurale Inhalte werden gezeichnet, nicht als Bild generiert. | `webtoon/render.mjs`, `chapter01/render.mjs` |
| **04 · Output** | JPEG-Seiten, Manifest, PDF und Story-Graph werden geschrieben. | `out/**`, `chapter01/make-pdf.mjs` |
| **05 · Post** | Ein separater Finish-Pass legt Color Grade, Unsharp, Vignette und deterministisches Korn über die fertigen Seiten; Quellen bleiben unverändert. | `chapter01/post-production.mjs` |

Der Kantenblend sitzt vor dieser Stufe im Composer: Nach den unteren Layern wird der bereits komponierte Backdrop durch den gefederten Alpha-Saum eines Cutouts per Soft-Light zurückgeblendet. Der Post-Pass bleibt der einzige globale Grain.

Der Renderer kennt **keine Modell-Calls**. Wenn ein Asset fehlt, fällt er nicht heimlich auf ein neues Bild zurück. Er rendert den Contract, den er bekommt.

## Post-Production Polish

Die Finish-Stage liest ein vorhandenes Render-Manifest und schreibt einen eigenen `post/`-Baum. Sie rendert nicht neu, ändert keine Quellseiten und ist über den Quell-Hash plus Seeded Grain deterministisch.

```bash
npm run chapter01:post        # 53 V1-Seiten + PDF + Vergleichsbogen
npm run chapter01:post:check  # Hash-/Dimensions-/Quellen-Gate
npm run chapter01:post:test   # deterministische Modultests
```

Ausgabe: `out/chapter01/post/pages/`, `post/manifest.json`, `post/report.json`, `post/contact-sheet.jpg` und `post/chapter01-post.pdf`. Die Stage ist generisch: `node chapter01/post-production.mjs --out out/chapter01-v2/p05 --pdf --contact` funktioniert auf jedem Verzeichnis mit `manifest.json`.

Der Bericht enthält pro Seite Quell-/Output-Hash, Dimensionen, `meanAbsDiff`, `maxDelta`, geänderte Pixel und die verwendeten Einstellungen. `--check` schlägt fehl, wenn eine Quelle, ein Output oder eine Dimension nicht mehr zum Bericht passt.

Für V2 gibt es denselben Finish-Pass als eigenen Adapter: `npm run chapter01:v2:post` poliert Intro und P05, `npm run chapter01:v2:post:check` prüft beide Quell-/Output-Hashes. Die V2-Ausgaben liegen unter `out/chapter01-v2/intro/post/` und `out/chapter01-v2/p05/post/`.

---

## Kapitel 01 — Ein Muster namens Zufall

<p align="center">
  <img src="docs/banner-chapter01.jpg" alt="Kapitel 01: Ein Muster namens Zufall — 52 Panels, 53 PDF-Seiten" width="100%">
</p>

Vannon baut ein System, das Aufgaben versteht. Dann beginnt das System, ein Muster zu zeigen, das niemand definiert hat. Die Stadt meldet Normalbetrieb. Ein Server, der seit Jahren keinen Strom haben dürfte, arbeitet weiter. Und irgendwo wird ein Auftrag wieder aufgenommen, dessen Absender nicht mehr existiert.

| | |
|---|---|
| **Panels** | 52 + Cover |
| **Seiten** | 53, jeweils 1080 px breit |
| **Höhe** | 54.900 px gesamt |
| **Szenen** | 8 Story-Szenen (+ Cover im Graph) |
| **PDF** | [agent-factory-kapitel-01.pdf](out/chapter01/agent-factory-kapitel-01.pdf) |
| **Seiten** | [out/chapter01/pages](out/chapter01/pages) |
| **Contract** | [chapter01/chapter.json](chapter01/chapter.json) |
| **Storyboard** | [storyboard.csv](chapter01/storyboard.csv) |
| **Mermaid** | [connections.mmd](chapter01/connections.mmd) |
| **Graph** | [graph.json](chapter01/graph.json) |

### Was in den Panels steckt

- **Game of Life:** echte Conway-Simulation mit Generationen, Ghost-History und eingefrorenem Zustand.
- **Terminal:** separate Text-, Cursor- und Statuslogik; keine in Bilder gebrannten Dialoge.
- **Task-UI:** Karten, Abhängigkeitsgraph und Konfliktansicht aus Daten.
- **Notizbuch:** Papier, Regeln, Handschrift und eine Skizze des Sieben-Zellen-Motivs.
- **Sieben Zellen:** das zentrale Muster als eigene, prozedurale Panel-Komponente.

## V2 — Intro + P05 (20 Panels)

V2 ist kein 53-Seiten-Remake. Es ist die Gegenprobe: **zwei Szenen, je zehn Panels, ein visueller Vertrag pro Panel.** Die V1 bleibt unverändert daneben liegen; V2 zeigt, ob Story, Regie und Composer an der Ursache funktionieren. Das Intro führt alle vier Figuren ein, P05 prüft die Werkstatt als enge Szene mit Kamera, Terminal und Requisiten.

| | |
|---|---|
| **Szene** | P05 · Werkstatt · 03:00–03:05 |
| **Panels** | 10, Höhen 720–1180 px |
| **PDF** | [agent-factory-v2-p05.pdf](out/chapter01-v2/p05/agent-factory-v2-p05.pdf) |
| **Kontaktbogen** | [contact-sheet.jpg](out/chapter01-v2/p05/contact-sheet.jpg) |
| **Intro-Contract** | [scene-intro.json](chapter01/v2/scene-intro.json) |
| **Regie-Contract** | [scene-p05.json](chapter01/v2/scene-p05.json) |
| **Layer-Composer** | [composer.mjs](chapter01/v2/composer.mjs) |
| **V1-Layer-Pläne** | [layer-plans/](out/chapter01/layer-plans/) |
| **Final-Proof** | [final-proof-report.json](out/final-proof/final-proof-report.json) |
| **Gesamt-Re-Compose** | [recompose-all-report.json](out/recompose-all/recompose-all-report.json) |
| **Layer-Pläne V2** | [layer-plans/](out/chapter01-v2/intro/layer-plans/) |
| **Re-Compose V2** | [recompose-report.json](out/chapter01-v2/intro/recompose-report.json) |
| **Layer-Swap** | [layer-swap-report.json](out/chapter01-v2/intro/layer-swap-report.json) |
| **Layer-QA V2** | [layer-qa-report.json](out/chapter01-v2/intro/layer-qa-report.json) |
| **Layer-QA V1** | [layer-qa-report.json](out/chapter01/layer-qa-report.json) |
| **V1-Coverage** | [coverage.md](out/chapter01/coverage.md) |
| **Asset-Bibliothek** | [library.json](assets/chapter01/v2/library.json) |
| **Cast-Basis** | [cast.json](assets/chapter01/v2/cast/cast.json) · [Kontaktbogen](assets/chapter01/v2/cast/contact-sheet.jpg) |
| **Intro-Storyboard** | [intro/storyboard.csv](chapter01/v2/intro/storyboard.csv) |
| **Intro-PDF** | [agent-factory-v2-intro.pdf](out/chapter01-v2/intro/agent-factory-v2-intro.pdf) |
| **Intro-QA** | [intro/qa-report.md](out/chapter01-v2/intro/qa-report.md) |
| **Storyboard** | [storyboard.csv](chapter01/v2/storyboard.csv) |
| **Mermaid** | [connections.mmd](chapter01/v2/connections.mmd) |
| **Graph** | [graph.json](chapter01/v2/graph.json) |
| **QA** | [qa-report.md](out/chapter01-v2/p05/qa-report.md) |
| **Reparaturtests** | [repair-tests.md](out/chapter01-v2/p05/repair/repair-tests.md) |
| **Post-Production** | [intro/post/report.json](out/chapter01-v2/intro/post/report.json) · [p05/post/report.json](out/chapter01-v2/p05/post/report.json) |

### Was V2 und V1 beweisen

- **Regie statt Crop:** Establishing, zwei Interaktionen, zwei Reaktionen, Perspektivwechsel, Close-up, Diagramm-Handlung, Höhepunkt, Ruhepunkt und Übergang sind im Contract und im Render nachweisbar.
- **Layer statt flacher Bilder:** Hintergrund, Cutout, Silhouette, Kamera, Terminal, Diagramm, Requisite, Licht, Regen, Scanlines, Korn und Text sind getrennte Ebenen; P05-05 zeigt die Zerlegung als gerichteten Task-Graph, nicht als Statusliste. `compilePanelLayers()` kompiliert auch Label, Caption, Dialog und SFX zu `text`-Layern; der Composer kennt keine Panel-ID-Sonderfälle.
- **Kamera im Bild, nicht nur im Contract:** Fünf nicht-neutrale Winkel haben einen benannten `camera`-Layer. P05-06 zeigt die Untersicht über Vordergrund-Tischkante und Fluchtlinien; P05-01, P05-03, P05-09 und P05-10 sind ebenfalls gekoppelt. Der Negativtest entfernt den Layer und muss fehlschlagen.
- **Asset-Bibliothek statt Namensordner:** 33 registrierte Assets in 19 Cutouts, drei Expressions, einer Hand-Pose, zwei Silhouetten, zwei prozeduralen Requisiten und sechs Hintergründen. P05-02 nutzt die Hände, P05-07 die Downcast-Expression, P05-08 die Notiz, P05-09 die Silhouette.
- **Wiederverwendbare Cast-Basis:** Vier Figuren, je drei generierte Posen/Emotionen (Establishing, Interaktion, Close-up). `cast.json` ist der Katalog; `cast.mjs` löst `character + pose/emotion/framing` auf, `build-cast.mjs` prüft Alpha und baut den Kontaktbogen. Jede Variante trägt Face-/Shoulder-Anker; `feather-cast.mjs` weicht die Alpha-Kante vor dem Compositing auf, `edge-blend.mjs` zieht im selben Saum die bereits komponierte Backdrop-Textur per Soft-Light zurück. Das Intro nutzt neun unterschiedliche Cast-Varianten, P05 drei Vannon-Posen. Die Bilder sind generierte Rohassets, der Renderer bleibt modellfrei.
- **Prozedurale Effekte:** `speedlines`, `wind`, `bulb` und `rim` sind seed-deterministische `effect`-Layer. Rim-Licht liest die Cutout-Maske und den Face-Anker, statt einen Schleier über das Panel zu legen. Der Post-Finish setzt danach einen gemeinsamen Grain-Pass über die fertige Seite.
- **Session Zero als Intro:** Zehn Panels führen alle vier Figuren ein. P00-05 zeigt Vannon, Shinon, Lhytaria und Lillith gleichzeitig; jede Figur spricht, jede Rolle hat ein eigenes Terminal. Das Intro liegt als eigener Contract, Storyboard, PDF und QA-Report vor.
- **Selektives Rendering:** `--changed` nutzt Panel- und Asset-Hashes; ein unveränderter Lauf rendert 0 Seiten. Die drei Reparaturtests ändern jeweils genau eine Seite, alle anderen bleiben byte-identisch.
- **QA mit Rückkopplung:** 35/35 Checks bestanden, acht Reparaturen dokumentiert, kein offener Watch. `camera-angle-composition` prüft die Contract-zu-Bild-Kopplung für jedes nicht-neutrale Panel; die drei Reparaturtests bleiben separat.
- **Re-Compose ohne Generierung:** 73/73 bestehende Seiten — 53 V1 plus 20 V2 — werden allein aus serialisierten Layer-Plänen neu gebaut. V1 ist pixelgleich (53/53, 0 abweichende Pixel), V2 byte-identisch (20/20 SHA-256). Der V1-`plate` ist ausdrücklich Rasterbasis, keine semantische Figur; Text/Overlay-Layer sind als `bakedIntoPlate` markiert. Zwei Gruppen-Swaps sind sichtbar: Expression P00-07 (51,6 %) / Hintergrund P00-04 (33,2 %) und V1-Plate P01-01 → P08-04 (96,5 %).

```bash
npm run chapter01:v2              # nur geänderte Panels
npm run chapter01:v2:assets       # Expressions, Hände, Silhouetten, Cast-Library
npm run chapter01:v2:cast         # Cast-Katalog prüfen + Kontaktbogen
npm run chapter01:v2:cast:feather # Alpha-Kanten der 12 Cutouts federieren
npm run chapter01:v2:cast:test    # 28 Cast-/Anker-/Alpha-/Szenen-Checks
npm run chapter01:v2:camera-tests # Kamera-Kopplung + Negativfälle
npm run chapter01:v2:intro        # Session Zero + PDF
npm run chapter01:v2:intro-qa     # Cast-QA + Negativtest
npm run chapter01:v1:layers       # 53 V1-Layer-Pläne mit plate
npm run chapter01:v1:recompose    # 53/53 pixelgleich
npm run chapter01:v1:swap         # plate-Swap mit Vorher/Nachher
npm run chapter01:v1:layer-qa     # 13 V1-Layer-Checks
npm run chapter01:v2:recompose-intro # Layer-Pläne + bytegleicher Re-Compose
npm run chapter01:v2:recompose-p05
npm run chapter01:v2:layer-swap   # Expression-/Hintergrund-Swap mit Evidenz
npm run chapter01:v2:layer-qa     # 13 Layer-Checks
npm run chapter01:v2:recompose-all # 73/73 V1+V2
npm run chapter01:v2:final-proof  # ein frischer Gesamtlauf, 14/14 Checks
npm run chapter01:v2:full         # alles + PDF
npm run chapter01:v2:storyboard   # CSV, Mermaid, Graph
npm run chapter01:v2:repair-tests
npm run chapter01:v2:qa
npm run chapter01:v2:post        # V2-Finish: Grade, Unsharp, Vignette, Korn
npm run chapter01:v2:post:check  # Quell-/Output-Hashes beider V2-Ziele
```

### V2-Post-Production

Der V2-Adapter `chapter01/v2/post.mjs` ruft die generische Finish-Stage für Intro und P05 auf. Er schreibt ausschließlich `post/`-Bäume, lässt die gerenderten Quellseiten unverändert und erzeugt pro Szene PDF, Kontaktbogen, Manifest und Hash-Report.

```bash
npm run chapter01:v2:post
npm run chapter01:v2:post:check
```

Details: [chapter01/v2/README.md](chapter01/v2/README.md)

---

## Referenzen & Konsistenz

<p align="center">
  <img src="docs/banner-references.jpg" alt="Vannon-Referenzen: Identität, Marker, Ausstattung" width="100%">
</p>

Figuren und Welten werden nicht pro Panel neu erfunden. Die freigegebenen Referenzen liegen als Dateien im Repo; Kapitel 01 verwendet für Vannon ausschließlich die konsistenten Brown-Jacket-Referenzen `vannon-desk-2.jpg` und `vannon-street-2.jpg`.

- **Identität:** Vannon · Entwickler · 27
- **Marker:** dunkelbraune Haare, Amber-Augen, Stoppeln
- **Ausstattung:** schwarze Kopfhörer, braune Techwear
- **QA:** [Konsistenzbericht 1](chapter01/qa/consistency-report.md) · [Konsistenzbericht 2](chapter01/qa/consistency-report-2.md)

Die QA-Berichte sind bewusst im Repo: Sie dokumentieren gefundene Blocker, nicht nur grüne Häkchen. V1 hält seine Referenzen dateibasiert. V2 nutzt bereits die versionierte Asset-Bibliothek in [`assets/chapter01/v2/library.json`](assets/chapter01/v2/library.json) mit Identity-/Appearance-/Composition-Trennung; weitere Expressions und Material-Shader sind Ausbau, nicht als fertig behauptet.

---

## Repository

| Pfad | Inhalt |
|---|---|
| `chapter01/` | Contract, Renderer, PDF-Builder, Storyboard, Mermaid-Graph, QA |
| `webtoon/` | Kapitel 00, Contract-Normalisierung, Planner, Reader |
| `assets/chapter01/` | Locations und Vannon-Referenzen für Kapitel 01 |
| `assets/webtoon/` | Kapitel-00-Artwork |
| `assets/cutouts-webtoon/` | freigestellte Figuren |
| `assets/fonts/` | Barlow, Barlow Condensed, Bangers, Courier Prime (OFL) |
| `out/chapter01/` | 53 Seiten, Manifest, PDF, Kontaktbogen |
| `out/webtoon/` | Kapitel-00-Seiten und Plan |
| `Prototypen/` | lokale Ablage für gebaute ZIP-Ergebnisse; ZIPs bleiben unversioniert |
| `docs/` | Banner, Architektur-Graph und Banner-Generator |
| `scripts/` | Prototypen-Export und README-Ergebnis-Updater |
| `index.html` | Galerie |

---

## Prototypen bauen

Der Export schreibt fünf eigenständige ZIP-Snapshots direkt nach [`Prototypen/`](Prototypen/):

```bash
npm run prototypes:build
```

Die ZIPs sind lokale Build-Ergebnisse und bleiben unversioniert. Der Ordner ist die Ergebnisablage; die Quellen und Belege liegen im Repository. Vor dem Packen werden vorhandene ZIPs außerhalb von `Prototypen/` entfernt.

---

## Quick Start

```bash
npm install

# Kapitel 00: 9 Seiten
node webtoon/render.mjs

# Contract-Formate gegeneinander prüfen
node webtoon/verify-contracts.mjs

# Kapitel 01: 53 Seiten
node chapter01/render.mjs

# PDF aus den gerenderten Seiten
node chapter01/make-pdf.mjs

# Storyboard + Mermaid + Graph aktualisieren
node chapter01/build-graph.mjs

# Post-Production-Finish aus den fertigen Seiten
npm run chapter01:post

# README-Banner neu bauen
node docs/make-banners.mjs

# README-Ergebnisblock aus den aktuellen Berichten neu schreiben
npm run readme:update
```

Die Ausgabe landet unter `out/`. Der Renderer schreibt keine Quellen um; er liest den Contract und erzeugt neue Seiten.

---

## Technik

| Baustein | Rolle |
|---|---|
| `@napi-rs/canvas` | Canvas, Text, Masken, Compositing |
| `sharp` | JPEG-Export, Bildanalyse, Banner-Komposition |
| `pdf-lib` | PDF mit 53 proportionalen Seiten |
| `yaml`, `fast-xml-parser` | Contract-Formate |
| `webtoon/load.mjs` | Normalisierung und Validierung |
| `webtoon/shuffle.mjs` | deterministischer Plan |
| `chapter01/build-graph.mjs` | CSV, Mermaid und Kausalitätsgraph aus dem Contract |

**Reproduzierbar:** gleicher Contract + gleicher Seed ergeben dieselben Seiten. Keine versteckten Modell-Calls, keine nachträglich eingebrannten Dialoge.

---

## Stand & nächster Ausbau

**Fertig und geprüft:**

- Kapitel 00: 9 Seiten, 1080 × 11.360 px, JSON/YAML/XML byte-identisch.
- Kapitel 01: 52 Panels, 53 Seiten, PDF, Manifest.
- Post-Production-Finish aus dem Render-Manifest, mit Quell-/Output-Hashes und `--check`-Gate.
- Storyboard als CSV, Mermaid-Graph und `graph.json`.
- Konsistenz-QA für Figuren, Welt und Style.

**V2-Vertikalschnitt plus V1-Abdeckung:** zwanzig V2-Panels (P05 + Intro) mit Regie-Contracts, generalisierten Layern inklusive Text und drei bestandenen Reparaturtests; dazu 53 V1-Seiten als ehrliche `plate`-Pläne mit baked Text-/Overlay-Metadaten. Gesamt: 73/73 Seiten aus serialisierten Plänen, V1 53/53 pixelgleich, V2 20/20 byte-identisch, zwei sichtbare Gruppen-Swaps.

**Nächster Ausbau:** weitere Expressions/Posen als eigene Bibliothek und Material-Shader für Dialogboxen. Die versionierte V2-Asset-Bibliothek ist bereits da; der Final-Proof hält die neuesten Zahlen im README-Block aktuell. Das ist der Weg, nicht der aktuelle Ist-Stand. Wer das als fertig verkauft, lügt.

---

<p align="center">
  <strong>Vannon / vannon-Art</strong><br>
  Artwork, Code und Inszenierung · <a href="https://github.com/vannon-Art/agent-factory-manhwa-kit">Private Repository</a>
</p>

<p align="center"><sub>Lizenz: siehe <a href="LICENSE.md">LICENSE.md</a> · Schriftlizenzen: <code>assets/fonts/OFL-*.txt</code></sub></p>
