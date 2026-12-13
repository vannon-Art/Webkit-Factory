# Die Stadt aus Schichten — Welt und Geschichte

Gebaut aus dem Store, gezeichnet von `chapter01/v2`. Diese Datei ist der Text.
Die Geometrie steht in `scene-city-of-layers.json`, die Messung in `build.json`.

## Die Welt

1. Die Stadt besteht aus Flächen. Die Flächen liegen aufeinander.
2. Jede Fläche ist eine Lage. Wer auf einer Lage lebt, sieht nur seine.
3. Alles Lebende ist ausgeschnitten. Man sieht die Schnittkante.
4. Das Loch ist nicht im Körper. Das Loch ist die Fläche, aus der er geschnitten wurde.
5. Nichts kann etwas hinter sich berühren. Zwischen zwei Körpern liegt immer eine Fläche.
6. Tiefe ist keine Klasse. Tiefe ist die Fusslinie: wer tiefer steht, ist vorn.
7. Der Himmel ist gemalt. Er liegt auf einer Decke über der obersten Lage.
8. Was sich nicht beweisen kann, betritt die Markthalle nicht.

## Der Einstieg — Seiten 1 bis 3

Ziel: drei Seiten, drei Formen, kein Satz Welterklärung. Eine Lage, ein Fenster,
drei Zustände.

**Seite 1 und Seite 3 sind derselbe Schuss.** Gleiche Platte, gleiches Fenster,
gleiche Figurenposition (Bote `rect 0.06/0.34/0.30/0.58`, Fusslinie 0,92),
gleiches Licht. Geändert wird nur, was fehlt: der Wächter und die Aussenwelt.
Seite 2 hält denselben Raum und dasselbe Fenster; sie ist die Abweisung
dazwischen, kein neuer Ort.

### Seite 1 — Die Stadt (`CL-01`)

Bild: Lage drei, Nacht. Werkstatt. Rechts das Fenster mit der Strasse. Der Bote
steht links und wartet. Der Wächter steht rechts, gross, von der Unterkante und
vom rechten Rand geschnitten, und deckt 89 % der Fensterbreite und 73 % der
Höhe; über seinem Kopf bleibt die Strasse sichtbar. Beide tragen einen
Kontaktschatten aus dem Fensterlicht.

```
DIE STADT    Lage drei. Zwei Personen.
DIE STADT    Einer steht vor dem Loch.
DER WÄCHTER  Ich stehe hier.
```

Der Haken hat einen Körper: der Wächter steht vor dem Loch und sagt es selbst.
Die Zahl ist abzählbar: es stehen zwei Personen da.

### Seite 2 — Die Markthalle (`CL-02`)

Bild: derselbe Raum, dasselbe Fenster. Die Werkbank ist der Tresen. Der Beamte
steht dahinter (Fusslinie 0,90), die Bank liegt davor (0,95), der Bote lehnt von
vorn herein (1,02), an der Unterkante geschnitten. Dasselbe Möbel ordnet drei
Fusslinien: hinten, Mitte, vorn.

```
MARKTHALLE  Zeig, wo du stehst.
DER BOTE    Auf meiner Lage.
MARKTHALLE  Ich glaube dir kein Wort.
```

