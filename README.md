<p align="center">
  <img src="out/abnahme/contact-sheet.jpg" alt="Abnahme 01 — sieben fertige Seiten: Key Art, fünf Action-Panels und ein Dialog" width="100%">
</p>

<h1 align="center">AGENT FACTORY / ABNAHME 01</h1>
<p align="center"><strong>Production Cut</strong> · Vannon / <a href="https://github.com/vannon-Art">vannon-Art</a></p>

> **Ein Ordner. Sieben Seiten. Ein Proof.**
>
> Der Produktionsstand enthält nur Code, Docs, das Archiv und [`out/abnahme/`](out/abnahme/). Alte Ergebnisse und alte Prototypen liegen vollständig in [`archive/2026-12-08/`](archive/2026-12-08/).

---

## Neueste Ergebnisse

<!-- LATEST-RESULTS:START -->
### Abnahme 01 · 7 Seiten

_Automatisch aus out/abnahme/report.json und out/abnahme/proof.json erzeugt. Ein grüner Abnahme-Proof aktualisiert diesen Block._

| Ergebnis | Wert | Beleg |
|---|---:|---|
| **Abnahme-Seiten** | **7/7** | fertig, post-finished, hash-geprüft |
| **Abnahme-Proof** | **40/40 PASS** | unabhängig nach dem Build geprüft |
| **Post-Finish** | **7/7 PASS** | eine globale Finish-Stage, Quellen unverändert |
| **Matte-Finish** | **6 Cutouts** | 23.9% → 0.1% heller Saum |
| **Nutzung** | **11 Platzierungen** | 6 Varianten · Caps im Budget |
| **Quality-Gate** | **PASS** | 0 offene Ziele |
| **Cast-Matrix** | **4 × 3 = 12** | establishing / action / dialogue |
| **Artwork** | **1600 × 2200** | High-Definition Key Art |
| **Action** | **5 Panels** | eine zusammenhängende Szene |
| **Dialog** | **4 Zeilen** | emotionale Reibung, kein Info-Dump |

[![Abnahme 01 contact sheet](out/abnahme/contact-sheet.jpg)](out/abnahme/contact-sheet.jpg)

[PDF öffnen](out/abnahme/abnahme.pdf) · [Report](out/abnahme/report.json) · [Proof](out/abnahme/proof.json) · [Archiv](archive/2026-12-08/)
<!-- LATEST-RESULTS:END -->

## Aufbau

<p align="center">
  <a href="docs/abnahme-architecture.svg"><img src="docs/abnahme-architecture.png" alt="Abnahme-Pipeline: Contracts, Cast-Matrix, Layer-Composer, Post-Finish und Proof" width="100%"></a>
</p>

Der Produktionsgraph ist absichtlich klein:

1. **Contracts** — drei Szenen: Key Art, fünf Action-Panels, ein Dialog.
2. **Cast-Matrix** — vier Figuren, je drei feste Slots: `establishing`, `action`, `dialogue`.
3. **Layer-Composer** — Hintergrund, Cutout mit Alpha/Soft-Light-Saum, prozedurale Effekte, Terminal/Kamera/Props, Sprechblasen mit geclippter Schattierung, Text als letzter Layer.
4. **Matte-Finish** — entfernt den hellen, halbtransparenten Cutout-Saum vor dem Compositing. Alpha-Bytes und Silhouette bleiben unverändert.
5. **Post-Finish** — Grade, Unsharp, Vignette und genau ein Grain-Pass. Die Quellen bleiben unverändert.
6. **Quality-Gate** — Nutzungszähler, harte Caps und Finish-Schwellen je Szene und Seite aus [`chapter01/quality-budget.json`](chapter01/quality-budget.json).
7. **Proof** — 40 unabhängige Checks auf Dateien, Hashes, Dimensionen, Verträge, Cast-Matrix, Nutzung, Finish und Matte-Metrik.

## Die drei Abnahme-Stücke

| Stück | Ergebnis | Datei |
|---|---|---|
| **High-Definition Artwork** | 1600 × 2200, Titel, zwei Figuren, Stairwell-Licht | [00-artwork-hd.jpg](out/abnahme/pages/00-artwork-hd.jpg) |
| **Action-Szene** | fünf Panels, ein zusammenhängender Bruch | [01-action-01.jpg](out/abnahme/pages/01-action-01.jpg) · [02](out/abnahme/pages/01-action-02.jpg) · [03](out/abnahme/pages/01-action-03.jpg) · [04](out/abnahme/pages/01-action-04.jpg) · [05](out/abnahme/pages/01-action-05.jpg) |
| **Dialog mit emotionaler Reibung** | vier Zeilen, zwei Gesichter, ein geteilter Frame | [06-dialogue.jpg](out/abnahme/pages/06-dialogue.jpg) |
| **Abnahme-PDF** | alle sieben Seiten in Reihenfolge | [abnahme.pdf](out/abnahme/abnahme.pdf) |
| **Kontaktbogen** | sieben finale Seiten, keine Vorher/Nachher-Kacheln | [contact-sheet.jpg](out/abnahme/contact-sheet.jpg) |
| **Proof** | 40/40 Checks | [proof.json](out/abnahme/proof.json) |

