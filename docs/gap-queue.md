# Lücken-Warteschlange

Stand: 2026-12-13. Abgeleitet aus `docs/store-sortierung.md` und den sechs Pässen in `out/store-audit/`.

Jede Zeile ist eine Datei, die noch nicht existiert. `ref` ist eine vorhandene Datei, die als Vorlage dient.

## 1. Winkel

Der Store führt fünf Winkel: `front`, `three-quarter`, `profile`, `back`, `unknown`. Gefüllt sind zwei davon. `unknown` ist ein Spiegel mit `nameAngle a|b`, kein Kamerawinkel.

Gemessen an 19 Vannon-Dateien: front 13, unknown 6, three-quarter 0, profile 0, back 0.

**Ein Spiegel schließt keinen Winkel.** Ein horizontaler Flip zeigt weiter die Frontfläche. Er zeigt keine Seitenfläche und keinen Rücken. `front=ja` gibt es deshalb in dieser Liste nicht.

| Charakter | Zellen mit Front | Winkel-Lücken (3 je Zelle) | Leere Zellen |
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

Sonderfall: `stand/wary` im Full-Framing gilt als gefüllt, hat aber **keine** Frontdatei. Sechs `tpl-*`-Spiegel tragen die Zelle. Sie braucht ein echtes Rendering.

Zielpfade: `cutouts/<char>-<pose>-<emotion>.png` und `cutouts/<char>-close-<pose>-<emotion>.png`. Winkel als Suffix: `-tq`, `-profile`, `-back`.

## 2. Umgebungen

64 Lücken: 37 Zustandsplatten und 27 Ansichten.

| Ort | Zustände da | Fehlt | Ansichten fehlen |
|---|---|---|---|
| backstreet | night, dawn, fog, rain, clear | dusk, aftermath | dawn/fog/clear: left, back, right |
| city-street | night | dawn, dusk, clear, rain, fog, aftermath | left, back, right |
| workshop | night | dawn, dusk, clear, rain, fog, aftermath | left, back, right |
| server-room | night | dawn, dusk, clear, rain, fog, aftermath | left, back, right |
| stairwell | night | dawn, dusk, clear, rain, fog, aftermath | left, back, right |
| door-alley | night | dawn, dusk, clear, rain, fog, aftermath | left, back, right |
| robot-rain | night, rain | dawn, dusk, clear, fog, aftermath | left, back, right |
| rooftop | night, dusk | dawn, clear, rain, fog, aftermath | left, back, right |
| corridor-lobby | night | dawn, dusk, clear, rain, fog, aftermath | left, back, right |
| window-apartment | night | dawn, dusk, clear, rain, fog, aftermath | left, back, right |

**Kein Ort hat eine Aftermath-Platte.** Das sind 10 Renders und der billigste Erzählgewinn: nach jedem Kampf braucht die Szene einen Zustand.

**17 der 54 fehlenden Zustandszellen schließen ohne neue Platte.** Regen und Nebel liegen als Overlay vor: `fx/rain-heavy.png`, `fx/rain-fine.png`, `fx/fog-vignette.png`, für Innenräume `fx/steam-plume.png`. Dawn, Dusk, Clear und Aftermath ändern Himmel und Lichtrichtung. Ein Overlay schafft das nicht.

**Ein Farbgrading schafft Dawn und Dusk auch nicht.** Abschnitt 4.2 zeigt zwei Versuche: der Ort bleibt Pixel für Pixel, aber Regenstreifen und Neon bleiben Nachtsignale. Für diese vier Zustände braucht es eine Maskierung (Himmel und Licht), nicht eine Tönung des ganzen Bildes.

**Drei Dateien sind keine Umgebungsplatte.** `vannon-desk-night.jpg`, `vannon-desk-night-v2.jpg` und `vannon-street-night.jpg` haben eine Figur eingebacken. `delivery-robot-rain.jpg` hat einen Roboter eingebacken.

## 3. Situationen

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

42 Lücken. Zwei Keys sind kein Zyklus. Ein Bild ist kein Übergang.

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

Beide Entwürfe wurden angesehen, nicht nur gebaut.

### 4.2 Brauchbar — zwei Lichtvarianten

| Datei | Variante | Vorlage |
|---|---|---|
| `out/generated/backgrounds/backstreet-dusk-graded.jpg` | wärmeres Licht, gleiche Pixel | `assets/chapter01/backstreet.jpg` |
| `out/generated/backgrounds/city-street-dawn-graded.jpg` | helleres Licht, gleiche Pixel | `assets/chapter01/city-normal.jpg` |

Beide 880×1184, JPEG, 92 % Qualität, angesehen. Der Ort bleibt erhalten, weil nur Grading und Gradient über den Originalpixeln liegen. Der Zustand ändert sich nur halb: der Regen fällt weiter, die Neons brennen weiter.

Sie füllen keine Dawn- oder Dusk-Lücke. Sie füllen eine andere Lücke: eine zweite Lichtstimmung derselben Platte ohne jedes Drift-Risiko.

### 4.3 Was das über den Store sagt

Die Notiz `risk: drift` an vier Backstreet-Platten hat eine Ursache. Ein Re-Render über das ganze Bild hält den Ort nicht. Er erfindet ihn neu. Dieselbe Ursache erklärt, warum die vier `backstreet-rain-night`-Ansichten „drift“ heißen: sie sind keine Drehung, sondern vier Neuzeichnungen.

Wer Dawn, Dusk, Clear oder Aftermath will, muss maskieren: Himmel ersetzen, Lichtrichtung ändern, Regen entfernen, Geometrie stehen lassen. Ein Vollbild-Re-Render ist dafür der falsche Weg.

## 5. Reihenfolge

1. Zehn Aftermath-Platten. Jede Kampfszene braucht sie.
2. `city-street` dawn, dusk, clear. Der Ort steht in Kapitel 1 am häufigsten.
3. Vannon: die sechs leeren Posenfamilien, je `neutral`, Front, Full.
4. Winkel-Serie: `three-quarter` für die 11 gefüllten Vannon-Zellen.
5. Zyklen und Ansichten. Teuer, spät.
