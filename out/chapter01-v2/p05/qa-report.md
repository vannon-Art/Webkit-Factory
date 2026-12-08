# V2-QA: DIE DEFINITION

**Status:** pass · 35/35 Checks bestanden; 8 Reparaturen abgeschlossen, 0 Watch.

## Render ist vorhanden

Geprüft wurde der tatsächlich vorhandene Render unter `out/chapter01-v2/p05`:
- `pages/00-p05-01.jpg` (P05-01, 1180px)
- `pages/01-p05-02.jpg` (P05-02, 860px)
- `pages/02-p05-03.jpg` (P05-03, 900px)
- `pages/03-p05-04.jpg` (P05-04, 760px)
- `pages/04-p05-05.jpg` (P05-05, 960px)
- `pages/05-p05-06.jpg` (P05-06, 860px)
- `pages/06-p05-07.jpg` (P05-07, 780px)
- `pages/07-p05-08.jpg` (P05-08, 720px)
- `pages/08-p05-09.jpg` (P05-09, 920px)
- `pages/09-p05-10.jpg` (P05-10, 1180px)

Es wird nicht behauptet, ein Render fehle. Die Prüfung basiert auf Manifest, State-Hashes und den JPEG-Seiten.

## Checks

| Check | Ergebnis | Detail |
| --- | --- | --- |
| contract-valid | PASS | Regiecontract ohne Fehler |
| render-manifest-present | PASS | out/chapter01-v2/p05/manifest.json |
| render-state-present | PASS | out/chapter01-v2/p05/state.json |
| scene-fingerprint-current | PASS | state=0dd06d690d1c48d37694c47cc240b8ca4e40ca3ed990744307fbe1d30065cb01 current=0dd06d690d1c48d37694c47cc240b8ca4e40ca3ed990744307fbe1d30065cb01 |
| renderer-version-current | PASS | state=2.1.0 current=2.1.0 |
| page-count | PASS | manifest=10/10 |
| page-P05-01 | PASS | exists=true dimensions=true fresh=true entropy=6.9397 file=pages/00-p05-01.jpg |
| page-P05-02 | PASS | exists=true dimensions=true fresh=true entropy=6.9446 file=pages/01-p05-02.jpg |
| page-P05-03 | PASS | exists=true dimensions=true fresh=true entropy=7.3493 file=pages/02-p05-03.jpg |
| page-P05-04 | PASS | exists=true dimensions=true fresh=true entropy=6.5728 file=pages/03-p05-04.jpg |
| page-P05-05 | PASS | exists=true dimensions=true fresh=true entropy=6.0215 file=pages/04-p05-05.jpg |
| page-P05-06 | PASS | exists=true dimensions=true fresh=true entropy=7.0974 file=pages/05-p05-06.jpg |
| page-P05-07 | PASS | exists=true dimensions=true fresh=true entropy=6.9470 file=pages/06-p05-07.jpg |
| page-P05-08 | PASS | exists=true dimensions=true fresh=true entropy=7.1646 file=pages/07-p05-08.jpg |
| page-P05-09 | PASS | exists=true dimensions=true fresh=true entropy=6.2912 file=pages/08-p05-09.jpg |
| page-P05-10 | PASS | exists=true dimensions=true fresh=true entropy=7.0281 file=pages/09-p05-10.jpg |
| coverage-all | PASS | {"establishing":true,"interaction":true,"reactions":true,"perspective":true,"closeUp":true,"visualAction":true,"peak":true,"rest":true,"transition":true} |
| coverage-reactions | PASS | P05-03, P05-06 |
| coverage-rest | PASS | P05-04, P05-08 |
| coverage-transition | PASS | P05-10 |
| camera-angle-composition | PASS | 5 nicht-neutrale Winkel mit passendem camera-Layer |
| P05-06-low-angle-layer | PASS | {"panel":"P05-06","contractAngle":"Untersicht","layerId":"camera-angle","layerAngle":"Untersicht","mode":"low","foreground":true,"band":0.32,"strength":1,"page":"pages/05-p05-06.jpg"} |
| camera-negative-test | PASS | 3/3 inkl. Negativfälle |
| P05-05-diagram-layer | PASS | 4 nodes / 4 edges |
| P05-05-blocked-path | PASS | blocked edge + node vorhanden |
| P05-07-caption-bottom | PASS | captionPos=bottom |
| P05-01-establishing-scale | PASS | Vannon-Cutout <= 40% Breite |
| P05-08-prop-count | PASS | Caption und Continuity nennen drei Becher |
| rest-has-no-forced-dialogue | PASS | P05-04/P05-08 tragen Caption statt Dialog |
| background-variety | PASS | 3 Hintergründe, 0 Warnungen |
| repair-tests-present | PASS | 3 Tests |
| repair-tests-passed | PASS | 3/3 bestanden |
| asset-library-valid | PASS | 33 Assets / {"cutout":19,"expression":3,"hands":1,"silhouette":2,"prop":2,"background":6} |
| asset-library-used | PASS | verwendet: background, cutout, hands, expression, prop, silhouette |
| asset-library-registered | PASS | alle Szene-Assets registriert |

