# Cast-Orte

Stand: 2026-12-13. Daten: `story/backgrounds/cast-places.json`. Masken: `story/backgrounds/place-masks.json`. 18 Orte, 4 Figuren, 3 Kategorien, 90 Zustandsplatten.

Jeder Cast hat einen festen Satz Orte. Die Kategorien sind der Vertrag, damit jede Szene denselben Ort wiedererkennt:

| Kategorie | Bedeutung |
|---|---|
| `home` | Wo die Figur lebt oder ihren festen Platz hat. |
| `place-to-be` | Der Lieblingsort. Dort ist sie, wenn sie allein ist. |
| `daily` | Alltagsorte für Wege, Begegnungen und kurze Szenen. |

Zählung: 18 Orte, alle gerendert. 18 `keep`, 0 `review`, 0 `open`.

## 1. Zwei Fehler, die nicht derselbe sind

`story/world.json` gibt vier Figuren je einen Ort: `werkstatt`, `terminal`, `terminal`, `projektion`. **Keiner dieser Strings ist ein Key in `story/backgrounds/locations.json`.**

Das ist ein echter Fehler, aber nicht die Ursache für den Hintergrund. Die Kette ist:

- `story/engine.mjs:44` kopiert `world.places` in den Story-State. `story/schema.mjs:178` prüft nur, dass der Wert ein nicht-leerer String ist. Kein Code schlägt den Ort nach.
- Der Hintergrund kommt aus `beat.continuity.location`, sonst `beat.continuity.place`, gemappt über `locations.json`. Unbekannt oder `null` fällt auf `backstreet` zurück (`story/backgrounds/README.md`, Abschnitt Recipe wiring).
- Die 19 Live-Beats tragen `continuity.place: null`. Deshalb steht jede Seite in `backstreet`. `story/backgrounds/background.test.mjs` prüft genau das.

Folge: `world.places` ist derzeit **totes Vokabular**. Es fällt nicht auf, weil niemand es liest. Sobald ein Beat `werkstatt` nennt, landet er still in `backstreet` — ohne Fehler, ohne Warnung. Das ist die Falle, nicht der Zustand von heute.

| Figur | `world.json` | Key in `locations.json` | Ort in dieser Datei | Kit-Ort |
|---|---|---|---|---|
| vannon | werkstatt | nein | `vannon-workshop-desk` | `workshop` |
| shinon | terminal | nein | `shinon-console` | `server-room` |
| lhytaria | terminal | nein | `lhytaria-edit-bay` | `workshop` |
| lillith | projektion | nein | `lillith-projection` | **keiner** |

`world.json` bleibt unverändert. Die Korrektur braucht eine Story-Entscheidung, nicht nur einen Key.

## 2. Die 18 Orte

| Figur | home | place-to-be | daily |
|---|---|---|---|
| vannon | `vannon-workshop-desk` | `vannon-rooftop` | `vannon-stairwell`, `vannon-city`, `vannon-backstreet` |
| shinon | `shinon-console` | `shinon-lobby` | `shinon-city`, `shinon-rain` |
| lhytaria | `lhytaria-edit-bay` | `lhytaria-window` | `lhytaria-workshop`, `lhytaria-backstreet` |
| lillith | `lillith-projection` | `lillith-backstreet` | `lillith-city`, `lillith-door`, `lillith-lobby` |

Jeder Eintrag trägt Palette, Requisiten, Licht, Anker und den Kit-Ort. Das sind die Angaben, die ein späterer Render braucht, um denselben Ort zu treffen. Sie sind aus den fertigen Bildern nachgezogen, nicht vorher als Prompt benutzt — die Prompts waren Freitext. Ab dem nächsten Render ist die Spec die Eingabe.

## 3. Die acht Hauptorte

Alle 880 × 1184. Close 410 × 640, bei `shinon-console` 387 × 640, weil der Ausschnitt dort enger sitzt. Angesehen, nicht nur gebaut.

