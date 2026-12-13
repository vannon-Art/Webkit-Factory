# Store-Auflösung — wie ein Bildname zu einer Datei wird

Dieses Dokument beschreibt den einen Weg vom Store in den Renderer.
Code: `chapter01/v2/store-resolve.mjs`, `chapter01/v2/layer-stack.mjs`,
`chapter01/v2/greenscreen.mjs`. Katalog: `chapter01/v2/store-catalog.json`.
Bauen: `npm run store:catalog`. Prüfen: `npm run store:catalog:check`.
Beweis: `npm run store:proof` → `out/store-proof/`.
Drei gemessene Seiten: `npm run store:pages` → `out/store-pages/` und
`docs/store-pages/` (Contact-Sheet + `report.json`).

## Vorher

Der Renderer hat einen Layer-`src` genommen und ihn mit `ROOT` verbunden:

```js
img = await loadImage(path.join(ROOT, rel));   // rel = "assets/chapter01/workshop-wide.jpg"
```

Das heißt: **jeder** Bildname war ein Pfad im eigenen Repo. Die sieben
Abnahme-Seiten lasen `assets/chapter01/…`; die Cast-Cutouts lasen
`assets/chapter01/v2/cast/cutouts/…`. Der Store kam nur an einer Stelle vor:
`chapter01/v2/store-alpha.json` hielt für 13 Cutouts eine Alpha-Maske, damit
Slot-Regeln und Layoutbogen eine Silhouette zeichnen können. **Kein einziges
Pixel einer Seite kam aus dem Store.** Von 344 Cutouts im Store hatten 332
keinen Verbraucher, weil der Renderer sie gar nicht sehen konnte.

`scripts/store-sync.mjs` lud diese 13 PNGs, prüfte ihren sha256 und schrieb
das Profil. Der Schritt war ehrlich, aber er endete bei einer Maske — nicht bei
einem Bild.

## Jetzt

Drei Schritte, jeder mit einer klaren Aufgabe:

```
Contract           scene-*.json        { "role": "room", "store": "backgrounds/room-workshop-night.jpg" }
Katalog            store-catalog.json  id -> Familie, Pfad, Maße, Alpha, sha256, ref
Cache              out/store-cache/    die geprüften Bytes, gitignored
```

Der Renderer sieht am Ende einen **absoluten Pfad auf eine geprüfte Datei**.
Er sieht keinen Store, kein Netz, keine ID. Deshalb bleibt `composer.mjs`
mechanisch.

### Der Vertrag pro Asset

Mehr gibt es nicht. Sieben Felder, ein Eintrag pro ID:

| Feld | Bedeutung | Beispiel |
|---|---|---|
| `id` | der Schlüssel, den ein Contract nennt. Heute identisch mit `path`. | `cutouts/vannon-desk-guarded.png` |
| `family` | `cutout`, `background`, `ext`, `room`, `opening`, `prop` | `room` |
| `path` | Pfad im Store | `backgrounds/room-workshop-night.jpg` |
| `width` / `height` | Maße der Quelldatei in Pixeln | `832` / `1248` |
| `alpha` | `rgba` (echter Alphakanal), `green` (Greenscreen, wird beim Composen gekeyt), `none` | `none` |
| `sha256` / `bytes` | Hash und Größe genau dieses Blobs | `90ccac…` |
| `ref` | `main` oder ein Commit-SHA. Eine Branch ist kein Pin. | `978df41…` |

Der Katalog speichert **keinen** globalen Store-Commit. Sonst würde jede
Store-Bewegung, die dieses Kapitel nicht betrifft, `store:catalog:check` rot
machen — und ein Gate, das immer rot ist, wird ignoriert. Jedes Asset trägt
seinen eigenen `sha256` und `ref`; nur diese Drift zählt.

