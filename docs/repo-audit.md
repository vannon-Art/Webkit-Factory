# Repo-Audit — Agent Factory, Stand nach dem Layout-Guard

Nachtrag (Store-Migration): die Zeile zu `assets/chapter01/v2/cast/cutouts` (7,96 MiB, 4 von 12 benutzt) beschreibt den Stand vor dem Umbau. Heute hält das Repo dort genau ein Cutout (`lhytaria-close-skeptical.png`); die anderen 11 liegen im Store. Ist-Stand messen: `npm run store:inventory` → `docs/store-inventory.json`.

Dieses Dokument beantwortet drei Fragen mit Messwerten: **Was macht dieses Repo, was
kommt dabei heraus, und wie verhindert das System, dass derselbe Fehler wiederkommt?**
Alle Zahlen sind gemessen (`git ls-files`, `du`, `sha256sum`, `git verify-pack`,
`npm run repo:size`, `npm run layout:check`, zwei vollständige Builds). Wo etwas nicht
geprüft wurde, steht das dabei.

---

## 0. Kurzfassung

- **Zweck:** ein Produktionsnachweis, kein Kapitel. Eine Render-Pipeline für sieben
  Seiten plus ein Prüfapparat, der beweist, was der Build getan hat.
- **Ergebnis:** 7 Seiten, 45/45 Proof, 7/7 Post-Finish. Der Build ist byte-reproduzierbar:
  alle sieben JPEGs kommen identisch wieder heraus (7/7 `cmp`, zwei Läufe).
- **Der eigentliche Gewinn ist nicht das Bild, sondern der Guard.** Der Renderer meldet
  seine Geometrie, `chapter01/v2/layout-guard.mjs` prüft sie gegen zwölf Regel-IDs, und ein
  neuer Fehler dieser Klassen blockiert den Proof. Die 3 bekannten Fälle stehen mit
  Begründung, Besitzer und Ablaufdatum im Baseline; die Decke `maxAccepted: 3` darf nur
  sinken, und ein veralteter Eintrag fällt durch.
- **Was der Guard heute findet:** 3 akzeptierte Cover-Upscales, 0 neue Findings. Die
  drei Einträge sind Quellenauflösung, nicht Geschmack; sie stehen mit Grund, Besitzer
  und Ablaufdatum im Baseline und blockieren jede neue Abweichung.
- **Gewicht:** 290,69 MiB versioniert, 93,0 % davon Altlast (`archive/`); dazu 130,40 MiB
  ZIP-Müll im Pack und 90,99 MiB byte-identische Doppel. Die Mauer dagegen ist
  `npm run repo:size:check`.

---

## 1. Was hier passiert

Ein Lauf, drei Stufen, ein Ordner:

```
chapter01/v2/scene-abnahme-{artwork,action,dialogue}.json
        │
        ├─ validateCastMatrix()            chapter01/v2/cast-matrix.mjs
        ├─ composePanel() → Layer-Plan      chapter01/v2/composer.mjs  (634 Zeilen)
        │                                   chapter01/v2/composer-layers.mjs (722 Zeilen)
        │     image · camera · effect · cutout · rim · glow · rain ·
        │     scanlines · vignette · grain · terminal · Text (z zuletzt)
        ├─ layoutPanel()                    dieselben Helfer, nur Geometrie: Text-,
        │                                   Figuren- und Plattenboxen → report.json
        ├─ processTarget()                  chapter01/post-production.mjs (.build/…)
        └─ build-acceptance kopiert         out/abnahme/pages/*.jpg + abnahme.pdf + report.json
                │
                ├─ acceptance-proof.mjs     → proof.json (45 Checks, inkl. Layout-Guard)
                └─ layout-check.mjs         → Findings vs. chapter01/layout-baseline.json
```

- 58 Layer über 7 Seiten, **293 Zahlenwerte** in den Layern — die Komposition liegt für
  Bilder und Effekte in JSON. Für Text gilt das nur halb: Blasen, Caption und Cover
  haben keine Datenposition (siehe §7).
- Determinismus: kein `Math.random` im Renderer; alle Zufallspfade laufen über
  `mulberry32(hashString(seed))`. **Selbst geprüft:** zwei Builds, 7/7 Seiten byte-gleich.
