# Gate Null — Gesamtplan: Gaps, Dependencies, Konsistenz, Prompt-Vorgaben

Stand: 2026-12-20. Grundlage: Felix' Anordnungen (Sticker-Problem, Style
wiederverwendbar, Bausteine renderer-gerecht, Ambiente/Statisten/Atmosphäre,
roter Faden Begegnung, Charakter-Seiten implizit, Assets in den Store, nur
Renderer fertige Szenen, kein Asset zweimal pro Kapitel, Anker-Panels
S2 letzte zwei / S3 drittes / S4 zweites / S5 erstes+letztes), Sichtprüfung
Anker/Demo/Charakter-Seiten/ZERO/Beweis A+B, Writing-Analyse, Renderer-Analyse
Webkit-Factory (lokal `058a717`, remote `8a3784f`).

Kernsatz: **Generierung ist ohne Limit verfügbar, Konsistenz ist das Problem.**
Der Plan löst nicht „mehr Bilder“, sondern: ein Bild statt Sticker, dieselbe
Figur in jedem Panel, jede Schicht einzeln austauschbar, Abnahme statt Hoffnung.

---

## 1. Befund in einem Absatz

Die Anker-Panels funktionieren, weil Figur, Raum, Licht, Requisiten und
Statisten aus einem Bildgedanken stammen: Shinon abends am Fenster (warm gegen
kühl, Katze als Zeuge), Vannon am PC (Lampe modelliert Gesicht und Tisch),
Küche Shinon+Lhytaria (gespiegelte Haltung, Blick auf gemeinsamen Punkt),
Halle (Macht als Größenverhältnis), nasse Gasse (Statisten als Maßstab),
leere Straße (Leere als Cliffhanger). Die Sticker-Panels scheitern nicht an
Kanten, sondern an Geometrie: kein Boden, falsche Augenhöhe, Licht von woanders,
Blick zum Leser statt zueinander, Maßstabssprünge, schwebende Props.
Blending (Grain, Farbwaschung, Federung) vereinheitlicht Oberfläche, erfindet
aber keine räumliche Beziehung. Beweis-Seiten A/B belegen das unfreiwillig.
Demo-Seiten belegen die Gegenrichtung: Vollszenen mit Statisten tragen, haben
aber Gesichts-/Proportionsdrift und Weltdrift (barocke Halle gegen moderne Welt).

Der Webkit-Renderer ist ein deterministischer Schicht-Composer, kein Generator
(`README.md`: keine neuen Figuren/Perspektiven/Ausdrücke). Er kann schon:
Layer-Grammatik `ext→room→opening→prop/figure` mit Fußlinien-Depth
(`chapter01/v2/layer-stack.mjs`, `depth.mjs`), Fenster-Stanzung als echte
Schicht (`composer-layers.mjs:drawRoomLayer`, `greenscreen.mjs:glassMask`),
Matte-Finish (heller Saum 23,9 %→0,1 %, `matte-finish.mjs`), Edge-Blend nur in
der Übergangszone (`edge-blend.mjs`), Kontaktschatten aus Ortslicht
(`contact-shadow.mjs`), Rim/Tint (`effects.mjs`), globales Finish mit Seed
(`story/render/shader.mjs`), fail-closed Gates (Layout-Guard, Depth-Gate,
Quality-Gate, Usage-Caps, Golden-Hashes, `docs/quality-gates.md`).
Er kann nicht: Relighting/Farbtemperatur pro Figur, projizierte Schatten,
Tiefen-Blur/Fog im Composer, Bildschirm perspektivisch auf Monitor-Viereck,
Statisten als eigene Rolle im Gate-System, Pose/Winkel/Gaze herstellen.
Produktions-Cast ist 4×3=12, `gaze` fehlt im Katalog (204 Einträge leer),
Winkel-Lücken 139 / Umgebung 66 / Situation 42 (`docs/gap-queue.md`).

Writing: Die Begegnung (20 Panels) trägt den roten Faden implizit und ist die
stärkste Fassung. Bible/Kapitel 1 (Rang, Klasse, System-Fenster, Serverraum)
und Webkit-Storyboard (Orchestratorin, Edit-Terminal, Test) sind eine zweite,
explizite Geschichte daneben. Es fehlt die Entscheidung: ein Einstieg.
Charakter-Seiten zeigen Druckentscheidungen, aber kaum Alltag/Freundschaft/
Vaterkonflikt, alle in derselben Pointe-Stimme. Der Begegnung fehlt der
Panel-Contract (Kamera, Licht, Fußlinie, Blickachse, Layer, Prop-Zustand,
Blasenbox, Asset-ID, Transition je Panel) — sie ist Prosa mit Nummern.

---

## 2. Gap-Register mit Dependencies

