# Store-Seiten — Messbericht

Erzeugt von `npm run store:pages`. Volle Zahlen: `out/store-pages/report.json`.
Katalog: `chapter01/v2/store-catalog.json` mit 360 Assets. Seiten: 1080 px breit.

## Was der Store heute liefert

Store-Stand beim Lauf: 24 Außenplatten, 10 Räume, 5 Öffnungen, 7 Möbel. Orte mit allen vier Familien: workshop.

| Raum | Außen | Raum | Öffnung | Möbel | komplett |
|---|---:|---:|---:|---:|:--:|
| corridor-lobby | 1 | 1 | 1 | 0 | nein |
| delivery-robot | 0 | 1 | 0 | 1 | nein |
| door-alley | 0 | 1 | 0 | 1 | nein |
| robot-rain | 0 | 1 | 0 | 1 | nein |
| service-door | 0 | 1 | 0 | 1 | nein |
| vannon-desk | 0 | 1 | 1 | 1 | nein |
| vannon-street | 0 | 1 | 0 | 0 | nein |
| window-apartment | 1 | 1 | 1 | 0 | nein |
| workshop | 1 | 2 | 2 | 2 | ja |

## STORE-PAGE-01 — workshop

`store-page-01-workshop.jpg` · 1080x1620 · sha256 `676e0012de05e236…`

| Rolle | z | Store-Pfad | sha256 |
|---|---:|---|---|
| ext | 0 | `backgrounds/ext-workshop-night.jpg` | `e946588efbe4…` |
| room | 100 | `backgrounds/room-workshop-night.jpg` | `db8110c57209…` |
| opening | 200 | `props/opening-workshop-window-narrow.png` | `53cea3d2cc81…` |
| prop | 876.003 | `props/prop-workshop-bench.png` | `61d196975905…` |
| figure | 831.004 | `cutouts/vannon-stand-wary.png` | `778ac2f0c1f5…` |

| Messwert | Ergebnis |
|---|---|
| Öffnung im Fenster | Kanten links -1 / oben 0 / rechts 0 / unten 0 px; Fläche 100.0 %; Achsenverzerrung 2.27:1 |
| Rahmen am Seitenrand | links 0 / oben 0 / rechts 20 / unten 0 px abgeschnitten |
| Außenplatte im Loch | 98.5 % der 124347 Lochpixel näher an der Außenplatte als am Raum; bester Versatz 0,0 px (Fehler 1.68 gegen 1.68 bei 0,0) |
| Prop auf dem Boden | Unterkante Zeile 1609, ferne Bodenkante 886, 723 px davor; base 723 px inside the floor band |
| Figur verdeckt | 15368 px von oben verdeckt (Layer über z 831.004: 1); 15368 px Überlappung mit dem Prop, Prop liegt vor der Figur (z 876.003 > 831.004) |

## STORE-PAGE-02 — vannon-desk

`store-page-02-vannon-desk.jpg` · 1080x1620 · sha256 `f7abef317ca7a16f…`

| Rolle | z | Store-Pfad | sha256 |
|---|---:|---|---|
| room | 100 | `backgrounds/room-vannon-desk-night.jpg` | `6c61079ebe7a…` |
| opening | 200 | `props/opening-vannon-desk-window-wide.png` | `c216b36dc335…` |
| prop | 864.003 | `props/prop-vannon-desk-desk.png` | `029caae99c50…` |
| figure | 867.004 | `cutouts/vannon-desk-guarded.png` | `23cc210e56e1…` |
| ext | — | fehlt: `backgrounds/ext-vannon-desk-night.jpg` (Platzhalter) | — |

| Messwert | Ergebnis |
|---|---|
| Öffnung im Fenster | Kanten links 0 / oben 0 / rechts 0 / unten 0 px; Fläche 100.0 %; Achsenverzerrung 1.42:1 |
| Rahmen am Seitenrand | links 0 / oben 0 / rechts 0 / unten 0 px abgeschnitten |
| Außenplatte im Loch | fehlt: `backgrounds/ext-vannon-desk-night.jpg` — Platzhalter in 80.2 % der Lochpixel |
| Prop auf dem Boden | Unterkante Zeile 1562, ferne Bodenkante 908, 654 px davor; base 654 px inside the floor band |
| Figur verdeckt | 0 px von oben verdeckt (Layer über z 867.004: 0); 40894 px Überlappung mit dem Prop, Figur liegt vor dem Prop (z 867.004 > 864.003) |

## STORE-PAGE-03 — window-apartment

`store-page-03-window-apartment.jpg` · 1080x1620 · sha256 `08b995b05bc4f2a7…`

| Rolle | z | Store-Pfad | sha256 |
|---|---:|---|---|
| ext | 0 | `backgrounds/ext-window-apartment-night.jpg` | `1a029e5f766f…` |
| room | 100 | `backgrounds/room-window-apartment-night.jpg` | `13d1daf578fa…` |
| opening | 200 | `props/opening-window-apartment-window-wide.png` | `7d7de9640beb…` |
| figure | 858.004 | `cutouts/lhytaria-stand-neutral.png` | `092a574d29b5…` |
| prop | — | fehlt: `props/prop-window-apartment-bed.png` (Platzhalter) | — |

| Messwert | Ergebnis |
|---|---|
| Öffnung im Fenster | Kanten links 0 / oben 0 / rechts 0 / unten 0 px; Fläche 100.0 %; Achsenverzerrung 1:1 |
| Rahmen am Seitenrand | links 0 / oben 0 / rechts 0 / unten 0 px abgeschnitten |
| Außenplatte im Loch | 95.8 % der 120092 Lochpixel näher an der Außenplatte als am Raum; bester Versatz 0,0 px (Fehler 6.02 gegen 6.02 bei 0,0) |
| Prop auf dem Boden | fehlt: `props/prop-window-apartment-bed.png` — Platzhalter gezeichnet |
| Figur verdeckt | 0 px von oben verdeckt (Layer über z 858.004: 0); 0 px Überlappung mit dem Prop, Figur liegt vor dem Prop (z 858.004 > 858.003) |

