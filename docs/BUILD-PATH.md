# Der Bauweg: von der Story zur fertigen Seite

Dieses Dokument wird **erzeugt**, nicht getippt: `node scripts/build-path.mjs` liest
Verträge, Store-Katalog, gebaute Seiten, Report, Proof und PDF eines echten Laufs und
schreibt die Zahlen hierher. `node scripts/build-path.mjs --check` schlägt fehl, wenn
die Datei nicht mehr zum Lauf passt. Fester Zeitstempel des Laufs:
`2026-12-09T00:00:00.000Z` (aus `chapter.config.mjs`).

## Ein Satz pro Stufe

Eine Seite ist keine Zeichnung, sondern ein Vertrag, der abgearbeitet wird:
Die Story erzeugt einen Contract, der Contract nennt Store-IDs, der Katalog
macht aus einer ID eine geprüfte Datei, der Composer malt die Layer in fester
z-Reihenfolge auf eine Leinwand, der Post-Finish-Pass läuft einmal über alle
Seiten, und am Ende steht eine PDF.

## Der Lauf in einer Tabelle

| Stufe | Eingang | Ausgang | Befehl | Zahl |
| --- | --- | --- | --- | ---: |
| Contract | `chapter01/v2/story-abnahme01.mjs` | 3 × `chapter01/v2/scene-abnahme-*.json` | `npm run scenes:build` | 7 Seiten |
| Store-Katalog | `chapter01/v2/scene-*.json` + `assets/chapter01/v2/cast/cast.json` | `chapter01/v2/store-catalog.json` | `npm run store:catalog` | 366 IDs |
| Asset-Auflösung | ID im Contract oder im Cast | `out/store-cache/<path>` | beim Rendern (`store-resolve.mjs`) | 337 Dateien |
| Store-Katalog | `chapter01/v2/scene-*.json` + `assets/chapter01/v2/cast/cast.json` | `chapter01/v2/store-catalog.json` | `npm run store:catalog` | 360 IDs |
| Asset-Auflösung | ID im Contract oder im Cast | `out/store-cache/<path>` | beim Rendern (`store-resolve.mjs`) | 8 IDs aus dem Vertrag |
| Plan | Contract | Layer-Liste + Geometrie-Record pro Seite | `npm run abnahme` → `layoutPanel` | 34 Bild-Layer, 17 Figuren, 17 Platten |
| Canvas | Plan + geprüfte Dateien | Leinwand je Seite | `composePanel` | 7 Leinwände, größte 1600×2200 |
| Seiten | Canvas + Post-Finish | `out/abnahme/pages/*.jpg` | `npm run abnahme` | 7 Seiten, 124 Layer gesamt |
| PDF | fertige Seiten | `out/abnahme/abnahme.pdf` | `npm run abnahme` | 7 Seiten, 4.34 MiB |
| Beweis | Report + Seiten + Verträge | `out/abnahme/proof.json` | `npm run abnahme:check` | 45/45 Prüfungen |
| Golden | Report + Proof | `chapter01/golden/abnahme01.json` | `npm run golden:check` | 7 Seiten-Hashes |

Der Plan-Schritt ist keine Zeichnung: `layoutPanel` liefert pro Seite die Kästen, die der
Composer danach wirklich malt (17 Figuren, 17 Platten, 24 Textboxen).
Der Guard urteilt über diesen Record, nicht über das fertige Bild.

Beleg-Lauf: Status `PASS`, Proof `PASS`.

## Seite für Seite

| Seite | Szene | Pixel | Zellen | Layer | davon Store | davon Repo | sha256 | Mean Δ |
| --- | --- | --- | ---: | ---: | ---: | ---: | --- | ---: |
| ABN-ART-01 | artwork | 1600×2200 | — | 11 | 3 | 0 | `352879c9817aa1a6…` | 6.412 |
| ABN-ACT-01 | action | 1080×1600 | 3 | 23 | 6 | 0 | `4227e3c0cb3865c4…` | 7.101 |
| ABN-ACT-02 | action | 1080×1600 | 4 | 25 | 6 | 0 | `b407530d8148f143…` | 7.254 |
| ABN-ACT-03 | action | 1080×1600 | 2 | 13 | 3 | 0 | `714ffe2ba49f9e7a…` | 6.811 |
| ABN-ACT-04 | action | 1080×1600 | 3 | 22 | 6 | 0 | `b7d7e3b8654675d4…` | 6.778 |
| ABN-ACT-05 | action | 1080×1600 | 1 | 10 | 3 | 0 | `9675d4dc16fa29c6…` | 6.751 |
| ABN-DLG-01 | dialogue | 1080×1600 | 3 | 20 | 7 | 0 | `6009a4eeecb1ca9b…` | 7.217 |
| **Summe** |  |  | 16 | **124** | **34** | **0** |  |  |

