# Semantische Runtime — Fundament (P0, additiv)

Stand: 2026-12-09. Grundlage: das Runtime-Review (mechanischer Renderer vorhanden,
semantische Runtime fehlt) plus die bestätigte Abgrenzung: **Der Composer bleibt ein
rein mechanischer Renderer.** Er erzeugt keine Figuren, Perspektiven, Ausdrücke oder
Haltungen; er wählt Cutouts aus und komponiert sie. Diese Änderung führt die fehlende
semantische Schicht *neben* dem Composer ein und ersetzt nichts.

## Was gebaut wurde (alles additiv)

| Datei | Rolle |
|---|---|
| `chapter01/v2/visual-assets.mjs` | Visual-Asset-Vertrag (`agent-factory.visual-assets/2`) + `normalizeGaze` (Ziel statt Grad), `resolveVisualState` (9 Bedeutungsdimensionen → Query), `scoreAsset`/`resolveAsset` (gewichtete Auswahl mit Gründen/Lücken, deterministisch) |
| `assets/visual-assets/catalog.json` | Katalog: 204 Assets (12 offizielle Cast-Varianten + 192 Template-Ableitungen), 218 KB, alle Dateien im Repo trackbar |
| `scripts/build-visual-assets.mjs` | Builder: liest `cast.json` und `templates.json` nur, schreibt nur den Katalog; validiert jeden Eintrag und jede Datei |
| `scripts/ingest-grid.mjs` | Node/sharp-2D-Grid-Ingest (feste Spalten/Zeilen oder Regions-Datei; nie geraten, `--dry-run` zeigt die Boxen) |
| `tools/ingest/sheets.py` (`slice_grid`) + `run.py` (`grid`) | Python-Zwilling mit Auto-Schnitt-Erkennung auf beiden Achsen; verweigert bei fehlenden Linien (Regions-Fallback) |
| `chapter01/v2/visual-assets.test.mjs`, `tools/ingest/tests/test_grid.py` | Tests: Vertrag/gaze/Resolver und Grid (4×4, 4×2, Regions, Verweigerung, Dry-Run) |

## Ehrlichkeitsregeln des Vertrags

- Unbekannte Fakten sind `null`: Der Katalog behauptet keine Perspektive, keinen
  Blick und keine Intensität, die die Quelle nicht hergibt (Cast-Varianten haben
  `view: null`, `gaze: null`).
- Winkel-B („mirror") ist als **Ableitung markiert** (`view: 'mirror'`), nicht als
  echte ¾-Ansicht — der Validator lässt es nur als expliziten Ableitungsmarker zu.
- `gaze` ist ein Ziel: `{kind: 'camera'|'character'|'object'|'off_frame', id?, angle?}`.
  Altbestände (`"back at Vannon"`, `"Monitor"`, `"nicht im Bild"`, Gradzahlen) werden
  von `normalizeGaze` gegen die bekannten Charakter-IDs normalisiert, nie still verworfen.
- Landmarks sind exakt das, was der Cast garantiert (face, Schultern), plus benannte
  Erweiterungsplätze (eyeLine, mouth, neck, Hände, Hüfte, Füße, headBounds).

## Resolver-Verhalten

`resolveVisualState` übersetzt die neun Dimensionen (Emotion, Intent, Subtext,
Power Balance, Relationship Distance, Tension, Dramatic Function, Attention,
Action Phase) in eine bewertete Query; `scoreAsset` vergibt Punkte pro getroffener
Dimension und sammelt **Lücken** für alles Unbekannte. Ein Seed mischt nur innerhalb
gleicher Scores — er kann nie eine schlechtere Bedeutung über eine bessere legen.
Beispiel: „wütend + dominant" → close framing, intensity ≥ 4; „Ruhe" → full framing,
intensity ≤ 2. „Augen-Close-up" → `extreme-close`, wofür es heute **keinen** Kandidaten
gibt — der Resolver meldet das als Lücke statt zu improvisieren.

## Auflösungsannahme für Sheets

Keine garantierte ImageGen-Maximalgröße. Planungswerte bei 2048²:

| Sheet | px/Zelle | Verwendung |
|---|---|---|
| 2×2 | 1024 | hochwertige Köpfe |
| 4×2 | 512×1024 | acht Portraitvarianten |
| 4×4 | 512 | Identitäts-/Posenübersicht |
| 3×3 | ≈683 | Kompromiss |

Empfehlung: Lillith zuerst als 4×2-Emotions-Sheet (Identität + Auswahl), die besten
Varianten danach als hochauflösende Einzelbilder. Der Grid-Ingest schneidet beides;
die Freistellung bleibt bei rembg/`matte-finish` (getrennte Schritte, wie im Workflow gefordert).

## Bewusst unverändert

- `composer.mjs`, `composer-layers.mjs`, `effects.mjs`, `page-layouts.mjs`,
  `page-dressing.mjs`, `matte-finish.mjs`, `layout-guard.mjs`, `story/` — nicht angefasst.
- Produktions-Cast (`cast.json`, `cast.mjs`, `cast-matrix.mjs`, 4×3) — eingefroren;
  der neue Katalog liegt *daneben*. Die Matrix wird erst überwunden, wenn ein
  kuratierter Import aus dem Katalog in den Cast wandert (bewusster Schritt, kein Umbau).

## Nächste Schritte (P1, nur auf Anweisung)

1. Composition Resolver: Panel-Intent (`chapter01/v2/intro/graph.json` liegt vor, wird
   noch nicht gelesen) → Layout/Kamera/Blickachsen aus den 19 Layouts, mit `gaze` als Ziel.
2. Kuratierter Import: Grid-Zellen → Mattierung → Katalog-Eintrag mit Sichtung; erst danach
   optionale Cast-Erweiterung (z. B. `shinon`-Variante „alert" aus der 4×2-Probe).
3. Semantische QA: Abgleich Panel-Intent ↔ gewähltes Asset/Framing (Lückenliste des Resolvers).
