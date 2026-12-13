# Referenzen für den Web-Novel-Look

Fünf Werke, zerlegt in Techniken, die man mit flachen Cutouts, Ebenen und prozeduralen
Effekten nachbauen kann. Keine Plot-Zusammenfassung. Jede Zeile ist
**Technik | warum es wirkt | Umsetzung mit unseren Mitteln**.

Die generischen Moves — Rim-Light, Bloom, chromatische Aberration, Tiefenunschärfe,
Partikel, Muster, Close-up — stehen gesammelt in §7. In den Tabellen stehen sie nur,
wo ein Werk sie anders einsetzt als die anderen vier.

Die Bestandsaufnahme dazu steht in [Bestandsliste](bestandsliste-webnovel.md).

## 1. Fünf Werke, ein Satz je Werk

| Werk | Was es eigentlich macht |
|---|---|
| **Attack on Titan** | Bericht vom Grauen: raue, druckvariable Linie, winzige Menschen vor Architektur-Maßstab, Staub und Kamera, die kaum mitkommt. |
| **Demon Slayer** | Holzschnitt-Action: klare schwarze Linie auf Weiß, kantige Geometrie, gemusterte Stoffe, farbcodierte „Atem"-Effekte, die aus der Nacht detonieren. |
| **Solo Leveling** | Der Scroll ist der Schnitt: Gutter ist Zeit, Panelhöhe ist Größe, das System-Fenster ist das einzige helle Objekt im schwarzen Feld. |
| **Sword Art Online** | Die Welt bleibt naturalistisch, das HUD kommt nur auf POV- und Spiel-Kadern. Die UI ist Overlay, nicht Tapete. |
| **No Game No Life** | Farbe ist die Welt: rote statt schwarze Konturen, harte Kantenlichter, Muster, Brettspiel-Geometrie, überdrehte Sättigung. |

## 2. Attack on Titan

**Kernidee:** Der Maßstab ist die Geschichte. Alles andere dient ihm.

| Technik | Wirkung | Umsetzung |
|---|---|---|
| Dreipunkt-Perspektive | Alle Kanten laufen auf drei Fluchtpunkte; das macht Tiefe und Dynamik ohne Details | Hintergrund-SVG mit drei Fluchtpunkten bauen; Figur klein unten, Titangesicht oben |
| Gekippter Rahmen 3–8° | Der Rahmen wirkt wie eine Klinge; die Szene kippt | Zellmaske scheren, Fluchtlinien mitkippen, Gesichter waagerecht lassen |
| Winziger Mensch vor Riesenmaß | Die Wand wird zum Lineal; die Größe braucht keine Zahl | Figur auf 2–4 % Bildhöhe, Riese 250–400 %, an Knie/Schulter beschnitten |
| Rahmen im Rahmen | Ein Titan durch Fenster oder Gasse: der Blick wird eingesperrt, das Unbekannte bleibt | Vordergrundplatte mit Öffnung als Maske; Titan dahinter, weich |
| Sky-Negative-Space | Leerer Himmel lässt die Figur zur Silhouette werden | 60–70 % Himmel, Figur fast schwarz, dünnes Rim, kein Dialog, 1,5 s halten |
| Auge als Schnittpunkt | Ein Auge ersetzt eine ganze Reaktion | Iris auf 30–40 % der Fläche, ein Frame Weiß davor, kein Blinzeln nötig |
| Dichte gegen stille Panels | Isayama wollte Kontrast zwischen vollen Sprechpanels und stillen Bildern | 4–6 dichte Panels, dann ein stilles Vollbild; Gutter für die Pause verdoppeln |
| Raue Doppelkontur | Zwei Linien mit Füllung dazwischen lesen sich als Unruhe | Silhouette duplizieren, 1–2 px versetzen, Lücke dunkel füllen |
| Flächen-Schwarz statt Raster | Zwei bis drei Werte tragen die Seite; Rasterton war teuer | Posterisieren, Raster nur in Mitteltöne, Gesichter weiß, Haar/Mantel/Stiefel als Schwarzform |
| Staub als Tiefenebene | Luft versteckt Detail und verkauft Größe | Drei Partikelebenen: Fernhaze 10 %, Mitteldunst 30 %, Vordergrund 60 % mit Gesichtsverdeckung |
| Kamera-Verzögerung | Die Figur rennt dem Bild davon; das verkauft Tempo | Cutout auf Spline, Kamera 2–4 Frames hinterher, Bewegungsunschärfe nur auf schnellen Frames |
| Szenen-LUT plus Korn | Einheitliche Farbe, Filmkorn, horizontale Flares | LUT je Szene (kalte Schatten, warme Lichter), 3–5 % Korn, Vignette |

