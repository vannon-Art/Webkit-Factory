# Lücken-Warteschlange

Stand: 2026-12-13. Zählbasis: `docs/gap-queue.json`. Jede Zeile dort ist eine Datei, die noch nicht existiert.

| Art | Zeilen | davon ohne neue Platte |
|---|---|---|
| Winkel | 139 | 0 |
| Umgebung | 66 | 17 (Overlay statt Platte) |
| Situation | 42 | 0 |
| **Summe** | **247** | **17** |

Die Summe der Tabelle ist die Summe der Datei. Beide kommen aus demselben Lauf, nicht aus einer Handzählung.

Jede Zeile trägt `target` (Zielpfad), `reference` (vorhandene Vorlage) und `overlay` (FX-Datei, die die Lücke ohne neue Platte schließt).

## 1. Winkel — 139 Zeilen

Der Store führt fünf Winkel: `front`, `three-quarter`, `profile`, `back`, `unknown`. Gefüllt sind zwei. `unknown` ist ein Spiegel mit `nameAngle a|b`, kein Kamerawinkel.

Gemessen an 19 Vannon-Dateien: front 13, unknown 6, three-quarter 0, profile 0, back 0.

**Ein Spiegel schließt keinen Winkel.** Ein horizontaler Flip zeigt weiter die Frontfläche. Er zeigt keine Seitenfläche und keinen Rücken. `front=ja` gibt es deshalb nicht.

| Charakter | Zellen mit Front | Winkel-Lücken | Leere Zellen |
|---|---|---|---|
| vannon | 11 | 33 | 106 |
| shinon | nicht gemessen | nicht gemessen | nicht gemessen |
| lhytaria | nicht gemessen | nicht gemessen | nicht gemessen |
| lillith | nicht gemessen | nicht gemessen | nicht gemessen |
| morrow | nicht gemessen | nicht gemessen | nicht gemessen |
| vex | nicht gemessen | nicht gemessen | nicht gemessen |

Vannon, leere Zellen je Pose (13 Emotionen pro Pose):

| Pose | leer |
|---|---|
| stand | 6 |
| desk | 10 |
| lean | 13 |
| walk | 13 |
| arms-crossed | 13 |
| command | 13 |
| sit | 13 |
| guard | 13 |
| hero | 12 |

Zielpfade folgen der Store-Konvention: `cutouts/<char>-close-<pose>-<emotion>.png`, bei `stand` ohne Posenwort. Winkel als Suffix `-tq`, `-profile`, `-back`.

Sonderfall: `stand/wary` im Full-Framing gilt als gefüllt, hat aber **keine** Frontdatei. Sechs `tpl-*`-Spiegel tragen die Zelle. Sie braucht ein echtes Rendering.

Alle Vannon-Winkelzeilen auflisten:

```
node -e "for (const g of require('./docs/gap-queue.json').gaps) if (g.kind==='angle'&&g.angle!=='front') console.log(g.target)"
```

## 2. Umgebungen — 66 Zeilen

49 Platten und 17 Overlay-Aufträge.

| Ort | Fehlende Zustände (Platte) | Overlay reicht | Ansichtslücken |
|---|---|---|---|
| backstreet | dusk, aftermath | – | 12 |
| city-street | dawn, dusk, clear, aftermath | rain, fog | 0 |
| corridor-lobby | dawn, dusk, clear, aftermath | rain, fog | 0 |
| door-alley | dawn, dusk, clear, aftermath | rain, fog | 0 |
| robot-rain | dawn, dusk, clear, aftermath | fog | 0 |
| rooftop | dawn, clear, aftermath | rain, fog | 0 |
| server-room | dawn, dusk, clear, aftermath | rain, fog | 0 |
| stairwell | dawn, dusk, clear, aftermath | rain, fog | 0 |
| window-apartment | dawn, dusk, clear, aftermath | rain, fog | 0 |
| workshop | dawn, dusk, clear, aftermath | rain, fog | 0 |

Summe: 37 Zustandsplatten, 17 Overlay-Zeilen, 12 Ansichten.

**Ansichtsregel.** Eine Ansichtslücke ist eine Ansicht, die der Ort in einem anderen Zustand schon hat. Nur `backstreet` hat vier Ansichten, und nur im Regen. Dort fehlen `night`, `dawn`, `clear` und `fog` je `left`, `back`, `right` — das sind die 12. Die anderen neun Orte haben nur `front`. Dort fehlt kein einzelnes Bild, dort fehlt der ganze Ansichtssatz: 27 Platten. Die sind **nicht** gezählt, weil ein Ansichtssatz eine andere Aufgabe ist als eine fehlende Datei.

**Kein Ort hat eine Aftermath-Platte.** Zehn Renders, der billigste Erzählgewinn: nach jedem Kampf braucht die Szene einen Zustand.

**Overlays.** `fx/rain-heavy.png` und `fx/fog-vignette.png` schließen 17 Lücken. Dawn, Dusk, Clear und Aftermath ändern Himmel und Lichtrichtung. Ein Overlay schafft das nicht.

**Drei Dateien sind keine Umgebungsplatte.** `vannon-desk-night.jpg`, `vannon-desk-night-v2.jpg` und `vannon-street-night.jpg` haben eine Figur eingebacken. `delivery-robot-rain.jpg` hat einen Roboter eingebacken.