| Ort | Vorlage | Urteil |
|---|---|---|
| `vannon-workshop-desk` | Edit von `assets/chapter01/vannon-desk-2.jpg` | **keep**: zwei Monitore, Tastatur, Tasse, Laptop, Jacke über dem Stuhl |
| `vannon-rooftop` | neu | **keep**: Brüstung, Klappstuhl, dampfende Tasse, Stadtglühen |
| `shinon-console` | neu | **keep**: Racks im Gegenlicht, unscharf, nur Status-LEDs; davor Laptop, Lampe, Handschuh, Kabel. Dritter Render — die ersten zwei trugen Glyphenreihen auf den Blenden |
| `shinon-lobby` | neu | **keep**: Fenstergang mit hartem Morgenlicht, lange Schattenbänder auf dem Boden, Bank, Pflanzen. Zweiter Render — der erste war ein grauer Flur mit aufgelegtem Grade. Diese Platte **ist** Dawn, sie ist nicht gegradet |
| `lhytaria-edit-bay` | Edit von `assets/chapter01/workshop-wide.jpg` | **keep**: Monitor, Tablet, Stifte, violettes Licht. Quelle war 1392 × 752, das Bild wurde auf 3:4 neu komponiert |
| `lhytaria-window` | neu | **keep**: Regen am Glas, violette Lampe, Tablet. Zweiter Versuch, der erste Ausschnitt traf nur Wand |
| `lillith-projection` | neu | **keep**: leere Projektionswand, Stuhl, Tisch mit Mappe und Glas, Kette. Zweiter Versuch, der erste war eine leere Fläche |
| `lillith-backstreet` | Edit von `assets/chapter01/backstreet.jpg` | **keep**: Feuertreppe, Poller mit Kette, Mantel, Neon, Pfützen |

Dateien: `files.wide` und `files.close` je Eintrag, dazu `stateFiles` mit den fünf Zuständen. Alles liegt unter `out/places/` und ist nicht versioniert. Nachtdateien tragen `sha256` und Größe unter `hashes`, Zustände unter `stateFiles`.

Keine `review` mehr. Achtzehn sind es.

## 3b. Die zehn Alltagsorte

Vier davon sind Ausschnitte einer gemeinsamen Basis und deshalb 779 × 1184 statt 880 × 1184, mit Close 380 × 640. Der Rest ist 880 × 1184 mit Close 410 × 640. Angesehen.

| Ort | Vorlage | Urteil |
|---|---|---|
| `vannon-stairwell` | neu | **keep**: Betonstufen, Handlauf, nackte Glühbirne, Fenster mit Nachtstadt. Zweiter Render — der erste hatte eine Zeitung mit Druck auf den Stufen |
| `vannon-city` | neu | **keep**: Kreuzung mit Schildern, Automaten, Dampf aus dem Gitter, nasse Reflexe. Die Schilder tragen Schrift, wie die vorhandene Backstreet-Platte |
| `vannon-backstreet` | Ausschnitt aus `lillith-backstreet-wide.jpg` | **keep**: Feuertreppe, Poller mit Kette, abgelegter Mantel, Regen |
| `shinon-city` | Ausschnitt aus `vannon-city-wide.jpg` | **keep**: Schaufenster mit Leuchtschild, nasse Spiegelung. Der Close sitzt links am Rollladen, nicht auf der leeren Wand |
| `shinon-rain` | neu | **keep**: Lieferroboter unter Blechdach, Kisten, tiefe Pfützen, Regen, eine orange Markierungslampe |
| `lhytaria-workshop` | neu | **keep**: Lochwand mit Werkzeug, Schraubstock, Kabelring, Sägespäne, Rohr |
| `lhytaria-backstreet` | Ausschnitt aus `lillith-backstreet-wide.jpg` | **keep**: die andere Seite des Hofs: Klimageräte, Markise, Rohre, Neonreflexe |
| `lillith-city` | Ausschnitt aus `vannon-city-wide.jpg` | **keep**: Automaten, Poller, Dampf, Pfütze. Dasselbe Schild wie bei `vannon-city` steht am Bildrand — es ist dieselbe Straße |
| `lillith-door` | neu | **keep**: Stahltür mit Gitterfenster, Kiste, Rohr, Lampe, Gitterrost |
| `lillith-lobby` | neu | **keep**: Aufzug, Rufpanel, Pflanze, Bank mit Jacke, Cyan-Streifen. Zweiter Render — der erste war ein weißer, steriler Flur |