**Was wir schon haben:** `dust-motes`, `steam-plume`, `fog-vignette`, `speed-lines-radial`,
`halftone-dots` im Store; `rim` und `speedlines` als Effekt-ID; 27 Plates mit
Nacht/Dawn/Nebel/Regen. **Was fehlt:** die Kamera-Verzögerung (F4), ein Bloom-/Korn-Pass
im Renderer (F13), und die Bereitschaft, die Figur auf 3 % Bildhöhe zu setzen.

## 3. Demon Slayer

**Kernidee:** Jeder Stil hat eine feste Farbe, Form und Taktung. Man erkennt den Angriff
vor dem Dialog.

| Technik | Wirkung | Umsetzung |
|---|---|---|
| Atem als Farbsystem | Wasser = blau-weiße Sicheln, Feuer = rot-orange Bänder, Donner = gelbe Zickzack | Stil-Token: Palette + Form + Tempo; ein Emitter, ausgetauschte Parameter |
| Ukiyo-e-Wasserflächen | Flache, dekorative Wellenkonturen lesen als „Atem, sichtbar gemacht" | 2D-FX-Sprites mit Wellenkante, flache Füllung, weiße Schaumkante, auf Zweiern |
| Nacht zuerst, dann Farbe | Wenig Farbinformation in der Nacht lässt den Effekt explodieren | Nacht auf Tiefblau/Schwarz graden, Figuren entsättigen, FX mit Maximalsättigung + Bloom |
| Kontur über Effekt | Die Zeichnung darf nicht im Effekt verschwinden | Kontur als oberste Ebene, dünne dunkle Linie über FX, Bloom unter Konturhelligkeit klemmen |
| Kantige Geometrie | Gotouges Figuren sind eckig, nicht rund; das liest als Holzschnitt | Silhouetten mit 5–7 Kanten, lange Konturen in 2–3 Striche brechen |
| Weißer Negativraum | 70–80 % heller Grund macht die Seite zur Grafik, nicht zum Raum | Figur auf ein Drittel, Muster nur am Rand, ein schwarzer Anker |
| Gemusterter Stoff als Raster | Das Muster bewegt sich mit dem Körper und ersetzt den Rasterton | Muster-Overlay in `overlay`/`soft-light` bei 10–25 %, langsam driften lassen |
| Ein Frame Weiß vor dem Treffer | Der Schnitt wird zum Schlag | 1–2 Frames voll weiß, dann FX; oder invertiert |
| Schattenform statt Schattierung | Harte Schattenflächen halten den Flat-Look | Zwei Werte je Figur, Schatten als eigene Form, nicht als Verlauf |

**Was wir schon haben:** `speedlines`, `wind`, `bulb`; `neon-bloom` und `halftone-dots`
im Store; `page-dressing` kann Riss und Shade. **Was fehlt:** ein Effekt-Token-System
(Farbe/Form/Tempo je Stil), ein Weiß-Frame-Blitz, und ein Blend-Pass für die 16
Store-Overlays.

## 4. Solo Leveling — die Webtoon-Referenz

**Harte Zahlen zuerst:** ein untersuchtes Kapitel ist ca. **720 px breit und ~12.000 px
hoch, mit ~65 Panels**, ohne Seitenbruch. WEBTOONs eigener Creator-Handbook nennt
**max. 2 Panels pro Bildschirm**, **min. 200 px Gutter**, **600–1.000 px für
Ortswechsel**, **max. 3 Blasen pro Panel** und explizite **Impact-Panels**.

