# VEYR Narrative Framework
Status: Arbeitskanon, keine fertige Geschichte, Runtime eingefroren.
Basis: veyr-welt-1.0.md (Abgleich), veyr-cast-1.0.md.

## Grundsatz
Geschichten entstehen aus Pflege der Wirklichkeit: Wer bezeugt, wer bezahlt, wessen Erinnerung zählt, wer driftet. Nicht Prophezeiung, nicht Requisite. Eine Veyr-Geschichte funktioniert nur hier, wenn Vergessen Waffe und Erinnerung Arbeitsleistung ist.

## Erzählmotoren
1. Knappheit an Zeugen (Zeit, Geld, Unabhängigkeit).
2. Wiederholung verstärkt Falsches; Korrektur kostet mehr als Fehler.
3. Verlierer zahlt Zeugen beider Seiten: Widerspruch ist mutig und teuer.
4. Drift ist langsam und menschlich ausnutzbar; schnelle Veränderung = menschliche Tat.
5. Macht = Archivrat (Festschreibung), Gilden (Papier/Tinte/Stein/Salz), Bezirke (Verweigerung).
6. Alltag als Bühne: Namensruf, Marktwaage, Schuldenverlesung, Begräbnisliste, Weglied.

## Figurenregel
Keine Anwesenheit für Sprecherquote. Jede Figur handelt aus Ziel, Wissen, alter Rechnung (Cast 1.0). Schweigen, Fehlen, Irren erlaubt. Humor aus Beziehung, verwaltungsnah, nie über Drift bei Armen.

## Struktur
Ausgangslage im Alltag -> Festschreibung wird schwebend / Zeuge fehlt -> Interessen kollidieren -> öffentlicher oder privater Widerspruch -> Konsequenz bleibt (Name, Schuld, Grenze, Ruf verändert). Kein erzwungener Cliffhanger; offene Frage = Möglichkeit (Sogkompass).

## Verboten als Motor
Archiv/Tür/Buch als Gruselrequisite, Zukunftsdatum, isolierte Charaktervorstellung, Dialog zur Technikdemo, Erzähler erklärt Welt.

## Referenz-Erzählstruktur (2026-12-19, gemessen statt behauptet)

Orientierung an den Produktionen, nicht an Adjektiven. Prüfung per
`struktur_lint.py` vor jeder TTS-Produktion.

- **Dungeon Crawler Carl:** Ego-Perspektive trägt, System ist Cast
  (Erfolge, Kommentare, vierte Wand), Kapitel startet im Alltag und
  kippt in den ersten Turns, jede Szene endet mit Konsequenz oder
  offener Rechnung. Zielwerte: Ego+Denken >= 25 % der Wörter,
  System 5-20 %, Hook in den ersten 3 Turns unter 120 Wörtern.
- **Murderbot:** Innenstimme ist eigene Spur (Gedanke), trocken,
  Kompetenz und Angst gleichzeitig, kurze Kapitel, Pausen als Timing.
  Zielwert: Gedanken 5-15 %, nie als Erzähler-Ersatz für Dialog.
- **He Who Fights With Monsters:** Dialog und Banter tragen
  Figurenbeziehung, Fortschritt hat Kosten. Zielwert: Dialoganteil
  (Turns unter 25 Wörtern) >= 35 %.
- **The Wandering Inn:** Alltag und Nebenfiguren sind Weltbau, lange
  Bögen, Szenen dürfen atmen. Aber: keine Szene ohne Veränderung
  (Sogkompass), Sprecherverteilung ohne Monopol über 55 %.
- **Beat-Bogen:** mindestens 4 Story-Beats, Intensitätsspanne >= 0,25,
  Outro unter 0,6. Musik und Ambiente folgen dem Bogen, nicht umgekehrt.
- **Ende:** offene Konsequenz oder Frage, kein erzwungener Cliffhanger,
  keine bequeme Auflösung aller Konflikte.

Gemessen 2026-12-19: Ego-Kapitel Struktur ok (Dialog 36 %, Ego 35 %,
Gedanken 9 %, System 17 %, 9 Beats). „Widerspruch bezahlen“ Dialog
85 %, aber keine System-Stimme und Ende ohne offene Konsequenz —
zwei Flaggen, bewusst als Veyr-Ensemble ohne Meta-Ebene zu entscheiden,
nicht still zu schlucken.

## Buch-Vorgaben (literarisch, NICHT technisch — Felix, 2026-12-19)

Die Referenzen sind Schreibvorgaben für das Buch, keine Technik-Checkliste:

- **Dungeon Crawler Carl:** Ich-Erzähler mit trockener Stimme, Dialoge
  statt Beschreibung, System/KI als Figur mit Erfolgen und
  Vierte-Wand-Kommentaren, Humor aus der Lage, jede Szene endet mit
  Konsequenz oder offener Rechnung, Lore wird erlebt, nicht erklärt.
- **Murderbot:** Innenleben als eigene Gedankenstimme, Kompetenz und
  Angst gleichzeitig, kurze Kapitel, Pausen, trockene Selbstironie,
  Figur will in Ruhe gelassen werden und hilft trotzdem.
- **World War Z:** Oral History. Die Geschichte wird aus Zeugnissen,
  Interviews und Verlesungen zusammengesetzt; jede Perspektive kennt
  nur ihren Ausschnitt, Widersprüche bleiben stehen, der Leser/Hörer
  setzt das Bild zusammen. Passt zu Veyr: Zeugen sind die Weltregel,
  also ist die Erzählform selbst Zeugenschaft. Jenova als Sammlerin
  der Aussagen, Verlesung als wiederkehrende Szene.
- **Gemeinsam:** weniger Erzähler, mehr Dialog und Gedanken,
  Ego-Perspektive, Meta-Ebene als Cast, Lore nicht technisch,
  Alltag zuerst, dann kippt die Szene. Keine Erklärdialoge,
  keine Regelvorlesung, Figuren handeln aus eigenen Zielen.