**Zwei Basen, sechs Ausschnitte.** `vannon-city`, `shinon-city` und `lillith-city` sind Ausschnitte aus **einer** Platte (`vannon-city-wide.jpg`), je mit eigenem Anker. `lillith-backstreet`, `vannon-backstreet` und `lhytaria-backstreet` sind Ausschnitte aus `lillith-backstreet-wide.jpg`. Wide 0,78 × 0,88, Close 0,44 × 0,55. Die Basis steht als `base` in der JSON.

Das ist kein Schönheitsdetail. Der erste Versuch waren drei unabhängige Renders — und damit drei Viertel: eine Gasse mit Schildband, eine Gerüstecke, eine Fassade mit Automaten. Jetzt zeigen alle drei dieselbe Straße, nur andere Ecken. Wer einen Ort wiedererkennen soll, darf ihn nicht dreimal erfinden.

`vannon-workshop-desk` und `lhytaria-edit-bay` brauchen keine Basis: beide stammen aus echten Platten desselben Raums (`vannon-desk-2.jpg`, `workshop-wide.jpg`). Sie sind per Quelle derselbe Ort.

## 4. Wie die Konsistenz entsteht

Nicht durch einen zweiten Render. Ein zweiter Render driftet — der Test mit `backstreet` und `city-street` in [gap-queue.md](gap-queue.md) zeigt mittlere Abweichungen von 38,7 und 51,3 von 255, plus ein Poster mit Text.

Deshalb:

1. **Eine** Weitplatte pro Ort.
2. **Close** ist ein Ausschnitt derselben Pixel: `scripts/place-crop.mjs`, Faktor 0,62 × 0,72 um den Anker, Höhe 640 px. Das ist breiter als `CLOSE_FRAC` für Gesichter (0,36 × 0,44 in `scripts/build-templates.mjs:38`) — ein Raum braucht mehr Rahmen als ein Kopf. Mit 0,36 trafen zwei von acht Orten nur Wand.
3. **Zustand** ist ein eigener Render aus dieser Platte: Himmel, Lichtrichtung, Kurve, Partikel. Siehe §4b.

Der Ausschnitt ist reproduzierbar. `node scripts/place-crop.mjs out/places/vannon/vannon-workshop-desk-wide.jpg /tmp/x.jpg --anchor=0.5,0.50` gibt byte-identische 74.648 Bytes, geprüft gegen die vorhandene Datei.

## 4b. Fünf Zustände je Ort

Früher war `dawn` ein Grade auf denselben Pixeln. Das war eine Tönung, kein Zustand. Jetzt kommt jeder Zustand aus `scripts/place-state.mjs`, in vier Schritten:

1. **Himmel.** `place-masks.json` nennt je Ort Rechtecke in Bruchteilen der Platte. Der Zustandsverlauf wird **mit** der vorhandenen Helligkeit multipliziert, nicht darübergelegt. Wolken, Dächer und Skyline bleiben stehen, nur die Lichtfarbe wechselt. Fünf Orte haben eine Himmelsmaske: `vannon-rooftop`, `shinon-lobby`, `lhytaria-window`, `shinon-rain`, `lhytaria-workshop`. Bei den anderen ist der Himmel verdeckt oder zu klein — dort wirken Licht, Kurve und Partikel.
2. **Lichtrichtung.** Ein Verlauf läuft entlang `angle` aus dem Maskenfile, kubisch gewichtet. Der Ort besitzt die Lichtquelle, der Zustand kippt sie um seinen `tilt` (−12° bei Dawn bis +14° bei Dusk). Das Licht kommt also von derselben Seite wie der Raum, nur die Neigung wandert.
3. **Kontrastkurve.** Nebel hebt die Schwarzen und flacht den Bereich ab (`contrast 0.85, lift 24`), das nimmt den Kanten die Schärfe. Regen senkt die Sättigung. Aftermath hebt den Kontrast leicht und wärmt.
4. **Partikel.** Regenstriche (1500), Nebelbälle (30), Staub (520), Rußflecken und Splitter auf dem Boden. Alles aus einem LCG, gesät aus Ort und Zustand. Kein `Math.random`, keine Uhr.

