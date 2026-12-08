# Drei Reparaturtests — V2

Basis: `out/chapter01-v2/p05` · 3/3 bestanden

Keine neue Asset-Generierung. Jede Variante ist eine Kopie des Basis-Renders; --changed rendert nur das Panel mit geändertem Contract-Hash.

| Test | Soll | Gerendert | Geänderte Seiten | Master-Assets | Ergebnis |
| --- | --- | --- | --- | --- | --- |
| dialogue-only | P05-02 | P05-02 | 01-p05-02.jpg | nein | PASS |
| position-only | P05-06 | P05-06 | 05-p05-06.jpg | nein | PASS |
| emotion-pose-swap | P05-07 | P05-07 | 06-p05-07.jpg | nein | PASS |

## Semantische Absicherung

- **dialogue-only**: geänderte Contract-Felder `dialogue`; unerlaubte Änderungen: keine.
- **position-only**: geänderte Contract-Felder `layers`; unerlaubte Änderungen: keine.
- **emotion-pose-swap**: geänderte Contract-Felder `emotion, acting, layers`; unerlaubte Änderungen: keine.
