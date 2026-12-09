# Schichtkuchen-Text: Prüfung gegen den Code

Geprüft gegen den Stand nach dem Merge von `origin/main` (u. a. `composer-layers.mjs`,
Golden-Snapshot, 45-Proof-Checks). Dazu gesichtet: Abnahme-Seiten
`01-action-01/02/03/04/05` sowie Beispiel02 v1 (`02-action`, `03-dialogue-01`) und
v2 (`02-action`, `03-dialogue-01/02`). **Nicht gesichtet:** Abnahme-Cover und
Abnahme-Dialogseite (nur Code/Recorder), Beispiel02 Cover/Establishing.

Urteil je Behauptung: **stimmt** / **halb** / **falsch** / **Vorschlag, noch nicht gebaut**.

## Foto-Beobachtungen

| Behauptung | Urteil | Beleg |
|---|---|---|
| Dialogseite asymmetrisch: Figuren rechts angeschoben, Luft links | **halb** | Beispiel-v2-Dialog: ja (Figur rechts, Blasen links). Abnahme-Dialog: drei Bänder, Positionen gemischt — keine generelle Rechts-Regel. Es ist Datenlage je Seite, kein System. |
| Action-Seite: vier gleich große Zellen, Figuren frontal in der Mitte („Gruppenfoto") | **stimmt für Beispiel02, falsch als Abnahme-Aussage** | Beispiel02 nutzt `four-grid` (`story-beispiel02.mjs:212`, `page-layouts.mjs:76`). Keine Abnahme-Seite nutzt `four-grid`; sie bauen auf `three-stack` mit Gewichten (`story-abnahme01.mjs:127`) oder eigenen `tiers()`-Rects (:44). |
| Alle Blasen = dieselbe Schachtel, Schwanz unten links, fest verdrahtet | **stimmt** | `bubblePath` `composer.mjs:216-236`: `tailLeft = x+36`, `tipX = x+20`, immer unten. Variabel sind nur Stil je Sprecher (Füllung, Rand, Schrift, `SPEAKER_STYLE`), nicht Form oder Ziel. |
| Blase kennt weder Figur noch Raum | **stimmt** | Platzierung nur nach Datenfeld `side` + Zellbreite (`dialoguePlacements`, `composer.mjs:59-79`): links `x=42`, rechts `x=W-m.w-42`, von unten gestapelt. Eine Zeile >80 Zeichen wird als eine 850-px-Zentralblase gemalt (:61-63). Kein Bezug zu Gesichts-Ankern. |
| Terminal-Kästchen verdeckt Shinon im dritten Streifen der Dialogseite | **falsch** | Auf `ABN-ACT-03` ist das Terminal ein Layer ohne Figur in der Zelle; Shinon ist nur Stimme/Sprecherin, kein Cutout. Der Recorder sieht Terminal-Layer gar nicht (`layoutSingle` nimmt nur `type==='text'` auf) — Blindfleck siehe unten. |
| KRACK sitzt mitten auf Lillith | **falsch im Namen, halb in der Sache** | KRACK steht nur in Beispiel02 (`story-beispiel02.mjs:249`). v1: auf Lhytaria (Torso), v2: auf Vannon (Torso/Beine). SFX-Box (Recorder, `approximate:true`) trifft kein Gesicht — der Guard meldet nichts, weil er nur Gesichter prüft. „Text auf Figur" ja, „auf dem Gesicht" nein. |
| Dieselbe Lillith, gleiche Pose, zweimal nebeneinander, nur Hintergrund wechselt | **halb** | Gemeint ist Beispiel02 v1: Lhytaria `arms-crossed` 3× (1× gespiegelt, gleiche Box) — der Guard kennt das als `duplicate-shot` (`layout-guard.mjs:136-145`). In v2 durch Cast-Rotation behoben. In der Abnahme kommt `lillith-challenge` mehrfach vor, aber in verschiedenen Boxen/Szenen — kein Twin. |
| Regelwerk verbietet Text auf dem Gesicht | **halb** | `text-over-face` prüft Gesichts-Kreis gegen Textboxen (`layout-guard.mjs:107-112`) — aber nur für erfasste Textarten (Dialog, Caption, SFX, SceneLabel, Cover). **Terminal-, UI- und sonstige Nicht-Text-Layer werden nicht erfasst.** SFX-Boxen sind Näherungen ohne Rotation. Schultern werden nie geprüft. |

## Schichtkuchen

| Behauptung | Urteil | Beleg |
|---|---|---|
| Es gibt schon Platte, Bild, Cutout, Silhouette | **stimmt** | Layer-Typen in `composer.mjs` (`applyLayers`) und `composer-layers.mjs`: `drawPlateLayer`, `drawImageLayer`, `drawCutoutLayer`, `drawSilhouetteLayer`. |
| Silhouette ist nur ein eingefärbter Cutout | **stimmt** | `drawSilhouetteLayer` delegiert an `drawCutoutLayer` mit `tintAlpha:1`, ohne Edge-Blend, ohne Schatten. |
| Alpha wird zur Maske, aus der alles entsteht | **halb** | Masken-Effekte existieren punktuell: Rim-Licht `source-atop` in der Cutout-Form (`effects.mjs:203`), Tint gleiches Verfahren, Edge-Blend nutzt die Cutout-Alpha als Maske über der Szene. Aber: kein gemeinsames Masken-System. Schlagschatten ist Canvas-`shadowBlur`, Bodenschatten ein Radialverlauf — beide ohne Maske. |
| 1. Hintergrund in Tiefenbändern, billig per Unschärfe/Abdunkeln | **Vorschlag** | Es gibt genau eine Platte/Bild-Schicht pro Zelle mit `focus`/`zoom` (`coverDraw`) plus Kamera-Farbwäsche und `shade`. Kein Blur-Layer, keine Tiefenbänder. Blur existiert nur am Alpha-Kanal in `feather-cast.mjs`. |
| 2. Atmosphäre Licht/Regen/Nebel schon prozedural | **halb** | Regen, Speedlines, Wind, Bulb, Rim, Mechanical: ja (`effects.mjs`, `drawRain` in `composer-layers.mjs:573`). **Nebel gibt es nicht** (kein Fog-Layer im Code). |
| 3. Silhouette/Schatten/Rim/Tinte alles aus der Maske | **halb** | Siehe Alpha-Zeile: Rim/Tinte/Silhouette maskenbasiert, Schatten nicht. |
| 4. Wenig Varianten, viel Transformation: Ausschnitt, Skalierung, Neigung, Spiegelung | **halb, mit Guard-Lücke** | Ausschnitt via `rect`+Zell-Clip, Skalieren via `rect`, `mirror` und `rotate` sind implementiert (`composer-layers.mjs:138-139`). Aber: `rotate` wird in den Storys nie für Figuren gesetzt (nur SFX), und der Recorder rechnet Gesichter **ohne Rotation** — wer eine Figur dreht, dessen Gesichts-Prüfung lügt. |
| 5. Substanz = Rasterton/Papierkorn/Tintenkontur/Neon-Glanz in Maske | **Vorschlag** (Lesart offen) | Vorhanden: Grain/Scanlines/Vignette als Zellen-Layer, globaler Post-Pass (Grade/Unsharp/Grain). Nicht vorhanden: Rasterton, papiernes Korn innerhalb der Figur-Maske, Tintenkontur als Effekt. Die Frage Material vs. Körperlichkeit bleibt offen — Empfehlung unten. |
| 6. Sprechblasen aus der Silhouette / aus dem freien Raum | **Vorschlag, nicht gebaut** | Blasenform und -seite sind fix (oben). Freiraum wird nirgends berechnet. |
| 7. SFX und Rahmen zuletzt, Riss/Ausbruch aus dem Panel | **halb** | Text-Layer kommen zuletzt (höchste `z` in `compilePanelLayers`). Riss: ja, als gezackte Linie in `pageDressing` mit echtem Gap. **Ausbruch nein:** jede Zelle wird hart auf ihr Rechteck geclippt (`composePanel`) — keine Figur ragt je in Gutter oder Nachbarzelle. |

## Anker und Hebel

| Behauptung | Urteil | Beleg |
|---|---|---|
| Alle Figuren tragen Gesichts- und Schulterpunkte (README) | **stimmt als Datenlage** | `ANCHOR_NAMES = ['face','leftShoulder','rightShoulder']` (`cast.mjs:11`), Validierung aller drei je Variante (:106-110), Matrix-Check in `cast-matrix.mjs:36`. |
| Damit lässt sich die Blase automatisch auf die freie Seite setzen, Schwanz zum Gesicht | **Vorschlag** | Nur `face` wird je gelesen (Recorder + Rim-Fokus-Y). Schultern: nirgends im Renderer/Guard verwendet. Blasen-Seite ist Hand-Datum `side`, Schwanz zeigt immer nach links unten. |
| SFX weichen dem Gesicht aus | **falsch (existiert nicht)** | SFX-Position ist Hand-Datum `x/y/size/rotate`. Der Guard prüft hinterher nur, ob die (unge-drehte) Näherungs-Box ein Gesicht trifft. |
| Billig: Figuren schieben, zufällig skalieren, neigen, anschneiden | **halb** | Schieben/Skalieren: Hand-Rects. Zufällig: nein — alles ist Daten, Zufall nur in Effekten (seeded). Neigen: Code da, Guard blind, ungenutzt. Anschneiden: Zell-Clip ja, aber der Guard begrenzt Gesichts-Überstand auf ½ Radius (`faceClip`, `layout-guard.mjs`). |
| Mittel: Zell-Gewichte ungleich; Story darf nur Gewichte, Struktur fix | **stimmt mit Ausnahmen** | `pageLayout(id,{weights})` skaliert Zeilenhöhen bzw. Spaltenbreiten (`page-layouts.mjs:119-141`); feste Raster (Splash, `staircase`, Custom) verweigern Gewichte. Ausnahmen: (a) Breiten innerhalb einer Zeile sind nicht gewichtbar, nur Höhen; (b) die Abnahme-Story umgeht die Library teilweise mit eigenem `tiers()`. |
| Teuer: diagonale Schnitte brauchen Polygone | **stimmt** | Zellen sind normalisierte Rechtecke (`rowsToCells`/`colsToCells`/Custom-Rects). Die „Treppe" ist versetzte Rechtecke, keine Diagonale. |
| Figuren sprengen den Rahmen | **Vorschlag** | Durch den Zell-Clip unmöglich. Wäre eine Renderer-Änderung (Clip aufheben/Polygon-Maske) plus Guard-Anpassung. |

## Was der Text unterschätzt

1. **Recorder-Symmetrie:** Jede neue Blasen-Form muss `dialoguePlacements` **und** `layoutSingle` zugleich ändern, sonst prüft der Guard eine andere Geometrie als gerendert wird. Das ist der eigentliche Aufwand des „kleinen" Blasen-Generators, nicht das Zeichnen.
2. **Terminal-Blindfleck:** Ein `terminal`-Layer kann heute über ein Gesicht malen, ohne dass `text-over-face` es sieht. Vor jedem Blasen-Generator gehört dieser Layer in den Recorder.
3. **`rotate` ist guard-blind** (siehe oben): Neigung als Hebel erst nutzbar, wenn der Recorder die Rotation auf Face-Box anwenden.
4. **Der `>80`-Zeichen-Sonderfall** (850 px zentriert) ist der einzige Pfad, der die Figurengeometrie ignoriert — im Beispiel02-v2 per Datensegmentierung umgangen. Ein Generator muss ihn ersetzen, nicht nur dekorieren.

## Empfehlung (Entscheidung bleibt beim Nutzer)

- **Substanz = Material zuerst.** Rasterton/Papier innerhalb der Maske baut auf vorhandenen Mechanismen auf (`source-atop`, Edge-Blend, Grain). Körperlichkeit (Volumen/Licht auf der Figur) braucht ein Lichtmodell, das es nicht gibt — erst wenn Material steht.
- **Reihenfolge:** 1) Terminal in den Recorder (klein, schließt Lücke), 2) `rotate` im Recorder korrekt rechnen, 3) Blasen-Seite aus `face`-Anker + freier Zellhälfte ableiten (Schwanz zum Gesicht), 4) dann erst Substanz-Material. Asymmetrische Gewichte sind heute schon möglich und brauchen keinen Umbau — nur Story-Daten.
- Nichts davon ist gebaut; diese Prüfung ändert nur Doku-Aussagen und benennt die Lücken.