Reihenfolge ist Dependency-Reihenfolge. Nichts späteres heilt ein offenes
früheres Gap; es kaschiert es nur.

### G0 Entscheidung: ein Einstieg, eine Welt (blockiert alles Writing)
- Begegnung = Kapitel 1/Prolog, Serverraum danach. Oder umgekehrt. Nicht beide.
- Bible trennen: Welt/Figuren implizit vs. Produktions-Abbildung explizit.
  Vex: Vater, mehr Budget (roter Faden) — nicht Rang-S-Inspektorin.
  Vo-Verwandtschaft zeigen, Lillith/Jenova-Auftritt terminieren.
- Halle-Architektur: modern-technologisch (Anker S4P2), nicht barock (Demo).
- Dependency: keine Technik. Nur Felix-Wort. Ohne G0 generiert jede Szene
  möglicherweise die falsche Geschichte.

### G1 Identität: Designblätter je Figur (blockiert jede Generierung)
Befund Drift: Shinon Dutt/Gesicht/Kleidung/Schuhe/Proportion wechseln;
Vannon Haarfarbe/Stoppeln/Shirt/Jacke/Schuhe/Alter; Lhytaria zwei Gesichter
(Anzug glatt vs. Küche wellig), vier Kleidungen; Lillith nur auf eigener Seite
belegt, Violett-Kollision mit Lhytaria; Jenova keine sichtbare Figur;
Vex keine Anker-Szene.
Schließung: Je Figur ein Designblatt als Store-Referenz (`references/`):
Gesichts-/Augenform, Haararchitektur, Standard- + Privat-Kleidung, Schuhwerk,
Proportion (Köpfe), Größenverhältnis zueinander, Farbidentität
(Shinon Silber/Türkis, Vannon Braun/Bernstein, Lhytaria Dunkel/Violett,
Lillith Magenta). Jenova: Gestalt oder formale Abwesenheits-Regel mit
wiederkehrendem Zeichen (Reflexion ohne Körper, fehlender Schatten, Objekt
falsch stehend). Vex: erst Anker-Szene, dann Blatt.
Dependency: G0. Liefert Referenzbilder für jede Generierung (Pflicht, s. §4).

### G2 Perspektive/Kamera (größtes Sticker-Gap)
Cutout frontal + Raum mit Fluchtpunkt = Sticker, egal wie weich.
Schließung: Panel-Contract legt Kamera fest (Distanz, Winkel, Augenhöhe,
Brennweite, 180°-Achse). Dialoge als gemeinsame Szene generieren (beide
Figuren, Blickachse, Überschneidung, gemeinsames Licht). Cutouts nur für
grafische Büsten an der Panelkante ohne Bodenbehauptung oder wenn Fußlinie,
Augenhöhe, Licht exakt zur Platte passen. Winkel-Assets (profile/back/tq)
nach `docs/gap-queue.md` priorisiert füllen, Spiegel zählt nie als Winkel.
Dependency: G1 (Referenz), Panel-Contract (G7).

### G3 Licht (zweites Sticker-Gap)
Jede Quelle eigenes Licht; Tint/Rim im Renderer ist flach, kein Lichtmodell.
Schließung: Pro Panel eine dominante Lichtquelle mit Richtung/Farbtemperatur
im Contract; Generierung mit gleicher Lichtangabe; Schatten aus der Szene.
Renderer-Erweiterung (später, optional): Farbtemperatur-Match pro Figur an
Platte, projizierte Silhouette statt Schatten-Ellipse, Screen-Licht-Spill.
Blending-Parameter bleiben wie in `design-system/STYLE.md` (Feather 2,2,
Wrap 0,38, Grain 7, Vignette 0,34; stärker = geisterhaft).
Dependency: G2. Ohne Lichtangabe ist Farbangleichung Raten.

### G4 Maßstab/Boden/Props
Figuren schweben, Props riesig/schwebend (Funkgerät, Klemmbrett, Armband,
Karte, Schlüssel). Schließung: Fußlinie + Horizont + Referenzmaß (Tür/Tisch/
Stuhl) je Panel; Depth-Gate ±1,5 px existiert; Prop-Regel: Wer hält es?
Worauf liegt es? Größe zur Hand? Keine Antwort = kein Prop. Vordergrund-
Verdeckung als Tiefenbeweis einplanen.
Dependency: G2, G3.

