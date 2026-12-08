# V2 — Vertical Slice P05 + Session Zero

Zehn Panels P05 und ein neues zehnpaneliges Intro, echte Regieverträge. V2 ersetzt die 52-Panel-V1 nicht; es ist die Gegenprobe zur Ursache: **Story → Regie → Bild**, nicht Crop-Variation.

## Was hier anders ist

- **Regie-Contract pro Panel:** `purpose`, `emotion.from/to`, `acting`, `camera`, `composition`, `continuity`, `assets`, `layers`, `transition` und ein begründetes `not_needed`.
- **Layer statt flacher Seite:** `image`, `cutout`, `silhouette`, `camera`, `terminal`, `diagram`, `prop`, `glow`, `linear`, `rain`, `scanlines`, `vignette`, `grain`, `effect`, `text`. Jede Ebene hat Zweck, Position und eigene Parameter. Label, Caption, Dialog und SFX werden von `compilePanelLayers()` zu Text-Layern; der Composer rendert nur noch Layer-Pläne.
- **Selektives Rendering:** Panel-Hash aus Contract + Asset-Hash. `--changed` rendert nur dirty Panels; `--only P05-03` rendert gezielt. Ein unveränderter Lauf rendert `0` Seiten.
- **QA mit Rückkopplung:** Jeder Befund hat Ursache, Reparatur, erneuten semantischen Test und Status. Ein Bildfix wird nicht als Storyfix verkauft.
- **Cast-Basis als bewusste Ausnahme:** Die bestehenden Master-Assets bleiben unverändert; zusätzlich liegt eine separat generierte Cast-Basis mit vier Figuren × drei Varianten vor. Rohbilder, Cutouts und Katalog sind getrennt, damit neue Szenen nur über `cast.mjs` auflösen und nicht erneut Einheits-Cutouts kopieren.

## Dateien

| Pfad | Inhalt |
| --- | --- |
| `scene-p05.json` | Zehn Panel-Verträge der Szene P05 (Werkstatt, 03:00) |
| `scene-intro.json` | Zehn Panel-Verträge des Intros `SESSION ZERO` mit allen vier Figuren |
| `composer.mjs` | Layer-Composer, `compilePanelLayers()` inklusive `plate`/Text/Overlay, `composeLayerPlan()` |
| `recompose.mjs` | Re-Compose allein aus serialisierten Layer-Plänen; SHA-256-Abgleich |
| `recompose-v1.mjs` | 53 V1-Pläne; Pixelvergleich gegen die vorhandenen Raster |
| `recompose-all.mjs` | Gesamtlauf V1 + V2; 73 Pläne, ein Report |
| `layer-swap-tests.mjs` | Expression-/Hintergrund-Swap mit Vorher/Nachher-Bildern |
| `layer-swap-v1.mjs` | V1-`plate`-Swap mit Vorher/Nachher-Bildern |
| `layer-qa.mjs` | Plan-, Text-Layer-, Re-Compose-, Swap- und Sonderlogik-Checks |
| `layer-qa-v1.mjs` | `plate`-, baked-Layer-, Pixel-, Swap- und Asset-Hash-Checks für V1 |
| `build-v1-layers.mjs` | 53 V1-Pläne aus `chapter.json` + vorhandenen Seiten |
| `final-proof.mjs` | löscht abgeleitete Belege und erzeugt den kompletten 14er-Gesamtnachweis in einem Lauf |
| `build-assets.mjs` | Expressions, Hände, Silhouetten, Cast-Basis und `library.json` ableiten |
| `library.mjs` | Asset-Registry und Kategorie-Validierung |
| `assets/chapter01/v2/cast/cast.json` | Cast-Katalog: 4 Figuren, 12 Varianten, Roh-/Cutout-Provenienz |
| `cast.mjs` | Cast-Resolver (`character + pose/emotion/framing`) und Katalog-Validator |
| `build-cast.mjs` | Katalog-/Alpha-Gate und Kontaktbogen der 12 Varianten |
| `feather-cast.mjs` | Alpha-Kanten der Cutouts vor dem Compositing federieren |
| `edge-blend.mjs` | Backdrop-Textur im gefederten Alpha-Saum per Soft-Light/Multiply zurückblenden |
| `effects.mjs` | Seed-deterministische Speedlines, Wind, Glühbirne und Cutout-Rim |
| `cast-tests.mjs` | 28 Checks für Katalog, Anker, Alpha-Feather, Edge-Blend, Resolver und Szenen-Vielfalt |
| `camera.mjs` | Contract-zu-Layer-Kopplung für Kamera-Winkel |
| `camera-coupling-tests.mjs` | Positiv-/Negativtest der Kamera-Kopplung |
| `assets/chapter01/v2/library.json` | 33 registrierte Assets inklusive Quellen und Verwendung |
| `render-scene.mjs` | Voll-/Änderungs-/Einzelrender, Manifest, State, PDF |
| `hash.mjs` | Reproduzierbare Scene-/Panel-/Asset-Hashes |
| `validate.mjs` | Contract- und Abdeckungsprüfung |
| `build-storyboard.mjs` | Storyboard-CSV, Mermaid, Kausalitätsgraph, Coverage |
| `repair-tests.mjs` | Drei Reparaturtests auf Kopien des Basis-Renders |
| `qa.mjs` | Maschinenlesbare und lesbare QA für P05 |
| `qa-intro.mjs` | QA für das Intro inklusive Cast-Negativtest |
| `build-contact-sheet.mjs` | Kontaktbogen der zehn Seiten |
| `post.mjs` | V2-Adapter für die generische Post-Production-Finish-Stage; `--check` prüft beide Szenen |
| `storyboard.csv` | Visuelle Regie pro Panel (P05) |
| `intro/storyboard.csv` | Visuelle Regie pro Panel (Intro), inklusive Cast und Stimmen |
| `out/chapter01-v2/intro/agent-factory-v2-intro.pdf` | Gedrucktes Intro, 10 Seiten |
| `out/chapter01-v2/intro/qa-report.md` | Intro-QA mit Cast-Negativtest |
| `out/chapter01-v2/intro/evidence/cast-coupling-tests.json` | 2/2 Cast-Tests; Lillith entfernt → fehlt |
| `out/edge-blend-evidence/edge-blend-p00-06.json` | Vorher/Nachher- und Saum-Diff-Beleg für P00-06 |
| `connections.mmd` | Mermaid-Übergänge inklusive Rhythmus/Emotion |
| `graph.json` | Panels, Kanten, Coverage |