Layer mit einer Dateiquelle: 34 von 124. Davon 34 aus dem
Store (ID steht im Katalog) und 0 aus einer Repo-Datei. Die übrigen
90 Layer sind Code: Text, Kamera, Effekte, Terminal, Vignette, Korn.
Quelle: `chapter01/v2/scene-abnahme-*.json` gegen `chapter01/v2/store-catalog.json`.

### Welche Repo-Dateien noch auf einer Seite liegen

Keine. Jede Bildquelle einer Abnahme-Seite ist eine Store-ID.

## Schichtfolge

Ein Store-Stack hat fünf Rollen. Nur die Hintergründe tragen ein festes z-Band.
`prop` und `figure` bekommen ihr z aus der Fusslinie (`depth.mjs`): wer tiefer
steht, ist näher und wird später gezeichnet. Damit kann ein Tisch vor einer
Figur liegen. Zwei Objekte auf derselben Fusslinie, die sich überlappen, lehnt
der Compiler ab; er rät keine Ordnung (`chapter01/v2/layer-stack.mjs`).

| Rolle | z | Familie | Zeichnung |
| --- | ---: | --- | --- |
| ext | 0 | ext | Platte, randlos |
| room | 100 | room | Raum, stanzt seine Fenster |
| opening | 200 | opening | Rahmen, Glas gekeyt |
| prop | 300–900 | prop | Objekt auf Grün, z aus der Fusslinie |
| figure | 300–900 | cutout | Cutout mit Alpha, z aus der Fusslinie |

### Die Store-Stack-Seiten

| Seite | Contract | Layer | Reihenfolge | z-Bänder |
| --- | --- | ---: | --- | --- |
| STORE-PROOF-01 | `chapter01/v2/scene-store-proof.json` | 5 | ext > room > opening > prop > figure | ext (z 0) · room (z 100) · opening (z 200) · prop (z aus Fusslinie) · figure (z aus Fusslinie) |
| STORE-PAGE-01 | `chapter01/v2/scene-store-pages.json` | 5 | ext > room > opening > prop > figure | ext (z 0) · room (z 100) · opening (z 200) · prop (z aus Fusslinie) · figure (z aus Fusslinie) |
| STORE-PAGE-02 | `chapter01/v2/scene-store-pages.json` | 5 | ext > room > opening > prop > figure | ext (z 0) · room (z 100) · opening (z 200) · prop (z aus Fusslinie) · figure (z aus Fusslinie) |
| STORE-PAGE-03 | `chapter01/v2/scene-store-pages.json` | 5 | ext > room > opening > prop > figure | ext (z 0) · room (z 100) · opening (z 200) · prop (z aus Fusslinie) · figure (z aus Fusslinie) |

### Die Abnahme-Seiten

Die sieben Abnahme-Seiten sind ältere Verträge: eine flache Layer-Liste mit freiem z,
keine Rollen. Das ist der Grund, warum ihre z-Werte von −100 bis 50 laufen und nicht in
den fünf Bändern liegen. Die Store-Anbindung ändert daran nichts; sie ändert nur,
**woher** ein Layer seine Bytes bekommt.

| Seite | Layer | z min | z max | verschiedene z |
| --- | ---: | ---: | ---: | ---: |
| ABN-ART-01 | 11 | -100 | 50 | 10 |
| ABN-ACT-01 | 23 | -100 | 50 | 9 |
| ABN-ACT-02 | 25 | -100 | 50 | 8 |
| ABN-ACT-03 | 13 | -100 | 50 | 8 |
| ABN-ACT-04 | 22 | -100 | 50 | 9 |
| ABN-ACT-05 | 10 | -100 | 50 | 9 |
| ABN-DLG-01 | 20 | -100 | 50 | 7 |

## Asset-Auflösung

Katalog: `chapter01/v2/store-catalog.json` mit **366 IDs**: 362 über den
Katalog: `chapter01/v2/store-catalog.json` mit **360 IDs**: 356 über den
Store-Index auf `main` indiziert, 4 per Commit gepinnt.
Gepinnt: `inbox/wave-2/ext-workshop-rain-night.jpg` (`978df419`), `inbox/wave-2/opening-workshop-window-wide.png` (`978df419`), `inbox/wave-2/prop-workshop-desk.png` (`978df419`), `inbox/wave-2/room-workshop-bare.jpg` (`978df419`).

Der Weg einer ID ist immer derselbe:

```
Contract:  { "src": "<id>" }  oder  { "role": "<rolle>", "store": "<id>" }
Katalog:   chapter01/v2/store-catalog.json   id -> family, path, width, height, alpha, sha256, bytes, ref
Cache:     out/store-cache/<path>   die geprüften Bytes, gitignored
Renderer:  absoluter Pfad auf eine Datei, deren sha256 stimmt
```

Familien im Katalog: background 4, cutout 204, ext 3, fx 4, opening 4, prop 3, proto 125, reference 15, room 4.
Familien im Katalog: background 3, cutout 207, ext 3, fx 4, opening 4, prop 3, proto 120, reference 12, room 4.