Eine ID ist ein Pfad, kein geratener Name: `cutouts/…` und `backgrounds/…`
kommen aus `index/assets.json`, `ext-…`, `room-…`, `opening-…`, `prop-…`
werden an ihrem Dateinamen erkannt. Eine ID, die zu keiner Familie passt, bricht
den Katalog-Bau ab. Vier weitere Familien: `reference` (Rohquelle oder
Referenzblatt, gelesen vom Cast-Gate, nie gezeichnet), `proto` (ein Prototyp;
keine Stack-Rolle akzeptiert ihn, siehe `AGENTS.md`), `fx` (Effektplatte aus
`fx/fx-…png`, ein Overlay, keine Stack-Rolle) und die Template-Matrix unter
`cutouts/tpl-…png`.

Seit 2026-12-13 liest auch das Template-Pack über diesen Katalog: 379 Bilder,
315 Store-IDs, 19,33 MiB im Store, vorher 24,04 MiB Kopien im Repo. Der Kanon
`assets/templates/templates.json` nennt `store` und `pack`, `npm run templates:audit`
rechnet jeden Slot aus Store-Bytes nach, das Release-ZIP entsteht aus dem Store.
Details, inklusive der Rückfallebene ohne Store: `docs/template-pack.md`.

Ein Layer darf die ID in `store` nennen (Stack-Verträge) oder in `src`
(Abnahme-Verträge). Beide Wege enden im selben Katalog. Ein `src`, das weder
eine existierende Repo-Datei noch eine Katalog-ID ist, bricht den Build ab
(`Quelle weder im Repo noch im Store`).

### Was passiert, wenn etwas fehlt

| Fall | Verhalten |
|---|---|
| ID steht nicht im Katalog | `StoreAssetMissingError` (`code: STORE_ASSET_MISSING`). Der Build bricht ab. |
| Download ist kein 200 | derselbe Fehler, mit Status und URL. |
| Bytes passen nicht zum `sha256` | harter Fehler. Kein „weiter mit dem alten Bild". |
| Cache-Datei ist kaputt | wird gelöscht und neu geladen; stimmt sie danach nicht, harter Fehler. |
| Layer setzt `"onMissing": "placeholder"` | gezeichneter Platzhalter: magenta Rahmen, Text `MISSING STORE ASSET` und die ID. Nie ein anderes Bild. |

Der Platzhalter ist eine bewusste Entscheidung pro Layer. Die Voreinstellung
ist Scheitern, weil ein falsches Bild im fertigen Kapitel teurer ist als ein
roter Build.

### Die Schichtfolge

`<panel>.stack` ist eine geordnete Liste. Die Rolle legt das z-Band fest, nicht
der Autor:

| Rolle | Familie | z | Zeichnung |
|---|---|---|---|
| `ext` | `ext-<place>-<weather>.jpg` | 0 | Platte, randlos |
| `room` | `room-<place>-<detail>.jpg` | 100 | Platte, stanzt ihre Fenster selbst |
| `opening` | `opening-<place>-<type>.png` | 200 | Greenscreen-Rahmen, Glas gekeyt |
| `prop` | `prop-<place>-<object>.png` | 300 | Greenscreen-Objekt |
| `figure` | `cutouts/<character>-<pose>.png` | 400 | Cutout mit echtem Alpha |

Regeln, die der Compiler durchsetzt (`validateStack`):

- Eine Rolle außerhalb dieser fünf ist ein Fehler.
- Steht eine Rolle nach einer höheren (`figure` vor `room`), ist das ein Fehler.
  Die Liste wird **nicht** stillschweigend umsortiert.
- Die Familie muss zur Rolle passen (`room` braucht `room-…`, nicht ein Cutout).
- `crop` liegt in 0..1; `rect` braucht `x`, `y`, `w`, `h` als Zahlen.

Warum das z-Band und nicht die Listenreihenfolge? Weil ein Contract umsortiert
werden kann, ohne dass jemand die Absicht ändert. Das Band macht die Absicht
prüfbar, und der Fehler nennt beide Rollen.

### Die Öffnung stanzt den Raum

Eine `opening-*.png` ist an **zwei** Stellen transparent: hinter dem Rahmen
und im Glas. Nur das Glas ist ein Loch. Deshalb:

1. Key: `g > r+40 && g > b+40` → transparent, dann 1 px Choke, dann Despill
   (`g = max(r, b)`). Ohne Choke und Despill bleibt ein grüner Saum.
2. `glassMask`: Bounding-Box der deckenden Pixel (der Rahmen), dann Flood von
   der Bounding-Box-Kante über die transparenten Pixel. Was transparent ist und
   vom Rand nicht erreichbar ist, ist Glas.
3. Der Raum wird auf einer **eigenen** Leinwand gezeichnet und dort mit
   `destination-out` und der Glas-Alpha gestanzt. Erst dann kommt er auf die
   Seite — sonst würde `destination-out` auch die Außenplatte darunter fressen.
4. Ist der Rahmen nicht geschlossen, findet die Maske kein Glas und der Build
   bricht ab. Der Fehler ist sichtbar, nicht still.

## Der Beweis

`chapter01/v2/scene-store-proof.json` — eine Seite, fünf Store-Dateien, alle
per ID aufgelöst und per sha256 geprüft. `npm run store:proof` schreibt
`out/store-proof/report.json` mit Rolle, z, Store-ID, Cache-Pfad, sha256 und
ref pro Schicht.

Die Seite ist ein Beweis, kein Teil von Abnahme 01. Die sieben Golden-Seiten
lesen seit der Migration ebenfalls Store-IDs. Ihre Pixel sind byte-identisch
geblieben (`352879c9…` vor und nach dem Umbau); die Golden-Datei wurde nur neu
eingefroren, weil der Layout-Record jetzt ID-Namen statt Repo-Pfade trägt.
Gemessen und aufgelistet von `npm run store:inventory`.

## Drei Seiten, vier Messwerte

`chapter01/v2/scene-store-pages.json` hält drei Seiten: `workshop`,
`vannon-desk`, `window-apartment`. `npm run store:pages` rendert sie und misst
jede mit `chapter01/v2/page-measure.mjs`:

| Frage | Messung | Code |
|---|---|---|
| Sitzt die Öffnung im Fenster? | Glasbox gegen Fensterfläche, px pro Kante | `darkComponents`, `mapBox`, `boxDelta`, `coverage` |
| Zeigt das Loch die Außenplatte? | Anteil der Lochpixel, die der Außenplatte näher liegen als dem Raum; bester Versatz | `closestToExt`, `bestShift` |
| Steht der Prop auf dem Boden? | Unterkante gegen die starke Bodenkante im Streifen | `alphaBox`, `floorLine` |
| Wird die Figur von oben verdeckt? | Schnitt der Figuren-Alpha mit jedem Layer über ihr | `alphaMask`, `maskOverlap` |

Die Fensterfläche wird **nicht** geraten: der Contract nennt je Seite eine
Schwelle und ein Suchfenster, `darkComponents` findet die dunklen Blenden und
vereinigt ihre Box. Das Contact-Sheet zeichnet diese Box in Cyan — stimmt sie
nicht, sieht man es im Bild. Die Figuren-Alpha kommt aus dem gekeyten Matte ohne
den Kontaktschatten, sonst misst man, wo der Schatten aufhört.

Fehlt eine Familie im Store, steht das im Bericht und der Layer zeichnet den
dokumentierten Platzhalter. `store:pages` ist kein Gate; es ist ein Beweis mit
Zahlen.

## Was noch offen ist

- **Die Layer-Familien liegen auf `main`, aber nicht beieinander.** Der Store
  ist während dieser Arbeit weitergezogen: `main`, 754 Dateien.
  Davon 15 `ext-`, 10 `room-`, 5 `opening-`, 7 `prop-`. Die
  Außenplatten verteilen sich auf fünf Orte: `backstreet` und `city-street` je
  sechs Wettervarianten (832x1248, Seitenformat), dazu je eine Nachtplatte für
  `corridor-lobby`, `window-apartment` und `workshop` (832x624, Querformat).
  Die Fenster-PNGs liegen unter `props/`, nicht unter `cutouts/`:
  `props/opening-<place>-<type>.png`. Nur ein Ort hat alle vier Familien
  (`workshop`, 2 Räume); `corridor-lobby` und `window-apartment` haben
  Außenplatte, Raum und Öffnung, aber kein Möbel; `corridor-lobby`s Raumplatte
  zeigt zudem überhaupt kein Fenster, nur Türen. Die vier Altlasten in
  `inbox/wave-2/` bleiben auf Commit `978df41…` gepinnt.
