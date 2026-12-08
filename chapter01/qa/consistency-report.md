# Konsistenz- & Style-Audit — Kapitel 01

> **Archivhinweis:** Dieser Audit dokumentiert den damaligen Stand. Die alten Referenzen `vannon-desk.jpg` und `vannon-street.jpg` wurden inzwischen entfernt; aktuell gelten `vannon-desk-2.jpg` und `vannon-street-2.jpg`.

**Scope:** `chapter01/chapter.json` (53 Panels: 1 Cover + 52 Story-Panels), neun neue Assets in `assets/chapter01/`, Referenzen aus Kapitel 00 (`assets/webtoon/`) und die Dossiers (`dossier/agents.json`).

**Urteil:** **Nicht release-ready.** Die Welt und der Großteil der Assets sitzen, aber es gibt drei harte Continuity-Blocker und mehrere Kompositionsrisiken, die beim Rendern sichtbar werden. Die größten Probleme sind nicht „KI sieht anders aus“, sondern falsche Requisiten und ein Asset, das eine Figur aus Kapitel 00 mitschleppt.

## Blocker

### B1 — `city.jpg` enthält einen Kaiju-Schatten, Kapitel 01 braucht Normalbetrieb
**Severity: blocker**  
Das wiederverwendete `assets/webtoon/city.jpg` (1392×752) zeigt im oberen Bilddrittel eine riesige geflügelte Schattenkreatur über der Skyline. In Kapitel 01 ist die Stadt laut Skript technologisch perfekt und meldet Normalbetrieb; die Anomalie ist zunächst ein Sieben-Zellen-Muster, kein Godzilla. Das Asset wird in `P01-01`, `P08-07` und im Cover verwendet.

**Fix:** Neues Stadt-Master ohne Kreatur generieren (Regen, Neon, Skyline, keine Monster-Silhouette) **oder** für Kapitel 01 einen Crop unterhalb des Himmels verwenden. Der Crop rettet die Continuity, kostet aber die Skyline. Besser: neues Master.

### B2 — Vannon wechselt mitten in derselben Nacht die Jacke
**Severity: blocker**  
- `vannon-street.jpg`: braune/olivfarbene Jacke, Kopfhörer **auf den Ohren**.  
- `vannon-desk.jpg`: blaue/graue Techwear-Jacke, Kopfhörer **um den Hals**.  
- `assets/webtoon/cover.jpg`: schwarze Jacke, Kopfhörer um den Hals.

`P01-05` (Straße) und `P02-05`/`P03-01` (Werkstatt) sind dieselbe Nacht, nur Minuten später. Der Jackenwechsel ist sichtbar und nicht durch die Handlung motiviert. Die Kopfhörer-Position ist noch erklärbar (draußen aufgesetzt), der Jackenwechsel nicht.

**Fix:** Einheitliche Jacke in `vannon-street` und `vannon-desk` (dunkle Techwear, gleiche Silhouette, gleiche Ärmeltaschen). Am saubersten: beide neu generieren oder `vannon-street` mit derselben Jacke wie `vannon-desk` neu machen. Renderer-Farbgrade reicht nicht, weil Schnitt und Material sichtbar differieren.

### B3 — Zwei verschiedene Roboter in derselben Szene
**Severity: blocker**  
- `P01-03`/`P01-04` nutzen `robot-rain.jpg`: großer, tanfarbener Kastenroboter mit vier Rädern, kein Paket, gegen ein Rolltor.  
- `P01-05` nutzt `vannon-street.jpg`: kleiner weißer Service-Roboter mit Bildschirm und oranger Leuchte, ebenfalls am Rolltor.

Das ist innerhalb von drei Panels derselbe Lieferroboter, aber ein anderes Design. Der Skripttext sagt ausdrücklich, Vannon betrachtet **den** Roboter aus P01-03/04.

