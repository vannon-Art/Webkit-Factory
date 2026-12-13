# Bestandsliste — was da ist und was für einen dynamischen Web-Novel fehlt

Nachtrag (Store-Migration): die 11 Cast-Cutouts, 12 Rohquellen, der Cast-Kontaktbogen und 4 Platten, die hier noch als Repo-Dateien stehen, liegen jetzt im Store und sind aus dem Repo entfernt. Gemessener Ist-Stand statt Zitat: `docs/store-inventory.json` (`npm run store:inventory`), Lücken in `docs/store-gaps.md`.

Stand: 2026-12-13. Basis `Webkit-Factory` @ `f208260`, Store `factory-assets` @ `main`
(letzter Push 2026-12-10). Jede Zahl kommt aus einem Befehl oder einer gelesenen Datei;
die Belege stehen in §8.

## 0. Urteil

**Das Material ist nicht das Problem. Die Verdrahtung ist es.**

Im Store liegen bei den drei geprüften Hauptfiguren mindestens 24 Posen-Emotions-
Kombinationen je Figur, dazu 27 Hintergrund-Plates mit Tageszeit- und Wettervarianten,
16 Effekt-Overlays, 3 Requisiten, 8 Nebenfiguren und 8 Schriften mit SPDX-Lizenz. Im Repo
sind davon **12 Cutouts, 4 Effekte und 7 ambiente-Kacheln** verdrahtet — und keine
 einzige Seite benutzt das 360°-Hintergrund-Kit, das schon fertig ist.

Die drei Sätze, die man sich merken muss:

1. **Der Store ist ein Vielfaches größer als der Vertrag.** `index/assets.json` behauptet
   „12 Cutouts, eine Familie". Die Ordner daneben enthalten mindestens 146 Assets
   (83 Cutouts, 27 Plates, 16 Effekte, 3 Props, 8 Extras, 8 Schriften, 1 Palette).
   12 von 146 sind 8 %.
2. **192 Template-Slots sind keine 192 Motive.** 96 davon sind Spiegel, 84 Grade oder
   Crops, 12 sind offiziell. Und sie liegen als `tpl-*`-Kopien mitten in `cutouts/`.
3. **Ein Web-Novel braucht Höhe, keine Seiten.** 39 Layouts (19 fest + 20 Action), 0 davon scrollend.

## 1. Zwei Lager

| | `Webkit-Factory` (dieses Repo) | `factory-assets` (Store, öffentlich lesbar) |
|---|---|---|
| Zweck | Pipeline, Story-Daten, Seiten bauen | inventarisierte Pixel, Hash, Lizenz |
| Figuren | 4 | 6 (`vannon`, `shinon`, `lhytaria`, `lillith`, `morrow`, `vex`) |
| Cutouts | 12 | ≥ 83 Motive (Lhytaria 24, Lillith 27, Shinon 32) + 192 `tpl-*` |
| Hintergründe | 10 Szenen als SVG, 1 Satz JPG-Plates | 27 JPG-Plates, 2 Leinwände, Zeit/Wetter |
| Effekte | 4 Kacheln à 550 × 740 | 16 Overlays: 12 à 1024, 4 à 550 |
| Requisiten | 0 | 3 (`badge`, `data-drive`, `door-handle`) |
| Nebenfiguren | 0 | 8 (`extras/`) |
| Schriften | 8 Dateien, 7 registriert | 8 Dateien, jede mit `OFL-1.1` |
| Index | `assets/visual-assets/catalog.json`, 204 Einträge, 0 Lizenzen | `index/*.json`, SHA-256 + Lizenz je Datei |

Der Store ist die Wahrheit über das Material. Das Repo ist die Wahrheit über die
Ausgabe. Zwischen beiden steht **kein Sync** — `AGENTS.md` sagt das selbst.

## 2. Was im Repo liegt