Alle Umgebungszeilen auflisten:

```
node -e "for (const g of require('./docs/gap-queue.json').gaps) if (g.kind==='state'||g.kind==='view') console.log(g.target, g.overlay?'[overlay '+g.overlay+']':'')"
```

## 3. Situationen — 42 Zeilen

| Situation | vannon | shinon | lhytaria | lillith | morrow | vex | Verdikt |
|---|---|---|---|---|---|---|---|
| walk-cycle | – | 2 Keys | – | 2 Keys | – | – | teilweise |
| run-sprint | – | – | – | – | – | – | fehlt |
| jump-fall | – | – | – | – | – | – | fehlt |
| fight-swing | – | – | – | – | – | – | fehlt |
| reach-grab | – | – | – | – | – | – | fehlt |
| carry-hold | – | – | – | – | – | – | fehlt |
| sit-down | – | – | 1 Bild | – | – | – | teilweise |
| wounded-exhausted | – | – | – | – | – | – | fehlt |
| crowd-at-scale | – | – | – | – | – | – | teilweise |
| back-view-moving | – | – | – | – | – | – | fehlt |

Zwei Keys sind kein Zyklus. Ein Bild ist kein Übergang.

Was ein Standbild **nicht** löst:

- `walk-cycle`, `run-sprint`: mindestens drei Keys plus Taktung.
- `jump-fall`: zwei Zustände plus Bewegungsvektor.
- `back-view-moving`: die Bewegung ist die Situation, nicht die Ansicht.
- `crowd-at-scale`: mehrere Figuren und Komposition, kein Einzelasset.
- `carry-hold`: braucht zusätzlich einen Hand-Anker. Den gibt es im Store nicht.

`fight-swing` und `reach-grab` gehen als je ein Key.

Vex hat keine sichtbare Datei. Jede Zeile für Vex wäre geraten und fehlt deshalb.

## 4. In diesem Lauf erzeugt

Alle Dateien liegen unter `out/`, sind nicht versioniert und nicht im Store. Für den Store fehlen Lizenz, Herkunft und `sha256`; die vergibt der Store-Index, nicht dieses Repo.

### 4.1 Verworfen — zwei Re-Renders

| Datei | Sollte | Warum verworfen |
|---|---|---|
| `out/generated/rejected/backstreet-rain-night-aftermath.jpg` | backstreet, aftermath | anderer Hinterhof: Ziegel statt Neon, keine Schilder, anderes Tor. Dazu ein Poster mit Gesicht und Text. Der Store verlangt `hasText: false`. |
| `out/generated/rejected/city-street-dawn.jpg` | city-street, dawn | andere Straße: breitere Fahrbahn, andere Fassaden, Schilddichte weg. Das Licht stimmt, der Ort nicht. |

Beide wurden angesehen, nicht nur gebaut. Mittlere Pixelabweichung zur Vorlage: 38,7 und 51,3 von 255.

### 4.2 Brauchbar — zwei Tonvarianten

| Datei | Variante | Vorlage |
|---|---|---|
| `out/generated/backgrounds/backstreet-tone-warm.jpg` | wärmeres Licht, gleiche Pixel | `assets/chapter01/backstreet.jpg` |
| `out/generated/backgrounds/city-street-tone-light.jpg` | helleres Licht, gleiche Pixel | `assets/chapter01/city-normal.jpg` |

Beide 880×1184, JPEG, 92 % Qualität, angesehen. Mittlere Abweichung 9,8 und 13,7 von 255: der Ort bleibt erhalten, weil nur Grading und ein Verlaufsfilter über den Originalpixeln liegen.

Die Dateinamen sagen **nicht** „dawn“ oder „dusk“. Sie zeigen keine dieser Zustände. Der Regen fällt weiter, die Neons brennen weiter, und `backstreet-tone-warm` ist sogar dunkler als die Vorlage. Sie füllen **keine** Zeile der Warteschlange.

### 4.3 Was das über den Store sagt

Die Notiz `risk: drift` an sieben Backstreet-Platten hat eine Ursache. Ein Re-Render über das ganze Bild hält den Ort nicht. Er erfindet ihn neu. Dieselbe Ursache erklärt, warum die vier `backstreet-rain-night`-Ansichten „drift“ heißen: sie sind keine Drehung, sondern vier Neuzeichnungen.

Wer Dawn, Dusk, Clear oder Aftermath will, muss maskieren: Himmel ersetzen, Lichtrichtung ändern, Regen entfernen, Geometrie stehen lassen. Ein Vollbild-Re-Render ist dafür der falsche Weg.

## 5. Reihenfolge

1. Zehn Aftermath-Platten. Jede Kampfszene braucht sie.
2. `city-street` dawn, dusk, clear. Der Ort steht in Kapitel 1 am häufigsten.
3. Vannon: die sechs leeren Posenfamilien, je `neutral`, Front, Full.
4. Winkel-Serie: `three-quarter` für die 11 gefüllten Vannon-Zellen.
5. Ansichtssätze für die neun Orte mit nur `front`. Teuer, spät.