| Technik | Wirkung | Umsetzung |
|---|---|---|
| Endloser vertikaler Streifen | Der Scroll ist die Uhr; kein Seitenwechsel als Interpunktion | 720–800 px breite Leinwand, 8.000–12.000 px hoch, in 1.280-px-Scheiben exportieren |
| Gutter als Zeit | 200 px = nächster Beat, 600–1.000 px = Ortswechsel, 1.200 px+ = Cliffhanger | Drei Gutter-Presets, keine Zwischenwerte |
| Impact-Panel | Ein Bild besitzt den ganzen Bildschirm; der Scroll stoppt | Vollbreites 9:16+ ohne Rahmen, Gesicht/UI in der Mitte, danach ein kleines Panel im Schwarz |
| Gedrehtes Querformat | Ein breites Bild bleibt in voller Auflösung statt geschrumpft | Quer malen, 90° drehen, beim Scrollen aufdecken |
| Hohe Bühne = Größe | Was drei Bildschirme braucht, ist riesig | Vorder-/Mittel-/Hintergrund vertikal stapeln, Pointe unten |
| Schwarz-Navy plus ein Cyan | Ein einziger heller Rand liest als Licht; Schwarz versteckt Cutout-Kanten | 60–80 % Feld dunkel, Cyan nur für System und Augen, Violett für Schattenmagie, Rot nur für Warnung |
| Rim auf Silhouetten | Schwarze Figur in schwarzem Feld braucht eine Kante | Cutout duplizieren, 2–4 px versetzen, cyan/violett tönen, 4–8 px blur, `screen` |
| Diegetisches System-Fenster | Die UI ist ein Objekt der Geschichte, kein Bildunterschrift-Ersatz | Navy-Pane, 1 px Glow-Rand, Scanlines, Stencil-Schrift, im Raum perspektivisch, tippt sich auf |
| UI-Thema als Rang | Ein Farbwechsel erzählt den Machtstand ohne Dialog | UI als Theme-Variable (Rahmen, Text, Glow, Scanline); Wechsel nur an Arc-Grenzen |
| Impact-Verzerrung | Chromatische Aberration und gerichtete Unschärfe verkaufen den Treffer | 1–2 Frames R/B 2–6 px radial versetzen, Bewegungsunschärfe, danach sofort clean |
| Speedlines in Trümmer | Linien führen das Auge, Trümmer verstecken die Cutout-Kante | Radiale Linien mit Noise maskieren, Rauch/Funken über die Kante |
| Leere als Intensität | Fünf Funken in leerem Schwarz wirken stärker als dreißig | Ein fast leeres Panel pro Bildschirm, 5–15 Partikel, Aura als weicher Rauch |

**Was wir schon haben:** `speed-lines-radial`, `speed-lines-horizontal`, `neon-bloom`,
`sparks`, `dust-motes`, `scanlines` im Store; Layouts mit 3–6 Zellen und Gewichten.
**Was fehlt:** das vertikale Format selbst (F1), Gutter-Presets, ein DOM-UI-Layer für
das System-Fenster (F6), und ein Chroma-/Blur-Pass (F13). Das ist der wichtigste
Referenzpunkt für dieses Projekt — nicht wegen des Looks, sondern wegen des Formats.

## 5. Sword Art Online

**Kernidee:** Die Welt soll aussehen wie ein Spiel, das man spielen könnte — nicht wie
generische Fantasy. Die UI erscheint nur, wenn sie gebraucht wird.

