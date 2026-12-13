# Action-Layouts: Techniken und Ableitung

Stand: 2026-12-13. Jedes der 20 Layouts geht auf eine gefundene Panel-Technik
zurück. Die Technik-ID steht im Layout (`action.technique`), die Quelle hier.
Kein Layout ist aus Stimmung abgeleitet.

Die Silhouetten sind **nicht gezeichnet**. `chapter01/v2/slot-alpha.mjs` liest
den echten Alpha-Kanal des genannten Cutouts, `chapter01/v2/slot-fit.mjs` legt
die Alpha-Box in den Slot und prüft die fünf Regeln. Die Silhouette auf dem
Bogen ist dieselbe Alpha-Maske, eingefärbt.

## Techniken mit Quelle

| ID | Technik | Konkretes Panel | Quelle |
|---|---|---|---|
| T1 | Dreipunktperspektive; Gliedmaßen über die Panelkante | Attack on Titan: Titan greift über die Mauer, Arme und Beine sind über die Kante gezeichnet | https://mediiia.com/project/7532d43a8e2b4672ba760a4cc2b3531d |
| T2 | Asymmetrie, aggressive Leere, Panels bluten in den Bund | Attack on Titan: Figuren an den Rand gedrängt, Panels laufen in die Zwischenräume | https://www.fiheroe.com/blogs/anime-drawing-all-things-animation/attack-on-titan-manga-art-techniques-hajime-isayama |
| T3 | Kleine Figur über einer großen Leere | Attack on Titan, Kapitel 131 („Freedom“): Eren als Kind über dem Wolkenmeer | https://daedalusproduction.com/why-attack-on-titan-manga-panels-still-hit-differently-after-all-these-years-z57 |
| T4 | Vertikale Länge als Maßstab | Solo Leveling, Kapitel 6: die Statue of God zieht sich über mehrere Bildschirme | https://daedalusproduction.com/why-solo-leveling-manga-panels-still-look-better-than-almost-everything-else-13o4 |
| T5 | Untersicht unter die Waffe | Solo Leveling, Igris-Kampf: Kamera unter dem Großschwert | https://daedalusproduction.com/why-solo-leveling-manga-panels-still-look-better-than-almost-everything-else-13o4 |
| T6 | Gliedmaßen und Waffen verlassen den Rahmen | Solo Leveling: Arme und Klingen ragen aus dem Panel | https://ipan.nl/why-every-solo-leveling-manga-panel-still-hits-different-years-later-1wc8 |
| T7 | Weite Leere um eine Silhouette | Demon Slayer: Yoriichi in fast leerem Weiß | https://www.cbr.com/demon-slayer-manga-panels-better-than-anime |
| T8 | Kreisförmige Tempo-Linien um den Waffenbogen | Demon Slayer: die Waffe der rechten Figur beschreibt einen Kreis | https://www.mangakoaching.com/tutoriels/lignes-de-vitesse |
| T9 | Drei Blickweiten: weit, mittel, nah | Jujutsu Kaisen, Gojo vs. Sukuna: Akutami trennt lange, mittlere und nahe Panels | https://www.dexerto.com/anime/jujutsu-kaisen-gege-akutami-explains-gojo-vs-sukuna-panels-2318278 |
| T10 | Aufsicht von oben zeigt die Beziehung zum Raum | Jujutsu Kaisen, Panel G: Gojo und Sukuna Rücken an Rücken in der Domain, von oben | https://www.dexerto.com/anime/jujutsu-kaisen-gege-akutami-explains-gojo-vs-sukuna-panels-2318278 |
| T11 | Gekippte und überlappende Rahmen | Jujutsu Kaisen: Panels überlappen und kippen im Kampf | https://thecomicsprofessor.com/jujutsu-kaisens-artistic-innovations-panel-composition-and-action-sequences |
| T12 | Rahmenbruch: Figur ragt über die Panelkante | Storyboard-Regel: Figur oder Objekt ragt über den Rahmen | https://litmemo.com/en/blog/manga-storyboard-guide |
| T13 | Untersicht plus Lichtbalken im Trefferpanel | Sword Art Online Progressive: große Trefferpanels mit Untersicht und Lichtbalken | http://mangatestdrive.blogspot.com/2022/03/review-sword-art-online-progressive.html |
| T14 | Schwertverkürzung, Diagonale, Panelbruch an gekreuzten Klingen | Clip Studio: gekreuzte Klingen, Spitzen außerhalb des Panels | https://www.clipstudio.net/how-to-draw/archives/161982 |
| T15 | Eng beschnittene, überlappende Figuren vor flachem Feld | No Game No Life: enger Crop, überlappende Figuren, geometrische Flächen | https://midlibrary.io/library/no-game-no-life |
| T16 | Schwere Schwärzen schlucken die Figur | Attack on Titan, Marley-Arc: Negativraum und Schwärzen umschließen die Figur | https://daedalusproduction.com/why-attack-on-titan-manga-panels-still-hit-differently-after-all-these-years-z57 |

