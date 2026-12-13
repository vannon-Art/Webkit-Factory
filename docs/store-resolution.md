# Store-Auflösung — wie ein Bildname zu einer Datei wird

Dieses Dokument beschreibt den einen Weg vom Store in den Renderer.
Code: `chapter01/v2/store-resolve.mjs`, `chapter01/v2/layer-stack.mjs`,
`chapter01/v2/greenscreen.mjs`. Katalog: `chapter01/v2/store-catalog.json`.
Bauen: `npm run store:catalog`. Prüfen: `npm run store:catalog:check`.
Beweis: `npm run store:proof` → `out/store-proof/`.

## Vorher

Der Renderer hat einen Layer-`src` genommen und ihn mit `ROOT` verbunden:

```js
img = await loadImage(path.join(ROOT, rel));   // rel = "assets/chapter01/workshop-wide.jpg"
```

Das heißt: **jeder** Bildname war ein Pfad im eigenen Repo. Die sieben
Abnahme-Seiten lesen `assets/chapter01/…`; die Cast-Cutouts lesen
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
Contract           scene-*.json        { "role": "room", "store": "inbox/wave-2/room-workshop-bare.jpg" }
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
| `path` | Pfad im Store | `inbox/wave-2/room-workshop-bare.jpg` |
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
den Katalog-Bau ab.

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
bleiben unverändert und lesen weiter `assets/chapter01/`; deshalb ändert sich
keine Golden-Datei.

## Was noch offen ist

- **Die Layer-Familien liegen nicht auf `main`.** `ext-`, `room-`, `opening-`,
  `prop-` gibt es nur in `inbox/wave-2/` auf `feat/wave-2-layers`. Der Katalog
  pinnt sie deshalb auf einen Commit (`978df41…`), nicht auf die Branch. Sobald
  sie im Store-Index stehen, ändert sich ihre ID und `npm run store:catalog`
  schreibt den Katalog neu.
- **Der Katalog kennt nur, was ein Contract nennt.** 592 Assets im Store, 5 im
  Katalog. Das ist Absicht: eine ID kommt erst in den Katalog, wenn eine Seite
  sie braucht. Ein „alles indizieren" wäre ein zweiter Index, der wieder
  veraltet.
- **Kein automatischer Sync-Commit.** `store:check` und `store:catalog:check`
  brauchen Netz. Ein frischer Clone ohne Netz kann bauen, weil der Katalog im
  Repo liegt — aber nicht prüfen, ob der Store weitergezogen ist.
- **Perspektive prüft der Renderer nicht.** Der Store-Report von wave-2 sagt:
  der Tisch ist aus 1,0 m Kamera gezeichnet, der Raum aus 1,55 m. Die Auflösung
  setzt den Prop in das gemessene Zielrechteck; sie repariert die Kamera nicht.
  Das muss die Generierung liefern, nicht die Runtime.
- **`layout-guard` sieht die neuen Layer nicht.** Er prüft Text, Figuren und
  Platten. `room`, `opening` und `prop` erzeugen keine Geometrie-Sätze. Für
  Seiten mit Text ist das ausreichend; eine Prüfung „Öffnung liegt im Fenster"
  fehlt.