| Technik | Wirkung | Umsetzung |
|---|---|---|
| Icon-first-Menü | Symbole lesen sofort und brauchen keine Übersetzung | Erste Menüebene nur Icons; Text erst auf der zweiten |
| Konsole statt Pergament | Dünne Sans, 4–8 px Radius, 1 px Rand, 8–12 % Weiß, ein Cyan | Kein Serif, kein Gold, keine Filigrane |
| HUD im Bildraum | HP oben links, Party darunter, Uhr unten links: das Bild wird zum Sichtfeld | HUD an die Kamera hängen, nicht an die Figur, 8–12 % Safe Margin |
| Farbcodierte Cursor | Grün/orange/gelb/rot = Spieler/Verbrecher/NPC/Monster, ohne Text | Kleiner Cursor über jeder Entität, Gegner-HP nur am Ziel |
| HUD nur auf POV | Emotionale Kader bleiben filmisch; die UI wird zum Overlay | Jeden Shot mit `HUD=on/off` taggen, nur POV/Menü/Spielaktion an |
| Geste öffnet das Fenster | Das Menü fühlt sich physisch an | Zwei-Finger-Geste, Fenster skaliert mit 1–2 Frames Überschwingen, UI-Chime |
| Biom pro Etage | Abwechslung macht den Turm zur Welt | Zwei Farben pro Biom, UI-Akzent bleibt konstant |
| Unmöglicher Himmel | Zwei Sonnen oder eine Decke im Dunst sagen „nicht Erde" | Himmel malen, Boden langweilig lassen |
| Cardinal als Regelwerk | Die Welt wirkt autonom, weil Quests generiert sind | Regeltabelle (Zone, Level, Belohnung) und UI-Text daraus erzeugen |
| Zwei Sound-Busse | Chimes über Raumton machen die virtuelle Schicht hörbar | „Live" (Raum, Schritte, Stoff) und „System" (Chime, Tick, Whoosh); System unter Dialog ducken |
| Zurückhaltende Komposition | Die Welt bleibt glaubhaft, weil sie nicht in Bloom ersäuft | DOF nur für POV/Wichtigkeit, Kanten scharf, Glow nur UI und Magie |
| Requisiten-Materialkultur | Eisen, Leder, Kristall, Stoff mit je 3–4 Farben | Prop-Sheet pflegen, moderne Objekte draußen lassen |

**Was wir schon haben:** 3 Props mit `hasText: false` und Alpha, 7 registrierte
Schriften, 16 Ebenen-Typen inklusive `terminal` und `diagram`. **Was fehlt:** ein
UI-Layer, der nicht in Pixel gebacken wird (F6), ein HUD-Tag pro Shot, und ein
Sound-Bus (F7).

## 6. No Game No Life

**Kernidee:** Die Illustrationen von Yuu Kamiya waren die Farbvorlage. Die Regie hat
versucht, dieses Farbschema zu reproduzieren — gegen die üblichen Anime-Regeln.

| Technik | Wirkung | Umsetzung |
|---|---|---|
| Palette aus der Illustration | Die Identität kommt aus den Covern, nicht aus Lehrbuch-Farben | 6–10 Farben aus dem Cover sampeln, als LUT festnageln, nicht „natürlich" korrigieren |
| Hochchromatische Komplemente | Magenta-Schatten gegen Cyan-Licht, Amber als Highlight | Ein warmer und ein kalter Akzent, Haut fast weiß, nie beide im Fokus |
| Rot-rosa Kontur statt Schwarz | Die Figur sitzt in der Farbe statt darüber | Konturen rosé tönen, Schattenseite dunkler, Lichtseite heller, dünn halten |
| Selektiver Linienverlust (色トレス) | Formen lösen sich ins Licht statt umrandet zu sein | Innenlinien auf lokale Farbe umfärben, an Highlight-Grenzen löschen, Silhouette lesbar halten |
| Globaler Filter | Ein Grade vereinheitlicht disparate Sättigung und signalisiert „andere Welt" | Liftete Schwarze, Magenta/Cyan-Split-Tone, weicher Bloom, konsistent über alle Kader |
| Halation | Licht blutet um Figuren und Magie | Bright-Pass ~0,8, Blur 20–60 px, `screen` 20–40 %, plus 1–2 px Kantenglow |
| Muster | Die Welt wirkt entworfen, nicht naturalistisch | Geometrische Muster auf Boden/Wand/Kleidung, `overlay` 10–25 %, langsam driften |
| Brettspiel-Geometrie | Das Thema ist Spiel; Schachbrett und Raster machen es wörtlich | Top-down-Brettkompositionen, Raster, Karten, Runenkreise in den UI-Akzentfarben |
| Extrem-Close-up | Ein gehaltenes Auge trägt mehr als volle Animation | Auge/Hand auf 200–400 % croppen, langsamer Kamera-Drift statt Figurbewegung |
| Augen ohne Pupille | Der Blick wirkt leicht wahnsinnig und fremd | Ein Farbfeld, ein Highlight, keine Iris-Details, harte Kante |
| Weltwechsel per Grade | Der Sprung zwischen Realität und Disboard ist in einem Schnitt lesbar | Realität kühl/entsättigt, Disboard voll; auf gleicher Komposition schneiden |
| Transluzente Fenster und Runen | Die Spielschicht liegt über der Welt, ohne HUD zu werden | Dünne Rahmen, Runen, Kreise mit `add`-Blend, leichte Parallaxe |