| Bereich | Menge | Zustand |
|---|---:|---|
| Cast | 4 Figuren, 12 Cutouts | RGBA, 1142–1206 px hoch, echte Alpha |
| Template-Matrix | 192 PNG, 11 MiB | 4 × 4 × 3 × 2 × 2, davon 12 `official` |
| Ambient-Kacheln | 7 | 550 × 740, kein Alpha, 1,96× Upscale auf 1080 |
| Effekt-Kacheln | 4 | `fx-fog`, `fx-glow-door`, `fx-rain`, `fx-sparks` |
| Referenzpack | 176 Dateien | 30 Porträts + 30 Freisteller + 30 Zustände + Rest |
| Hintergrund-Szenen | 10 × 4 Ansichten | 240 SVG aus JSON, 1200 × 1800, `bg:check` PASS |
| Layouts | 19, 76 Zellen | `strip` / `splash`, 3–6 Zellen, keine Scroll-Seite |
| Effekt-IDs | 5 | `speedlines`, `wind`, `bulb`, `rim`, `mechanical` |
| Ebenen-Typen | 16 | plate … overlay, `overlay` wirft absichtlich |
| Ausgabe | JPG, PDF, HTML | 1080 px breit; PDF 540 pt ≈ 144 dpi |
| Bewegung | **0** | kein `webm`, `apng`, `lottie`, `@keyframes`, `rAF` |
| Ton | **0** | keine Audiodatei |

Die 192 Slots im Detail: 48 pro Figur, 24 verschiedene Leinwandgrößen, volle Rahmung
640 px hoch, Close 400 px. Close ist ein Crop von **36 % Breite × 44 % Höhe** um den
Gesichtsanker (`CLOSE_FRAC`, `scripts/build-templates.mjs:38`). Der Zustand `strong`
ist linear 1,14/−10 + Sättigung 1,28 + Sharpen. Die „vierte Emotion" ist Sättigung 0,9
und Helligkeit 1,02 auf denselben Pixeln. **Kein Story-, Rezept- oder Layoutfile
referenziert die Matrix.** Nur Katalog und Tests lesen sie.

## 3. Was im Store liegt

### Figuren

Sechs Cast-Dateien: `vannon`, `shinon`, `lhytaria`, `lillith`, `morrow`, `vex` — je
~30–42 KB Metadaten. Die Cutouts sind nach `<figur>-<pose>-<emotion>.png` benannt:

| Figur | Posen (gesehen) | Emotionen (gesehen) | Dateien |
|---|---|---|---:|
| Lhytaria | arms-crossed, close, close-desk, edit, hero, sit, stand | afraid, angry, challenged, concerned, desk-focused, desk-neutral, desk-wary, focused, heroic, neutral, shocked, skeptical, wary | 24 |
| Lillith | challenge, close, close-desk, guard, hero, lean, stand, walk | amused, angry, challenged, defensive, focused, neutral, skeptical, smirk, shocked, embarrassed, heroic | 27 |
| Shinon | close, close-desk, command, guard, hero, stand, terminal, walk | afraid, angry, challenged, concerned, focused, neutral, skeptical, wary, heroic | 32 |
| Vannon, Morrow, Vex | Morrow: `stand-tense`; Vex: 16 Posen (`stand`, `close`, `command`, `walk`); Vannon: Kern-Cutouts | — | 1 / 16 / 3 |

Das ist der entscheidende Fund: **es gibt echte Close-ups, Sitzen, Gehen, Wache,
Hero-Posen und mehr als drei Emotionen pro Figur** — im Store, nicht im Repo. Es gibt
sogar eine Dreiviertel-Ansicht (`lhytaria-close-defensive-tq`).

Was es weiterhin **nicht** gibt: eine Pose pro Emotion über alle Posen. „afraid" existiert
für `stand` und `close`, nicht für `sit` oder `walk`. Und jede Datei ist ein flaches PNG.

### Hintergründe

27 JPG, zwei Leinwände: **880 × 1184** und **832 × 1248**. Enthalten sind echte
Zustandsvarianten, die das lokale SVG-Kit nicht hat:

- `backstreet-dawn`, `backstreet-clear-night`, `backstreet-fog-night`,
  `backstreet-rain-night-front|left|back|right`
- `city-street-night` + `-legacy`, `corridor-lobby-night`, `door-alley-night`
- `rooftop-night` + `-dusk-legacy`, `server-room-night` + `-rack`
- `stairwell-night` + `-legacy`, `service-door-night`, `delivery-robot-rain`
- `vannon-desk-night` + `-v2`, `vannon-street-night`, `window-apartment-night`
- `workshop-night`, `workshop-desk-close`

Dazu Notizen, die ehrlich sind: die `rain-night`-Ansichten sind **keine gemessene
360°-Drehung**, sondern Modell-Edits mit Drift. `stairwell-night-legacy` ist als
`regenerate` markiert, weil die 1600 × 2200-Coverplatte 1,93× hochskaliert wurde.

### Effekte, Requisiten, Extras, Schriften

16 Effekt-Overlays, meist 1024 × 1024, jedes mit Coverage, Kachelbarkeit und
Ziel-Szenen: `dust-motes`, `fog-vignette`, `fx-fog`, `fx-glow-door`, `fx-rain`,
`fx-sparks`, `halftone-dots`, `neon-bloom`, `rain-fine`, `rain-heavy`, `scanlines`,
`sparks`, `speed-lines-horizontal`, `speed-lines-radial`, `steam-plume`,
`window-glare`.

Das ist fast der komplette Effekt-Kasten, den ein Web-Novel braucht: Rasterton,
Neon-Bloom, zwei Regenstärken, Dampf, Funken, Speedlines radial und horizontal,
Fensterglanz. **Im Repo sind davon 4 Kacheln, und der Composer kennt nur
`speedlines`, `wind`, `bulb`, `rim`, `mechanical`.**

3 Requisiten mit `role`, `view`, `framing`, Alpha und `hasText: false`:
`badge` (306 × 975), `data-drive` (625 × 412), `door-handle` (595 × 668).

8 Nebenfiguren für Maßstab und Straße: Krähe, Straßenhund, Katze, Kurier mit Handy,
Wachmann, alter Mann mit Stock, Angestellter mit Schirm, junge Frau mit Jacke.
Alle mit `role` und `view`, meist `front`, zwei `profile`.

8 Schriften, jede mit `license: "OFL-1.1"` und Lizenztext unter `licenses/`:
Bangers, Barlow (4 Schnitte), Barlow Condensed ExtraBold, Courier Prime,
Libre Baskerville.

1 Palette: `palettes/chapter01-pov.json`, vier POV-Schlüsselfarben plus Slate-Fallback.

20 Feature-Branches im Store, unter anderem `feat/movement-poses`, `feat/close-emotions`,
`feat/cast-emotions-1`, `feat/scene-plates`, `feat/locks`, `feat/chapter-proof`.
Der Store ist nicht eingefroren, er wächst.

## 4. Widersprüche: Behauptung gegen Messung

| Behauptung | Messung | Ort |
|---|---|---|
| `index/assets.json` ist „the one sorted list" | eine Familie, **12** Assets; 27 Hintergründe, 16 Effekte, 3 Props, 8 Extras, 8 Schriften fehlen komplett | `AGENTS.md`, Store `index/assets.json` |
| Der Index wird per `npm run assets:index` aus den Familien-Dateien gebaut | die Datei nennt eine Familie mit 12 Assets, obwohl im selben Repo sieben Familien-Ordner liegen. Sie spiegelt den Ordnerstand nicht — ob der Build nie lief oder nur ein Ausschnitt gemeint ist, sagt die Datei nicht | Store `index/README.md`, `index/*.json` |
| Neue Assets landen „in the same change" im Index | die 27 Plates und 16 Overlays sind nicht drin | `AGENTS.md` |
| 192 Slots = 192 Varianten | 96 Spiegel, 84 Grade/Crops, 12 offiziell | `templates.json` |
| `official: 24` im lokalen Katalog | alle 204 Einträge sind `kind: cutout` — auch die 12 Foto-Porträts. `official` mischt Fotos und Template-Slots in einer Zahl | `catalog.json` |
| Jede Variante trägt Gaze | `gaze` kommt in `cast.json` **0×** vor | `README.md` (korrigiert) |
| Katalog kennt 3/4-, Profil-, Rückansicht | 96 × `view: "mirror"`, 108 × `null`, echte Ansichten: 0 im lokalen Katalog | `catalog.json` |
| „Die ersten drei Orte sind gebaut" | alle 10 sind gebaut, `bg:check` grün | `story/backgrounds/README.md` (korrigiert) |
| `LICENSE.md` nennt Baskerville | Baskerville ist ungenutzt, Bangers fehlt in der Liste — genau verkehrt | `LICENSE.md` |