### G5 Hintergrund/Ambiente/Statisten
Büro-Platten hell/leer gegen Anker dunkel/bewohnt; 513 keep-Assets, wenige
anker-nahe Platten; Orte der Begegnung (Zentrale, beide Wohnungen, Küche,
Dach, Halle, Flur, Gasse, Tisch der drei) fehlen in `cast-places.md`;
`world.places` totes Vokabular mit stillem Fallback (fail-closed-Verstoß).
Schließung: Platten gezielt nach Anker-Szenen, leer + bewohnt als Varianten,
eine Weitplatte pro Ort + Crop + Zustände (dawn/dusk/rain/fog/aftermath,
`scripts/place-state.mjs`) in den Store statt `out/`. Statisten als eigene
Rolle/Familie im Gate-System (heute: `usage.mjs` wirft bei unbekanntem
Cutout, Guard `actor-unmapped`), mit Tiefen-Scale/Blur/Desaturate; Statisten
mit Kontrastfunktion (Kollegen arbeiten/Shinon leer; Publikum klatscht/
Lhytaria nicht), keine Checklisten-Statisten ohne Folge.
Zwei Hintergrund-Wahrheiten zusammenführen: Raster-Stack vs. SVG-Masken-Kit
(`story/backgrounds/`, 10 Orte × 4 Ansichten, nicht verdrahtet).
Dependency: G1 (Maßstab), Store-Zugang (G9).

### G6 Bildschirm-Inhalt und Fenster-außen als Schichten
Fenster: funktioniert (Stanzung), aber Rahmen 18–25 px daneben, keine
Glas-Reflexion/Tönung im Raster-Stack. Bildschirm: `terminal`/`diagram` sind
prozedurale Rechtecke, keine Stack-Rolle, keine Perspektiv-Verzerrung, kein
Clip auf Scheibenmaske, kein Licht-Spill, nicht im Layout-Record (kann
ungeprüft Gesicht verdecken).
Schließung: Neue Stack-Rollen `screen` (Viereck + Maske + Inhalt als eigene
Schicht: Karte/Liste/Terminal) und `glass` (Reflexion/Tönung über opening);
Inhalte als Bausteine generieren/schneiden (§5 Templates), Renderer legt sie
perspektivisch ein. Layout-Record-Pflicht für alle Text-/Screen-Layer.
Dependency: Renderer-Arbeit, keine Generierung nötig für den Anfang
(prozedurale Inhalte reichen), Inhalte danach austauschbar.

### G7 Workflow/Panel-Contract (macht alles andere prüfbar)
Heute: rendern, dann prüfen. Soll: Contract → Generierung/Bausteine →
Renderer → Abnahme gegen Anker → Registry.
Contract je Panel (Schema aus `chapter01/v2/intro/storyboard.csv` übernehmen,
Inhalt universumseitig): Kamera, Lichtquelle/-richtung/-temperatur, Fußlinie/
Boden, Blickachsen, Positionen/Skala/Layer (Vorder/Mittel/Hintergrund),
Statistenanzahl+Blur, Prop-Zustand+Kontinuität (Lampe kaputt→leuchtet,
Serviette Skizze→Rückseite, Blatt gefaltet→offen unsichtbar), Blasenboxen+
Gesichtsboxen, Asset-IDs, Transition, Tageszeit. Asset-Regel präzisieren:
max 1× gilt für Datei/Pose pro Kapitel, nicht für Figur/Prop-Identität
(Kontinuität braucht Lampe/Serviette/Blatt wiederkehrend, aber nie dieselbe
Datei zweimal). Anker-Referenzen auf aktuelle Panelnummern korrigieren.
Dependency: G0. Blockiert reproduzierbare Abnahme.

### G8 Writing-Lücken (unabhängig von Technik, blockiert Szenenwahl)
- Lhytaria-Zwiespalt braucht Versuchung: Sie braucht Leute/Zeit/Ort, Vater
  könnte liefern; nur Ablehnung ist kein Zwiespalt. Angebot mit Inhalt/
  Adressat/Frist, sonst Ablehnung ohne Kosten.
- Große Idee: Frist/Hindernis/Einsatz ohne Auflösung, sonst MacGuffin.
- Panel 17→18 zweite Begegnung (Wendepunkt) fehlt räumlich; Lampe braucht
  Fehlversuch/Preis; Panel 20 Innen/Außen als zwei Blickpunkte trennen
  (Fenster/Reflex/Split); Orte 13→14→15 mit Zeit/Anlass.
- Pointe-Dichte senken: banale/unfertige Zeilen, Thesen-Dialog streichen wo
  Bild zeigt (Panel 12/16/19), Gedanken nur für Unsichtbares.
- Schluss entzerren: Reaktionspanels nach 15/17/19 innerhalb 20 Panels,
  Anfang ggf. kürzen. Charakter-Seiten: Alltag/Macken/Freundschaft ergänzen,
  Vex/Vo-Seiten, Stimmen differenzieren.
Dependency: G0. Liefert Szenenliste für G2–G5.

