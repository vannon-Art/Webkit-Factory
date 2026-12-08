# V2-Intro-QA: SESSION ZERO

**Status:** pass · 47/47 Checks bestanden; 4/4 Cast-Mitglieder sichtbar; 0 offene Cast-Lücken.

## Render

Geprüft wurde der tatsächlich vorhandene Render unter `out/chapter01-v2/intro`:
- `pages/00-p00-01.jpg` (P00-01, 1180px)
- `pages/01-p00-02.jpg` (P00-02, 900px)
- `pages/02-p00-03.jpg` (P00-03, 920px)
- `pages/03-p00-04.jpg` (P00-04, 880px)
- `pages/04-p00-05.jpg` (P00-05, 960px)
- `pages/05-p00-06.jpg` (P00-06, 880px)
- `pages/06-p00-07.jpg` (P00-07, 820px)
- `pages/07-p00-08.jpg` (P00-08, 760px)
- `pages/08-p00-09.jpg` (P00-09, 1080px)
- `pages/09-p00-10.jpg` (P00-10, 1080px)

## Cast

| Figur | Sichtbar in | Spricht |
| --- | --- | --- |
| vannon | P00-01, P00-02, P00-03, P00-04, P00-05, P00-06, P00-07, P00-09 | ja |
| shinon | P00-02, P00-05 | ja |
| lhytaria | P00-03, P00-05 | ja |
| lillith | P00-04, P00-05, P00-06 | ja |

Der Gruppenpanel `P00-05` enthält alle vier Figuren gleichzeitig. Der Negativtest entfernt alle Lillith-Cutouts aus einer Kopie des Contracts; danach muss `cast-negative-test` fehlschlagen. Die Prüfung läuft also nicht nur auf dem Wunschergebnis.

## Regie pro Panel

| Panel | Seite | Emotion | Acting | Kamera | Komposition |
| --- | --- | --- | --- | --- | --- |
| P00-01 | pages/00-p00-01.jpg | erschöpft -> wach (0.3) | vannon:sit / shinon:terminal | wide / leicht erhöht / 24mm | Vannon links, Terminal rechts |
| P00-02 | pages/01-p00-02.jpg | wach -> gefordert (0.5) | vannon:sit, left / shinon:hologram, right | medium / Augenhöhe / 35mm | Vannon links, Shinon rechts |
| P00-03 | pages/02-p00-03.jpg | gefordert -> wachsam (0.58) | vannon:stand, foreground right / shinon:off-frame / lhytaria:stand | medium / leicht seitlich / 40mm | Lhytaria links, Terminal rechts |
| P00-04 | pages/03-p00-04.jpg | neugierig -> geprüft (0.72) | vannon:sit, left, small / shinon:off-frame / lillith:stand | medium close-up / leicht tief / 35mm | Lillith rechts, Vannon klein links |
| P00-05 | pages/04-p00-05.jpg | geprüft -> angespannt (0.68) | vannon:sit, far left / shinon:hologram, left center / lhytaria:stand / lillith:stand | wide / frontal / 28mm | vier Figuren in vier Spalten |
| P00-06 | pages/05-p00-06.jpg | amüsiert -> herausfordernd (0.96) | vannon:sit, far left, off-focus / shinon:off-frame / lhytaria:off-frame / lillith:lean forward | medium close-up / Untersicht / 28mm | Lillith rechts, Vannon klein links unten |
| P00-07 | pages/06-p00-07.jpg | getroffen -> entschlossen (0.82) | vannon:close-up / shinon:off-frame / lhytaria:off-frame / lillith:off-frame | extreme close-up / frontal / 100mm | Augen im oberen Drittel |
| P00-08 | pages/07-p00-08.jpg | entschlossen -> still (0.36) | vannon:off-frame / shinon:terminal / lhytaria:terminal / lillith:terminal | wide / frontal / 35mm | leerer Stuhl im Zentrum |
| P00-09 | pages/08-p00-09.jpg | still -> wachsam (0.48) | vannon:standing, going / shinon:off-frame terminal / lhytaria:off-frame terminal / lillith:off-frame terminal | medium wide / leicht tief / 35mm | Vannon links, Treppe rechts |
| P00-10 | pages/09-p00-10.jpg | wachsam -> bereit (0.52) | vannon:off-frame / shinon:terminal / lhytaria:terminal / lillith:terminal | wide / frontal / 35mm | Titel zentriert, Stadt dahinter |

Die Kamera-Spalte ist der Contract; die sichtbare Perspektive wird zusätzlich über die `camera`-Layer und die gerenderten Fluchtlinien/Foreground-Kanten geprüft. P00-08 und P00-10 sind bewusst leere Ruhe-/Titelbilder; ihr Acting ist `off-frame`, ihre Komposition ist die Aussage.

## Checks

