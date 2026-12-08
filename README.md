<p align="center">
  <img src="docs/banner-hero.jpg" alt="Agent Factory — Vertical Webtoon Engine, Kapitel 01: Ein Muster namens Zufall" width="100%">
</p>

<h1 align="center">AGENT FACTORY</h1>
<p align="center"><strong>Vertical Webtoon Engine</strong> · Vannon / <a href="https://github.com/vannon-Art">vannon-Art</a></p>

> **Ein Contract. Ein Plan. Ein Kapitel.**  
> Agent Factory verwandelt strukturierte Story-Daten in vertikale, full-color Webtoon-Seiten — reproduzierbar, ohne Bildmodell im Renderer.

---

## Was hier wirklich passiert

Agent Factory ist keine Sammlung von Einzelbildern und kein Prompt-Ordner. Die Engine liest einen **Story-Contract**, normalisiert ihn, erzeugt einen deterministischen **Plan** und rendert daraus echte Seiten: Panels, Bubbles, Captions, SFX, Game-of-Life-Raster, Terminalfenster, Task-UI und Notizbuch-Seiten.

Kapitel 01 ist der Beweis: **52 Story-Panels plus Cover**, **53 Seiten**, **54.900 px** vertikale Höhe, acht Szenen. Das PDF wird aus genau diesen Seiten gebaut. Der Story-Graph wird aus demselben Contract erzeugt.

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
| **Szenen** | 8 |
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

Die QA-Berichte sind bewusst im Repo: Sie dokumentieren gefundene Blocker, nicht nur grüne Häkchen. Die aktuelle Referenzhaltung ist dateibasiert. Eine versionierte Asset-Registry mit Identity-/Appearance-/Composition-Trennung ist der nächste Ausbau, nicht als fertig behauptet.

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
| `Prototypen/` | gebaute ZIP-Snapshots der Dossiers, Webtoons und V2-Vertikalschnitte |
| `docs/` | Banner und Banner-Generator |
| `index.html` | Galerie |

---

## Prototypen & Pakete

Alle gebauten, herunterladbaren Stände liegen gebündelt in [`Prototypen/`](Prototypen/). Die ZIPs sind eigenständige Snapshots mit Quellstand, Render und Belegen — keine Build-Ausgabe des aktuellen `main`.

| Paket | Inhalt | Größe |
|---|---|---|
| [agent-factory-v2-intro.zip](Prototypen/agent-factory-v2-intro.zip) | **V2 · Session Zero:** 10 Panels, Layer-Pläne, Re-Compose, QA und PDF | 46 MB |
| [agent-factory-v2-p05.zip](Prototypen/agent-factory-v2-p05.zip) | **V2 · P05:** 10 Panels, Layer-Pläne, Re-Compose, QA und PDF | 45 MB |
| [agent-factory-manhwa-kit.zip](Prototypen/agent-factory-manhwa-kit.zip) | **Dossier + Webtoon Kit:** vier Dossiers und der Kapitel-00-Webtoon | 9,9 MB |
| [gekiga-kit.zip](Prototypen/gekiga-kit.zip) | **Gekiga Kit:** sechs Figuren, drei Hintergründe, drei Looks | 44 MB |
| [agent-factory-dossier-kit.zip](Prototypen/agent-factory-dossier-kit.zip) | **Dossier Kit:** drei Agenten-Dossiers, 1200×1600 | 1,8 MB |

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

**Nächster Ausbau:** versionierte Asset-Registry, separater Dialogbox-Renderer mit Material-Shadern und ein Layer-Composer mit Alpha-/Depth-/Silhouette-/Normal-Maps. Das ist der Weg, nicht der aktuelle Ist-Stand. Wer das als fertig verkauft, lügt.

---

<p align="center">
  <strong>Vannon / vannon-Art</strong><br>
  Artwork, Code und Inszenierung · <a href="https://github.com/vannon-Art/agent-factory-manhwa-kit">Private Repository</a>
</p>

<p align="center"><sub>Lizenz: siehe <a href="LICENSE.md">LICENSE.md</a> · Schriftlizenzen: <code>assets/fonts/OFL-*.txt</code></sub></p>