Sechs Orte tragen `interior: true` (`vannon-workshop-desk`, `shinon-console`, `lhytaria-edit-bay`, `lillith-projection`, `lillith-lobby`, `vannon-stairwell`). Dort gibt es **keine** Regenstriche — sie hingen sonst auf Wänden und Tischen — und halb so viele Nebelbälle. Drinnen wirkt der Zustand über Licht und Kurve. Nachgemessen mit einem Kantenmaß (Sobel gegen die Nachtplatte): Nebel senkt die Kantenenergie auf 0,54–0,85, Aftermath bleibt bei 0,86–1,06, weil Ruß weich ist.

```
node scripts/place-state.mjs vannon-rooftop rain
```

Was das **nicht** ist: ein Re-Render. Die Platte bleibt, nur die vier Eingriffe ändern sich. Ein Zustand kann den Ort deshalb nicht verfehlen — anders als der Versuch mit `backstreet` in [gap-queue.md](gap-queue.md), der eine andere Straße lieferte.

Gemessen: die kleinste mittlere Abweichung zwischen Nacht und einem Zustand ist 6,6 von 255 (`vannon-stairwell` bei Regen), die größte 54 (`shinon-console` bei Nebel). Aftermath liegt zwischen 9,2 (`lillith-city`) und 38 (`lhytaria-window`). Kein Ort bleibt unter 6 — sonst wäre der Zustand wieder nur eine Tönung. Am schwächsten ist Regen in fensterlosen Räumen; dort tragen nur Licht und Kurve.

**Wie „kein Text" geprüft wird.** Ein Zoom auf 2× reicht: bei 940 px Breite sind Glyphenreihen als Zeichen erkennbar, LEDs bleiben Punkte. Eine Retusche auf den Pixeln — helle Sprenkel durch den lokalen 5×5-Median ersetzen — hat die Glyphen nur dünner gemacht, nicht entfernt. Sie liegt verworfen als `out/places/_despeckle.cjs`. Der dritte Render löst es über die Tiefenschärfe: die Racks liegen unscharf, dort kann nichts lesbar sein. Jeder Eintrag trägt `textOnPlate`: `world` heißt Schrift im Weltbild (6 Platten), `none` heißt leer (12).

## 5. Offen

- **Zustände.** Siebzehn Basisplatten sind `night`, eine ist `dawn` (`shinon-lobby`). Dazu 90 Zustandsplatten, fünf je Ort. **Closes gibt es nur für die Nacht** — ein Zustand-Close ist ein Schnitt mit `place-crop.mjs`, kein Render.
- **Fensterlose Räume.** Sechs Orte sind `interior: true`. Regen fällt dort gar nicht, Nebel ist halbiert. Das ist keine fehlende Maske, sondern die Physik — und es macht Regen drinnen zum schwächsten Zustand der Sammlung (6,6 bis 13).
- **Textregel.** Platten dürfen Schrift im Weltbild tragen — die vorhandene Backstreet-Platte im Store tut es. Props nicht (`hasText: false`). Die 6 Platten mit `textOnPlate: world` sind die drei Straßen und die drei Hinterhöfe; die anderen 12 tragen nichts.
- **Store.** Nichts davon liegt dort. `storePath` nennt den Zielpfad, `hashes` trägt `sha256` und Größe je Datei, `license` steht auf CC BY 4.0 nach `LICENSING.md`. Es fehlt nur der Eintrag in `index/backgrounds.json`. Die Datei war hier nicht lesbar; ohne sie zeigt der Index ins Leere.
- **`world.json`.** Bleibt falsch, bis jemand die vier Orte auf echte Keys setzt und die Recipe sie liest. Solange ist `world.places` Deko.
