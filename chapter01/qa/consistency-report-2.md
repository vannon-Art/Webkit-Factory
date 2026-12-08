# Konsistenz- & Style-Audit 2 — Kapitel 01

**Scope:** `chapter01/chapter.json` (53 Panels: 1 Cover + 52 Story-Panels), neue Assets `city-normal.jpg`, `vannon-desk-2.jpg`, `vannon-street-2.jpg`, `workshop-vertical.jpg`, alte Referenzen aus Kapitel 00 und die Dossiers.

**Urteil:** **Fast release-ready, aber noch nicht ganz.** Zwei der drei Blocker aus Audit 1 sind sauber behoben. Der dritte ist nur halb behoben: `vannon-street-2.jpg` enthält am unteren rechten Rand weiterhin einen kleinen weißen Service-Roboter — also genau das zweite Roboterdesign, das in `P01-05` neben dem tanfarbenen Kastenroboter aus `P01-03/04` nicht vorkommen darf. Dazu kommen drei Kompositionswarnungen, die beim ersten Render sichtbar werden.

## Blocker

### B1 — `vannon-street-2.jpg` enthält weiterhin einen zweiten Roboter
**Severity: blocker**  
Das neue Straßenbild zeigt Vannon mit brauner Jacke und Kopfhörern, aber unten rechts steht ein kleiner weißer Service-Roboter mit Display und oranger Leuchte. `P01-05` verwendet genau dieses Asset mit `focus: [0.5, 0.3]` und Zielverhältnis 1080×950. Bei diesem Crop bleibt der Roboter sehr wahrscheinlich am unteren Rand sichtbar — und er ist ein anderes Design als der tanfarbene Kastenroboter in `P01-03/04`.

Der Auftrag war „kein zweiter Roboter in P01-05“. Das ist **nicht** erfüllt; der Prompt hat den Roboter nicht zuverlässig entfernt.

**Fix (zwei Optionen):**
1. **Sauber:** neues `vannon-street-3.jpg` als Close-up/Medium Shot von Vannon (Kopf bis Hüfte), ausdrücklich „no robot, no machine, no vehicle, nothing in foreground“; danach `P01-05` umstellen.
2. **Sofort:** `P01-05` auf `focus: [0.5, 0.06]` und ggf. `zoom: 1.15` setzen, damit der untere Bildrand mit dem Roboter aus dem Crop fällt. Das ist ein Crop-Trick, kein Asset-Fix; der Roboter bleibt im Master.

**Nicht akzeptabel:** `P01-05` unverändert rendern. Dann steht in drei aufeinanderfolgenden Panels zweimal Roboter A und einmal Roboter B.

## Warnungen

### W1 — `P01-05`: Der Roboter ist jetzt komplett aus dem Bild, aber der Dialog tut so, als wäre er da
**Severity: warn**  
Der Text lautet „Vannon bleibt stehen. Der Roboter bemerkt ihn nicht.“ Wenn `P01-05` auf Vannons Oberkörper beschnitten wird, ist der Roboter nicht mehr im Bild. Das kann als bewusste Off-Frame-Regie funktionieren, ist aber ein Bruch zur Panelbeschreibung („Roboter unscharf im Hintergrund“).

**Fix:** Entweder den Kastenroboter aus `P01-03/04` als separates Cutout in den Hintergrund von `P01-05` setzen, oder die Caption auf „Vannon bleibt stehen. Der Roboter hinter ihm bemerkt ihn nicht.“ ändern und ihn bewusst off-frame lassen. Nicht beides gleichzeitig behaupten.

### W2 — `robot-rain.jpg` hat kein nasses Paket
**Severity: warn**  
Der Contract beschreibt „schiebt einen nassen Karton gegen die Tür“. Das Asset zeigt den Roboter vor dem Rolltor, aber keinen Karton. Die Pointe der Wiederholung fehlt damit visuell.

**Fix:** Im Renderer ein procedurales nasses Paket (brauner Karton, Wasserlauf, Quetschkante) vor die Roboterfront setzen. Das ist billiger und kontrollierter als ein neues Bild. Ohne Paket bleibt P01-03 „Roboter im Regen“, nicht „Roboter scheitert an einer Tür“.

### W3 — `vannon-desk-2.jpg` zeigt nur zwei sichtbare Kaffeebecher
**Severity: warn**  
Die Caption in `P02-05` sagt „Drei Kaffeebecher“. Im neuen Desk-Asset sind links und rechts je ein Becher klar sichtbar; ein dritter ist nicht eindeutig. Das ist ein Requisitenfehler, der in einer Nahaufnahme auffällt.

**Fix:** Entweder dritten Becher procedural ergänzen (einfacher: ein Cup-Shape mit Lichtkante am linken Rand) oder die Caption auf „Zwei Kaffeebecher“ ändern. Die Zahl ist kein Handlungsträger; die Caption ist billiger zu ändern.

