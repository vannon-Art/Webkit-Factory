# Action-Layouts — maschinelle Prüfung

Erzeugt von `npm run layouts:slots -- --write` aus `chapter01/v2/action-layouts.mjs`.
Die Silhouetten kommen aus dem echten Alpha-Kanal der Cutouts im Store
`vannon-Art/factory-assets`; `chapter01/v2/store-alpha.json` hält Store-Pfad,
sha256 und Alpha-Maske je Datei, die Regeln prüft `chapter01/v2/slot-fit.mjs`.

## Ergebnis pro Layout

| Layout | Figuren | Framing | Winkel | Slots | 1 Ein-Kante | 2 Reihenfolge | 3 Hände | 4 Kopffreiheit | 5 Blase |
|---|---:|---|---|---:|---|---|---|---|---|
| `act-diagonal-slash` | 1 | full | low | 1 | PASS | PASS | PASS | PASS | PASS |
| `act-low-angle-hero` | 1 | full | low | 1 | PASS | PASS | PASS | PASS | PASS |
| `act-close-impact` | 1 | close | eye | 1 | PASS | PASS | PASS | PASS | PASS |
| `act-two-shot-standoff` | 2 | full | eye | 2 | PASS | PASS | PASS | PASS | PASS |
| `act-bust-to-bust` | 2 | bust | eye | 2 | PASS | PASS | PASS | PASS | PASS |
| `act-three-prong` | 3 | full | high | 3 | PASS | PASS | PASS | PASS | PASS |
| `act-overhead-crowd` | 3 | full | overhead | 3 | PASS | PASS | PASS | PASS | PASS |
| `act-dutch-chase` | 1 | bust | dutch | 1 | PASS | PASS | PASS | PASS | PASS |
| `act-negative-void` | 1 | full | eye | 1 | PASS | PASS | PASS | PASS | PASS |
| `act-tall-fall` | 1 | full | high | 1 | PASS | PASS | PASS | PASS | PASS |
| `act-triptych-clash` | 3 | full | low | 3 | PASS | PASS | PASS | PASS | PASS |
| `act-silhouette-loom` | 2 | full | eye | 2 | PASS | PASS | PASS | PASS | PASS |
| `act-close-eyes` | 2 | close | eye | 2 | PASS | PASS | PASS | PASS | PASS |
| `act-strip-rush` | 1 | bust | dutch | 1 | PASS | PASS | PASS | PASS | PASS |
| `act-wide-aftermath` | 3 | full | high | 3 | PASS | PASS | PASS | PASS | PASS |
| `special-frontal-impact` | 1 | bust | high | 1 | PASS | PASS | PASS | PASS | PASS |
| `special-fall-void` | 1 | full | high | 1 | PASS | PASS | PASS | PASS | PASS |
| `special-crossfire` | 2 | full | low | 2 | PASS | PASS | PASS | PASS | PASS |
| `special-shadow-above` | 2 | full | low | 2 | PASS | PASS | PASS | PASS | PASS |
| `special-audience-foreground` | 3 | full | high | 3 | PASS | PASS | PASS | PASS | PASS |

Gesamt: 20/20 Layouts bestehen alle fünf Regeln.

## Details

### `act-diagonal-slash` — Diagonale Klinge

Technik T1 (Attack on Titan, Hajime Isayama).

- **single-bleed**: PASS — v1: Kanten [keine] deklariert [keine] (0%)
- **overlap-order**: PASS — kein Overlap
- **hands-visible**: PASS — v1: Handband sichtbar
- **headroom-4pct**: PASS — v1: Rand ok (min 4.0% = 64.0px)
- **bubble-clear**: PASS — Blase frei

### `act-low-angle-hero` — Untersicht-Held

Technik T5 (Solo Leveling, DUBU, Igris-Kampf).

- **single-bleed**: PASS — v1: Kanten [keine] deklariert [keine] (0%)
- **overlap-order**: PASS — kein Overlap
- **hands-visible**: PASS — v1: Handband sichtbar
- **headroom-4pct**: PASS — v1: Rand ok (min 4.0% = 27.9px)
- **bubble-clear**: PASS — Blase frei

