# Lizenzen — welches Material, welche Lizenz

Stand: 2026-12-13. Inhaber: Vannon (`vannon-Art`).

## Eine Lizenz überträgt kein Eigentum

Eine Lizenz überträgt kein Eigentum. Die Urheberrechte bleiben beim Menschen, egal ob AGPL oder CC BY im Repo liegt. Eine Lizenz erlaubt nur Nutzung. Sie ist keine Übertragung, kein Verkauf und keine Aufgabe von Rechten.

## Die Tabelle

| Material | Pfad | Lizenz | Datei |
|---|---|---|---|
| Code: Renderer, Skripte, Layouts, alles Ausführbare | `scripts/`, `chapter01/`, `story/**/*.mjs`, `tools/`, `.github/`, `*.mjs` | AGPL-3.0-or-later | [`LICENSE`](LICENSE) |
| Story-Texte: Beats, Fäden, Weltzustand, Ideen, Bänder, Vertrag, Registry, Prosa | `story/*.json`, `story/*.md`, der Erzähltext in `chapter01/v2/story-*.mjs` | CC BY 4.0 | [`story/LICENSE`](story/LICENSE) |
| Bilder, Platten, Cutouts, Prototypen im Repo | `assets/` | CC BY 4.0, KI-generiert | [`LICENSE`](LICENSE)-Hinweis in dieser Datei |
| Schriften | `assets/fonts/` | SIL OFL 1.1 | `assets/fonts/OFL-*.txt` |
| Erzeugte Ausgabe | `out/`, `dist/`, Release-Dateien | CC BY 4.0 | siehe unten |

## Die Code-Lizenz färbt nicht auf die Ausgabe ab

Die Code-Lizenz färbt nicht auf das ab, was der Code erzeugt. Alles, was der Renderer erzeugt — Seiten, PDF, Contact-Sheets, Kapiteldateien — gehört dem Story-Eigentümer und steht unter CC BY 4.0, nicht unter AGPL.

Wer die Seiten weiterverbreitet, ändert oder für Geld verkauft, braucht keine AGPL-Quelloffenlegung dafür. Er nennt „Vannon (vannon-Art)" und die Lizenz CC BY 4.0 und sagt, was er geändert hat. Wer dagegen den Renderer selbst ändert und als Netzwerkdienst betreibt, muss seine geänderte Quelle nach AGPL §13 offenlegen. Das ist der ganze Unterschied.

## Was AGPL hier soll

Der Code ist ein Werkzeug, das andere im Netz laufen lassen können. AGPL §13 verlangt bei Netznutzung die Quelle. Wer eine bessere Version des Renderers anbietet, gibt sie zurück. Das gilt für den Code, nie für das Ergebnis.

## Wo die Bilder liegen

Die Produktionsbilder liegen nicht in diesem Repo, sondern im Store [`vannon-Art/factory-assets`](https://github.com/vannon-Art/factory-assets). Dort steht `LICENSE` mit CC BY 4.0 und die KI-Offenlegung in [`docs/AI-NOTICE.md`](https://github.com/vannon-Art/factory-assets/blob/main/docs/AI-NOTICE.md). Bilder, die noch in `assets/` liegen, sind der alte Bestand und stehen ebenfalls unter CC BY 4.0.

## Keine Rechtsberatung

Diese Datei beschreibt, was hier liegt, und trennt Code von Ausgabe. Sie ist keine Rechtsberatung und gibt keine Garantie auf einen bestimmten Schutz.