- Reproduzierbar: `report.json` und `proof.json` tragen ein festes `generatedAt` aus
  `chapter.config.mjs` (`SOURCE_DATE_EPOCH` überschreibt es). `chapter01/golden/abnahme01.json`
  friert die sieben Seiten-Hashes, den Report ohne `generatedAt` und den Proof ein;
  `npm run golden:check` blockiert jede Abweichung.
- Nicht reproduzierbar: `abnahme.pdf` (drei verschiedene Blobs in der Historie) —
  pdf-lib schreibt einen eigenen Zeitstempel. Der Golden-Snapshot prüft das PDF nicht.
- Tests: 109 Tests in 12 Dateien, alle grün (19 davon für den Guard). Der Renderer
  selbst wird nur indirekt geprüft: `layout-panel.test.mjs` importiert `layoutPanel`,
  die Pixelgarantie kommt aus dem Byte-Vergleich zweier Builds.
- Keine CI. Das lokale Gate ist `npm run verify` (Proof + Repo-Gewicht).

---

## 2. Ergebnis — was auf den Seiten steht

Sichtprüfung der sieben JPEGs, plus Geometrie aus dem Report. Die Tabelle trennt, was
gemessen ist, von dem, was ein Leser sieht.

| Seite | Was sie ist | Gemessen / sichtbar |
|---|---|---|
| `00-artwork-hd` | Cover, Titel, zwei Figuren, Treppenhaus | Lillith 1,57× hochskaliert, Vannon 1,36×, Platte **1,93×**; drei Lichtquellen (warmes Treppenhaus, kaltes Vannon-Licht, Magenta-Kante) |
| `01-action-01` | Gasse, zwei Figuren | Vannon klein links, heller Freisteller-Rand sichtbar |
| `01-action-02` | dieselbe Gasse, enger, Lillith mittig | **identische Pose wie 01**; Platte 1,78×; „KLIRR" ohne sichtbaren Ursprung |
| `01-action-03` | Vannon-Nahaufnahme | Kopf an der Oberkante durchschnitten (`rect` y −0,12), 1,46×; „NEIN" steht am Fenster, nicht am Mund |
| `01-action-04` | dieselbe Gasse, **gespiegelt** | dasselbe Bitmap, derselbe `rect` wie 02 — das ist der `duplicate-shot` |
| `01-action-05` | Werkstatt, Terminal, zwei Blasen | zwei Sprechblasen auf einer Action-Seite; Lillith bei gleicher Tiefe sichtbar größer gezeichnet als Vannon; UI widerspricht sich („SESSION 000 / ABNAHME" links, „SESSION / 001" rechts) |
| `06-dialogue` | zwei Büsten, vier Zeilen | vier Blasen, kein Blickkontakt; Lilliths Haar liegt halbtransparent über Vannons Jacke; Vannons Haar liegt unter der Caption-Leiste; Platte 2,38× |

**Kein Panel ist falsch, weil jemand gepfuscht hat.** Jedes dieser Ergebnisse ist die
Folge einer Datenlage: zu kleine Quellen, ein `rect`, das den Kopf abschneidet, eine
Pose, die es nur einmal im Cast gibt. Genau deshalb ist der Guard die Lösung und nicht
die Retusche.

**Zwei Grain-Pässe, zwei Vignetten.** Jeder Contract deklariert `grain` + `vignette`,
`post-production.mjs` legt noch einmal beide darüber.

---

## 3. Der Guard — was das System jetzt blockiert

`chapter01/v2/layout-guard.mjs` ist rein: kein Canvas, keine Dateien, keine Pixel. Er
liest den `layout`-Record, den der Renderer in `report.json` schreibt, und prüft zwölf
Regel-IDs:

| Regel | Grenze | Was durchfällt |
|---|---:|---|
| `duplicate-shot` | gleiches Bitmap + `rect` ±0,015 in einer Szene | die Spiegelung zählt als Duplikat — ACT-02/04 fällt durch |
| `upscale` | Cutout > 1,25×, Platte > 1,6× | „HD" aus einer 880-px-Platte |
| `face-out-of-frame` | mehr als ein halber Gesichtsradius außerhalb | Kopf an der Oberkante durchschnitten |
| `text-over-face` | Textbox berührt den Gesichtsanker | Blase oder Caption auf einem Kopf |
| `text-out-of-frame` | Box verlässt die Seite | Caption an der Kante |
| `slot-mismatch` | Rhythm bildet auf einen Cast-Slot ab | Seite sagt `establishing`, zeichnet `action` |
| `variant-share` | eine Variante > 50 % einer Szene | eine Pose trägt die Action |
| `rhythm-unmapped` | Rhythm nicht in der Liste und keine Ausnahme | ein umbenannter Rhythm schaltet die Regel nicht ab |
| `actor-unmapped` | Cutout ohne Cast-Variante oder Anker | ein Cutout, den der Cast nicht kennt |
| `layout-format` / `layout-missing` | Record fehlt oder hat ein fremdes Format | ein Reporter, der die Regeln still abschaltet |
| `text-invalid-box` | Box ohne endliche Zahlen | ein kaputter Record schaltet die Prüfung nicht ab |

Vier Dinge machen daraus ein Gate und keine Dekoration:

1. **Der Renderer ist die Quelle.** `layoutPanel()` benutzt dieselben Helfer wie
   `drawDialogue`, `drawCaption`, `drawCoverText`; die Zeichenfunktionen wurden dafür
   umgebaut, nicht kopiert. Beweis, dass sich am Bild nichts änderte: **7/7 JPEGs
   byte-identisch** vor und nach dem Umbau (`cmp`).
2. **Neue Findings blockieren.** `acceptance-proof.mjs` prüft die Guard-Ausgabe; der
   Proof steht jetzt bei **45/45**. Ohne Baseline wäre er rot — genau das ist der Punkt.
3. **Der Baseline ist eine Arbeitsliste, keine Erlaubnis.** Jeder der 3 Einträge in
   `chapter01/layout-baseline.json` braucht Grund (mindestens 8 Zeichen), **Besitzer und
   Ablaufdatum**; `maxAccepted: 3` ist eine Decke, die nur sinken darf. Ein Eintrag, der
   kein Finding mehr trifft, ist **veraltet** und blockiert ebenfalls. Getestet: einen
   Eintrag entfernt → `layout:check` exit 1; ein Eintrag ohne `owner` oder mit
   Ablaufdatum in der Vergangenheit → Proof rot.

4. **Der Proof glaubt dem Report nicht.** Er rechnet die Geometrie aus den drei Contracts
   neu (`layoutPanel`) und vergleicht sie mit `report.json`. Getestet: eine Box im Report
   um 400 px verschoben → `layout-record-fresh` FAIL, exit 1, 44/45.

Was der Guard **nicht** kann, und was weiterhin Auge und Handarbeit braucht: Schatten
und Licht, Kontrast, „sieht aus wie eine Collage", Schrift-Überlauf innerhalb einer Box,
SFX-Rotation (die SFX-Box ist achsenparallel und deshalb nur grob). Der Guard verhindert
die Fehlerklasse, nicht den Geschmack.

---

## 4. Der Proof misst, was er messen kann

`npm run abnahme:check` → **45/45 PASS** (selbst ausgeführt). Die ursprünglichen 40
Checks, nach Aussage:

| Art | Anzahl | Aussage |
|---|---:|---|
| Seiten wirklich gemessen (Dimension + sha256) + Cutout-Quellhashes | 15 | Datei ist da und unverändert |
| Nur berührt (`%PDF`-Magic, `existsSync`) | 2 | Datei existiert |
| Quelle: Contracts, Cast, Budget | 7 | Eingaben sind konsistent |
| Aus `report.json` übernommen, nicht nachgerechnet | 16 | der Build widerspricht sich nicht |
| **davon inhaltlich geprüft** | **0** | kein Check beurteilt eine Seite |

- `report-pass` kann nicht fehlschlagen: der Build schreibt `status: 'PASS'` als Literal.
- `post-production.mjs:379` schreibt `sourceManifestHash: true` als Konstante.
- `post-changed` braucht pro Seite einen geänderten Pixel **und** einen Mittelwert, der
  die Rundung auf drei Stellen übersteht (rund 7 volle Pixel auf 1080×1000).