### `act-close-impact` — Treffer im Close

Technik T12 (Manga-Storyboard-Regeln (LitMemo)).

- **single-bleed**: PASS — v1: Kanten [bottom] deklariert [bottom] (bottom 8.0%)
- **overlap-order**: PASS — kein Overlap
- **hands-visible**: PASS — v1: Handband sichtbar
- **headroom-4pct**: PASS — v1: Rand ok (min 4.0% = 35.8px)
- **bubble-clear**: PASS — Blase frei

### `act-two-shot-standoff` — Zweier-Aufstellung

Technik T2 (Attack on Titan, Hajime Isayama).

- **single-bleed**: PASS — v1: Kanten [keine] deklariert [keine] (0%) · l1: Kanten [keine] deklariert [keine] (0%)
- **overlap-order**: PASS — kein Overlap
- **hands-visible**: PASS — v1: Handband sichtbar · l1: Handband sichtbar
- **headroom-4pct**: PASS — v1: Rand ok (min 4.0% = 34.8px) · l1: Rand ok (min 4.0% = 34.8px)
- **bubble-clear**: PASS — Blase frei

### `act-bust-to-bust` — Brust an Brust

Technik T9 (Jujutsu Kaisen, Gege Akutami (Gojo vs. Sukuna)).

- **single-bleed**: PASS — a1: Kanten [bottom] deklariert [bottom] (bottom 3.2%) · b1: Kanten [keine] deklariert [keine] (0%)
- **overlap-order**: PASS — a1/b1: Reihenfolge a1 < b1
- **hands-visible**: PASS — a1: Handband sichtbar · b1: Handband sichtbar
- **headroom-4pct**: PASS — a1: Rand ok (min 4.0% = 27.1px) · b1: Rand ok (min 4.0% = 27.1px)
- **bubble-clear**: PASS — Blase frei

### `act-three-prong` — Dreizack

Technik T9 (Jujutsu Kaisen, Gege Akutami (Gojo vs. Sukuna)).

- **single-bleed**: PASS — v1: Kanten [keine] deklariert [keine] (0%) · s1: Kanten [keine] deklariert [keine] (0%) · l1: Kanten [keine] deklariert [keine] (0%)
- **overlap-order**: PASS — kein Overlap
- **hands-visible**: PASS — v1: Handband sichtbar · s1: Handband sichtbar · l1: Handband sichtbar
- **headroom-4pct**: PASS — v1: Rand ok (min 4.0% = 26.2px) · s1: Rand ok (min 4.0% = 26.2px) · l1: Rand ok (min 4.0% = 26.2px)
- **bubble-clear**: PASS — Blase frei

### `act-overhead-crowd` — Aufsicht-Menge

Technik T10 (Jujutsu Kaisen, Gege Akutami, Panel G).

- **single-bleed**: PASS — a1: Kanten [keine] deklariert [keine] (0%) · b1: Kanten [keine] deklariert [keine] (0%) · c1: Kanten [keine] deklariert [keine] (0%)
- **overlap-order**: PASS — kein Overlap
- **hands-visible**: PASS — a1: Handband sichtbar · b1: Handband sichtbar · c1: Handband sichtbar
- **headroom-4pct**: PASS — a1: Rand ok (min 4.0% = 26.2px) · b1: Rand ok (min 4.0% = 26.2px) · c1: Rand ok (min 4.0% = 26.2px)
- **bubble-clear**: PASS — Blase frei

### `act-dutch-chase` — Gekippte Hetze

Technik T11 (Jujutsu Kaisen, Gege Akutami).

- **single-bleed**: PASS — s1: Kanten [keine] deklariert [keine] (0%)
- **overlap-order**: PASS — kein Overlap
- **hands-visible**: PASS — s1: Handband sichtbar
- **headroom-4pct**: PASS — s1: Rand ok (min 4.0% = 64.0px)
- **bubble-clear**: PASS — Blase frei

### `act-negative-void` — Leere um die Figur

Technik T7 (Demon Slayer, Koyoharu Gotouge (Yoriichi)).

