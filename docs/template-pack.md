# Template-Pack — aus dem Store gebaut, nicht aus dem Repo

Bis 2026-12-13 lagen 379 Bilder des Template-Packs in `assets/templates/`
(24,04 MiB von 32,16 MiB Repo). Jedes war byte-identisch mit einer Datei im
Store `vannon-Art/factory-assets` — geprüft über sha256, 379 von 379, keine
Lücke. Das Repo hielt also 24 MiB Kopien von Bytes, die es schon im Store gab.
Jetzt gibt es drei Leser, die alle aus dem Store lesen, und die Bilder sind weg.

## Drei Leser, ein Katalog

| Leser | vorher | jetzt |
|---|---|---|
| `assets/templates/templates.json` (Kanon) | `file: "assets/templates/…png"` | `store: "cutouts/tpl-…png"` + `pack: "templates/…png"` |
| `scripts/audit-templates.mjs` | las `e.file` aus dem Repo | `resolveAsset(e.store)` → `out/store-cache/` |
| `scripts/build-asset-zips.mjs` | `walk(assets/templates)` in den ZIP | `resolveAsset` je `store`-ID in den ZIP |

Der Kanon nennt zwei Dinge pro Bild:

- `store` — die ID im Store (`cutouts/tpl-…png`, `proto/proto-bg-…png`,
  `fx/fx-…png`, `references/…png`). Der Store ist öffentlich, kein Token.
- `pack` — der Pfad im ZIP. Er ist der alte Repo-Pfad ohne `assets/`, damit
  ein Nutzer im Download alles wiederfindet, was er vorher fand.

Der sha256 steht nicht im Kanon, sondern in `chapter01/v2/store-catalog.json`
(356 Einträge, gebaut aus `index/assets.json`). Ein Bild wird nur gezeichnet,
eingerichtet oder gezippt, wenn die heruntergeladenen Bytes diesen Hash treffen.
Stimmt er nicht: harter Fehler, kein „weiter mit dem alten Bild“.

Befehle:

```
npm run templates:store          # IDs binden/neu schreiben (nach Inhalt, nicht nach Namen)
npm run templates:store:check    # Kanon gegen den Store-Index prüfen (in npm run verify)
npm run store:catalog            # Katalog aus dem Store-Index neu bauen
npm run templates:audit          # 192 Slots pixelweise gegen den Store nachrechnen
npm run packs:build              # beide ZIPs bauen (dist/assets/)
```

`templates:store` bindet per Inhalt: es hasht die lokale Datei und nimmt den
Store-Eintrag mit demselben sha256. Zwei Treffer brechen ab, kein Treffer bricht
ab. Ein Bild, das nur im Repo liegt, wird nicht entfernt — es muss erst in den
Store, weil Löschen die einzigen Bytes verlöre.

## Wie das Pack entsteht

`npm run release:package` (bzw. CI auf `main`) ruft `scripts/package-release.mjs`,
das `writeAssetPacks(dir)` aufruft. Das Templates-ZIP hat 382 Einträge:
379 Bilder aus dem Store, dazu `templates/templates.json`, `templates/SORTIERUNG.md`
und `SOURCE.md`. Gemessen: 24,35 MiB ZIP aus 24,28 MiB Rohbytes, 379 Bilder
gegen 379 Store-IDs geprüft.

Determinismus: Store-Methode (keine Kompression), Einträge nach Pfad sortiert,
fester Zeitstempel, feste Attribute. Gleiche Eingabe → gleiches ZIP. Nach der
Migration sind das alte und das neue ZIP bis auf zwei Textdateien identisch:
`templates/templates.json` (nennt jetzt IDs) und `SOURCE.md` (nennt jetzt den
Store). Alle 379 Bild-Einträge sind byte-gleich.

## Der Download, wenn der Store nicht erreichbar ist

Entschieden: **Release-Asset als Rückfallebene, Cache als Bausteine.**

1. **Bauen:** `resolveAsset` liest zuerst `out/store-cache/` (gitignored) und
   prüft den sha256. Ein Treffer heißt: kein Netz nötig. Gemessen mit
   abgeschaltetem `fetch`: das ZIP hat denselben sha256 wie der Online-Bau.
2. **Ausliefern:** `assets-templates.zip` liegt als unveränderliches Asset am
   GitHub-Release `Kapitel 01 Teil 1`. Wer das Pack braucht und den Store nicht
   erreicht, lädt dieses ZIP. Es ist der Output eines geprüften Baus.
3. **Prüfen:** `node scripts/audit-templates.mjs --zip <datei>` liest das ZIP
   ohne Store und vergleicht jedes Bild mit seinem Store-sha256 (aus dem
   Katalog). Gemessen: 382 Einträge, 379 Bilder geprüft, PASS.

Kein neuer Cache-Server, kein Vorab-Build im CI-Repo. Das Release-Asset ist
schon da, unveränderlich und mit einem Befehl prüfbar; ein zweiter Speicher
wäre eine zweite Quelle der Wahrheit.

## Was repo-lokal bleibt (und warum)

- `assets/templates/templates.json` und `SORTIERUNG.md`: Text, keine Pixel.
- `assets/chapter01/v2/cast/cutouts/lhytaria-close-skeptical.png`: der Store hat
  nur das Rohfoto, nicht den freigestellten PNG. 12 der 192 Slots leiten sich
  davon ab; ihr Kanon-Eintrag nennt darum `sourceFile` (Repo) statt
  `sourceStore`. Steht so in `docs/store-gaps.md`, nicht stillschweigend.
- `assets/chapter01/…` (6 Bilder) und `assets/portraits/…` (4): eigener Job,
  Verbraucher im Renderpfad. Nicht Teil dieser Migration.

## Quittungen

`docs/store-inventory.json` hält pro entferntem Bild Repo-Pfad, Store-ID,
sha256, Bytes und den Commit, der die Kopie gelöscht hat (379 Einträge).
`npm run store:inventory:check` prüft: Store-Hash stimmt, Repo-Kopie ist weg,
`git show <commit>^:<repo>` liefert genau die quittierten Bytes. `docs/store-duplicates.md`
listet jede Doppelung, `docs/store-gaps.md` jede Lücke.