**Was wir schon haben:** `neon-bloom`, `window-glare`, `fog-vignette`, `halftone-dots`;
Grade mit Kontrast/Sättigung/Helligkeit/Schwarzpunkt; 1 Palette-Datei. **Was fehlt:**
Bloom und Halation als Renderer-Pass (F13), Split-Tone, und eine Palette pro Arc statt
einer globalen.

## 7. Der gemeinsame Nenner — sieben Regeln

1. **Dunkle oder neutrale Basis, ein heißer Akzent.** Solo Leveling: Schwarz + Cyan.
   NGNL: fast weiße Haut + Magenta/Cyan/Amber. SAO ist die Ausnahme mit gedämpfter
   Welt und reinem Cyan-HUD.
2. **Die UI ist diegetisch, farbcodiert und sparsam.** Nicht mehr UI, sondern *eine*
   UI-Schicht mit *einer* Farbrolle.
3. **Bloom/Halation ist der Schalter für „andere Welt".** In der Anime-Fotografie ist
   Glow ein Compositing-Schritt: hellen Bereich extrahieren, mehrfach blurren, addieren.
4. **Tiefenunschärfe trennt Ebenen.** Sie ist der billigste Weg, ein flaches Cutout in
   einen Raum zu setzen.
5. **Chromatische Aberration, Vignette und Flare sind Interpunktion, keine Tapete.**
   Ein bis zwei Frames, dann zurück.
6. **Ein Colour-Script pro Ort oder Arc.** Eine Dominante plus ein Akzent, Wechsel nur
   am Story-Beat.
7. **Graphisches Close-up als Interpunktion.** Es ändert die Informationsgröße, nicht
   nur den Ausschnitt.

## 8. Was mit unseren Mitteln geht — und was nicht

| Geht | Wie |
|---|---|
| Vertikaler Strip, Gutter, Impact-Panels | Eine hohe Leinwand, 720–800 px breit, Gutter-Presets, Scheibenexport |
| Diegetische UI | HTML/CSS/SVG-Overlay, 1 px Rand, 8–12 % Füllung, Scanlines, Tipp-Animation |
| Palette/LUT pro Arc | Ein LUT, max. 3 Farben pro Szene, ein Akzent für UI/Magie |
| Bloom/Halation | Bright-Pass 0,8, Blur 20–60 px, `screen` 20–40 % |
| Chromatische Aberration | R/B 0,2–0,5 % der Breite, 1–2 Frames |
| Rim-Light | Cutout duplizieren, 2–4 px versetzen, tönen, blurren, `screen` |
| Tiefenunschärfe | Pro Ebene ein Blur-Radius, Vorder/Mittel/Hintergrund getrennt |
| Partikel | Drei Lagen: langsam Staub, schnell Funken, weich Rauch |
| Muster | Gekachelte Textur in `overlay` 10–25 %, langsam driften |
| Speedlines, Impact-Frames | Radialer Generator, mit Noise maskiert, 1–2 Frames Invertierung |
| Close-up-Crops | Aus dem Store-Master (1140–1210 px) auf 200–400 %, leichter Drift |
| Silhouetten-Mengen | Flache schwarze Cutouts mit Glow-Kante; `extras/` liefert 8 Figuren |