### G9 Store-Zugang und Asset-Pipeline (Blocker)
Assets gehören in `factory-assets` (Familien, `index/assets.json`, sha256,
Lizenz, Status keep/prototype/candidate; Prototypen `proto-<area>-<slug>`,
nie in Webkit-Repo, `AGENTS.md`). Binär-Push braucht GitHub-Token (Secure
Vault, Fine-grained, nur factory-assets + Webkit-Factory) — offen.
284 sicher löschbare Alt-Assets + 11 Runtime-Assets umverdrahten + 2
Stairwell-Platten (wiederherstellen vs. umverdrahten, Felix-Entscheidung
offen) hängen am selben Zugang. Bis dahin: Store-Pakete lokal vorbereiten
(Index-Fragment, sha256, Push-Script), Texte/Manifeste nach Webkit pushen,
kein Binär-Push behaupten.
Dependency: Felix Token. Blockiert G5-Abschluss, nicht G0–G4/G7/G8.

### G10 Dependencies Technik (was fehlt, was reicht)
Vorhanden: Node ≥24, `sharp`, `@napi-rs/canvas` (Skia), `pdf-lib` — exakt
drei Runtime-Dependencies, keine Dev-Dependencies (`package.json`).
Python-Venv: OpenCV-headless 5.1, PIL, numpy; skia-python installiert, aber
`libEGL.so.1` fehlt (Chromium-Stub ohne eglQueryString, apt ohne Quellen) —
Blocker, aber nicht kritisch: Canvas im Node-Stack ist bereits Skia.
Fehlend: rembg/ML-Matting (Freistellung heute Matte-Finish + Greenscreen-Key),
DWPose/ControlNet/ComfyUI (keine Pose-Schätzung/Generierung in Runtime).
Bewertung: Für den Plan nicht nötig. Generierung läuft extern ohne Limit mit
Referenzbildern; Schneiden/Blending können OpenCV/PIL + sharp/Canvas.
rembg nur falls Haar-Freistellung messbar scheitert; DWPose/ControlNet nur
falls Pose-Wiederholung derselben Figur über viele Panels nötig wird und
Referenz-Generierung die Pose nicht trifft. Keine neue Dependency ohne
gemessenen Fehlschlag (Abhängigkeitsarmer Kern).

---

## 3. Technische Möglichkeiten, ehrlich sortiert

1. **Vollszene generieren, Bausteine daraus schneiden, Renderer komponiert.**
   Felix-Regel: fertig generiert ist nicht das Ergebnis. Szene ist Referenz
   und Asset-Quelle: Platte, Figuren, Statisten, Props, Fenster, Bildschirm
   als Bausteine in den Store, Renderer baut die Seite mit Text/Boxen/FX.
   Vorteil: Geometrie/Licht/Boden stimmen aus einem Bildgedanken.
   Risiko: Schnitt aus Szene verliert Verdeckung; deshalb Bausteine zusätzlich
   als Sheets generieren (gleiche Licht-/Kameraangabe), Szene bleibt Abnahme.
2. **Sheet-Generierung + Schnitt:** Cutout-/Prop-/Statisten-Sheets auf
   einfarbigem Grund, Kontur-Schnitt (OpenCV), transparente PNGs, Anker unten
   Mitte, Manifest mit Maßen/sha256. Funktioniert für Props/Büsten/Statisten,
   scheitert als Ganzkörper im perspektivischen Raum (G2).
3. **Renderer-Schichten:** Hintergrund, Fenster-außen (Stanzung existiert),
   Bildschirm-Inhalt (G6 neu), Statisten, Figuren, Props, FX (Regen/Glow/
   Speedlines deterministisch per Seed), Boxen/Schrift parametrisch aus Tokens
   (5 Boxen-Typen, keine sechste). Seiten sind Daten (JSON), kein Code.
4. **Blending als Finish, nicht als Rettung:** Saum-Erosion, Federung,
   LAB-Angleichung, Licht-Wrap, Kontaktschatten, Tiefen-Blur, Grain/Vignette.
   Reihenfolge: Geometrie → Licht → Farbe → Korn. Umgekehrt bleibt Sticker.
5. **Gates als Abnahme:** Layout-Guard, Depth-Gate, Quality-Gate, Usage-Caps,
   Registry max 1×, Blasen-Gesichts-Check, Prop-Boden-Pflicht, Bonus max 1×
   markiert, Golden-Hashes, Sichtprüfung in Lesegröße. Neu: Konsistenz-Check
   gegen Designblatt (Haar/Augen/Kleidung/Proportion als Checkliste, später
   messbar), Anker-Vergleich je Paneltyp.
6. **Nicht bauen:** zweiter Renderer in Python neben Node-Composer (kein
   zweiter Kernel; Python nur Schnitt/Vorbereitung), ML-Matting/Pose ohne
   Fehlschlag-Beleg, neue Layouts ohne Story-Bedarf (39 existieren).