- 14 Checks öffnen jede Seite — aber nur für Dimension und Hash. Keiner beurteilt den
  Inhalt. Die zwei neuen Layout-Checks sind die ersten, die eine Aussage über die
  Anordnung treffen.

**Das Quality-Gate ist ein Frost.** Es gibt **20** numerische Usage-Regeln; **19** stehen
exakt auf dem Ist-Wert (7 Platzierungen / Cap 7, `lillith-challenge` 4/4 …). Nur
`action.maxVariantShare` hat Luft: 0,5714 gegen 0,58. Die drei Warnungen sind eine
Share-Warnung und zwei Varianten-Ziel-Warnungen.

Der strengste Validator des Repos, `chapter01/v2/validate.mjs` (8,5 KB), war **nicht
verdrahtet** und lehnte jede heutige Seite ab. In Phase 0 wurde er entfernt. Vorher
ausgeführt:

```
artwork  ok=false  17 errors   "Szene muss exakt 10 Panels haben, gefunden: 1"
action   ok=false  64 errors   "Szene muss exakt 10 Panels haben, gefunden: 5"
dialogue ok=false  17 errors   "Szene muss exakt 10 Panels haben, gefunden: 1"
```

---

## 5. Gewicht — gemessen

```
$ npm run repo:size
repo-weight  894 tracked files  290.69 MiB

class                               files     size   share
production (code, docs, assets)        92   12.80 MiB   4.4%
output (out/)                          11    7.50 MiB   2.6%
archive (old state)                   791  270.39 MiB  93.0%
duplicate surplus: 90.99 MiB in 115 groups (366 of 894 files)
```

| Ebene | Wert | Bedeutung |
|---|---:|---|
| Arbeitsbaum (versioniert) | 290,69 MiB | was ein Clone auscheckt |
| Pack | 370,88 MiB | was ein Clone lädt |
| eindeutige Blobs in der HEAD-Historie | 513,73 MiB | was jemals committet wurde |
| byte-identische Doppel | 90,99 MiB | 115 Gruppen, 366 Dateien |
| ZIP-Blobs | 259,81 MiB roh / **130,40 MiB gepackt** | 7 ZIPs, an HEAD keine |
| Nutzlast ohne `archive/` und `out/` | 12,80 MiB | was das Projekt braucht |

Baumgröße an ausgewählten Commits (Delta gegen den echten Vorgänger):

| Commit | Tree | Delta | Ereignis |
|---|---:|---:|---|
| `c5ad93d` | 127,37 MiB | +127,37 | Start: 5 ZIPs + 72,5 MiB Assets |
| `73c5dcc` | 217,82 MiB | +90,42 | ZIPs unter `Prototypen/` |
| `26b73bc` | 303,24 MiB | +85,42 | ZIPs ersetzt (v2) |
| `b84d41e` | 126,55 MiB | −176,69 | ZIPs entfernt |
| `cc5c219` | 290,62 MiB | **+157,66** | Archiv in **einem** Commit |
| `0354240` | 290,66 MiB | ±0,00 | Gates; Dateizahl +9, Bytes unverändert |

Zwei Commits tragen **98,1 %** des heutigen Trees: der Start und das Archiv. Der einzige
echte Rückschritt war `b84d41e` — die ZIPs kamen vorher als `26b73bc` hinein.

---

## 6. Wie „nur so groß wie nötig" garantiert wird