- **single-bleed**: PASS — v1: Kanten [keine] deklariert [keine] (0%)
- **overlap-order**: PASS — kein Overlap
- **hands-visible**: PASS — v1: Handband sichtbar
- **headroom-4pct**: PASS — v1: Rand ok (min 4.0% = 64.0px)
- **bubble-clear**: PASS — Blase frei

### `act-tall-fall` — Tiefer Fall

Technik T4 (Solo Leveling, DUBU, Kapitel 6 (Statue of God)).

- **single-bleed**: PASS — s1: Kanten [keine] deklariert [keine] (0%)
- **overlap-order**: PASS — kein Overlap
- **hands-visible**: PASS — s1: Handband sichtbar
- **headroom-4pct**: PASS — s1: Rand ok (min 4.0% = 60.4px)
- **bubble-clear**: PASS — Blase frei

### `act-triptych-clash` — Triptychon-Clash

Technik T8 (Demon Slayer, Koyoharu Gotouge).

- **single-bleed**: PASS — a1: Kanten [keine] deklariert [keine] (0%) · v1: Kanten [bottom] deklariert [bottom] (bottom 4.0%) · s1: Kanten [keine] deklariert [keine] (0%)
- **overlap-order**: PASS — kein Overlap
- **hands-visible**: PASS — a1: Handband sichtbar · v1: Handband sichtbar · s1: Handband sichtbar
- **headroom-4pct**: PASS — a1: Rand ok (min 4.0% = 60.4px) · v1: Rand ok (min 4.0% = 60.4px) · s1: Rand ok (min 4.0% = 60.4px)
- **bubble-clear**: PASS — Blase frei

### `act-silhouette-loom` — Silhouette im Raum

Technik T2 (Attack on Titan, Hajime Isayama).

- **single-bleed**: PASS — v1: Kanten [keine] deklariert [keine] (0%) · l1: Kanten [bottom] deklariert [bottom] (bottom 2.1%)
- **overlap-order**: PASS — v1/l1: Reihenfolge v1 < l1
- **hands-visible**: PASS — v1: Handband sichtbar · l1: Handband sichtbar
- **headroom-4pct**: PASS — v1: Rand ok (min 4.0% = 64.0px) · l1: Rand ok (min 4.0% = 64.0px)
- **bubble-clear**: PASS — Blase frei

### `act-close-eyes` — Zwei Closes

Technik T15 (No Game No Life, Yuu Kamiya).

- **single-bleed**: PASS — a1: Kanten [bottom] deklariert [bottom] (bottom 6.1%) · b1: Kanten [bottom] deklariert [bottom] (bottom 6.1%)
- **overlap-order**: PASS — a1/b1: Reihenfolge a1 < b1
- **hands-visible**: PASS — a1: Handband sichtbar · b1: Handband sichtbar
- **headroom-4pct**: PASS — a1: Rand ok (min 4.0% = 25.2px) · b1: Rand ok (min 4.0% = 25.2px)
- **bubble-clear**: PASS — Blase frei

### `act-strip-rush` — Streifen-Hetze

Technik T6 (Solo Leveling, DUBU).

- **single-bleed**: PASS — s1: Kanten [keine] deklariert [keine] (0%)
- **overlap-order**: PASS — kein Overlap
- **hands-visible**: PASS — s1: Handband sichtbar
- **headroom-4pct**: PASS — s1: Rand ok (min 4.0% = 11.5px)
- **bubble-clear**: PASS — Blase frei

### `act-wide-aftermath` — Nachhall weit

Technik T3 (Attack on Titan, Kapitel 131 („Freedom“)).

- **single-bleed**: PASS — v1: Kanten [keine] deklariert [keine] (0%) · a1: Kanten [keine] deklariert [keine] (0%) · s1: Kanten [keine] deklariert [keine] (0%)
- **overlap-order**: PASS — v1/a1: Reihenfolge v1 < a1 < s1
- **hands-visible**: PASS — v1: Handband sichtbar · a1: Handband sichtbar · s1: Handband sichtbar
- **headroom-4pct**: PASS — v1: Rand ok (min 4.0% = 32.5px) · a1: Rand ok (min 4.0% = 32.5px) · s1: Rand ok (min 4.0% = 32.5px)
- **bubble-clear**: PASS — Blase frei

