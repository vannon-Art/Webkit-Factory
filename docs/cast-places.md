# Cast-Orte

Stand: 2026-12-13. Daten: `story/backgrounds/cast-places.json`. 18 Orte, 4 Figuren, 3 Kategorien.

Jeder Cast hat einen festen Satz Orte. Die Kategorien sind der Vertrag, damit jede Szene denselben Ort wiedererkennt:

| Kategorie | Bedeutung |
|---|---|
| `home` | Wo die Figur lebt oder ihren festen Platz hat. |
| `place-to-be` | Der Lieblingsort. Dort ist sie, wenn sie allein ist. |
| `daily` | Alltagsorte für Wege, Begegnungen und kurze Szenen. |

Zählung: 18 Orte, davon 8 gerendert (6 `keep`, 2 `review`) und 10 `open`.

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

## 3. Die acht Platten

Alle 880 × 1184, dazu ein Close-Ausschnitt mit 410 × 640. Angesehen, nicht nur gebaut.

| Ort | Vorlage | Urteil |
|---|---|---|
| `vannon-workshop-desk` | Edit von `assets/chapter01/vannon-desk-2.jpg` | **keep**: zwei Monitore, Tastatur, Tasse, Laptop, Jacke über dem Stuhl |
| `vannon-rooftop` | neu | **keep**: Brüstung, Klappstuhl, dampfende Tasse, Stadtglühen |
| `shinon-console` | Edit von `assets/chapter01/server-room.jpg` | **review**: Racks, zwei Terminals, Kabel, Handschuh — aber die Rack-Blenden tragen textartige Etiketten, und der Store verlangt `hasText: false` |
| `shinon-lobby` | neu | **review**: Fenstergang, Bank, Pflanze — aber der Dawn-Grade hält nicht, das Bild liest grau |
| `lhytaria-edit-bay` | Edit von `assets/chapter01/workshop-wide.jpg` | **keep**: Monitor, Tablet, Stifte, violettes Licht. Quelle war 1392 × 752, das Bild wurde auf 3:4 neu komponiert |
| `lhytaria-window` | neu | **keep**: Regen am Glas, violette Lampe, Tablet. Zweiter Versuch, der erste Ausschnitt traf nur Wand |
| `lillith-projection` | neu | **keep**: leere Projektionswand, Stuhl, Tisch mit Mappe und Glas, Kette. Zweiter Versuch, der erste war eine leere Fläche |
| `lillith-backstreet` | Edit von `assets/chapter01/backstreet.jpg` | **keep**: Feuertreppe, Poller mit Kette, Mantel, Neon, Pfützen |

Dateien: `files.wide`, `files.close`, `files.closeDawn` je Eintrag. Sie liegen unter `out/places/` und sind nicht versioniert.

Zwei `review` heißt: brauchbar für eine Vorschau, nicht für den Store. Sechs sind es.

## 4. Wie die Konsistenz entsteht

Nicht durch einen zweiten Render. Ein zweiter Render driftet — der Test mit `backstreet` und `city-street` in [gap-queue.md](gap-queue.md) zeigt mittlere Abweichungen von 38,7 und 51,3 von 255, plus ein Poster mit Text.

Deshalb:

1. **Eine** Weitplatte pro Ort.
2. **Close** ist ein Ausschnitt derselben Pixel: `scripts/place-close.mjs`, Faktor 0,62 × 0,72 um den Anker, Höhe 640 px. Das ist breiter als `CLOSE_FRAC` für Gesichter (0,36 × 0,44 in `scripts/build-templates.mjs:38`) — ein Raum braucht mehr Rahmen als ein Kopf. Mit 0,36 trafen zwei von acht Orten nur Wand.
3. **Zustand** ist ein Grade auf denselben Pixeln.

Der Ausschnitt ist reproduzierbar. `node scripts/place-close.mjs out/places/vannon/vannon-workshop-desk-wide.jpg /tmp/x.jpg --anchor=0.5,0.50` gibt byte-identische 74.648 Bytes, geprüft gegen die vorhandene Datei.

Der Grade ist **kein** Zustand. Er ändert Licht, nicht Wetter und nicht Geometrie. Regen bleibt Regen, Neon bleibt Neon. Wer `rain`, `fog` oder `aftermath` will, braucht eine Maskierung.

## 5. Offen

- Zehn `daily`-Orte sind nur benannt. Keine Datei.
- Jeder Ort kennt sechs Zustände: `night`, `dawn`, `dusk`, `rain`, `fog`, `aftermath`. Gerendert ist `night`, gegradet `dawn`. Fünf Zustände fehlen je Ort.
- Nichts davon liegt im Store. `storePath` in der JSON nennt den Zielpfad, aber der Upload braucht `sha256`, Lizenz und einen Eintrag in `index/backgrounds.json`. Die Datei war hier nicht lesbar; ohne sie zeigt der Index ins Leere.
- `story/world.json` bleibt falsch, bis jemand die vier Orte auf echte Keys setzt und die Recipe sie liest. Solange ist `world.places` Deko.
