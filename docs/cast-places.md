# Cast-Orte

Stand: 2026-12-13. Daten: [cast-places.json](cast-places.json). 18 Orte, 4 Figuren, 3 Kategorien.

Jeder Cast hat einen festen Satz Orte. Die Kategorien sind der Vertrag, damit jede Szene denselben Ort wiedererkennt:

| Kategorie | Bedeutung |
|---|---|
| `home` | Wo die Figur lebt oder ihren festen Platz hat. |
| `place-to-be` | Der Lieblingsort. Dort ist sie, wenn sie allein ist. |
| `daily` | Alltagsorte für Wege, Begegnungen und kurze Szenen. |

## 1. Widerspruch im Kanon

`story/world.json` gibt vier Figuren je einen Ort: `werkstatt`, `terminal`, `terminal`, `projektion`.

**Keiner dieser vier Strings löst auf.** `story/backgrounds/locations.json` kennt die Keys `backstreet`, `city-normal`, `workshop`, `server-room`, `stairwell`, `door`, `robot-rain`, `rooftop`, `lobby`, `apartment`. Die Recipe mappt über diese Keys und fällt bei Unbekanntem auf `backstreet` zurück. Ergebnis: alle vier Figuren stehen derzeit im selben Hinterhof.

| Figur | `world.json` | Löst auf? | Neuer Ort |
|---|---|---|---|
| vannon | werkstatt | nein | `vannon-workshop-desk` → Kit `workshop` |
| shinon | terminal | nein | `shinon-console` → Kit `server-room` |
| lhytaria | terminal | nein | `lhytaria-edit-bay` → Kit `workshop` |
| lillith | projektion | nein | `lillith-projection` → kein Kit-Ort |

`world.json` bleibt unverändert. Die Korrektur braucht eine Story-Entscheidung, nicht nur einen Key. Der neue Satz steht hier.

## 2. Die 18 Orte

| Figur | home | place-to-be | daily |
|---|---|---|---|
| vannon | `vannon-workshop-desk` | `vannon-rooftop` | `vannon-stairwell`, `vannon-city`, `vannon-backstreet` |
| shinon | `shinon-console` | `shinon-lobby` | `shinon-city`, `shinon-rain` |
| lhytaria | `lhytaria-edit-bay` | `lhytaria-window` | `lhytaria-workshop`, `lhytaria-backstreet` |
| lillith | `lillith-projection` | `lillith-backstreet` | `lillith-city`, `lillith-door`, `lillith-lobby` |

Acht sind gerendert, zehn sind offen. Jeder Ort trägt Palette, Requisiten, Licht und den Kit-Ort, aus dem er stammt. Das ist die Angabe, die eine spätere Szene braucht, um den Ort wiederzuerkennen.

## 3. Die acht Platten

Alle 880 × 1184, dazu ein Close-Crop mit 410 × 640. Angesehen, nicht nur gebaut.

| Ort | Vorlage | Urteil |
|---|---|---|
| `vannon-workshop-desk` | Edit von `assets/chapter01/vannon-desk-2.jpg` | gut: zwei Monitore, Tastatur, Tasse, Laptop, Jacke über dem Stuhl |
| `vannon-rooftop` | neu | gut: Brüstung, Klappstuhl, dampfende Tasse, Stadtglühen |
| `shinon-console` | Edit von `assets/chapter01/server-room.jpg` | brauchbar: Racks, zwei Terminals, Kabel, Handschuh. **Rack-Blenden tragen textartige Etiketten** — `hasText` vor der Store-Aufnahme prüfen |
| `shinon-lobby` | neu | brauchbar: Fenstergang, Bank, Pflanze. Der Dawn-Grade ist schwach, das Bild liest grau |
| `lhytaria-edit-bay` | Edit von `assets/chapter01/workshop-wide.jpg` | gut: Monitor, Tablet, Stifte, violettes Licht. Quelle war 1392 × 752, das Bild wurde auf 3:4 neu komponiert |
| `lhytaria-window` | neu | gut: Regen am Glas, violette Lampe, Tablet. Zweiter Versuch, der erste traf nur Wand |
| `lillith-projection` | neu | gut: leere Projektionswand, Stuhl, Tisch mit Mappe und Glas, Kette. Zweiter Versuch, der erste war eine leere Fläche |
| `lillith-backstreet` | Edit von `assets/chapter01/backstreet.jpg` | gut: Feuertreppe, Poller mit Kette, Mantel, Neon, Pfützen |

Dateien: `out/places/<figur>/<ort>-wide.jpg`, `-close.jpg`, `-close-dawn.jpg`. Nicht versioniert.

## 4. Wie die Konsistenz entsteht

Nicht durch einen zweiten Render. Ein zweiter Render driftet — der Test mit `backstreet` und `city-street` in [gap-queue.md](gap-queue.md) zeigt das: mittlere Abweichung 38,7 und 51,3 von 255, und ein Poster mit Text.

Deshalb:

1. **Eine** Weitplatte pro Ort.
2. **Close** ist ein Ausschnitt derselben Pixel. Faktor 0,62 × 0,72 um den Anker, Höhe 640 px. Das ist breiter als `CLOSE_FRAC` für Gesichter (0,36 × 0,44 in `scripts/build-templates.mjs:38`) — ein Raum braucht mehr Rahmen als ein Kopf. Mit 0,36 trafen zwei von acht Orten nur Wand.
3. **Zustand** ist ein Grade auf denselben Pixeln.

Ausschnitt und Grade können den Ort nicht verändern. Sie können ihn nur anders beleuchten. Ein neuer Zustand mit anderem Wetter oder anderer Geometrie braucht eine Maskierung, keinen zweiten Render.

## 5. Offen

- Zehn `daily`-Orte sind nur benannt. Keine Datei.
- Jeder Ort kennt sechs Zustände: `night`, `dawn`, `dusk`, `rain`, `fog`, `aftermath`. Gerendert ist `night`, gegradet `dawn`. Zwanzig Zustände fehlen.
- Der Store hat die Platten nicht. Ein Upload braucht `sha256`, Lizenz und einen Eintrag in `index/backgrounds.json`. Die Datei war hier nicht lesbar; ohne sie zeigt der Index ins Leere.
- `story/world.json` bleibt falsch, bis jemand die vier Orte auf echte Keys setzt.