## Befunde und Reparaturen

| ID | Panel | Status | Befund | Reparatur |
| --- | --- | --- | --- | --- |
| V2-QA-001 | P05-05 | fixed | Visuelle Handlung war nur eine Statusliste; der Task-Graph war nicht als gerichtete Zerlegung sichtbar. | diagram-Layer mit vier Knoten, vier Kanten, active-Fortschritt und blocked-Kante ergänzt; Terminal auf kompakten Header reduziert. |
| V2-QA-002 | P05-07 | fixed | Die Caption lag über den Augen und verdeckte den emotionalen Höhepunkt. | captionPos=bottom gesetzt; Gesicht auf die registrierte Downcast-Expression umgestellt. |
| V2-QA-003 | P05-08 | fixed | Caption und Continuity widersprachen den sichtbaren Requisiten (zwei vs. drei Becher). | Caption, purpose und continuity.props auf drei Becher vereinheitlicht; P05-08 mit dem wide-Hintergrund geprüft. |
| V2-QA-004 | P05-01 | fixed | Der Establishing Shot war ein zu großer Figurenausschnitt; der Raum war nicht dominant. | Vannon-Cutout auf 33% Breite und 55% Höhe reduziert; Raum und Terminal bleiben sichtbar. |
| V2-QA-005 | P05-03/P05-06/P05-07 | fixed | Ein einzelner Werkstatt-Hintergrund trug acht Panels; die Variation lastete zu stark auf dem Crop. | Close-ups und der Low-Angle-Reaction auf workshop-wide umgestellt; Hintergrundvielfalt auf fünf, vier und eins verteilt. |
| V2-QA-006 | P05-06 | fixed | Die Untersicht war im Contract gesetzt, aber am fertigen Bild nicht sichtbar; der Composer behandelte den Winkel nur als Metadatum. | camera-Layer mit angle=Untersicht, mode=low, band=0.32, Foreground-Tischkante, Fluchtlinien und linkem Foreground-Rahmen ergänzt; Seite P05-06 neu zusammengesetzt. |
| V2-QA-007 | Asset-Library | fixed | Die Bibliothek enthielt fast nur Figuren-Cutouts und Hintergründe; Expressions, Hände, Silhouetten und Requisiten waren nicht als eigene Kategorien nutzbar. | library.json mit 15 Assets, drei Expressions, Hands-on-Desk, zwei Silhouetten, zwei prozeduralen Props und registrierten Hintergründen; silhouette- und prop-Layer plus Library-Validator ergänzt. |
| V2-QA-008 | P05-01/P05-03/P05-06/P05-09/P05-10 | fixed | Alle nicht-neutralen Kamera-Winkel waren nur Contract-Metadaten; kein Layer erzeugte die angegebene Perspektive im Bild. | camera-Layer für high (P05-01), side (P05-03, P05-09) und low (P05-06, P05-10) ergänzt; jeder Layer trägt den exakten Contract-Winkel. |

### Kamera-Kopplung

`camera-angle-composition` prüft jedes nicht-neutrale Panel: Der Contract-Winkel muss exakt auf einem benannten `camera`-Layer liegen, der Layer braucht einen Modus (`high`, `side`, `low`). P05-06 wird zusätzlich über `mode=low`, `foreground=true` und `band>=0.2` geprüft. Der Negativtest `camera-coupling-tests.mjs` entfernt den Layer und setzt den Winkel absichtlich falsch; beide Fälle müssen fehlschlagen. Die fünf geänderten Seiten sind P05-01, P05-03, P05-06, P05-09 und P05-10; die fünf neutralen Seiten blieben byte-identisch.

## Drei Reparaturtests

| Test | Soll-Panel | Gerendert | Geänderte Seiten | Ergebnis |
| --- | --- | --- | --- | --- |
| dialogue-only | P05-02 | P05-02 | 01-p05-02.jpg | PASS |
| position-only | P05-06 | P05-06 | 05-p05-06.jpg | PASS |
| emotion-pose-swap | P05-07 | P05-07 | 06-p05-07.jpg | PASS |

Die Tests ändern jeweils nur eine Vertragsebene. Alle anderen Seiten müssen byte-identisch bleiben; Master-Assets werden nicht neu erzeugt.

## Grenzen

- Gesichtsausdruck, Blickrichtung und "emotionale Intensität" sind nicht pixelgenau automatisiert prüfbar; sie wurden manuell an den Seiten geprüft.
- Die camera-Layer sind kompositorische 2D-Perspektivführung (Kanten, Fluchtlinien, Foreground), keine vollständige 3D-Kamera-Solve.
- Die QA prüft Hashes und Semantik des V2-Verticals, nicht die 52 Panels der V1.