---

## 4. Konsistenz-Strategie

1. **Referenz-Pflicht:** Jede Generierung bekommt Designblatt/Referenzbild der
   Figur plus Anker-Panel des Paneltyps. Ohne Referenz kein Asset.
2. **Style-Tokens als einzige Quelle:** Linie sauber/geschlossen/dunkel,
   Cel-Shading zwei Stufen, Manhwa-Proportion, Palette je Tageszeit
   (morgen/tag/abend/nacht, ein Panel = eine Tageszeit), dunkel/gedämpft,
   eine dominante Lichtquelle, eine warme Lichtinsel gegen kühlen Rest.
   Tokens in `design-system/schriften/tokens.json`, Renderer liest nur dort.
3. **Zustände statt Drift:** Dienst/Privat/Außen je Figur festgelegt;
   Abweichung nur als sichtbare Szenenentscheidung im Contract.
4. **Neu generieren statt kleben:** Drift (Gesicht, Haar, Kleidung, Welt)
   wird nicht per Blending repariert. Asset verworfen, Prompt mit Referenz
   wiederholt. Generierung ist ohne Limit, Abnahme ist die knappe Ressource.
5. **Abnahme-Checkliste je Panel:** Boden/Fußlinie? Augenhöhe? Lichtrichtung
   wie Contract? Blickachse? Maßstab zu Tür/Tisch/Statisten? Verdeckung?
   Prop verankert? Figur = Designblatt? Tageszeit eindeutig? Blase frei von
   Gesicht/Hand/Prop? Asset neu im Kapitel? Bonus markiert (max 1)?
   Ein Nein = kein Keep.
6. **Status ehrlich:** candidate → keep nur nach Checkliste + Sichtprüfung;
   prototype bleibt prototype; removed/unknown nie Erfolg.

---

## 5. Prompt-Vorgaben (kopierbare Templates)

Gemeinsamer Artstyle-Block (immer, außer Bonus):
`Anime Manhwa, malerische Vollszene, saubere geschlossene dunkle Linien,
Cel-Shading zwei Stufen, dunkle gedämpfte Palette, eine dominante
Lichtquelle, warmes Licht gegen kühlen Rest, Figuren in Szene integriert
(Profil/Nähe/Bewegung/Rücken), nie frontal posierend, Ambiente mit
bewohnten Details, Statisten als Maßstab, kein Text, keine Sprechblasen,
keine Schriftzeichen.`
Negativ-Block (immer):
`kein Chibi, kein Skizzenlook, kein Fotorealismus, keine frontalen
Katalogposen, keine schwebenden Objekte, keine leere Bühne, kein weißer
Saum, keine zusätzlichen Finger, keine Texttafeln mit lesbarer Schrift.`
Figuren-Block (je Figur aus Designblatt, Beispiel Shinon):
`Shinon: silbernes Haar im hohen Dutt, blaue Augen, schwarze Jacke hoher
Kragen mit Türkis-Piping, Dienstkleidung [oder: heller Pullover zuhause],
Proportion 7,5 Köpfe, Referenzbild beigefügt, gleiche Person wie Referenz.`
Licht/Kamera/Maßstab (je Panel aus Contract, nie weglassen):
`Kamera: [wide/medium/close/insert], Augenhöhe [x], Blickachse [wer→wen];
Licht: [Quelle] von [Richtung], [warm/kalt], Schatten fallen [Richtung];
Boden: [Fläche], Fußlinie sichtbar, Maßstab an [Tür/Tisch/Stuhl],
Vordergrund-Verdeckung durch [Objekt].`

### T1 Szene (Referenz + Asset-Quelle)
Artstyle + Figuren + Licht/Kamera/Maßstab + Handlung in einem Satz +
Statisten mit eigener Tätigkeit + Ambiente-Details (3, nicht 30).
Beispiel Gerüst: `[Ort, Tageszeit]. [Figur] [Handlung/Haltung].
[Statisten tun X, ohne auf Figur zu reagieren]. [Prop verankert: liegt auf/
wird gehalten]. Stimmung: [ein Wort].`

### T2 Hintergrund-Platte leer
`Leerer Raum, keine Personen, [Ort], Fenster [Position] mit Blick auf
[außen], Bodenebene und Fluchtpunkt klar, Möbel als Maßstab, Licht [Quelle/
Richtung], dunkel gedämpft, Platz für Figuren links/rechts lassen
(Negativraum für Boxen).` Plus Variante bewohnt: Statisten klein/angeschnitten,
unscharf gedacht, keine Hauptfigur.