Der lokale Katalog ist damit kein Vertrag, sondern Wunschdenken mit 204 Zeilen. Der
Store-Index ist ein echter Vertrag — aber einer, der 96 % des Lagers nicht kennt.

## 5. Fehlliste

### P0 — ohne das ist es kein dynamischer Web-Novel

Die IDs sind stabile Etiketten, keine Reihenfolge.

| ID | Fehlt | Warum es blockiert | Kleinster Schritt |
|---|---|---|---|
| F26 | Ein Reader | Die Ausgabe ist eine Datei am GitHub-Release: JPG, PDF, HTML-Spalte. Ein vertikaler Strip in einem PDF bleibt ein PDF. Ohne Seitenhülle scrollt niemand. | Eine `reader.html` mit Scroll-Container, Fortschrittsleiste und Kapitelwechsel; Bilder aus dem Release laden |
| F27 | Deterministische Zeit | `AGENTS.md` verbietet `Date`, `Math.random`, Locale und Zeitzone. Jede Animation braucht aber eine Zeit. Wer `Date.now()` einführt, bricht die Reproduzierbarkeit und den Golden-Test. | Frame-Index als Eingabe: `--t=0.35` im Build, Frames aus festen Schritten, Seed wie in `effects.mjs` |
| F1 | Vertikales Format | 39 Layouts, 0 scrollend; jede Seite hat Rand und Kante. Web-Novel ist eine Spalte. | Ein Layout `strip-scroll`: 800 px breit, Panelhöhen in Beats, Gutter 200/600/1200 px, keine Seitenkante |
| F2 | Posen-Auswahl statt Posen-Mangel | Der Store hat ≥ 24 Kombinationen je Hauptfigur, aber keinen State-Machine-Vertrag: kein Feld sagt „nimm bei Beat X Pose Y". Der Composer kennt nur 12 feste Slots. | Ein `poseState`-Feld im Beat: `pose`, `emotion`, `view`; Composer wählt daraus die Store-Datei |
| F3 | Schichten | Jede Figur ist ein flaches PNG. Kein Auge, Mund, Braue, Haar. Kein Blinzeln, kein Lippensync. | Je Kernpose Augen/Mund als eigene PNG, 3 Mundformen, 3 Blinzelzustände |
| F4 | Timeline | 0 Treffer für Video, APNG, Lottie, CSS-Keyframes. Nichts kann sich bewegen. | Ein Canvas/CSS-Timeline-Modul: 2 Keys, Ease, Dauer; Kamera-Push und Panel-Reveal |
| F5 | Anschluss des Hintergrund-Kits | 240 SVGs, 0 Verbraucher; die Seiten nutzen 880-px-JPGs | `plate`-Layer nimmt `renderView()`-SVG, Scroll-Offset → Parallax |
| F6 | Text im DOM | Dialog ist Pixel. Keine Übersetzung, Suche, Vorlesen, Skalierung. | Dialog als HTML über dem Bild; Pixel-Text nur als Fallback |
| F7 | Ton | 0 Audiodateien, keine Cues, kein Ambient | Ein Ambience-Bett je Szene plus 3 Cue-Typen (Hit, Reveal, UI) |