Er antwortet auf die Frage, er sagt die Wahrheit (er steht auf seiner Lage,
0,92), und genau das glaubt sie ihm nicht. Die Halle wiederholt den Satz der
Stadt („wo du stehst"), ohne ihn zu erklären.

### Seite 3 — Der Riss (`CL-03`)

Bild: derselbe Schuss wie Seite 1, ohne Aussenwelt. Die Öffnung stanzt ein Loch,
dahinter bleibt der Seitengrund: einfarbig `#05080f`. Der Wächter ist fort, der
Bote steht an derselben Stelle.

```
DER RISS  Hier stand einer.
DER RISS  Wer mich verdeckt, verschwindet.
DER RISS  Stell dich nicht davor.
```

Seine erste Zeile wiederholt den letzten Satz des Wächters („Ich stehe hier"),
in der Vergangenheit. Der Beweis entsteht aus dem Paar, nicht aus einem Kommentar.

## Die zwölf Formen

| Seite | Form | Stimme | Was sie tut |
|---|---|---|---|
| 2 | Markthalle | Imperativ, dann Urteil | nimmt nur auf, was sich beweisen kann |
| 3 | Der Riss | Zeugenaussage, dann Bedingung, dann Befehl | Loch, wo die Welt war |
| 4 | Die Schichten | Aufzählung | jeder lebt auf einer Lage, sieht nur seine |
| 5 | Die Tiefe | Ordnung ohne Mitleid | wer hinten steht, kann nicht vorn sein |
| 6 | Der Schatten | Drohung | wer keinen hat, steht nicht, er klebt |
| 7 | Das Versprechen | Verzeichnis | fast nur leere Zeilen, jede ein unbetretener Raum |
| 8 | Die Prüferin | Höflichkeit als Urteil | streitet nicht, öffnet die Tür nicht |
| 9 | Das Mass | Rechnung | wird die Halle zu schwer, geht das Licht aus |
| 10 | Der gemalte Himmel | Angebot | Decke, die Wetter vortäuscht; keine Maske, nur Farbe |
| 11 | Die Stille | Schweigen | Loch in der Luft für Worte; zu viele, und der Saum reisst |
| 12 | Das Webstück | Beweis | webt identisch zweimal; weicht ein Faden ab, ist es eine Behauptung |
| 13 | Die Doppelten | Anspruch | nie beanspruchte Gestalten, jetzt mit Platz und Vornamen |

## Das Ende — Seite 14 (`CL-14`)

```
ICH   Ich nehme das Loch mit.
ICH   Dann stehe ich nicht mehr davor.
ICH   Und die Strasse bleibt draussen.
```

Die Entscheidung kostet drei Dinge: das Loch, den Platz davor, die Strasse.
Er nimmt das Loch mit, statt es zu verstecken. Damit ist er die Stadt — und
die Stadt zählt ihn nicht mehr. Der Raum ist derselbe wie Seite 1, aber das
Fenster ist dunkel und die Strasse bleibt draussen: ein McGuire-Ende.

Die Platte ist `inbox/wave-2/room-workshop-bare.jpg` (kein gemaltes Fenster
mit Strasse), weil die Strasse draussen bleiben muss.

## Was gemessen wurde und was nicht geht

- **Keine gezeichnete Lagenkante.** Ein Versuch mit einem `linear`-Band auf
  Höhe 0,62 las sich als Renderfehler, nicht als Kante: eine waagerechte
  Unschärfe über einem gemalten Regal ist keine Fläche. Wieder entfernt. Die
  Schichtgrammatik trägt jetzt die Wiederholung von Raum, Fenster und Position.
- **Kein Loch im Körper.** Der Renderer stanzt nur in die Raumplatte
  (`drawRoomLayer`), nicht in eine Figur. Regel 4 sagt deshalb: das Loch ist die
  Fläche, aus der geschnitten wurde — und die ist als Öffnung gezeichnet.
- **Weisser Matte-Saum.** Die Cast-Cutouts tragen 3,4–5,9 % fast weisse Pixel
  an Haar und Schulter (gemessen). Bei 1080 px liest das als Sticker. Deshalb
  stehen im Einstieg zwei Cutouts ohne Cast-Eintrag (`morrow-stand-tense`
  0,22 %, `vex-stand-neutral` 0,10 %); die Ausnahme steht mit Grund und
  Ablaufdatum in `baseline.json`.
- **Kein Rahmentreffer.** Die Öffnung wird in das gemessene Fenster gestreckt
  (2,27:1). Ihr Rahmen liegt 18–25 px neben dem gemalten Rahmen der Platte. Zwei
  Rahmen, ein Fenster — benannte Lücke, kein Reparaturversuch am Bild.
- **Der Riss ist der Rand der Öffnung.** Im Store gibt es keine zerrissene
  Platte. Das Loch hat eine gerade Kante und einen intakten Rahmen; allein
  gelesen wirkt es wie ein dunkles Fenster. Erst das Paar mit Seite 1 macht
  daraus ein Loch.

## Was der Store nicht hat

Diese Formen haben kein eigenes Asset. Die Seite zeigt den nächsten echten
Gegenstand und nennt die Lücke hier; es wird kein Bild erfunden.

- **Markthalle**: keine Halle, kein Stand, keine Waage. Die Werkbank ist der
  Tresen (`props/prop-workshop-bench.png`).
- **Das Versprechen**: kein Buch, kein Heft, keine Zeile. Das Pult trägt es.
- **Das Mass**: keine Waage, kein Balken, kein Gewicht. Zwei Fusslinien tragen es.
- **Der gemalte Himmel**: keine Decke, kein Tuch, keine Farbe. Die Aussenplatte
  hängt als Bild an der Wand (`backgrounds/ext-workshop-night.jpg`).
- **Der Riss**: keine Lochplatte. Das Fenster mit gekeyter Scheibe ist das Loch.
- **Die Stille**: dieselbe Öffnung, ohne Aussenwelt dahinter.