### T3 Cutout-Sheet (nur Büste/Close-up/Prop-Logik)
`[Figur-Block], drei Posen nebeneinander auf einfarbigem Hintergrund:
[Pose1], [Pose2], [Pose3], Ganzkörper nur wenn Bodenlinie markiert,
gleiches Licht von [Richtung], saubere Kontur zum Ausschneiden.`
Warnung im Template: Ganzkörper-Sheet ersetzt keine Szene (G2).

### T4 Statisten-Sheet
`[n] Nebenfiguren, [Berufe/Alltag], unterschiedliche Tiefen gedanklich
(groß angeschnitten / klein fern), neutrale Kleidung gedämpft, keine
Blickkontakt zur Kamera, einfarbiger Hintergrund, gleiches Licht.`

### T5 Prop-Sheet
`Einzelne Objekte nebeneinander auf einfarbigem Hintergrund: [Liste],
jedes mit Schattenseite unten, Größe relativ zu einer Hand angedeutet,
keine schwebende Präsentation, Material [x].`

### T6 Fenster-außen
`Blick aus Fenster: [Stadt/Regen/Morgen/Nacht], keine Innenräume, keine
Personen nah, Lichter sparsam, ein Akzentlicht, als Schicht hinter
Fensterrahmen legbar, Ränder dunkel auslaufend.`

### T7 Bildschirm-Inhalt
`Bildschirmfläche frontal, Inhalt: [Karte/Liste/Terminal] als grafische
Fläche, keine lesbaren Sätze, Linien/Blöcke/Punkte, dunkler Grund,
[cyan/amber] Akzent, Rand als Gerätebezel denkbar, zum Einlegen in
Monitor-Viereck.`

### T8 FX-Schicht
`Transparenter Effekt auf einfarbigem Hintergrund: [Regen/Glow/Speedlines/
Partikel], Richtung [x], Dichte [sparsam], keine Figuren, zum Überlagern.`
Renderer-FX (Seed) bevorzugen, generiertes FX nur wenn Form zählt.

### T9 Bonus-Panel (einziges Stil-Abweichen, markiert)
`Bewusster Stilbruch: [Chibi/Skizze/Poster], [Figur erkennbar an Haar/
Farbe], Markierung BONUS wird vom Renderer gesetzt, zählt nicht als
Stil-Referenz, max einmal pro Kapitel.`

Jedes Template-Ergebnis: Referenzbild + Anker + Contract-Werte im
Asset-Manifest speichern (Prompt, Referenz, Status candidate, sha256),
damit Konsistenz reproduzierbar statt erinnerungsabhängig ist.

---

## 6. Reihenfolge der Umsetzung

1. G0 Entscheidung + G8 Writing-Schärfung (kein Code, keine Generierung).
2. G7 Panel-Contract für Begegnung 20 Panels (Daten, Schema aus Storyboard).
3. G1 Designblätter Shinon/Vannon/Lhytaria, Anker-Szene Vex, Jenova-Regel,
   Lillith-Szenentest.
4. Platten + Statisten + Props nach Templates T2/T4/T5 für Begegnungs-Orte,
   Store-Pakete lokal (G9-Blocker sichtbar), Schnitt + Manifeste.
5. Renderer: Statisten-Rolle, Screen-/Glass-Schichten (G5/G6), Konsistenz-
   Checkliste als Gate-Report, Anker-Vergleich.
6. Begegnung als Renderer-Seiten aus Bausteinen, Abnahme je Panel gegen
   Checkliste, Sichtprüfung Lesegröße, Registry-Statistik.
7. Charakter-Seiten neu: typische Handlung + Umgebung + Reaktionsszene statt
   Ganzkörper vor Platte; Vex/Vo ergänzen.
8. Store-Batch sobald Token: Assets pushen, Index, 284 Alt-Assets löschen,
   11 Runtime-Assets umverdrahten, Stairwell-Entscheidung, Render-Check.
9. Erst danach Kapitel 1 Serverraum als Folgekapitel, Winkel-Queue priorisiert.

Erfolg heißt: Seite liest sich als ein Bild, Figuren sind dieselben Personen,
Welt ist bewohnt, kein Asset wiederholt, jede Schicht austauschbar, Abnahme
mit Beleg. Nicht Erfolg: mehr Panels, grüne Tests allein, generierte Szene
als fertige Seite verkauft.

---

## 7. Externe Gap-Analyse (ChatGPT, von Felix eingefügt) — kritisch integriert

Geprüft gegen Repo, nicht übernommen weil es gut klingt.