**Fix:** Entweder `vannon-street` ohne Roboter neu generieren und den Roboter separat als Cutout einsetzen, oder `robot-rain` durch das weiße Design ersetzen. Die zweite Variante ist billiger, kollidiert aber mit dem „Karton gegen Tür“-Motiv.

## Warnungen

### W1 — `door.jpg`: Schild sagt „체결“, nicht „REPAIR“
**Severity: warn**  
Das rote Neonschild über der Tür zeigt „체결“ (Vertrag/Abschluss), nicht „REPAIR“. `P02-02` verlangt „REPAIR“ und beschreibt flackerndes Rot. Der Contract sieht ein `sign`-Overlay vor, das den Schriftzug überdecken kann. Wenn das Overlay sauber sitzt, ist der Fehler kaschiert; das Asset selbst bleibt falsch.

**Fix:** Entweder neues Tür-Asset mit „REPAIR“ oder im Renderer ein vollständig deckendes rotes Neonpanel über das vorhandene Schild legen. Nicht halb überdecken — sonst stehen zwei Schriftzüge nebeneinander.

### W2 — `robot-rain.jpg` hat kein nasses Paket
**Severity: warn**  
Der Contract sagt: „schiebt einen nassen Karton gegen die Tür. Seine Räder drehen durch.“ Das Asset zeigt einen Roboter vor einem Rolltor, aber keinen Karton. Die Räder stehen im Wasser, das passt; das zentrale Requisit fehlt.

**Fix:** Karton als separates Composite ergänzen (nass, gedrückt, mit Wasserlauf) oder Asset neu generieren. Ohne Karton ist P01-03 nur „Roboter im Regen“, nicht die Pointe.

### W3 — `ad-face.jpg` ist ein anderer Style
**Severity: warn**  
Das Werbegesicht ist weicher, semi-realistisch und stark retuschiert; Vannon, Werkstatt und Stadt sind cel-shaded Anime/Manhwa. Als **in-world Werbeplakat** kann das bewusst funktionieren — die Werbefigur soll makellos und künstlich sein. Wenn es unbeabsichtigt ist, bricht es die Style-Einheit.

**Fix:** Entweder als bewussten Bruch dokumentieren („Corporate-Realismus“) oder mit stärkerer Cel-Shading-Kante und weniger Weichzeichnung neu generieren. Die Goldringe sind da, aber es sind zwei Schlaufen, nicht drei klar getrennte Kreise; das Overlay sollte keine zusätzlichen Ringe draufwerfen, sonst wird es visuelles Chaos.

### W4 — `workshop-wide.jpg` ist 16:9 und wird in einem 1500-px-Panel benutzt
**Severity: warn**  
`P05-04` ist 1080×1500, also Verhältnis 0,72. Das Werkstatt-Master ist 1392×752 (1,85). Ein Full-Bleed-Cover-Crop schneidet auf ca. 542 px Breite herunter: zwei Monitore und ein schmaler Streifen Desk bleiben, der Raum und die Fenster verschwinden. Zusätzlich spricht in P05-04 **Vannon**, aber das Asset enthält keine Person.

**Fix:** `P05-04` auf ein 3:4-Porträt-Asset umstellen (z. B. `vannon-desk`) oder das Werkstattbild als gerahmte Innenseite auf dunklem Hintergrund zeichnen, nicht full-bleed. Für einen langen Dialog ist ein Portrait oder eine bewusste Nahaufnahme besser als ein gequetschter Raum.

### W5 — `city.jpg` ist 16:9 und wird in 1400/1800-px-Panels benutzt
**Severity: warn**  
`P01-01` (1080×1400) und `P08-07` (1080×1800) croppen das 1392×752-Stadtbild auf ca. 580 bzw. 451 px Breite. Das kann als vertikaler Häuserschlucht-Slice funktionieren, ist aber kein Panorama mehr. Besonders P08-07 soll die ganze Stadt im Normalbetrieb zeigen; der Crop zeigt nur einen Mittelstreifen.

**Fix:** Ein 3:4- oder 9:16-Stadtmaster für die vertikalen Seiten; das 16:9-Bild nur für Cover/Querformat oder als breite Bildband-Inset verwenden.