### P1 — sichtbare Qualität

| ID | Fehlt | Messung |
|---|---|---|
| F8 | Drehserie | 1 Dreiviertel-Datei (`-tq`), zwei `profile` in `extras/`, sonst frontale Posen; „Winkel B" ist eine Spiegelung mit umgedrehter Schrift und falscher Lichtrichtung |
| F9 | Bewegung als Zyklus | `walk` existiert als 2 Zustände, nicht als Loop; kein Zwischenbild, kein Schritt-Takt |
| F10 | Durchzeichnung | Store-Master sind ~1140–1210 px hoch, die 192 Matrix nur 640/400 → 1,69× Upscale auf 1080 |
| F11 | Ambient-Auflösung | 550 × 740 muss auf 1080 px = 1,96× hoch |
| F12 | Schadens- und Mengen-Zustände | Zeit/Wetter ja (27 Plates), aber kein zerstörter Ort, kein Blut, keine Menge außer 8 Einzelfiguren |
| F13 | Post-Effekte im Renderer | Assets für Bloom, Rasterton, Speedlines liegen im Store; der Composer hat keinen Pass dafür und kennt 5 Effekt-IDs |
| F14 | Blase trifft Sprecher | Schwanz fest nach unten, 4 Sprecherstile, keine Blase über Kopf bei Overlap |
| F15 | Requisiten in der Hand | 3 freie Props, aber keine Hand-Anker; kein Requisit sitzt an einer Figur |

### P2 — Betrieb

| ID | Fehlt | Messung |
|---|---|---|
| F16 | Asset-Sync | `AGENTS.md`: „not built yet"; kein Skript liest den Store |
| F17 | Index-Pflege | `assets.json` kennt 12 von ≥ 83 Cutouts, 0 von 27 Plates |
| F18 | Namensraum | `tpl-*`-Derivate liegen in `cutouts/` neben den Mastern; ein Glob trifft 192 Kopien |
| F19 | Moderne Formate | PNG/JPG, 5 WebP (Banner); kein AVIF, kein `srcset` |
| F20 | Reader-State | keine Kapitelnavigation, kein Fortschritt, kein Lesezeichen, keine Verzweigung |
| F21 | Atlas | 204 lokale Dateien, je ein Request; kein Sprite-Sheet, kein Atlas-JSON |
| F22 | Zweites Kapitel | ein `CHAPTER`, `pages: 7` hart geprüft, Golden eingefroren |
| F23 | Druck | PDF 540 pt ≈ 144 dpi |
| F24 | Doppelte Referenzen | 60 byte-identische Dateien, ca. 6 MiB Überschuss |
| F25 | Lizenzliste lokal | Store hat SPDX je Datei, `LICENSE.md` im Repo nennt die falsche Schrift |

## 6. Reihenfolge nach sichtbarem Effekt pro Aufwand

0. **F26 — Reader.** Ohne Seitenhülle ist jedes Format nur eine Datei. Ein Scroll-
   Container mit Fortschritt ist die Voraussetzung dafür, dass F1 überhaupt sichtbar wird.
1. **F1 — vertikaler Strip.** Ein neuer Layout-Typ, ein neues Ausgabeziel. Danach
   scrollt man eine Geschichte, statt sieben Seiten zu blättern.
2. **F2 — Posen aus dem Store ziehen.** Das Material liegt da. Ein Beat-Feld, das Pose,
   Emotion und Ansicht nennt, ersetzt 12 feste Slots durch ≥ 24 Kombinationen pro
   Hauptfigur. Kein neues Bild nötig — nur ein Vertrag und ein Pfad.
3. **F5 — Hintergrund-Kit anschließen.** 240 fertige SVGs, null Verbraucher. Zwei
   Ebenen pro Panel mit Scroll-Offset, und die Fläche bekommt Tiefe.