### Ein durchgerechnetes Beispiel

| Feld | Wert |
| --- | --- |
| ID | `backgrounds/stairwell-night-legacy.jpg` |
| Familie | background |
| Quelle im Store | `backgrounds/stairwell-night-legacy.jpg` |
| Maße | 880×1184 |
| sha256 im Katalog | `be219153c87ecbef8d16a4f1a0d0dc9979dbc0f021f6dd174debf44367a411fb` |
| Bytes | 182733 |
| ref | `main` |
| Cache-Datei | `out/store-cache/backgrounds/stairwell-night-legacy.jpg` |
| Cache existiert | ja |
| Cache-sha256 stimmt | ja |
| Benutzt auf | `ABN-ART-01` |

Befehl für den Nachbau: `node scripts/store-catalog.mjs --check` prüft den Katalog
gegen den Store-Index; `node scripts/build-path.mjs` prüft die Cache-Datei gegen den
Katalog. Beides ohne Pixel zu malen.

### Wenn etwas fehlt

| Fall | Verhalten |
|---|---|
| ID nicht im Katalog | `StoreAssetMissingError`, Code `STORE_ASSET_MISSING`, Build bricht ab |
| Download ist kein 200 | derselbe Fehler, mit Status und URL |
| Bytes passen nicht zum sha256 | harter Fehler, kein Weiterbauen |
| Layer setzt `onMissing: "placeholder"` | gezeichneter Platzhalter mit ID, nie ein Ersatzbild |

## Der Lauf

Reihenfolge der Befehle und der Beleg, den jeder Schritt hinterlässt. Ein Beleg ist
eine Datei auf der Platte oder ein Gate, das denselben Zustand noch einmal prüft.
Exit-Codes stehen hier nicht: sie sind das Ergebnis eines Laufs, keine Eigenschaft
des Repos. Der Beleg zählt, nicht das Gefühl.

| Befehl | Wirkung | Beleg |
| --- | --- | --- |
| `npm run scenes:build` | Story → Contracts | `npm run scenes:check`: Vertrag = Story |
| `npm run store:catalog` | Store-Bytes → Katalog | `npm run store:catalog:check`: Katalog = Bytes am gepinnten Commit |
| `npm run abnahme` | Contracts → Seiten + PDF | `out/abnahme/report.json`: 7 Seiten |
| `npm run abnahme:check` | Report → Proof + Golden + Budget | `out/abnahme/proof.json`, `chapter01/golden/abnahme01.json` |
| `npm test` | alle Tests | `npm run test:budget` zählt die Testfälle gegen das Minimum |
| `npm run verify` | alles zusammen, inkl. Store-Drift | bündelt die Schritte oben; ein roter Schritt beendet die Kette |

Für einen frischen Clone genügt `npm ci` und danach `npm run verify`: die Kette baut
ihre Voraussetzungen selbst (`layouts:sheet`, `store:pages`, `abnahme`). `out/` und
`dist/` sind gitignored und werden dabei neu gebaut.

## Was der Lauf gekostet hat

| Messwert | Wert |
| --- | ---: |
| Seiten | 7 |
| PDF | 7 Seiten, 4.34 MiB |
| PDF sha256 | `22cbd70aea1cbf1ef6ce757dd876c594e449b09987661129dbf33e551f2265bb` |
| Mean Δ pro Seite | 6.41 / 7.10 / 7.25 / 6.81 / 6.78 / 6.75 / 7.22 |
| Matte-Cutouts | 6 (Ratio vorher 0.2386, nachher 0.0006) |
| Post-Checks | sourceManifestHash ok, pageCount ok, sourceUnchanged ok, dimensionsPreserved ok, allChanged ok |
| Proof-Checks | 45/45 |

## Grenzen

- **Kein Browser.** Das Dokument belegt Dateien, Hashes und Maße, nicht wie eine Seite
  auf einem Bildschirm aussieht. Dafür gibt es die Bilder in `docs/`.
- **Post-Finish-Schwellen stehen nicht hier.** Der Pass misst, `chapter01/quality-budget.json`
  und der Proof urteilen. Ändern sich die Schwellen, ändert sich dieses Dokument nicht.
- **Der Golden-Snapshot ist ein Hash-Fixture.** Er beweist, dass sich keine Seite geändert
  hat, nicht dass sie gut ist.
- **Store-Drift braucht Netz nur beim Katalog.** `store:catalog:check` lädt die Bytes am
  gepinnten Commit; `store:check` läuft ohne Netz gegen diesen Commit.
- **Der Cache ist lokal.** `out/store-cache/` ist gitignored: die Datei im Beispiel
  existiert nur, wenn in diesem Arbeitsverzeichnis schon einmal gebaut wurde.

Erzeugt von `node scripts/build-path.mjs`. Prüfen: `node scripts/build-path.mjs --check`.
