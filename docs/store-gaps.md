# Store-Lücken: Repo-Bilder ohne Store-Entsprechung

Erzeugt von `npm run store:inventory` aus `git ls-files` und dem Store-Index (`vannon-Art/factory-assets@main`). Prüfen: `npm run store:inventory:check`.

**10 von 10 Repo-Bildern loesen sich per Inhalt im Store auf.** Keine Luecke.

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