**Vorher: gar nicht.** Keine CI, kein Size-Script, kein Budget, kein `.gitattributes`,
kein LFS im Einsatz. Die einzige Regel stand im Archiv (`legacy/Prototypen/README.md`:
„ZIPs werden bewusst nicht versioniert") — und das Pack enthält 130,40 MiB genau dieser
ZIPs. Von 25 `.gitignore`-Regeln sind 2 Ausnahmen; von den 23 aktiven trifft heute
**genau eine** einen existierenden Pfad (`node_modules/`). `archive/` und `out/` sind gar
nicht ignoriert.

**Jetzt: ein Gate, das man nicht schönreden kann.**

```bash
npm run repo:size         # Tabelle: production / output / archive, Doppel, größte Dateien
npm run repo:size:check   # Exit 1 bei Budgetbruch
npm run verify            # Proof + Repo-Gewicht in einem Lauf
```

[`repo-budget.json`](../repo-budget.json):

| Klasse | Cap | Warum |
|---|---:|---|
| `production` | 16 MiB (ist 12,80) | Code, Docs, Assets. Luft für Code, nicht für ein neues Bildpaket. |
| `output` | 10 MiB (ist 7,50) | der PDF-Code ist nicht byte-stabil, ein Rebuild schwankt um ~10 KB |
| `archive` | 270,39 MiB / 791 Dateien | **Frost**: Altlast darf schrumpfen, nie wachsen |
| `duplicates` | 91,55 MiB (ist 90,99) | **Frost**: jede neue Kopie fällt durch |

Der Unterschied zu den Usage-Caps: dort ist der Cap eine Bankrott-Erklärung (19 von 20
am Ist-Wert, das Ziel bleibt Warnung). Hier ist der Cap eine **Mauer um Müll**: er erlaubt
keine neue Altlast und legalisiert die alte nicht.

**Drei Regeln, die den Rückfall verhindern:**

1. **Erzeugtes wird nicht versioniert, außer es ist das Ergebnis.** `out/abnahme` ist das
   Ergebnis und bleibt. Zwischen-PNGs, `recompose/`, Kontaktbögen sind Ableitungen.
2. **Ein Template braucht einen Verbraucher, bevor es generiert wird.** 6 Figuren ×
   3 Looks × 3 Hintergründe = 54 Bilder für einen Cast, der nie eine Szene erreicht hat.
3. **Jedes Contract-Feld braucht einen Leser.** `acting`, `continuity`, `assets`,
   `referenceLock` liest keine Produktionsdatei — nur der inzwischen entfernte `validate.mjs`.

**Was das Gate nicht kann:** Es misst den Tree, nicht das Pack. Eine Datei aus HEAD zu
löschen verkleinert den ausgecheckten Baum, aber nicht den Download — ein frischer Clone
lädt weiter das ganze Pack (370,88 MiB), weil die alte Blase über die Historie erreichbar
bleibt. Dafür braucht es eine History-Rewrite, und der ist nur sinnvoll, wenn vorher
entschieden ist, was bleibt.

---

## 7. Altlasten — wo sie liegen

| Pfad | Größe | Status |
|---|---:|---|
| `archive/.../out/chapter01/recompose/pages` | 62,8 MiB | **53/53 byte-identisch** mit `out/recompose-all/v1` |
| `archive/.../out/recompose-all/v1` | 62,8 MiB | dieselbe Seite, zweite Kopie |
| `archive/.../out/chapter01-v2` | 41,60 MiB | Intro, p05, 3 Reparatur-Experimente |
| `archive/.../legacy/assets` | 25,31 MiB | alter Kit-Cast, in keiner Zeile Code referenziert |
| `archive/.../out/chapter01/post` + PDF | 25,20 MiB | Regenerat; die Post-Settings von damals sind nicht archiviert |
| `archive/.../out/portraits` | 22,15 MiB | 54 Porträts toter Figuren (siehe §8) |
| `archive/.../legacy/**/*.mjs` | 37 Dateien | **20 starten nicht** (fehlende Imports); keine Datei ist byte-identisch mit dem Live-Renderer |
| `assets/chapter01/v2/cast/cutouts` | 7,96 MiB | 4 von 12 benutzt; **4,61 MiB** unbenutzt |
| `assets/chapter01/{ad-face,vannon-street-2}.jpg` | 0,36 MiB | **entfernt am 2026-12-13**: von nichts referenziert; Quittung in `docs/store-inventory.json` (Store: `proto/proto-bg-*`) |
| `assets/chapter01/robot-rain.jpg` | 0,20 MiB | bleibt: Quelle für `amb-robot-rain` in `scripts/build-templates.mjs` und `templates.json` |
| `chapter01/v2/intro/` | 53 KB | Output einer Pipeline, deren Builder nur noch im Archiv liegt; 2 referenzierte Assets fehlen |
| `assets/fonts/LibreBaskerville.ttf` | 168 KB | nur von `LICENSE.md` erwähnt, von keinem Code registriert |

**Nicht löschen** (nur einmal vorhanden, echte Evidenz): die 53 V1-Platten
(`archive/.../out/chapter01/pages`, 7,5 MiB), die Reports/JSONs, die vier benutzten
Cutouts plus Raws, die vom Composer registrierten Fonts (Barlow-Familie, Bangers,
Courier Prime), `out/abnahme` als Ergebnis.

**Reihenfolge mit dem besten Verhältnis Größe/Risiko** (nichts davon ausgeführt):

```bash
# 1. Doppelte Re-Compose-Seite entfernen (62,8 MiB, ein Duplikat, null Risiko)
git rm -r archive/2026-12-08/out/recompose-all/v1

# 2. Kopien der Repair-Experimente entfernen (60 Dateien, 13,67 MiB)
#    Die Post-Kopien sind 30/30 identisch, die recompose-Kopien 27/30.
git rm -r archive/2026-12-08/out/chapter01-v2/p05-repair/{dialogue-only,emotion-pose-swap,position-only}/out/{post/pages,recompose}

# 3. Toten Cast entfernen (54 Dateien, 22,15 MiB, 0 Referenzen)
git rm -r archive/2026-12-08/out/portraits

# 4. Pack wirklich verkleinern (History-Rewrite, alle Hashes ändern sich)
#    NUR auf einem Mirror, nie im geteilten Arbeitsbaum:
git clone --mirror <url> ../backup.git && cd ../backup.git
git filter-repo --invert-paths --path-glob '*.zip' --force
git reflog expire --expire=now --all && git gc --prune=now --aggressive
git push --mirror origin
```

Schritt 1–3 verkleinern den Tree um 98,66 MiB ohne eine Zeile Code. Schritt 4 fasst nur
die ZIPs: ein Pfad-Filter auf `archive/` bringt wenig, weil diese Dateien vorher unter
`out/…` lagen und über die alten Commits erreichbar bleiben. `out/abnahme` bleibt
versioniert — es ist der Zweck des Repos, nicht sein Müll.

---

## 8. Wo unpassende Templates entstanden sind

| Template | Wo | Kosten | Benutzt heute? |
|---|---|---:|---|
| Portrait-Matrix: 6 Figuren × 3 Looks × 3 Hintergründe | `archive/.../out/portraits` | **54 JPG, 22,15 MiB** | **nein** — `rin`, `kessler`, `yuki`, `marlene`, `toma`, `emi` kommen in keiner Live-Datei vor |
| Repair-Varianten als Vollkopie | `archive/.../out/chapter01-v2/p05-repair` | 179 Dateien, 20,66 MiB | **nein** — **57 von 90** Seiten-JPEGs sind byte-identisch mit dem Basis-Render, die 30 Post-Kopien 30/30 |
| 10-Panel-Regelbuch `scene/2` | `chapter01/v2/validate.mjs` | 8,5 KB Code, **64 Fehler** gegen den Live-Contract | **nein**, in Phase 0 entfernt |
| 10-Panel-Intro-Storyboard | `chapter01/v2/intro/` | 53 KB live + 11,22 MiB Archiv | **nein** — Builder nur im Archiv |
| Cast-Matrix „3 Slots pro Figur" | `assets/chapter01/v2/cast/cast.json` | 9,1 MiB | **als Inventar ja, als Komposition nein:** `slot` wird validiert und von keiner Render-Funktion gelesen. ART-01 und ACT-01 sagen `establishing`, zeichnen `action`; ACT-03 sagt `reaction` und benutzt die `dialogue`-Variante |
| Live-Contracts als Stempel | `chapter01/v2/scene-abnahme-*.json` | 25 KB | **ja** — 7 Seiten aus 7 Layer-Signaturen (6, wenn man `mirror` ignoriert), 3 Hintergründen, 4 Cutouts; ACT-02 ≡ ACT-04 |

Der gemeinsame Fehler ist immer derselbe: **es wurde vervielfacht, bevor es einen
Verbraucher gab.** Die Matrix multiplizierte Figuren × Looks × Hintergründe, die
Repair-Pipeline kopierte zehn Seiten, um eine zu zeigen, und der Contract-Stempel setzt
dieselbe Pose in dieselbe Gasse.

**Was den Text-Kollisionen fehlt, ist Daten:** `dialogue[]` trägt `{speaker, text, side}`
— keine Box, kein Schwanzziel, keinen Face-Anker. Der Composer stapelt Blasen von
`H − 54` nach oben, `maxW` 470/510, `x = 42` (composer.mjs, `dialoguePlacements`). Drei
Felder würden es lösen: `dialogue[].box {x,y,w,h}`, `cutout.face {x,y,r}`,
`panel.shot.id` plus eine Guard-Regel gegen doppelte `shot.id`. Bis dahin hält der Guard
den Ist-Zustand und blockiert neue Fälle.

---

## 9. Widersprüche, die sofort auffallen

| Behauptung | Realität |
|---|---|
| „Der Produktionsstand enthält nur Code, Docs, das Archiv und `out/abnahme/`" | `assets/` = 12,35 MiB, ohne die der Build nicht läuft |
| README-Tabelle: „40/40, unabhängig nach dem Build geprüft" | jetzt 45/45: Datei-Integrität, Geometrie und eine Neuberechnung aus den Contracts — aber keine Bildqualität |
| „genau ein Grain-Pass" | Contract-Grain + Post-Grain = 2, Vignette ebenfalls 2 |
| `LICENSE.md`: Code „MIT", lizenziert `dossier/render.mjs`, `kit/*.mjs`, `index.html`, `kit/serve.mjs` | `package.json`: **ISC**; alle vier Pfade existieren nicht; `chapter01/**` und `scripts/**` sind gar nicht erwähnt |
| `LICENSE.md` nennt Libre Baskerville, nicht Bangers | umgekehrt: `composer.mjs` registriert Bangers, Libre Baskerville wird nie geladen |
| Architektur-SVG zeigt die Pipeline | `quality-gate.mjs`, `matte-finish.mjs` und `layout-guard.mjs` fehlen als Boxen |
| README „Stand: fertig" | `docs/post-polish-perspectives.md` listet ~14 offene High-Defekte — und wird von der README nicht verlinkt |

Das beste Dokument im Repo ist `post-polish-perspectives.md`. Es ist ehrlich, genau,
und von der Startseite aus unsichtbar. Dieses Audit verlinkt es bewusst: der Leser soll
die grüne Tabelle **und** den Bericht sehen, der sie einschränkt.

---

## 10. Nicht geprüft / Grenzen

- Der Guard urteilt über Geometrie, nicht über Ästhetik. „Sieht aus wie eine Collage"
  bleibt eine begründete Meinung; „derselbe Shot, 1,93× Upscale" ist eine Messung.
- SFX-Boxen sind `approximate` (keine Rotation) und werden nicht auf Gesichter geprüft.
- Der PDF ist nicht byte-reproduzierbar (pdf-lib schreibt Zeitstempel). Ein Proof-Hash
  auf das PDF wäre nur für einen Lauf gültig.
- Die History-Rewrite-Befehle in §7 wurden **nicht** ausgeführt; die 130,40 MiB kommen
  aus `git verify-pack`, nicht aus einem Testlauf.
- Das Repo ist ein Linked Worktree; `/workspace/repo.git` (372 MiB) wird mit anderen
  Arbeitsbäumen geteilt. Hier darf nichts umgeschrieben werden.
- Kein CI, kein Browser-Test, kein Druck-PDF. „PDF-Labels unter Druckgröße" bleibt offen.

---

## 11. Nächste drei Schritte

1. **Gewicht:** §7 Schritte 1–3 ausführen (−98,66 MiB Tree, kein Code betroffen), danach
   das Repo-Budget auf den neuen Ist-Wert senken.
2. **Ehrlichkeit:** die README-/LICENSE-Sätze aus §9 korrigieren, `post-polish-perspectives.md`
   verlinken, `feather-cast.mjs` löschen (0 Importeure, schreibt Cutouts in place);
   `validate.mjs` ist in Phase 0 entfernt.
3. **Bild:** die 3 Baseline-Einträge abarbeiten, bis der Baseline leer ist. Das ist der
   einzige Weg, der Guard und Bild zugleich schärft — und der Grund, warum die Einträge
   einen Grund brauchen.

**Kürzester echter Fortschritt:** die Quellen der drei Cover-Upscales neu erzeugen
(≥1600 px) — das entfernt die drei Baseline-Einträge an der Wurzel. Erst danach lohnt
es, über die Schwellen zu reden.