- **Der Katalog kennt nur, was das Repo liest.** 754 Assets im Store, 356 im
  Katalog (Stand 2026-12-13; 315 davon gehören zum Template-Pack). Das ist Absicht: eine ID kommt erst in den
  Katalog, wenn ein Vertrag, das Cast-Gate oder ein In-Memory-Build
  (`CHAPTER.store.namedIds`) sie nennt. Ein „alles indizieren" wäre ein zweiter
  Index, der wieder veraltet. Ein Layer mit `onMissing: "placeholder"` kommt
  bewusst **nicht** in den Katalog: er benennt eine Lücke, kein Asset.
- **Die Migration ist eine Quittung, keine Behauptung.** `docs/store-inventory.json`
  hält pro entferntem Repo-Bild den Store-Pfad und den sha256 der Bytes. Der
  Check vergleicht diesen Hash mit dem Store-Index und verlangt, dass die
  Repo-Kopie weg ist. `docs/store-gaps.md` listet die Repo-Bilder, die keine
  Store-Entsprechung haben; `docs/store-duplicates.md` jede Doppelung mit Hash.
- **Kein automatischer Sync-Commit.** `store:check` und `store:catalog:check`
  brauchen Netz. Ein frischer Clone ohne Netz kann bauen, weil der Katalog im
  Repo liegt — aber nicht prüfen, ob der Store weitergezogen ist.
- **Perspektive prüft der Renderer nicht.** Der Store-Report von wave-2 sagt:
  der Tisch ist aus 1,0 m Kamera gezeichnet, der Raum aus 1,55 m. Die Auflösung
  setzt den Prop in das gemessene Zielrechteck; sie repariert die Kamera nicht.
  Das muss die Generierung liefern, nicht die Runtime.
- **`layout-guard` sieht die neuen Layer nicht.** Er prüft Text, Figuren und
  Platten. `room`, `opening` und `prop` erzeugen keine Geometrie-Sätze. Die
  Messung „Öffnung liegt im Fenster" existiert in
  `chapter01/v2/page-measure.mjs` und läuft in `npm run store:pages`, aber sie
  ist kein Gate: sie meldet Zahlen, sie bricht keinen Build ab.
- **Die Öffnungen passen nicht zu ihren Fenstern.** Gemessen über
  `store:pages`: `window-apartment` 1,001:1 (Öffnung und Fenster haben dieselbe
  Form), `vannon-desk` 1,42:1, `workshop` 2,27:1. Der Autor kann die Öffnung nur
  durch anisotropes Strecken in das Fenster setzen; die Verzerrung ist der
  Preis für 0 px Randabweichung.
- **Kein Prop kann vor einer Figur stehen.** Das z-Band ist fest
  (`prop` 300 < `figure` 400). Ein Tisch, hinter dem jemand sitzt, wird von der
  Figur übermalt: gemessen 40 894 px auf `vannon-desk`, 15 368 px auf
  `workshop`. Abhilfe wäre eine zweite Prop-Rolle über der Figur.
- **Props haben keinen Kontaktschatten.** `drawSourceLayer` malt nur das
  gekeyte Objekt; der Bodenkontakt ist reine Geometrie. Cutouts haben einen
  (`floorShadow`), Props nicht.
- **Außenplatten sind 3:2, Seiten sind 2:3.** Ohne `fit: "cover"` streckt
  `drawPlateLayer` die Außenplatte um Faktor 2 in die Seite. `layer-stack`
  reicht `fit` jetzt durch; `cover` hält einen Maßstab für beide Achsen.