4. **F13 — Effekt-Pass.** `neon-bloom`, `halftone-dots`, `speed-lines-radial`,
   `rain-heavy`, `steam-plume` liegen als 1024er PNG im Store. Ein Blend-Modus pro Layer
   und der Look springt.
5. **F3 — Gesichter zerlegen.** Erst Blinzeln, dann Mund. Ein Gesicht, das reagiert,
   trägt mehr als jede neue Pose.
6. **F6 — DOM-Text.** Dialog als HTML. Voraussetzung für jede Sprachversion.
7. **F4 — ein Bewegungs-Primitive.** Ein Push-in und ein Reveal pro Seite reichen.
   Von Anfang an mit F27: der Frame kommt aus einem festen Index, nie aus der Uhr.

F7 (Ton) kommt nach F4. F8–F15 sind Danach-Arbeit.

## 7. Was zuerst kaputt ist

Nicht die Kunst. Der Index. Wer sich auf `index/assets.json` verlässt, baut eine
Pipeline auf 12 von mindestens 146 Assets.

Die ehrliche Kurzfassung: **wir haben genug Bilder und zu wenig Vertrag.**

## 8. Befehle, die das belegen

```bash
# Repo
find assets/templates/characters -name '*.png' | wc -l            # 192
node -e "const t=require('./assets/templates/templates.json');console.log(t.entries.length, t.entries.filter(e=>e.official).length)"   # 192 12
node -e "const c=require('./assets/chapter01/v2/cast/cast.json');console.log(JSON.stringify(c).split('gaze').length-1)"                # 0
node -e "import('./chapter01/v2/page-layouts.mjs').then(m=>{const L=m.PAGE_LAYOUTS;console.log(L.length, L.reduce((s,l)=>s+l.cells.length,0))})"  # 19 76
node story/backgrounds/cli.mjs check                              # BG CHECK PASS
grep -rn "renderView" scripts/ chapter01/                         # 0 Treffer
grep -rIl -E 'webm|apng|lottie|requestAnimationFrame|@keyframes' --include='*.mjs' .   # 0 Treffer
```

Store, über den GitHub-Connector (Tool-Aufrufe, keine Shell):

```text
GITHUB_GET_A_TREE              owner=vannon-Art repo=factory-assets tree_sha=4d9e563c…  # 27 backgrounds, truncated:false
GITHUB_GET_REPOSITORY_CONTENT  path=index/fx.json        # 16 Effekte
GITHUB_GET_REPOSITORY_CONTENT  path=index/props.json     # 3 Props
GITHUB_GET_REPOSITORY_CONTENT  path=index/extras.json    # 8 Nebenfiguren
GITHUB_GET_REPOSITORY_CONTENT  path=index/fonts.json     # 8 Schriften, OFL-1.1
GITHUB_GET_REPOSITORY_CONTENT  path=index/palettes.json  # 1 Palette
GITHUB_LIST_BRANCHES           per_page=20               # 20 Branches
```

## 9. Grenzen dieser Messung

- Die Connector-Antwort für `cutouts/` war **abgeschnitten**. Die Zahl ≥ 83 ist eine
  Stichprobe (Lhytaria 24, Lillith 27, Shinon 32 Dateien), keine Gesamtzahl. Wer die
  exakte Zahl braucht, klont den Store und zählt `ls cutouts | wc -l`.
- `index/cutouts.json` ist 389.965 Byte groß und ließ sich nicht am Stück lesen. Die
  Zahlen daraus fehlen hier bewusst.
- Die Store-Plates sind Modell-Edits, keine gemessene 360°-Drehung. Das steht so in den
  eigenen Notizen und ist keine Kritik von außen.
- Die 192 Matrix ist nicht Produktionsmittel: kein Storyfile referenziert sie.

Siehe auch: [Referenzen für den Web-Novel-Look](referenzen-webnovel.md) ·
[Quality Gates](quality-gates.md) · [Repo-Audit](repo-audit.md)