## Ableitung pro Layout

| Layout | Technik | Ableitung |
|---|---|---|
| `act-diagonal-slash` | T1 | Eine Figur, eine Klinge, eine Diagonale über die ganze Seite; die Klinge ist die Fluchtlinie. |
| `act-low-angle-hero` | T5 | Das weite obere Panel liegt unter der Figur; die drei kleinen Panels darunter sind die Reaktionen. |
| `act-close-impact` | T12 | Der Close bricht unten aus dem Panel: der Aufprall ist größer als das Gesicht. |
| `act-two-shot-standoff` | T2 | Zwei Figuren an den Rändern, die Mitte leer; die Leere ist der Abstand. |
| `act-bust-to-bust` | T9 | Zwei Büsten in einem Panel, die vordere schneidet die hintere: mittlere Blickweite mit Overlap. |
| `act-three-prong` | T9 | Drei Figuren in der weiten Blickweite, zwei mittlere Panels antworten; kein Winkel wiederholt sich. |
| `act-overhead-crowd` | T10 | Aufsicht von oben; die Abstände der drei Figuren sind die Aussage. |
| `act-dutch-chase` | T11 | Das ganze Panel ist gekippt; der Rahmen folgt der Flucht. |
| `act-negative-void` | T7 | Kleine Figur, fast leeres Panel; die Aussparung macht sie allein. |
| `act-tall-fall` | T4 | Die hohe Mittelbahn ist länger als die Figur; die Länge misst den Fall. |
| `act-triptych-clash` | T8 | Drei Bahnen, zwei Figuren; der Angriffsbogen läuft über die Fugen. |
| `act-silhouette-loom` | T2 | Zwei Figuren, eine überlappt die andere; die Leere daneben ist Drohung. |
| `act-close-eyes` | T15 | Zwei enge Crops überlappen im selben Panel; die vordere Figur schneidet die hintere. |
| `act-strip-rush` | T6 | Fünf Streifen; die Figur ist in einem, die Bewegung verlässt die Streifen. |
| `act-wide-aftermath` | T3 | Drei kleine Figuren in einem weiten Feld; die Leere zeigt, was übrig ist. |
| `special-frontal-impact` | T6 | Der Treffer kommt von rechts außerhalb; die Figur verlässt das Panel unten. |
| `special-fall-void` | T7 | Die Figur hängt klein oben; das Panel fällt weiter als sie. |
| `special-crossfire` | T14 | Zwei Figuren, gekreuzte Angriffslinien; die Mitte gehört der Waffe. |
| `special-shadow-above` | T16 | Eine übergroße Silhouette verlässt den Rahmen oben; die kleine Figur steht darunter. |
| `special-audience-foreground` | T15 | Zwei angeschnittene Vordergrundfiguren, die kämpfende Figur klein dazwischen. |

## Woher die Silhouetten kommen

Der Store `vannon-Art/factory-assets` ist öffentlich lesbar und hat 319 Cutouts
in `cutouts/`. `scripts/store-sync.mjs` lädt für jeden Slot genau die genannte
Store-Datei, prüft ihre sha256 gegen `index/cutouts.json` und schreibt daraus
`chapter01/v2/store-alpha.json`: Store-Pfad, sha256, Lizenz, Maße, Alpha-Box,
Handband und eine 2-Bit-Alpha-Maske. Diese Maske zeichnet den Bogen; die Regeln
lesen Alpha-Box und Handband aus derselben Datei. Kein Repo-Spiegel, keine
gemalte Form.

Vex ist mit 16 Posen im Store (`vex-stand-neutral` in `act-three-prong`),
Morrow mit einer Pose (`morrow-stand-tense` in `act-triptych-clash`). Die übrigen
Slots nutzen die Store-Dateien mit denselben Namen wie bisher. Elf davon sind
byte-identisch mit dem Repo-Spiegel, `lhytaria-close-skeptical` ist im Store
832×1101 statt 904×1182 — die Slot-Prüfung läuft deshalb auf der Store-Datei.

`npm run store:sync` erneuert das Profil; `npm run store:check` vergleicht es
mit dem Store-Index (eine Abfrage, kein Download) und läuft in `npm run verify`.
