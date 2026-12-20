# Gate Null — Layer-Design-System

Felix-Regel: Neuer Style nur wertvoll, wenn wiederverwendbar und konsistent.
Alles ist Schicht, alles übereinanderlegbar, jede Schicht einzeln austauschbar.
Seiten sind Daten (JSON), kein Code. Tokens sind einzige Quelle für Schrift,
Boxen, Palette, Panel (`schriften/tokens.json`).

## Schichten (Render-Reihenfolge, unten → oben)

1. `hintergrund/` — leere Platten, keine Personen, cover-geschnitten
2. `fenster-aussen/` — Stadt/Regen/Morgen als Overlay mit Fenster-Maske
3. `bildschirm-inhalt/` — Karten, Listen, Terminal als einlegbare Flächen
4. `statisten/` — Silhouetten/Personen, unscharf, gedämpft, Tiefe
5. `figuren/` — Cutouts transparent, Anker unten Mitte
6. `props/` — Objekte transparent, immer mit Boden + Schatten
7. `fx/` — Regen, Glow, Speedlines, Partikel, transparent, deterministisch (Seed)
8. `boxen/` + `schriften/` — parametrische Renderer-Funktionen, keine Bilder

## Artstyle (verbindlich, außer Bonus)

- Linie: sauber, geschlossen, dunkel; kein Skizzen-/Chibi-Look
- Shading: Cel-Shading, zwei Stufen, weiche Schatten nur als Boden/Glow
- Figuren: Manhwa-Proportionen (ca. 7,5 Köpfe), Shinon Silber-Dutt, blaue
  Augen, schwarze Jacke hoher Kragen, Türkis-Piping; Vannon brauner Hoodie,
  Kopfhörer, Bernstein-Augen
- Palette je Tageszeit aus Tokens: morgen / tag / abend / nacht.
  Kein Panel mischt zwei Tageszeiten. Realistischeres Panel = Stil-Drift,
  wird abgedunkelt/farbangeglichen oder ersetzt.
- Bonus-Regel: Genau ein Panel pro Kapitel darf abweichen (z. B. Chibi),
  muss im Bild als `BONUS` markiert sein, zählt nicht als Stil-Referenz.

## Kompositionsregeln

- Blickführung: Hauptfigur auf Drittel-Linie, Blickrichtung in die Seite,
  Dialogfluss oben-links → unten-rechts, SFX nie über Gesichtern.
- Blasen nie über Gesichter: Renderer prüft Blasen-Box gegen Gesichts-Zone
  der Figur (oberes Viertel des Cutouts) und meldet Kollision.
- Props mit Boden: jedes Prop bekommt Bodenschatten und sitzt auf einer
  Fläche (Tisch/Boden). Schwebendes Prop = Fehler, kein Stilmittel.
- Statisten-Tiefe: Statisten unscharf (Blur 3) und gedämpft (Alpha 150),
  kleiner oder angeschnitten, nie schärfer als Hauptfigur.
- Boxen-System: Sprechblase weiß/rund, Gedankenblase hellblau/Punkte,
  Caption schwarz/Amber-Balken, System-Fenster dunkel/Cyan/Mono,
  SFX Noto Black mit Kontur. Keine sechste Form erfinden.
- Asset-Regel: Jedes Asset maximal 1× pro Kapitel, Registry bricht ab.
- Pacing: variable Panelhöhen, stille Panels erlaubt, kein Raster-Zwang.

## Bekannte Befunde (Sichtprüfung Begegnung v3) und Fix im System

- Seite 1 Panel 1 realistischer als Rest → Tageszeit-Palette + Abdunklung
  aus Tokens, Stil-Drift wird im Artstyle-Check gemeldet.
- Funkgerät-Prop schwebt ohne Boden → Prop-Schicht erzwingt Boden+Schatten.
- Bonus-Chibi bricht Stil → Bonus-Regel: markiert, max. 1×, isoliert.
- Boxen uneinheitlich → fünf Boxen-Typen als parametrische Funktionen.
- Seite 4 stark, aber SFX/Boxen anders → SFX und Boxen nur aus Tokens.

## Wiederverwendung

Neue Seite = neue JSON-Datei mit Panel-Liste (Schichten + Texte + Positionen).
Kein Code anfassen. Beweis: `beweis/seite-a.json` und `beweis/seite-b.json`
nutzen dieselben Bausteine in anderer Kombination.

## Stil-Anker (Felix-Auswahl, maßgeblich)

Nur diese Panels definieren den Stil. Tokens und Regeln werden hieraus
abgeleitet, nicht aus schwachen Panels. Beweis-Seiten werden hieran gemessen.

1. **Seite 2, Panel 3 (ABENDS, Shinon am Fenster, Katze):** Malerisch,
   gedämpftes Blaugrau, eine warme Lichtinsel auf dem Schreibtisch, Figur im
   Profil links, viel Negativraum, Fenster rechts als zweite Welt, Katze als
   stiller Zeuge. Gedankenblase oval, SFX Mint. Regel: ein warmes Licht,
   Rest kühl und ruhig; Stille ist Komposition.
