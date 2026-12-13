# Store-Lücken: Repo-Bilder ohne Store-Entsprechung

Erzeugt von `npm run store:inventory` aus `git ls-files` und dem Store-Index (`vannon-Art/factory-assets@main`). Prüfen: `npm run store:inventory:check`.

**389 von 389 Repo-Bildern loesen sich per Inhalt im Store auf.** Keine Luecke.

## Was das für den Store bedeutet

Der Store ist die Bezugsquelle für alles, was schon dort liegt. Diese Liste ist die Arbeitsliste für den Store: jede Zeile ist ein Kandidat, den jemand in den Store legen und danach hier entfernen muss. Die Reihenfolge ist die Größe, nicht die Wichtigkeit.

## Kandidaten

| Datei | KiB | Grund |
|---|---:|---|

Summe: 0.00 MiB in 0 Dateien.

## Bewusst noch nicht migriert

Diese Dateien liegen byte-identisch im Store und bleiben trotzdem im Repo. Jede Zeile nennt den Grund und die Zahl. Sie sind keine stille Ausnahme: `store:inventory:check` prueft sie bei jedem Lauf.

| Bereich | Dateien | doppelt im Store | Größe | Grund |
|---|---:|---:|---:|---|
| `chapter01` | 6 | 6 | 1.96 MiB | Abnahme-Vertraege und Cast/Template-Build lesen lokale Pfade; die Store-Kopien sind `proto/` und damit keine Abnahme-Familie. |
| `portraits` | 4 | 4 | 0.45 MiB | Wird von `cast.json` als `source` geprueft; Migration braucht Store-Aufloesung im Cast-Gate. |
| `templates/ambiente` | 7 | 7 | 1.78 MiB | Quelle fuer `templates.json` und `scripts/build-templates.mjs`; das Pack liest lokale Dateien. |
| `templates/characters` | 192 | 192 | 9.80 MiB | Produkt der Template-Matrix: `templates.json` und der Template-Pack lesen lokale Dateien. Migration braucht Download-Pfad im Pack. |
| `templates/effects` | 4 | 4 | 0.34 MiB | Wie characters: Teil des Template-Packs. |
| `templates/references` | 176 | 176 | 12.13 MiB | Referenzblatt, kein Render-Input; `scripts/audit-templates.mjs` verlangt die lokalen Dateien. |