### W4 — `P05-04` nutzt `workshop-vertical.jpg` ohne Vannon, obwohl Vannon spricht
**Severity: warn**  
`P05-04` ist ein 1500-px-Panel mit einem langen Vannon-Dialog. Das neue vertikale Werkstattbild ist ein leerer Raum. Das kann als Voice-over funktionieren, widerspricht aber der Skriptbeschreibung („Vannon lehnt sich zurück“, seitliche Zweierkomposition). Der Crop ist jetzt sauber, die Figur fehlt.

**Fix:** Entweder `vannon-desk-2.jpg` mit weichem Fokus auf die linke Seite verwenden und den Dialog als Voice-over über das Bild legen, oder `workshop-vertical` als Hintergrund nehmen und Vannon als Cutout einsetzen. Ersteres ist billiger, letzteres näher am Skript.

### W5 — `ad-face.jpg` bleibt der bewusste Style-Bruch
**Severity: warn**  
Das Werbegesicht ist weicher und semi-realistischer als die cel-shaded Manhwa-Panels. Als **in-world Werbeplakat** ist das verteidigbar: Die Werbefigur soll makellos und künstlich wirken. Es ist aber kein Manhwa-Gesicht.

**Fix:** Als Corporate-Realismus dokumentieren und im Renderer nicht zusätzlich mit Goldringen überladen (das Asset hat bereits zwei goldene Schlaufen). Die `ad`-Overlay-Funktion sollte nur Typo und ggf. einen dezenten Scanline legen, keine dritten/vierten Ringe.

## OK

- **Stadt ohne Kaiju:** `city-normal.jpg` ist sauber. Kein Monster, keine Schattenkreatur, Normalbetrieb mit Regen, Neon, Verkehr und Werbeflächen. `P01-01`, `P08-07` und das Cover referenzieren jetzt dieses Asset. B1 aus Audit 1 ist behoben.
- **Vannon-Jacke:** `vannon-desk-2` und `vannon-street-2` tragen beide die braune Techwear-Jacke. Kein Blau-Grau-Wechsel mehr. Kopfhörer sind in beiden um den Hals. B2 aus Audit 1 ist im Kern behoben.
- **Vannon-Marker:** dunkelbraune unordentliche Haare, Amber-Augen, Stoppeln, Kopfhörer, dunkle Techwear — in beiden neuen Vannon-Assets vorhanden. Die Gesichter sind ähnlicher als vorher, aber nicht identisch; das bleibt ein KI-Limit, kein neuer Blocker.
- **Werkstatt vertikal:** `workshop-vertical.jpg` ist 3:4 und zeigt Monitore, orangefarbene LED, Kabel, Kaffeebecher und Regenfenster. Für hohe Panels geeignet; `P05-04` ist umgestellt.
- **Welt:** `backstreet`, `stairwell`, `door`, `server-room` bleiben stark und passend. Regen, Beton, Neon, industrielle Kälte.
- **Shinon:** weiterhin nur Terminal, keine Figur. Das ist die richtige Regieentscheidung und wird im Contract eingehalten.
- **Style:** Full Color, cineastisches Licht, keine Schwarzweiß-Manga-Optik, keine generische Anime-Galerie. `ad-face` ist die einzige begründbare Ausnahme.
- **Asset-Referenzen:** Der Contract referenziert nur noch die neuen Pfade für Stadt, Desk, Street und Vertical-Workshop. Die alten Dateien liegen noch herum, werden aber nicht mehr verwendet.
- **Panelzahl/Höhen:** 53 Panels (Cover + 52), Gesamthöhe 54.900 px. Alle referenzierten Dateien existieren.

## Fix-Reihenfolge

1. **B1:** `P01-05`-Roboter entfernen — neues Asset oder harter Crop.
2. **W2:** Paket-Overlay für `P01-03/04`.
3. **W3:** Dritter Becher oder Caption ändern.
4. **W4:** `P05-04`-Komposition entscheiden (Vannon-Crop oder Cutout).
5. **W1:** Off-Frame-Caption schärfen.
6. **W5:** Ad-Overlay auf Typo reduzieren und Corporate-Bruch dokumentieren.

## Nicht geprüft

Das Rendering existiert zum Zeitpunkt dieses Audits noch nicht. Die Crop-Rechnung für `P01-05` ist aus Quellmaßen (880×1184) und Panelziel (1080×950) abgeleitet, nicht an einem gerenderten Bild gesehen. Nach dem ersten Render müssen genau diese Panels visuell geprüft werden:

- `P01-05` (Roboter im Crop?)
- `P01-03/04` (Paket sichtbar?)
- `P02-02` (REPAIR-Overlay deckt das koreanische Schild?)
- `P02-04` (Notiz auf der Tür)
- `P05-04` (leere Werkstatt vs. Dialog)
- `P08-07` (Stadt-Crop ohne Kaiju)

Nur diese Datei wurde geändert: `chapter01/qa/consistency-report-2.md`.