2. **Seite 2, Panel 4 (Vannon am PC):** Enger Crop, Gesicht groß, Lampe
   rechts als Lichtquelle, Unordnung als Charakter (Skizzen, zerknülltes
   Papier), dunkle Palette, Bernstein-Augen als Akzent. Regel: Nähe statt
   Ganzkörper, Objekte erzählen, keine leere Bühne.
3. **Seite 3, Panel 3 (Küche, Shinon + Lhytaria):** Zwei-Gesichter-Nahaufnahme,
   warmes Küchenlicht, Tee-Tasse als Vordergrund-Prop mit Boden, Blicke
   aufeinander statt in Kamera. Regel: Beziehung über Nähe und Blickachse,
   nicht über Abstand und Ganzkörper.
4. **Seite 4, Panel 2 (Halle, Vex):** Weite Bühne, Silhouette klein vor
   riesiger Stadtkarte, Publikum als Statisten-Masse, Lhytaria groß im
   Vordergrund rechts von hinten, Gold/Blau, Spiegelboden. Regel: Macht =
   Größenverhältnis und Licht, Antagonist bleibt Silhouette.
5. **Seite 5, Panel 1 (Gasse, Statisten):** Nasse Straße, Reflexe, warm/kalt
   gemischt, Vannon mittig gehend mit Laterne, Lieferroboter als Begleiter,
   Statisten essen/gehen/arbeiten. Regel: Welt bewohnt, Hauptfigur bewegt
   sich durch sie hindurch statt vor ihr zu posieren.
6. **Seite 5, Panel 4 (Straße nachts, leer):** Perspektive in die Tiefe,
   Neon Pink/Grün sparsam, keine Figur, Caption unten links, Drohung nur
   als Stimme. Regel: Leere als Cliffhanger, ein Akzentlicht pro Panel.

Gemeinsam: dunkle, gedämpfte Palette; eine dominante Lichtquelle; Figuren
in Szene integriert (Profil, Nähe, Bewegung, Rücken), nie frontal
aufgeklebt; Boxen links im Negativraum, Gesichter frei; Props auf Flächen.

## Negativ-Beispiele (nicht nachbauen)

- Seite 1 Panel 1: realistischer/heller als Rest, Stil-Drift, Büro-Stock-Look.
- Seite 1 Panel 2: Funkgerät-Prop schwebt ohne Boden.
- Seite 1 Panel 4: Bonus-Chibi bricht Stil (nur markiert erlaubt).
- Seite 3 Panel 2: Klemmbrett schwebt riesig links, Figur klein verloren.
- Seite 3 Panel 4: Ganzkörper frontal vor Stadt-Backdrop, aufgeklebt.
- Seite 4 Panel 4: SFX-Schrift und Boxen anders als Anker, Armband-Prop
  schwebt, Büro leer und hell.
- Seite 5 Panel 2: Figuren schweben in Gasse, keine Bodenhaftung.
- Seite 5 Panel 3: drei Köpfe gestapelt, Maßstäbe falsch.
- Beweis-Seiten A/B v1: helle Büro-Platten, Fenster-Overlays als Rechtecke,
  Props ohne Fläche — gegen Anker gemessen zu hell, zu leer, zu frontal.

## Blending (Anti-Sticker, Felix 2026-12-20)
Schichten technisch, Ergebnis EIN Bild. Pipeline in layers.py (BLEND-Parameter):
Despill+Saum-Erosion 2px, Alpha-Federung 2.2px, LAB-Farbangleichung an Szene
(Figuren 0.52/Props 0.42/Statisten 0.65), Licht-Wrap 0.38 auf Raendern,
Kontakt-+Umgebungs-Schatten aus Silhouette, Boden-Auslauf unten,
Hintergrund-Unschaerfe 1.1 (Tiefe), Inset-Verlaufsmaske statt Rechteck,
Panel-Finish: gemeinsame Gradierung, Glow, Grain 7, Vignette 0.34.
Zu stark (Feather 3.4/Wrap 0.72) macht Figuren geisterhaft - nicht ueberdrehen.
Grenzen: Perspektive/Massstab, schwebende Props und Stil-Drift der Quellen
loest Blending nicht, das bleibt Komposition/Asset-Qualitaet.

## Szenen-zuerst, Assets in den Store (Felix, 2026-12-20)
Fertig generierte Szenen-Panels sind nicht das Ergebnis. Assets gehören in den Store (factory-assets), fertige Szenen entstehen nur mit dem Renderer aus Bausteinen. Generierte Bilder sind Asset-Quelle: in Bausteine schneiden (Hintergrund-Platte, Figuren, Statisten, Props, Fenster, Bildschirm), Store-Struktur mit families und index-Einträgen status candidate, sha256, Lizenz. Renderer komponiert mit Blending. Gap-Analyse: Perspektiv-, Licht-, Maßstab-, Identitäts-, Hintergrund-Gap; Lösung Szenen-Referenz plus Bausteine, Text/Boxen/FX als System-Schicht.