### 7.1 Verifiziert / übernommen
- **Architektur nicht ersetzen.** Composer ist mechanischer Schicht-Renderer
  (`chapter01/v2/composer.mjs`, `composer-layers.mjs`), Cast-Matrix 4×3
  (`cast.mjs`, `cast-matrix.mjs`), Gates existieren (`layout-guard.mjs`,
  `depth-gate.mjs`, `quality-gate.mjs`, `usage.mjs`, Golden). Dependencies
  exakt `@napi-rs/canvas`, `sharp`, `pdf-lib` (`package.json`). Storyboard
  hat 31 Spalten inkl. Kamera/Gaze/Eyeline/Layer (`intro/storyboard.csv`).
  Konsequenz: erweitern, kein zweiter Kernel, keine neue Runtime.
- **Asset-Type vor Prompt.** Erst Typ entscheiden, dann Prompt-Template:
  `scene-reference` (Abnahme, nie fertige Seite), `plate-empty`,
  `plate-inhabited`, `cutout-bust`, `cutout-full` (nur mit Bodenbeweis),
  `extra` (Statist), `prop`, `window-outside`, `screen-content`, `fx`,
  `bonus`. Typ steht im Manifest, Renderer validiert Typ gegen Layer-Rolle.
- **Character Master statt Designblatt lose.** Je Figur ein Master-Paket im
  Store `references/<figur>/`: Front/Profil/Rücken, Gesicht, Haar, Standard-/
  Privat-Kleidung, Schuhe, Proportion, Farbwerte, Negativ-Liste (was nie).
  Jede Generierung referenziert Master-ID + Version. Drift = neue Version
  oder Verwerfen, nie stilles Mischen.
- **Materialprofile.** Je Schichttyp feste Behandlung: Platte (Grade,
  Tiefen-Blur), Figur (Matte, Federung, Licht-Wrap, Kontaktschatten),
  Statist (Blur/Desaturate/Alpha), Prop (Bodenpflicht), Glas (Reflexion/
  Tönung), Screen (Emission, Spill), FX (Seed, Dichte). Profil als Daten,
  nicht als Handparameter je Panel.
- **Layer-Typen Fenster/Bildschirm.** `opening`/`room`-Stanzung existiert
  (`composer-layers.mjs:drawRoomLayer`, `greenscreen.mjs:glassMask`); neu:
  `glass` darüber, `screen` mit Viereck+Maske+Inhalt+Spill, beide im
  Layout-Record pflichtig (heute Terminal-Blindfleck).
- **Panel-Contract-Erweiterung.** Storyboard-Spalten plus: asset-type,
  master-ref+version, material-profile, light-source/dir/temp, floor-line,
  scale-reference, occlusion, prop-anchor, bubble-box/face-box, registry-id.
- **Visual Acceptance Gate.** Checkliste §4 als Gate-Report je Panel,
  Sichtprüfung Lesegröße, Anker-Vergleich, fail-closed: ein Nein = kein Keep.
  Ergänzt bestehende Gates, ersetzt sie nicht.
- **ZERO nicht still umschreiben.** ZERO/Abnahme sind Golden/Fixture
  (`story-zero.mjs`, `story-abnahme01.mjs`); Begegnung/Gate Null ist neue
  Erzählung mit eigenem Contract, eigenen Orten, eigenem Cast-Stand.
  Funktionslabels aus Storyboard (Orchestratorin, Edit-Terminal) bleiben
  Produktions-Abbildung, nicht Welt.

### 7.2 Fehler / nicht übernommen
- **Eingefügte Charakterbilder sind fremde Stock-Bilder, nicht unsere
  Figuren.** Sie sind keine Shinon/Vannon/Lhytaria-Referenz, kein Master,
  kein Store-Asset, keine Stil-Abnahme. Höchstens Kompositions-Idee ohne
  Identitätswert. Wer sie als Referenz benutzt, generiert fremde Personen
  konsistent — das Gegenteil des Ziels.
- Behauptungen ohne Repo-Beleg (neue Tools, ML-Pflicht, Renderer ersetzen)
  werden nicht übernommen; Dependency nur nach gemessenem Fehlschlag (§G10).
- „Mehr Blending“ als Hauptlösung ist widerlegt (Beweis A/B): Geometrie
  zuerst, Finish zuletzt.

---

## 8. Umsetzungsplanung — Arbeitspakete

Regel: **Keine Massenproduktion vor Referenz-Abnahme.** Erst zwei Referenz-
Panels bestehen das Visual Acceptance Gate, dann wird skaliert.
Aufwand grob in Arbeitseinheiten (AE = ein fokussierter Block), keine Termine.

