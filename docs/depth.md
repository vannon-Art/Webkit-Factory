# Tiefe und Kontaktschatten

Ein Store-Stack hatte feste z-Bänder: `prop` 300, `figure` 400. Damit lag ein
Tisch **immer** hinter jeder Figur, egal was das Bild meinte. Und kein Prop hatte
einen Schatten; alles schwebte. Beides ist jetzt eine Aussage der Szene.

## Tiefe pro Objekt

```
rect.y + rect.h   (oder floor)   →  Fusslinie        depth.mjs
Fusslinie                        →  z = 300 + floor × 600 + Index × 0,001
```

Wer tiefer auf der Seite steht, ist näher an der Kamera und wird später
gezeichnet. Der Index bricht nur exakte Gleichstände, er ersetzt die Fusslinie
nicht. Die Hintergrundrollen behalten ihre Bänder: `ext` 0, `room` 100,
`opening` 200.

Zwei stehende Objekte auf derselben Fusslinie (Differenz ≤ 0,002 der Seite), die
sich überlappen, lehnt der Compiler ab:

```
Tiefe nicht entscheidbar: prop-workshop-bench und cutouts/vannon stehen auf
derselben Fusslinie (0.9500 / 0.9500, Toleranz 0.002) und überlappen sich.
```

Dasselbe gilt, wenn ein Objekt gar keine Fusslinie hat (kein `rect`, kein
`floor`). Die Szene muss die Ordnung nennen; geraten wird sie nicht.

## Kontaktschatten

Jeder stehende Layer braucht `panel.light`:

```json
"light": { "from": [0.72, -0.66], "strength": 0.6, "softness": 1 }
```

`from` zeigt dorthin, woher das Licht kommt. Der Schatten fällt auf die andere
Seite, liegt mit seiner Mitte auf der Fusslinie und hat vier weiche Stufen statt
einer Kante (`contact-shadow.mjs`). Er wird **vor** dem Objekt gezeichnet: das
Objekt deckt die Hälfte hinter seiner Basis, sichtbar bleibt das Band an den
Füßen.

Fehlt `panel.light` und ein Objekt steht auf dem Boden, bricht `compileStack` ab.
Die sieben Abnahme-Seiten sind ältere Verträge ohne Ortslicht; sie behalten
ihren alten Schatten und damit ihre Hashes.

## Das Gate

`npm run depth:gate` läuft in `verify`. Es rendert jeden Stack-Vertrag nicht,
sondern liest den Geometrie-Record (`layoutPanel`) und prüft:

| Regel | Fehlschlag |
|---|---|
| `depth-order` | Das nähere Objekt (tiefere Fusslinie) hat kein höheres z |
| `depth-ambiguous` | Zwei überlappende Objekte auf derselben Fusslinie |
| `shadow-missing` | Ein sichtbar stehendes Objekt ohne Kontaktschatten aus dem Ortslicht |
| `shadow-unplaced` | Der Schatten liegt nicht auf der Fusslinie (> 1,5 px daneben) |

Beide Fehlerklassen sind Fehlschläge, keine Hinweise.

## Vorher / Nachher

`npm run depth:proof` rendert `chapter01/v2/scene-depth-proof.json` zweimal:
einmal mit der alten Klassenregel (Prop 300, Figur 400, alter Schatten), einmal
mit dem Umbau. Vannon sitzt hinter der Werkbank; die Bank steht auf Fusslinie
0,95, er auf 0,84.

| | Bank z | Figur z | Ergebnis |
|---|---:|---:|---|
| vorher | 300 | 400 | Figur malt über die Bank, Boots auf der Platte |
| nachher | 870 | 804 | Bank deckt die Beine |

Bilder: `out/depth-proof/before.png`, `after.png`, `compare.jpg` (gitignored).