## Cast-Basis

`assets/chapter01/v2/cast/cast.json` ist die wiederverwendbare Charakter-Basis. Pro Figur gibt es drei Varianten; jede Variante hat `pose`, `emotion`, `framing`, ein Rohbild und ein freigestelltes PNG.

| Figur | Varianten |
| --- | --- |
| Vannon | `desk-guarded` (sit), `stand-wary` (stand), `close-defensive` (close) |
| Shinon | `terminal-neutral`, `command`, `close-concerned` |
| Lhytaria | `edit-focused`, `arms-crossed`, `close-skeptical` |
| Lillith | `lean-smirk`, `challenge`, `close-amused` |

Der Resolver ist bewusst klein:

```js
findVariant(cast, 'vannon', { emotion: 'defensive', framing: 'close' });
// -> vannon-close-defensive
```

`requireVariant()` wirft bei fehlender Variante; `findVariant()` gibt `null` zurück. So können neue Panels nach Absicht auswählen, statt eine Datei zu kopieren. Jede Variante hat genormte `anchors` für `face`, `leftShoulder` und `rightShoulder`; der `rim`-Effekt nutzt sie. Die Alpha-Kante wird mit `npm run chapter01:v2:cast:feather` vor dem Compositing gefedert statt als Post-Filter über die Naht gelegt. Der Composer zeichnet danach den Backdrop durch genau diesen Alpha-Saum per Soft-Light zurück; der Post-Pass bleibt der einzige globale Grain. Der Kontaktbogen liegt unter `assets/chapter01/v2/cast/contact-sheet.jpg`.

## Asset-Bibliothek

`library.json` registriert echte Kategorien statt eines flachen Asset-Ordners:

| Kategorie | Anzahl | Beispiele |
| --- | --- | --- |
| Cutout | 19 | 12 Cast-Varianten plus bestehende Vannon-/Cast-Cutouts |
| Expression | 3 | Smirk, Downcast, Grin |
| Hands | 1 | Hände auf dem Tisch |
| Silhouette | 2 | Desk, Street |
| Prop | 2 | Notiz, Becher (prozedural) |
| Background | 6 | Werkstatt vertikal/wide, Treppenhaus, Serverraum, Straße, Stadt |

Die Expressions und Silhouetten sind aus den vorhandenen Brown-Jacket-Referenzen abgeleitet. `build-assets.mjs` ist reproduzierbar; der Composer hat dafür die Layer-Typen `silhouette` und `prop` bekommen. Die QA prüft Registrierung, Alpha und tatsächliche Verwendung in der Szene. Die Cast-Rohbilder sind separat generiert; `build-cast.mjs` prüft danach die Cutouts und den Katalog.

## Ergebnis

