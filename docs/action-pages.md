# Action-Seiten mit Sprechblase

`npm run layouts:pages` rendert echte 1080×1600-Seiten aus den 20 Action-Layouts:
Store-Platte, Store-Cutouts in der Slot-Geometrie, und die Sprechblase in dem
Bereich, den das Layout reserviert. Kein Bild wird erzeugt, nichts in den Store
geschrieben. Ausgabe: `out/pages/` (gitignored, kein neues Bild im Repo).

## Woher der Blasenplatz kommt

```
action-layouts.mjs   action.bubble = { cell, x, y, w, h }   Anteile der Zelle
        ↓
Seitenrender         panel.bubble  = { x, y, w, h }          Anteile der Zelle
        ↓
compilePanelLayers   text-Layer { subtype: 'dialogue', lines, reserve }
        ↓
composePanel         reservePx() → fitBubble() → drawBubble()
```

`composePanel` kannte den reservierten Bereich nicht: die Blase wurde unten an
die Zelle gesetzt. Jetzt trägt der Text-Layer die Reserve aus dem Layout, und
`drawBubble` malt nur dort.

## Maße und Grenzen

- Echte Textmetrik: `measureText` + `wrap`, Zeilenabstand `1,3 × Schriftgröße`,
  Innenabstand 14 px seitlich, 10 px oben/unten, Sprecherzeile 15 px.
- Die Blase ist so breit wie der breiteste Satz plus Innenabstand, höchstens so
  breit wie die Reserve, und waagerecht in der Reserve zentriert.
- Reicht die Höhe nicht, sinkt die Schriftgröße schrittweise bis 12 px.
- Passt der Text auch bei 12 px nicht, wirft `fitBubble` einen
  `BubbleOverflowError` mit Sprecher, Zeilenzahl, benötigter und reservierter
  Höhe. Nichts wird abgeschnitten, nichts still verkleinert.
- Liegt die Reserve außerhalb ihres Panels, ist das ein Fehler.
- Der Schwanz der Blase zählt zur Höhe und bleibt in der Reserve; ist kein Platz
  dafür, wird die Blase unten gerade geschlossen.

## Keine Figur, kein Gesicht

Der Renderer zeichnet, misst dann mit `layoutPanel` die gezeichneten Boxen und
prüft jede Blase gegen die Alpha-Boxen der Slots (`bubbleHits`). Ein Treffer
bricht den Lauf mit dem Namen der Figur ab:

```
act-…: Blase verdeckt vannon (v1) — Lage 73,121 226x104
```

Zusätzlich prüft der Lauf, dass die gezeichnete Blase ihre Reserve nicht
verlässt. Beides sind Fehlschläge, keine Hinweise.

## Store statt Repo-Pfad

Platten und Cutouts kommen über `chapter01/v2/store-catalog.json`:

| Seite | Platte (Store-ID) | Quelle | Figuren | Pop-out |
|---|---|---|---|---|
| `act-triptych-clash` | `proto/proto-bg-workshop-wide.jpg` | 1392×752 | 3 | `v1:bottom` |
| `act-two-shot-standoff` | `backgrounds/stairwell-night-legacy.jpg` | 880×1184 | 2 | keine |

`proto/proto-bg-workshop-wide.jpg` ist ein Prototyp im Store; keine Stack-Rolle
akzeptiert `proto`, deshalb nennt der Seitenbau die ID direkt und der Katalog
prüft die Bytes. Der alte Repo-Pfad `assets/chapter01/workshop-wide.jpg` wird
nicht mehr gelesen. Die Treppenhaus-Platte liegt im Store als migrierte
`backgrounds/stairwell-night-legacy.jpg` (880×1184); die Proto-Variante
`proto/proto-bg-amb-stairwell.png` ist nur 550×740 und würde 1,96× hochskaliert.

## Messwerte der zwei Seiten

| Seite | Blase (px) | Reserve (px) | Zeilen | Schrift | Figur-Überlappung |
|---|---|---|---:|---:|---|
| `act-triptych-clash` | 226×104 bei 73,121 | 261×121 | 2 | 21 px | keine |
| `act-two-shot-standoff` | 184×93 bei 310,965 | 191×99 | 2 | 17 px | keine |

Der Kontaktbogen mit beiden Seiten und diesen Zahlen liegt in
`out/pages/contact-sheet.jpg`; er wird bei jedem Lauf neu gebaut.