### `special-frontal-impact` — Sonderfall: Frontalaufprall

> Frontalaufprall von rechts außerhalb des Bildes: die Figur wird in die Knie gedrückt und verlässt das Panel über die untere Kante.

Technik T6 (Solo Leveling, DUBU).

- **single-bleed**: PASS — v1: Kanten [bottom] deklariert [bottom] (bottom 10.5%)
- **overlap-order**: PASS — kein Overlap
- **hands-visible**: PASS — v1: Handband sichtbar
- **headroom-4pct**: PASS — v1: Rand ok (min 4.0% = 23.2px)
- **bubble-clear**: PASS — Blase frei

### `special-fall-void` — Sonderfall: Sturz in die Tiefe

> Sturz in die Tiefe: die Figur hängt klein im oberen Drittel, das Panel fällt weiter als sie.

Technik T7 (Demon Slayer, Koyoharu Gotouge (Yoriichi)).

- **single-bleed**: PASS — s1: Kanten [keine] deklariert [keine] (0%)
- **overlap-order**: PASS — kein Overlap
- **hands-visible**: PASS — s1: Handband sichtbar
- **headroom-4pct**: PASS — s1: Rand ok (min 4.0% = 26.2px)
- **bubble-clear**: PASS — Blase frei

### `special-crossfire` — Sonderfall: Kreuzfeuer

> Kreuzfeuer: zwei Figuren stehen sich im selben Panel gegenüber, ihre Angriffslinien kreuzen sich vor der Mitte; beide bleiben im Rahmen, die Mitte gehört der Waffe.

Technik T14 (Clip Studio „How to Draw Powerful Sword Fighting“).

- **single-bleed**: PASS — v1: Kanten [keine] deklariert [keine] (0%) · l1: Kanten [keine] deklariert [keine] (0%)
- **overlap-order**: PASS — v1/l1: Reihenfolge v1 < l1
- **hands-visible**: PASS — v1: Handband sichtbar · l1: Handband sichtbar
- **headroom-4pct**: PASS — v1: Rand ok (min 4.0% = 64.0px) · l1: Rand ok (min 4.0% = 64.0px)
- **bubble-clear**: PASS — Blase frei

### `special-shadow-above` — Sonderfall: Schatten über der Figur

> Schatten über der Figur: eine kleine Figur steht unten, eine übergroße Silhouette darüber verlässt den Rahmen nach oben.

Technik T16 (Attack on Titan, Marley-Arc).

- **single-bleed**: PASS — s1: Kanten [top] deklariert [top] (top 25.4%) · v1: Kanten [keine] deklariert [keine] (0%)
- **overlap-order**: PASS — s1/v1: Reihenfolge s1 < v1
- **hands-visible**: PASS — s1: Handband sichtbar · v1: Handband sichtbar
- **headroom-4pct**: PASS — s1: Rand ok (min 4.0% = 22.1px) · v1: Rand ok (min 4.0% = 22.1px)
- **bubble-clear**: PASS — Blase frei

### `special-audience-foreground` — Sonderfall: Zuschauer im Vordergrund

> Zuschauer im Vordergrund: zwei Figuren stehen unten am Rand und sind angeschnitten, die kämpfende Figur steht klein zwischen ihnen.

Technik T15 (No Game No Life, Yuu Kamiya).

- **single-bleed**: PASS — a1: Kanten [bottom] deklariert [bottom] (bottom 12.0%) · b1: Kanten [bottom] deklariert [bottom] (bottom 12.0%) · c1: Kanten [keine] deklariert [keine] (0%)
- **overlap-order**: PASS — kein Overlap
- **hands-visible**: PASS — a1: Handband sichtbar · b1: Handband sichtbar · c1: Handband sichtbar
- **headroom-4pct**: PASS — a1: Rand ok (min 4.0% = 24.2px) · b1: Rand ok (min 4.0% = 24.2px) · c1: Rand ok (min 4.0% = 24.2px)
- **bubble-clear**: PASS — Blase frei