- **10 Panels**, 1080 px breit, Höhen 720–1180 px.
- **PDF:** `out/chapter01-v2/p05/agent-factory-v2-p05.pdf` (10 Seiten).
- **QA:** 35/35 Checks bestanden, 8 Reparaturen abgeschlossen, 0 Watch.
- **Layer-QA:** 13/13 V2 pro Szene, 13/13 V1; **73/73** Re-Compose-Seiten (V1 53/53 pixelgleich, V2 20/20 byte-identisch); 3/3 Swaps sichtbar.
- **Reparaturtests:** 3/3 bestanden; jeweils genau eine Seite geändert, alle anderen byte-identisch, keine Master-Assets neu erzeugt.
  - Dialog-only → P05-02
  - Position-only → P05-06
  - Emotion/Pose-Tausch → P05-07
- **Intro `SESSION ZERO`:** 10 Panels, alle vier Figuren (Vannon, Shinon, Lhytaria, Lillith), 47/47 Intro-Checks inklusive PDF-Bildabgleich, PDF `out/chapter01-v2/intro/agent-factory-v2-intro.pdf`.
- **Intro-Storyboard:** `intro/storyboard.csv`, `intro/connections.mmd`, `intro/graph.json`; Cast und Stimmen sind getrennte Spalten. Storyboard, Graph und Coverage zählen die kompilierten Layer inklusive Text.
- **Final-Proof:** `out/final-proof/final-proof-report.json` (Exit 0, **14/14 Checks**, 73/73).
- **Cast-Tests:** 28/28 bestanden; Intro nutzt 9 unterschiedliche Cast-Varianten, P05 nutzt 3 Vannon-Posen, alle 12 Cutouts haben Face-/Shoulder-Anker und eine gefederte Alpha-Kante; der Lillith-Negativtest bleibt wirksam. Die zwei Edge-Blend-Checks verlangen eine messbare Änderung im Saum und unveränderte Kern-/Außenpixel.
- **Kantenblend-Beleg:** `out/edge-blend-evidence/edge-blend-p00-06.json`; P00-06 mit `edgeBlend:false` gegen Standard: **6.866 Pixel geändert, davon 6.866 im Alpha-Saum, 0 außerhalb**, max. Δ34. Die Vorher-/Nachher-Crops und der Kante-Diff liegen im selben Ordner.
- **Effekte:** `P05-03` nutzt radiale Speedlines und ein Vannon-Rim aus dem Cutout-Anker, `P00-06` ein Lillith-Rim, `P05-10` Windlinien. Die Effekte sind Layer, keine nachträglichen Bildfilter; Re-Compose bleibt byte-identisch.
- **Layer-Evidenz:** `out/recompose-all/recompose-all-report.json`, `out/chapter01/recompose-report.json`, `out/chapter01/layer-qa-report.json`, `out/chapter01/layer-swap-report.json` sowie die V2-Reports unter `out/chapter01-v2/`.
- **Cast-Negativtest:** Entfernt alle Lillith-Cutouts aus einer Contract-Kopie; `cast-negative-test` muss fehlschlagen.

## Post-Production

`post.mjs` wendet die generische Finish-Stage aus `chapter01/post-production.mjs` auf beide V2-Ziele an. Der Pass liest das jeweilige `manifest.json`, schreibt einen separaten `post/`-Baum und verändert keine Quellseite. Pro Szene entstehen `manifest.json`, `report.json`, `contact-sheet.jpg`, `intro-post.pdf` bzw. `p05-post.pdf` und die polierten JPEGs. Der Kantenblend ist kein Post-Filter: Er läuft im Composer direkt nach dem Cutout und vor Text/Post; der einzige globale Grain bleibt die Finish-Stage.

```bash
npm run chapter01:v2:post
npm run chapter01:v2:post:check
```

Der Report enthält Quell-/Output-Hashes, Dimensionen, `meanAbsDiff`, `maxDelta` und die verwendeten Einstellungen. `--check` schlägt fehl, wenn eine Quelle, ein Output, eine Dimension oder der Quell-Manifest-Hash nicht mehr passt. Die Stage ist deterministisch: derselbe Quell-Hash und dieselbe Panel-ID ergeben dasselbe Korn.

## Kommandos

```bash
# Contract prüfen und nur geänderte Panels rendern
npm run chapter01:v2

# Expressions, Hände, Silhouetten, Cast-Basis und library.json
npm run chapter01:v2:assets
npm run chapter01:v2:cast
npm run chapter01:v2:cast:feather
npm run chapter01:v2:cast:test

# Gezielt ein Panel
node chapter01/v2/render-scene.mjs --only P05-03

# Alles neu rendern und PDF bauen
npm run chapter01:v2:full

# Storyboard, Mermaid und Graph
npm run chapter01:v2:storyboard

# Kamera-Kopplung inklusive Negativfällen
npm run chapter01:v2:camera-tests

# Intro rendern, Storyboard und QA
npm run chapter01:v2:intro
npm run chapter01:v2:intro-storyboard
npm run chapter01:v2:intro-qa
npm run chapter01:v2:cast-tests

# Layer-Pläne, Re-Compose, Swap und Layer-QA
npm run chapter01:v1:layers
npm run chapter01:v1:recompose
npm run chapter01:v1:swap
npm run chapter01:v1:layer-qa
npm run chapter01:v2:recompose-intro
npm run chapter01:v2:recompose-p05
npm run chapter01:v2:layer-swap
npm run chapter01:v2:layer-qa
npm run chapter01:v2:recompose-all
npm run chapter01:v2:final-proof

# QA und Reparaturtests P05
npm run chapter01:v2:repair-tests
npm run chapter01:v2:qa
```

