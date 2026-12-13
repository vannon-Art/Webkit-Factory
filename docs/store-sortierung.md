# Store-Sortierung

Stand: 2026-12-13. Store: `vannon-Art/factory-assets` (öffentlich, Branch `main`).

## 1. Grenze der Messung

Sechs Agenten haben den Store geprüft. Keiner konnte ihn lesen. Grund: die GitHub-Connector-Werkzeuge sind im Subagenten nicht vorhanden. `git ls-remote` scheiterte ohne Zugangsdaten, `raw.githubusercontent.com` gab 404, weil das Repo damals privat war. Heute ist der Store öffentlich; der Stand unten bleibt der Stand der Messung.

Damit gilt für dieses Dokument:

- Gelesen sind der vollständige `backgrounds/`-Tree (27 Dateien, `truncated: false`), der abgeschnittene `cutouts/`-Tree (bis `shinon-walk-wary.png`) und die Index-Auszüge, die im Hauptkontext vorlagen.
- **Nicht** gelesen sind `index/cutouts.json` (389 KB), `index/fx.json`, `index/props.json`, `index/extras.json`, `index/fonts.json`, `index/palettes.json` und die fünf `cast/*.json` außer `vannon`.
- Jede Zahl unten hat eine Herkunft. Wo keine Herkunft da ist, steht `nicht gemessen`. Es wurde nichts geschätzt.

Die Rohausgaben der sechs Pässe liegen in `out/store-audit/`. Dieses Verzeichnis ist nicht versioniert und steht nicht auf `main`. Was zählt, steht in `docs/gap-queue.json` und in `docs/gap-queue.md`.

## 2. Hintergründe — 27 Platten

Zwei Leinwände: `880x1184` (Kapitel-Export) und `832x1248` (Store-Master).

| Ort | Zustände | Ansichten | Platten |
|---|---|---|---|
| backstreet | night, dawn, fog, rain, clear | front, left, back, right (nur rain) | 8 |
| city-street | night | front | 2 |
| workshop | night | front | 2 |
| server-room | night | front | 2 |
| stairwell | night | front | 2 |
| door-alley | night | front | 2 |
| robot-rain | night, rain | front | 2 |
| rooftop | night, dusk | front | 2 |
| corridor-lobby | night | front | 1 |
| window-apartment | night | front | 1 |

Nur `backstreet` hat einen Ansichtssatz, und nur im Regen.

### 2.1 Entfernen — ersetzt, nichts geht verloren

| Datei | Grund | Ersatz |
|---|---|---|
| `backgrounds/backstreet-night.jpg` | anderer Hinterhof als der kanonische Satz | `backstreet-rain-night-front.jpg` |
| `backgrounds/city-street-night-legacy.jpg` | anderer Ort als die neue Platte | `city-street-night.jpg` |
| `backgrounds/rooftop-night-dusk-legacy.jpg` | liest Dusk, nicht Night | `rooftop-night.jpg` |

Store-Notiz wörtlich: „Legacy: a different alley from the canonical generated backstreet set; kept, superseded by …“.

### 2.2 Erst neu rendern, dann entfernen

| Datei | Grund |
|---|---|
| `backgrounds/stairwell-night-legacy.jpg` | `status: regenerate`. Als 1600×2200-Cover mit 1,93× hochskaliert. Braucht einen höheren Master. |
| `backgrounds/vannon-desk-night.jpg` | Vannon ist in die Platte gemalt. Kein anderer Cast kann dort sitzen. Ersatz `vannon-desk-night-v2.jpg`. |
| `backgrounds/vannon-street-night.jpg` | Figur in der Platte, von keiner Datei referenziert. |

### 2.3 Risiko, kein Ausschuss

**Sieben** Platten tragen `risk: drift` (Modell-Edits, keine gemessene Drehung): `backstreet-dawn`, `backstreet-fog-night`, `backstreet-clear-night` und die vier `backstreet-rain-night-*`-Ansichten. Sie sind als Einzelbild brauchbar und als Parallaxe schwach.

Vier Platten haben eine Figur oder ein Detail eingebacken: `delivery-robot-rain`, `robot-rain-night`, `server-room-rack` (Detailplatte), `workshop-desk-close` (Detailplatte).