### Referenz-Workflow zuerst (AP-R)
Ziel: Shinon in der Zentrale (Anker S2-Abend + Demo-Zentrale als Referenz,
nicht als fertige Seite) und Vannon in der Werkstatt (Anker S2-PC / Gasse).
Braucht in dieser Reihenfolge:
1. G0-Entscheidung + Contract für genau diese zwei Panels (AP-1, AP-2).
2. Character Master Shinon + Vannon v1 (AP-3), nur diese zwei Figuren.
3. Asset-Types + Materialprofile als Daten (AP-4).
4. Bausteine: Platte Zentrale leer/bewohnt, Platte Werkstatt, Statisten,
   Props (Lampe, Liste, Funk), Fenster-außen, Screen-Inhalt (AP-5).
5. Renderer-Erweiterung nur soweit Referenz sie braucht: extra-Rolle,
   screen/glass minimal, Gate-Report (AP-6).
6. Render + Abnahme gegen Anker, iterieren bis Gate grün (AP-7).
Erst danach: Lhytaria/Vex/Jenova/Lillith, restliche 18 Panels, Charakter-Seiten.

### AP-1 Entscheidung und Erzähl-Contract [0,5 AE, keine Dependencies]
Dateien: `docs/gate-null/bible.md` (trennen Welt/Abbildung), neuer Contract
`docs/gate-null/begegnung-contract.md`. Abnahme: ein Einstieg benannt, Vex/Vo/
Lillith/Jenova geklärt, ZERO unangetastet vermerkt.

### AP-2 Panel-Contract Schema + Begegnung-Daten [1 AE, braucht AP-1]
Dateien: Schema-Erweiterung an `story/schema.mjs`/`story/contract.mjs` prüfen,
Daten als `docs/gate-null/begegnung-panels.json` (20 Panels, Felder §7.1),
Validierung fail-closed. Abnahme: alle 20 Panels vollständig, fehlendes Feld
= Fehler, Anker-Nummern korrigiert.

### AP-3 Character Master Shinon/Vannon [1–2 AE, braucht AP-1]
Store-Paket lokal `references/shinon/`, `references/vannon/` (Master-Bilder
generiert mit Referenz, Manifest, Version, Negativ-Liste), Text/Manifest nach
Webkit, Binär in Store sobald Token (G9). Abnahme: Sichtprüfung gegen Anker,
Drift-Liste leer oder begründet.

### AP-4 Asset-Types + Materialprofile [1 AE, braucht AP-2]
Dateien: `chapter01/v2/visual-assets.mjs` erweitern (Typen/Profile als Daten),
`layer-stack.mjs` Rollenvalidierung, Tests daneben. Abnahme: falscher Typ in
falscher Rolle wirft, Profile deterministisch, `npm test` grün.

### AP-5 Referenz-Bausteine generieren/schneiden [2 AE, braucht AP-3, AP-4]
Templates T1–T8 (§5), Schnitt OpenCV/PIL, Manifeste mit Prompt/Master-Ref/
sha256/Status candidate, Store-Paket lokal. Abnahme: Checkliste je Baustein,
kein Baustein zweimal, Props verankert.

### AP-6 Renderer minimal erweitern [2 AE, braucht AP-4]
Module: `composer-layers.mjs` (screen/glass/extra), `layer-stack.mjs`
(Rollen), `usage.mjs` (extra statt actor-unmapped), `layout-guard.mjs`
(Screen/Text im Record), `quality-gate.mjs` (Visual-Acceptance-Report),
Tests je Modul. Abnahme: Referenz-Panels rendern deterministisch,
Gates melden Verstöße, keine Regression Golden/ZERO.

### AP-7 Referenz-Abnahme [1 AE, braucht AP-5, AP-6]
Zwei Panels rendern, Sichtprüfung Lesegröße gegen Anker, Gate-Report,
Registry-Statistik. Abnahme: beide Panels ein Bild statt Sticker, Figuren =
Master, Welt bewohnt. **Bei Rot: Ursache in AP-2..6 fixen, nicht skalieren.**

### AP-8 Skalierung Begegnung [3–4 AE, braucht AP-7 grün]
Master Lhytaria, Anker Vex, Jenova-Regel, Lillith-Test; restliche Orte/
Statisten/Props; 20 Panels rendern; Charakter-Seiten neu. Abnahme je Panel
wie AP-7, Kapitel-Registry max 1× je Datei/Pose.

### AP-9 Store-Batch [1 AE, braucht Token, parallel zu AP-5..8 vorbereitet]
factory-assets: Assets + Index, 284 Alt-Assets löschen, 11 Runtime-Assets
umverdrahten, Stairwell-Entscheidung, `store:check` + Render-Check.
Abnahme: Index/sha256 stimmen, ZERO rendert, kein stiller Fallback.

### AP-10 Folgekapitel/Winkel-Queue [später, braucht AP-8]
Serverraum als Folgekapitel eigener Contract, Winkel-Lücken priorisiert
(profile/back vor Emotionen), Orte in Store. Keine Massenproduktion ohne
Panel-Bedarf aus Contract.