## Gesamt-Re-Compose

`recompose-all.mjs` liest ausschließlich die 73 Pläne von Platte: 53 V1-Pläne mit `plate` plus 20 V2-Pläne. V1 wird pixelgleich verglichen (PNG gegen vorhandenes JPEG-Raster), V2 bytegleich (JPEG SHA-256). Der Lauf endet mit `73/73`, Exit 0, ohne Timeout.

## Kamera-Kopplung

`V2-QA-006` ist geschlossen: P05-06 besitzt einen benannten `camera`-Layer mit `angle=Untersicht`, `mode=low`, `band=0.32` und `foreground=true`. Die gerenderte Seite zeigt eine Vordergrund-Tischkante und Fluchtlinien; der Winkel ist nicht mehr nur Metadatum.

Die anderen nicht-neutralen Winkel sind ebenfalls gekoppelt: P05-01 `high`, P05-03/P05-09 `side`, P05-10 `low`. `camera-angle-composition` prüft alle fünf; `camera-coupling-tests.mjs` entfernt P05-06 absichtlich und setzt den Winkel falsch, damit die Negativfälle wirklich fehlschlagen. Die fünf Winkel-Seiten wurden neu gesetzt; P05-02, P05-04, P05-05, P05-07 und P05-08 blieben byte-identisch.

Die Perspektive ist eine kompositorische 2D-Führung (Kanten, Fluchtlinien, Foreground), keine vollständige 3D-Kamera-Solve. Das ist der ehrliche Stand.

## Session Zero

`scene-intro.json` ist ein eigenes 10-Panel-Intro, kein Anhang zu P05. Es führt alle vier Rollen ein:

- P00-02 Shinon / Orchestratorin
- P00-03 Lhytaria / Edit-Expertin
- P00-04 und P00-06 Lillith / Adversarial Review
- P00-05 alle vier gemeinsam
- P00-07 Vannon / die erste Regel

Der Cast kommt aus den vorhandenen Cutouts; es gibt keine neue Bildgenerierung. `qa-intro.mjs` prüft die tatsächlichen Layer, nicht nur `referenceLock`-Namen: alle vier müssen in `assets.characters` und im Render vorkommen, alle vier müssen sprechen, und P00-05 muss alle vier gleichzeitig zeigen. Der Negativtest entfernt Lillith aus einer Kopie und muss fehlschlagen. Das Intro ist ein Cold Open für Kapitel 01, keine Neuzeichnung der 52 V1-Panels.

## Layer-Re-Compose

`compilePanelLayers(panel)` macht aus einem Contract einen serialisierbaren Layer-Plan: Figuren, Expressions, Posen/Hände, Hintergrund, Requisiten, Vordergrund, Licht/Effekte und Text. `composeLayerPlan(layers)` kennt nur diese Layer; es gibt keine Verzweigung auf `panel.id`, `P00-*` oder `P05-*`.

- **Intro:** 10/10 Seiten aus `layer-plans/*.json` byte-identisch (SHA-256).
- **P05:** 10/10 Seiten aus `layer-plans/*.json` byte-identisch (SHA-256).
- **Expression-Swap:** P00-07 `vannon-face-smirk` → `vannon-face-downcast`, 51,6 % Pixeldifferenz, Vorher/Nachher unter `out/chapter01-v2/intro/layer-swap/`.
- **Hintergrund-Swap:** P00-04 `backstreet-night` → `server-room`, 33,2 % Pixeldifferenz.

**V1 als ehrlicher `plate`:** Die 53 V1-Seiten sind flache Raster ohne Quell-Layer. Sie laufen jetzt durch denselben Compiler (`compilePanelLayers(panel, { plate })`) und denselben Plan-Renderer (`composeLayerPlan`), aber als `plate`-Rasterbasis — nicht als semantische Figur und nicht als semantischer Hintergrund. Text-/Overlay-Layer werden aus `chapter.json` serialisiert und als `bakedIntoPlate` / `render: false` markiert, weil sie bereits im Raster liegen; sie werden nicht doppelt gezeichnet. V1-Re-Compose: 53/53 pixelgleich, 0 abweichende Pixel; V1-`plate`-Swap P01-01 → P08-04: 96,53 % sichtbare Pixeldifferenz. Eine echte semantische V1-Zerlegung bleibt Grenze und würde neue Assets/Generierung verlangen.