## Cast-Matrix statt Einzelbild-Chaos

Jede Figur hat genau drei Varianten. Das ist kein „genug für alle Geschichten“-Versprechen; es ist das feste Minimum für diese Abnahme.

| | establishing | action | dialogue |
|---|---|---|---|
| **Vannon** | `vannon-desk-guarded` | `vannon-stand-wary` | `vannon-close-defensive` |
| **Shinon** | `shinon-terminal-neutral` | `shinon-command` | `shinon-close-concerned` |
| **Lhytaria** | `lhytaria-edit-focused` | `lhytaria-arms-crossed` | `lhytaria-close-skeptical` |
| **Lillith** | `lillith-lean-smirk` | `lillith-challenge` | `lillith-close-amused` |

Jede Variante trägt dieselben Pflichtfelder: `slot`, `pose`, `emotion`, `framing`, `anchors`, `file`, `raw`, `source`. `cast-matrix.mjs` prüft die Vollständigkeit; `build-cast.mjs` baut den Kontaktbogen. Die drei neuen Seiten nutzen **nur diese zwölf Varianten**.

**Matte-Finish:** `matte-finish.mjs` reinigt den 4-px-Rand um transparente Pixel vor dem Zeichnen. Der Report misst den hellen Saum vorher und nachher und prüft, dass Alpha und Quellen unverändert bleiben. Der opake weiße Strich in der Quellzeichnung bleibt: Das ist Line-Art, kein Alpha-Saum.

**Bildregel:** Kein neues Bild, nur weil es einfacher wäre. Ein neues Bild ist erlaubt, wenn kein Slot existiert oder kein Template die Situation darstellen kann. Genau deshalb wurde für diese Abnahme **kein neues Bild generiert**.

## Produktionsbefehle

```bash
npm install

# Cast-Matrix prüfen und Kontaktbogen bauen
npm run cast:check
npm run cast:sheet

# Sieben finale Seiten bauen: Contract -> Composer -> Post-Finish
npm run abnahme

# Unabhängiger Proof: Dateien, Hashes, Dimensionen, Verträge, Cast
npm run abnahme:check

# README-Block aus dem aktuellen Proof neu schreiben
npm run readme:update

# Generische Post-Production-, Matte- und Quality-Tests
npm run post:test
npm run matte:test
npm run quality:test
```

Es gibt in diesem Repository keine GitHub-CI. `npm run abnahme:check` ist das lokale Gate.

Der Gate prüft harte Caps und Zielwerte. Für Action liegen Caps und Ziele jetzt auf demselben sauberen Stand: 0 offene Ziele. Eine neue Überschreitung failt den Proof. Details: [Quality Gates](docs/quality-gates.md).

**Prozedurale Effekte:** `speedlines`, `wind` mit variabler Strichbreite, `bulb`, `rim`, `mechanical` für kurze Linsenreflexe aus Contract-Punkten und `silhouette` als gefüllte Alpha-Form. Jeder Effekt wird im Renderer aus dem Contract gebaut; Geometrie und Seed, wo der Effekt Zufall nutzt, bleiben im Layer-Plan.

## Produktion und Archiv

| Pfad | Inhalt |
|---|---|
| `chapter01/v2/` | Produktions-Composer, Cast-Matrix, Effekte, Edge-Blend, drei Abnahme-Contracts |
| `chapter01/post-production.mjs` | gemeinsame Finish-Stage |
| `assets/chapter01/` | Hintergründe und Referenzen |
| `assets/chapter01/v2/cast/` | 12 Cutouts, 12 Rohbilder, `cast.json`, Kontaktbogen |
| `assets/portraits/` | Cast-Quellporträts |
| `assets/fonts/` | Barlow, Barlow Condensed, Bangers, Courier Prime |
| `out/abnahme/` | **der einzige Ergebnisordner**: 7 JPEGs, PDF, Kontaktbogen, Report, Proof |
| `docs/` | Produktionsgraph und Dokumentation |
| `archive/2026-12-08/` | frühere Seiten, PDFs, Reports und alter Prototyp-Code; nichts davon ist im Produktionspfad |

Das Archiv ist kein Müllcontainer mit unklarem Status: Es ist der lesbare alte Stand. Der Produktionsbaum hat keine alten Renderer, keine alten ZIPs und keine doppelten Re-Compose-Bilder mehr.

## Stand

**Fertig:** 7 finale Seiten, 40/40 Proof, 7/7 Post-Finish, Matte-Finish auf 6 Cutouts, feste 4×3-Cast-Matrix, 6 Action-Varianten, Usage-Tracking mit Caps auf Zielniveau, 0 offene Ziele, ein Ausgabeordner, vollständiges Archiv.

**Nächster Ausbau:** mehr Slots pro Figur nur dann, wenn eine echte Szene den bestehenden Slot nicht darstellen kann. Weitere Bilder werden nicht als Bequemlichkeitsersatz erzeugt.