| Geht nicht | Warum |
|---|---|
| Handgezeichnete Verkürzung und Pose-to-Pose-Action | Cutouts erfinden keine Anatomie |
| Konsistente Mehrfachansicht | Eine Pose ist eine Ansicht; Drehen zeigt fehlende Information |
| Schauspiel, Gewichtsverlagerung, Muskeldeformation | Braucht neue Zeichnungen, keine Layer-Transforms |
| Formfolgende Linienstärke | Prozedurale Linien folgen keiner Form |
| Handgezeichnete FX-Animation | Prozedur trifft die Silhouette, nicht die animatorische Form |
| Echte 3D-Kamerafahrt durch Architektur | 2D-Ebenen können nicht orbiten |
| Cel-Shading, das der Pose folgt | Licht ist eingebacken; neue Pose = neue Schattenform |

**Die Arbeitsregel daraus:** Baue den Look um das, was Cutouts gut können — Layout, UI,
Palette, Bloom, Rim, Partikel, Muster, Close-up-Crops. Nutze den vertikalen Scroll, um
Schnitte zu verstecken, die UI, um Bewegung zu tragen, Silhouetten für Mengen,
Impact-Frames für Action. Behandle handgezeichnete Action als teure Ausnahme.

## 9. Material zu den P0-Lücken

Die Reihenfolge steht in [Bestandsliste §6](bestandsliste-webnovel.md). Diese Tabelle
nennt nur, welche Referenz und welches Store-Material zu welcher Lücke gehört.

| Lücke | Referenz | Store-Material, das schon da ist |
|---|---|---|
| F26 Reader | Solo Leveling (Scroll als Uhr) | — (Hülle, keine Assets) |
| F1 Vertikaler Strip | Solo Leveling, WEBTOON-Handbook | — (Format) |
| F2 Posen-State-Machine | AoT (Reaktion schneiden), Demon Slayer (Stil-Token) | ≥ 24 Kombinationen je Hauptfigur |
| F5 Hintergrund-Kit | AoT (Tiefe), Solo Leveling (hohe Bühne) | 240 SVG, 27 JPG-Plates |
| F13 Effekt-Pass | Solo Leveling/NGNL (Bloom), AoT (Staub), Demon Slayer (Muster) | 16 Overlays (1024 oder 550) |
| F3 Gesichter | Demon Slayer (harte Schattenform), NGNL (Puppen-Auge) | Store-Close-ups als Zwischenschritt |
| F6 DOM-Text und System-UI | SAO (HUD nur POV), Solo Leveling (System-Fenster) | 7 Schriften, 1 Palette |
| F4 Bewegungs-Primitive | Solo Leveling (Impact), NGNL (gehaltenes Close-up) | — (Code) |

## 10. Quellen

Web-Recherche vom 2026-12-13. Die Zahlen zu Solo Levelings Kapitelformat stammen aus
einer Stichprobe, nicht aus einer Norm.