### W6 — Vannon-Gesicht ist ähnlich, aber nicht derselbe Master
**Severity: warn**  
`vannon-desk` und `vannon-street` treffen die Marker (dunkelbraune, unordentliche Haare, Amber-Augen, Stoppeln, Kopfhörer, dunkle Techwear), wirken aber wie zwei Alters-/Gesichtsinterpretationen. `vannon-desk` ist kantiger und älter, `vannon-street` weicher und anime-typischer. Für ein KI-Produktionskit ist das erwartbar; für eine Serie mit Wiedererkennung ist es ein Risiko.

**Fix:** Ein Gesichts-Referenzbild als Lock verwenden und beide Posen daraus generieren; alternativ im Dossier-Stil bleiben und die Abweichung akzeptieren. Nicht als „identisch“ verkaufen.

### W7 — Werkstatt-Details unterscheiden sich zwischen den beiden Masters
**Severity: warn**  
`workshop-wide` und `vannon-desk` zeigen beide drei Kaffeebecher, zwei Monitore und orange LED, aber die Schreibtischgeometrie, Becherformen und Monitoranordnung sind unterschiedlich. In aufeinanderfolgenden Panels kann das wie ein Requisitenfehler wirken.

**Fix:** Ein Master-Background, darauf Vannon als separate Ebene. Das ist ohnehin die saubere Produktionsweise; `vannon-desk` ist bereits ein eigenes Set.

## OK

- **Vannon-Kernmarker:** dunkelbraune/unordentliche Haare, Amber-Augen, Stoppeln, Kopfhörer, dunkle Techwear — in beiden neuen Vannon-Assets vorhanden.
- **Werkstatt:** zwei Monitore, drei Becher, orange LED, Kabel, Regenfenster — motivisch korrekt und atmosphärisch passend.
- **Welt:** `backstreet`, `stairwell`, `door`, `server-room` sind stark, nass, neon, industriell; sie passen zu New Paradigm City und Kapitel 00.
- **Style:** Full Color, cineastisches Licht, keine Schwarzweiß-Manga-Optik, keine generische Anime-Galerie. `ad-face` ist die einzige bewusste oder unbewusste Ausnahme.
- **Shinon:** absichtlich nicht als Figur in Kapitel 01; nur Terminal. Das entspricht der Regieanweisung („keine magische KI, nur ein Fenster“). Der Contract nutzt Cyan/`#38bdf8` als Terminal-Akzent; konsistent.
- **Asset-Pfade:** Alle im Contract referenzierten Bilder existieren; 53 Panels, 52 Story-Panels, Höhen 750–1900 px, Gesamthöhe 54.900 px.

## Fix-Reihenfolge

1. **Stadtmaster ohne Kreatur** (B1) — sonst ist Kapitel 01 world-building-technisch falsch.
2. **Vannon-Jacke vereinheitlichen** (B2) — sichtbar in aufeinanderfolgenden Szenen.
3. **Roboter-Design vereinheitlichen** (B3) — sonst ist P01-05 ein anderer Film.
4. **Tür/REPAIR und Paket** (W1/W2) — Requisiten, keine Kosmetik.
5. **Portrait-Crops für P05-04/P08-07** (W4/W5) — sonst zerschneidet der Renderer die Komposition.
6. **Ad-Style entscheiden** (W3) — bewusst als Corporate-Bruch oder neu im Cel-Shading.

## Nicht geprüft

Das eigentliche Rendering existiert zum Audit-Zeitpunkt noch nicht. Die Crop-Risiken in W4/W5 sind aus Quellmaßen und Panelhöhen berechnet, nicht an gerenderten Seiten gesehen. Nach dem ersten Renderlauf müssen genau diese Panels visuell geprüft werden: `P01-01`, `P05-04`, `P08-07`, außerdem die Overlays `P02-02` (REPAIR) und `P02-04` (Notiz).