### 2.4 Warum hier nichts gelöscht wurde

Ein Löschen ohne `index/backgrounds.json` zu ändern macht den Index falsch. Fünf Einträge zeigen dann auf fehlende Dateien. Die 19-KB-Datei war nur teilweise lesbar. Deshalb steht die Liste hier und wird nicht vollzogen.

Ablauf beim Vollzug: Dateien löschen, `index/backgrounds.json` neu bauen, `assets.json` neu bauen, prüfen, dass die Repo-Seiten weiter bauen. Die Repo-Seiten lesen `assets/chapter01/`, nicht den Store.

Was den Vollzug freigibt: `index/backgrounds.json` vollständig lesbar, damit Löschen und Neuindizieren in einen Commit passen.

## 3. FX, Props, Extras, Fonts, Palette

| Familie | Anzahl | Ausschuss belegt |
|---|---|---|
| FX | 16 | 0 |
| Props | 3 | 0 |
| Extras | 8 | 0 |
| Fonts | 8 (alle OFL-1.1) | 0 |
| Palette | 1 | 0 |

Props mit harten Maßen: Badge 306×975, Datenträger 625×412, Türgriff 595×668. Alle `hasText: false`.

Null Ausschuss heißt hier: die `status`- und `supersededBy`-Felder waren nicht lesbar. Eine Löschliste wäre geraten. Sie fehlt deshalb.

Ein Widerspruch ist belegt: `index/assets.json` erklärt **1** Familie mit **12** Assets. Der Ordner `index/` enthält **9** Familiendateien. Der Store trägt **7** Asset-Familien. Diese drei Zahlen passen nicht zusammen. Das ist ein Index-Fehler, kein Qualitätsfehler.

## 4. Cutouts

- **12 lokale Master** mit `sharp` gemessen: alle mit echtem Alpha (`minAlpha 0`), Höhe 1142–1206 px.
- **Bright-Fringe-Anteil** im Halbtransparenz-Band, größte Werte: `shinon-close-concerned` 0.3106, `vannon-desk-guarded` 0.2588, `lillith-close-amused` 0.2565. Bester Wert: `vannon-close-defensive` 0.1388. Der Store nennt für dieselben Figuren 0.2049–0.2859, weil er auf Rohdateien misst, nicht auf den ausgelieferten PNGs. Kein Ausschussgrund, ein Messunterschied. Das Messskript ist nicht abgelegt; die Werte sind ein Einzellauf und nicht wiederholbar.
- **8 Ausschuss-Bilder** liegen schon im Repo unter `assets/templates/references/portraits-sorted/rejected/` (`legacy-<figur>-a|b.png`). 95–99 % dunkle Silhouette oder Strichzeichnung. Sie sind vor diesem Lauf einsortiert worden und brauchen keine Arbeit.
- **64 byte-identische Gruppen** unter `assets/`, 4,72 MiB Überschuss. Fast alle: `references/cast30/*` gegen `references/portraits-sorted/usable/*`. Kandidat für eine Aufräumrunde im Repo, nicht im Store.

Vannon-Matrix (`cast/vannon.json`, Close-Grid vollständig): 9 Posen × 13 Emotionen = 117 Zellen. **11 gefüllt, 106 leer.** Angle-Verteilung der 19 Dateien: front 13, unknown 6 (Spiegel), three-quarter 0, profile 0, back 0.

## 5. Was offen bleibt

1. `cast/shinon|morrow|vex|lhytaria|lillith.json` vollständig lesen.
2. `index/cutouts.json` (389 KB) in Teilen lesen, sonst bleibt jede Aussage über Store-Cutouts ein Versprechen.
3. `index/fx|props|extras.json` lesen, dann Ausschuss belegen.
4. Fringe auf den Store-Rohdateien nachmessen, damit die 0.20–0.29 des Stores und die 0.14–0.31 der PNGs vergleichbar werden.

Punkt 1 bis 3 brauchen den Connector im Hauptagenten. Der hat ihn, hier wie dort. Sie scheitern an der Kürzung der Antworten, nicht an Rechten: die Dateien müssen in Scheiben gelesen werden. Mehr Agenten lösen das nicht, weil sie den Connector gar nicht erst bekommen.
