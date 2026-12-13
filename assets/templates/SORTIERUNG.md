# Porträt-Sortierung (Factory-Cast → Templates)

Quelle: `github.com/vannon091118/agent-factory` (main `debf27a`, 2026-12-09).
Der Cast ist geteilt: dieselben Figuren spielen im Leitstand (Factory) und im
Manhwa-Kit (dieses Repo). Die Bilder liegen im Store
`vannon-Art/factory-assets` (IDs in `templates.json`, Pfad `templates/references/…`
im ZIP); dieses Repo hält nur den Kanon und diesen Text. Bauen und prüfen:
`docs/template-pack.md`.

## usable/ — brauchbar, selber Stil, erkennbar zusammengehörig

- `agent-<id>.png` (30): quadratische Farbbild-Porträts im warmen
  Werkstatt-Stil (Cel-Shading, Bernsteinlicht, Holz/Werkzeug-Kulisse).
- `agent-<id>-cut.png` (30): dieselben Figuren freigestellt (Alpha).
- `legacy-<id>-photo.png` (4 Kernfiguren): freigestellte Legacy-Porträts —
  pixelgleich zu den lokalen `assets/portraits/*.jpg`.
- Banner (`banner-*.webp`, wurde wegen Duplikat-Sparsamkeit nicht doppelt
  abgelegt — Originale liegen im Factory-Repo unter `docs/banners/characters/`).

Alle 30 tragen genau drei Erkennungsmerkmale (`PORTRAIT_MARKS`, CAST.md im
Factory-Repo) — darum sind sie als Familie erkennbar.

## rejected/ — aussortiert (nur Provenienz, keine Vorlage)

- `legacy-<id>-a.png` / `legacy-<id>-b.png` (8): Guild-Vorschau —
  95–99 % dunkle Silhouette bzw. Strichzeichnung (prüfbar per Pixelmittel).
  Als Vorlage unbrauchbar, deshalb getrennt abgelegt statt gelöscht.

## generated/ — fehlend, im selben Stil nachgeneriert

- `<id>-stylefill.png` (vannon, shinon, lhytaria, lillith, jenova):
  Für die Kern-5 lag als Farb-Grundlage nur die Silhouette bzw. ein
  stark gestauchter Bannerstreifen vor. Nachgeneriert im Factory-Stil
  (warme Werkstatt, Cel-Shading, drei Merkmale je Figur) und als
  `generated` markiert. Sie sind **keine** Pixelquelle der 192er-Matrix
  und ersetzen die lokalen Referenzen (cast.json) nicht.

## Zwei Vannons

- **Lokal (dieses Repo):** Entwickler, 27 — dunkelbraun unordentliches Haar,
  Amber-Augen, Stoppeln, schwarze Over-Ears am Hals, braune Techwear-Jacke.
  Quelle aller 192 Slots (`assets/chapter01/v2/cast/cast.json`, unverändert).
- **Factory-Alias „Schmied-Vannon“:** Schmiedemeister — rußiges Stirnband,
  Schutzbrille im Haar, Hammer mit Funken. Dieselbe Rolle, Genre-Kostüm
  der Factory. Liegt nur im Referenzpack (`cast30/agent-vannon.png`,
  `generated/vannon-stylefill.png`), wird hier nicht als Vorlage benutzt
  und nicht still mit dem Entwickler-Vannon vermischt.

Story-Brücke (lustig, aber ehrlich markiert): Tagsüber repariert Vannon in
der Werkstatt nicht nur Drucker — abends schmiedet er als „Schmied-Vannon“
im Factory-Leitstand an Aufträgen. Ein Mann, zwei Schichten, zwei Kostüme.