| Check | Ergebnis | Detail |
| --- | --- | --- |
| contract-valid | PASS | Regiecontract ohne Fehler |
| render-manifest-present | PASS | out/chapter01-v2/intro/manifest.json |
| render-state-present | PASS | out/chapter01-v2/intro/state.json |
| scene-fingerprint-current | PASS | state=c74b1aa88516d7722b5e5bc58dcdeb9b1581a97711eb55ac812137c69905686f current=c74b1aa88516d7722b5e5bc58dcdeb9b1581a97711eb55ac812137c69905686f |
| renderer-version-current | PASS | state=2.1.0 current=2.1.0 |
| page-count | PASS | manifest=10/10 |
| manifest-scene | PASS | manifest=P00-INTRO-V2 contract=P00-INTRO-V2 |
| page-P00-01 | PASS | exists=true dimensions=true fresh=true entropy=6.5401 file=pages/00-p00-01.jpg |
| page-P00-02 | PASS | exists=true dimensions=true fresh=true entropy=7.3107 file=pages/01-p00-02.jpg |
| page-P00-03 | PASS | exists=true dimensions=true fresh=true entropy=7.0810 file=pages/02-p00-03.jpg |
| page-P00-04 | PASS | exists=true dimensions=true fresh=true entropy=7.4209 file=pages/03-p00-04.jpg |
| page-P00-05 | PASS | exists=true dimensions=true fresh=true entropy=6.9964 file=pages/04-p00-05.jpg |
| page-P00-06 | PASS | exists=true dimensions=true fresh=true entropy=7.5721 file=pages/05-p00-06.jpg |
| page-P00-07 | PASS | exists=true dimensions=true fresh=true entropy=7.0131 file=pages/06-p00-07.jpg |
| page-P00-08 | PASS | exists=true dimensions=true fresh=true entropy=6.7178 file=pages/07-p00-08.jpg |
| page-P00-09 | PASS | exists=true dimensions=true fresh=true entropy=7.0508 file=pages/08-p00-09.jpg |
| page-P00-10 | PASS | exists=true dimensions=true fresh=true entropy=6.3825 file=pages/09-p00-10.jpg |
| coverage-all | PASS | {"establishing":true,"interaction":true,"reactions":true,"perspective":true,"closeUp":true,"visualAction":true,"peak":true,"rest":true,"transition":true} |
| coverage-reactions | PASS | P00-04, P00-07 |
| coverage-rest | PASS | P00-08 |
| coverage-transition | PASS | P00-09, P00-10 |
| composition-variety | PASS | 10/10 unterschiedliche Kompositionen |
| background-variety | PASS | 6 Hintergründe |
| acting-cast-specific | PASS | Lhytaria/P00-03, Lillith/P00-04+P00-06, Vannon/P00-07 |
| all-cast-present | PASS | present=vannon, shinon, lhytaria, lillith missing=keine |
| all-cast-in-group-panel | PASS | P00-05=vannon, shinon, lhytaria, lillith |
| all-cast-speaks | PASS | speakers=vannon, shinon, lhytaria, lillith |
| cast-order | PASS | vannon,shinon,lhytaria,lillith |
| cast-negative-test | PASS | ohne Lillith-Cutouts fehlt: lillith |
| role-labels | PASS | SESSION 000 / READ-ONLY | SHINON / ORCHESTRATOR | LHYTARIA / EDIT | LILLITH / ADVERSARIAL | SESSION ZERO / CAST | SESSION ZERO / WAITING | KAPITEL 01 | CAST / VANNON · SHINON · LHYTARIA · LILLITH |
| intro-rule | PASS | Regel als Dialog und Caption vorhanden |
| chapter-title | PASS | KAPITEL 01 | EIN MUSTER NAMENS ZUFALL | DIE ERSTE ÜBERGABE | VANNON / SHINON / LHYTARIA / LILLITH | NICHTS GILT, BIS ES GETESTET IST. | CAST / VANNON · SHINON · LHYTARIA · LILLITH | NICHTS GILT, BIS ES GETESTET IST. |
| intro-label | PASS | SESSION ZERO / Kapitel 01 |
| regie-fields-complete | PASS | 10/10 Panels mit Emotion, Acting, Kamera, Komposition und konkretem Zweck |
| storyboard-current | PASS | 10/10 Zeilen; chapter01/v2/intro/storyboard.csv |
| storyboard-cast-group | PASS | "P00-05","960","vannon; shinon; lhytaria; lillith","vannon; shinon","action","Cast-Panel: Alle vier Figuren stehen gleichzeitig im Bild. Kein neues Argument, nur die sichtbare Behauptung: Diese vier Rollen tragen das Int |
| graph-current | PASS | P00-INTRO-V2 / 10 Knoten mit Regie |
| graph-cast-group | PASS | ["vannon","shinon","lhytaria","lillith"] |
| coverage-current | PASS | chapter01/v2/intro/coverage.md |
| speaker-contract | PASS | speaker=vannon, shinon, lhytaria, lillith |
| pdf-current | PASS | out/chapter01-v2/intro/agent-factory-v2-intro.pdf / 10 Seiten |
| pdf-embedded-pages | PASS | 10/10 JPEG-XObjects, 10/10 byte-identisch zu den Seiten |
| camera-angle-composition | PASS | 5 nicht-neutrale Winkel mit passendem camera-Layer |
| low-angle-visible | PASS | {"panel":"P00-04","contractAngle":"leicht tief","layerId":"camera-angle","layerAngle":"leicht tief","mode":"low","foreground":true,"band":0.16,"strength":0.6,"page":"pages/03-p00-04.jpg"} |
| asset-library-valid | PASS | 33 Assets / {"cutout":19,"expression":3,"hands":1,"silhouette":2,"prop":2,"background":6} |
| cast-assets-registered | PASS | vannon:true shinon:true lhytaria:true lillith:true |
| asset-library-used | PASS | verwendet: background, cutout, silhouette, expression |

## Grenzen

- Gesichtsausdruck und Blickrichtung sind nicht pixelgenau automatisiert prüfbar; die Seiten wurden visuell am Kontaktbogen geprüft.
- Die camera-Layer sind kompositorische 2D-Perspektivführung, keine vollständige 3D-Kamera-Solve.
- Dieses Intro ist ein 10-Panel-Cold-Open; die bestehende 52-Panel-V1 und P05 bleiben separat.