- Canmom, formale Analyse zu Solo Leveling: <https://canmom.art/crit/comics/solo-leveling>
- WEBTOON Creator's Resource Handbook (PDF): <https://webtoons-static.pstatic.net/creator101/en/pdf/Creators-Resource-Handbook-Updated.pdf>
- Curio, Design des System-Fensters: <https://designbycurio.com/learn/solo-leveling-system-window-2024>
- GamePro, UI-Wechsel in Solo Leveling: <https://www.gamepro.de/artikel/solo-leveling-veraendert-ui,3426403.html>
- VFX Voice, Shadow Army in 3D: <https://vfxvoice.com/maximizing-the-strength-of-anime-for-solo-leveling>
- Daedalus, Panel-Analyse: <https://daedalusproduction.com/why-solo-leveling-manga-panels-still-look-better-than-almost-everything-else-13o4>
- Animate Times, Interview Redice Studio: <https://www.animatetimes.com/news/details.php?id=1703820882>
- Autodesk AREA Japan, ufotable über Wasser-Atem und Ukiyo-e: <https://area.autodesk.jp/case/animation/kimetsu-01>
- Japan Forward, Interview MAPPA-Regie (AoT Final Season): <https://japan-forward.com/interview-attack-on-titan-director-reveals-secrets-behind-his-style-in-the-final-season>
- Sakuga Blog, AoT Season 2 Production Notes: <https://blog.sakugabooru.com/2017/04/13/attack-on-titan-season-2-production-notes-1-2>
- Otaku News, Interview WIT Studio: <https://www.otakunews.com/Article/2132/an-interview-with-wit-studio-the-company-behind-the-attack-on-titan-anime>
- Mediiia, visuelle Mittel in AoT (Dreipunkt, gekippte Rahmen, Speedlines): <https://mediiia.com/project/7532d43a8e2b4672ba760a4cc2b3531d>
- Journal ASDKVI, AoT Manga zu Anime (raue Linie, diagonales Layout): <https://journal.asdkvi.or.id/index.php/Abstrak/article/download/903/950/4384>
- Sakuga Blog, Interview SAO-Regie Tomohiko Ito: <https://blog.sakugabooru.com/2017/03/11/sword-art-online-director-interview-tomohiko-ito>
- Sakuga Blog, Interview SAO-Animationsregie Adachi/Kawakami: <https://blog.sakugabooru.com/2017/03/06/sword-art-online-chief-animation-directors-interview-shingo-adachi-tetsuya-kawakami>
- ANN, Interview SAO: Alicization DoP Kentaro Waki: <https://www.animenewsnetwork.com/interview/2019-01-09/sword-art-online-alicization-director-of-photography-kentaro-waki/.140449>
- CBR, NGNL und die gebrochene Farbregel: <https://www.cbr.com/no-game-no-life-director-rule-break>
- Kotaku, NGNL und die nicht-schwarzen Konturen: <https://kotaku.com/no-game-no-life-is-a-must-watch-for-any-gamer-1596865091>
- Crunchyroll, NGNL Light Novel gegen Anime: <https://www.crunchyroll.com/news/features/2016/11/28/feature-novel-vs-anime-no-game-no-life>
- Madhouse, Produktionsnotizen NGNL Zero: <https://madhouse.co.jp/special2/ngnlzero>
- animehack.jp, 色トレス (Linien in lokale Farbe auflösen): <https://animehack.jp/image/linecolorchange.html>
- Animestyle, Vorlesung zur Anime-Fotografie (Bloom, DOF, CA): <http://animestyle.jp/2016/03/07/9837> und <http://animestyle.jp/2016/03/15/9891>

## 11. Was unsicher ist

- **NGNLs exakte Palette.** Die Interviews sagen „vivid, saturated" und „Kamiyas
  Farbmuster"; die konkrete Benennung Magenta/Cyan/Amber stammt aus einer
  Design-Enzyklopädie, nicht von der Regie.
- **„Rim-Light" als benannte Technik.** Sie ist sichtbar, aber kein Interview nennt sie
  so. Der Mechanismus ist in der allgemeinen Anime-Fotografie belegt.
- **SAO pro Etage eine Farbe.** Belegt sind Biome und Stadt-Atmosphäre, kein
  Ein-Farben-pro-Etage-Gesetz.
- **NGNL „ganz ohne Konturen".** Genauer: farbige Konturen und selektiver Linienverlust.
- **Solo Levelings Panelmaße.** 720 px / ~12.000 px / ~65 Panels sind eine Stichprobe aus
  einem Kapitel; WEBTOON selbst nennt 800 px Breite und 1.280-px-Scheiben.
- **Einige NGNL-Notizen stammen vom Film Zero**, nicht von der TV-Serie. Sie passen zum
  Stil, sind aber nicht TV-spezifisch belegt.
