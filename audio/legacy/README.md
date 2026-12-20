# Legacy / Altlasten — nichts geloescht, Felix entscheidet Loeschung

Markiert statt geloescht (Stand 2026-12-20). Neue Arbeit nutzt diese
Pfade nicht; sie bleiben als Snapshot/Beleg, bis Felix Loeschung ansagt.

| Pfad | Status | Ersatz |
|---|---|---|
| `cast.factory.json`, `cast.ego.json` | Legacy-Snapshots, kein Code liest sie | `cast.json` + `contracts.py` Normalisierung |
| `hoerbuch.py` (Beat-Gesamtlauf) | Deprecated-Pfad, noch von `studio.py --mode beat` aufgerufen, Sicherungen angeglichen | `director.py` / `scripts/story.mjs` |
| `compose.py` (Mehrspur) | Alt-Modus, noch von `studio.py --mode mehrspur` aufgerufen | `director.py` |
| `archiv/` | Hinweisordner Legacy | diese Liste |
| `samples/*.zip` (3 Archive) | Entpackte CC0-Samples liegen daneben, ZIPs redundant | `samples/<pack>/` + `samples/LICENSES.md` |
| `samples/cat-purring.ogg` | Lizenz unverifiziert, gesperrt | — (Anfrage offen) |
| `samples/manifest.json` | Leer/unbenutzt | `licenses.py` + LICENSES.md |
| `ausgaben/*.director.wav` (19) | Render-Zwischenstaende, reproduzierbar | `ausgaben/*.mp3` + Reports |
| `ausgaben/szene*.txt`, Demo-MP3s | Arbeits-/Demo-Artefakte, kein Produkt | `examples/` Contracts |
| `resources/` (240K) | Wissens-/Lore-Bestand, kein Code-Pfad | bleibt Referenz, nicht Runtime |
| `KONSOLIDIERUNG.md`, `SICHERUNGEN.md` | Historische Protokolle | README + diese Liste |
| `studio.html` | Betrachter, fuehrt keine Produktion aus | `npm run story` / Studio-CLI |

Nicht Altlast: `director.py webkit.py contracts.py segment_cache.py
transitions.py immersion.py ambience.py audio_director.py licenses.py
studio.py scripts/{setup,story,audio}.mjs cast.json samples/<pack>/`.

## Bereinigt 2026-12-20 (Felix: offene Punkte abarbeiten)
In Papierkorb (30 Tage rückholbar): 19 ausgaben/*.director.wav, 3 samples/*.zip,
samples/cat-purring.ogg (gesperrt), samples/manifest.json (leer),
cast.factory.json, cast.ego.json. Gesamt 182 MB, 26 Dateien.
Verbleibend deprecated aber lauffähig: hoerbuch.py, compose.py (Studio-Altmodi).
