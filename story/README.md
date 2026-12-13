# Story-Schicht

Ein Beat ist eine Absicht, keine Seite. Diese Schicht steht über dem Storyboard: sie
entscheidet, **warum** eine Seite existiert; der Seiten-Compiler schlägt daraus Layout,
Slots und Licht vor. Sie rendert nichts, sie ruft kein Modell, sie ist reine Regelarbeit. Derselbe Input und dasselbe Datum geben
denselben Report; das Datum zählt nur für Ablaufdaten in `allow.json` und steht als `asOf`
im Report.

| Schicht | Inhalt | Status |
|---|---|---|
| **Story-Graph** | Beats, Fäden, Weltzustand, Ideen | **neu, hier** |
| **Markup-Parser** | Kapiteltext mit Markern → `story-beats/2` | **steht, hier** |
| **Sweet-Spot-Bänder** | Zielbereich je Abschnitt, gemeldet als weiches Finding | **steht, hier** |
| **Kapitelvertrag** | Größe, Fadenentscheidung und Ausgangszustand | **steht, hier** |
| Compiler | Beat → Seiten-Rezept (Layout, Slots, Licht) | **startet hier** |
| Render | Composer, Guard, Post-Finish | steht in `chapter01/v2` |

Die Storyboard-Datei [`story-abnahme01.mjs`](../chapter01/v2/story-abnahme01.mjs) bleibt
unangetastet. Sie beschreibt Bänder, Layer und Cutouts. Diese Schicht beschreibt die
Kausalität davor.

## Dateien

| Datei | Inhalt |
|---|---|
| [`world.json`](world.json) | Zustand vor B01: Fakten, Wissen, Beziehungen, Orte, Cast |
| [`threads.json`](threads.json) | Ledger der Fäden: Frage, Versprechen oder Waffe, Gewicht 1–5 |
| [`beats.json`](beats.json) | Die Kausalkette in Lesereihenfolge, live `story-beats/2` |
| [`ideas.json`](ideas.json) | Geparkte Ideen mit Voraussetzungen, Wirkung und Preis |
| [`allow.json`](allow.json) | Akzeptierte **weiche** Schuld, mit Grund, Besitzer und Ablaufdatum |
| [`bands.json`](bands.json) | Sweet-Spot-Bänder: Zielbereich `g` und Dichte je Kapitelabschnitt |
| [`contract.json`](contract.json) | Kapitelvertrag: Budget, Fadenentscheidung, Ausgangszustand |
| [`registry.json`](registry.json) | Kanon-Bilder, Merkmale, Rename-Ledger und optionale Pronomen |
| [`schema.mjs`](schema.mjs) | Der ausführbare Vertrag: Laden und Prüfen |
| [`registry.mjs`](registry.mjs) | Registry-Prüfung, Merkmalsabgleich und Rename-Findings |
| [`bands.mjs`](bands.mjs) | Bandprüfung: Abdeckung, Abweichung, ungemessenes Gewicht |
| [`contract.mjs`](contract.mjs) | Vertragsprüfung: Abdeckung, Wahrheit, Budget |
| [`keys.mjs`](keys.mjs) | Schlüsselgrammatik und Beschriftung: ein Owner für Schema, Engine und Vertrag |
| [`recipe.mjs`](recipe.mjs) | Seiten-Rezept: Seite → Layout, Slots, Licht; deterministisch |
| [`recipe-cli.mjs`](recipe-cli.mjs) | `npm run story:recipe` |
| [`RECIPE.md`](RECIPE.md) | Rezept-Vertrag: Eingabe, Ausgabe, Regeln, Mehrseiten-Fall |
| [`backgrounds/`](backgrounds/README.md) | Ortskulissen: 360°-Layer, vier Ansichten, Masken und Cutout-Platten für den Rezept-Hintergrund |
| [`engine.mjs`](engine.mjs) | Der Evaluator: Findings, Rangliste, Ledger, Ideenrechnung |
| [`cli.mjs`](cli.mjs) | `npm run story:status` |
| [`parser.mjs`](parser.mjs) | Markup → v2-Beats, strikt und mit Zeilennummern |
| [`parse.mjs`](parse.mjs) | `npm run story:parse` |
| [`INTERFACE.md`](INTERFACE.md) | Pfad, Version und Beat-Felder für die Comic-Seite |
| [`fixtures/story-v2.json`](fixtures/story-v2.json) | Eingefrorene v2-Fixture mit allen Pflichtfeldern |
| [`fixtures/markup-v2.md`](fixtures/markup-v2.md) | Dieselbe Fixture als Markup: der Formatbeweis |

Es gibt bewusst kein zweites JSON-Schema-Dokument. `schema.mjs` ist der Vertrag; eine
Kopie in JSON würde driften und niemand würde sie prüfen.

## Ein Beat

```json
{
  "id": "B07",
  "kind": "decision",
  "pov": "vannon",
  "status": "rendered",
  "title": "Die Regel: Nichts gilt, bis es getestet ist.",
  "pages": ["P00-07"],
  "requires": ["fact:lillith-nennt-es-casting"],
  "because": ["B06", "B04"],
  "opens": [],
  "closes": [],
  "changes": { "fact:erste-regel": true, "trust.vannon.lillith": 1 },
  "pace": "reaction"
}
```

| Feld | Bedeutung |
|---|---|
| `kind` | `setup`, `interaction`, `decision`, `reaction`, `reveal`, `rest`, `transition` |
| `pace` | Das bestehende Vokabular: `establishing`, `interaction`, `reaction`, `action`, `peak`, `rest`, `transition` |
| `requires` | Fakten oder Wissen, die **vor** dem Beat gelten müssen |
| `because` | Frühere Beats, die den Beat verursachen. Ein Entscheidungs-Beat braucht hier ein Motiv |
| `opens` / `closes` | Fäden, die dieser Beat öffnet oder schließt |
| `changes` | Wirkung: `fact:…` (bool), `knows:<figur>:…` (bool), `trust.<a>.<b>` (Zahl), `place:<figur>` (Ort) |
| `pages` | Welche Seiten den Beat tragen. Mehrere Beats dürfen auf einer Seite liegen |

IDs sind ASCII-kebab (`fact:tuer-offen`). Umlaute gehören in den Text, nicht in eine ID.
Der Report nennt unter `hottest` den Faden mit der höchsten Schuld — die maschinenlesbare
Antwort auf „welcher Faden brennt?“.

Ein Beat ist keine Seite: B11, B12 und B13 liegen alle auf `ABN-ACT-01`. Die Key-Art
`ABN-ART-01` ist kein Beat und zählt nicht als Story-Seite (16 statt 17 Seiten).

### v2-Nutzlast

Die 19 Live-Beats sind auf `story-beats/2` migriert. `characters`, `continuity`,
`emotion`, `g`, `dialogue`, `caption`, `sfx`, `wall`, `state` und `expression` sind
immer vorhanden. Wo die Quelle nichts belegt, stehen `null` oder `[]`; sie werden
nicht erfunden. `characters` enthält mindestens den POV. Die vollständige
v2-Fixture steht in [`fixtures/story-v2.json`](fixtures/story-v2.json). Das alte
`story-beats/1` bleibt als Kompatibilitätsformat im Loader und wird von den alten
Tests weiter geprüft. Die Felder, Enums und die Registry stehen in
[`INTERFACE.md`](INTERFACE.md).

## Der Kapiteltext: Markup

Kapiteltext darf Prosa sein. Beats stehen als Markup darin; die Prosa außerhalb
eines Beats wird ignoriert, damit der Text lesbar bleibt. Innerhalb eines Beats
muss jeder Satz einen Marker tragen. Ein Satz ohne Marker ist ein Fehler, keine
stille Löschung.

```text
{{beat id=B01 kind=setup pace=establishing pov=vannon title="Das ist nicht dasselbe." pages=FIX-01 g=4}}
{{characters vannon, lillith}}
{{opens thread:wer-hat-recht}}
{{change key=fact:auftrag-existiert value=true}}
{{continuity time=02:17 place=werkstatt weather=Regen}}
{{emotion from=ruhig to=misstrauisch intensity=2}}
{{line who=vannon g=4}}Das ist nicht dasselbe.
{{caption}}Die Sitzung ist älter als der Auftrag.
{{sfx}}KLICK
{{wall kind=meta ref=joke:drei-becher style=eye-contact g=2}}
{{state character=vannon axis=outfit from="Jacke geschlossen" to="Jacke offen" reason="Er kommt aus dem Regen."}}
{{expression character=lillith from=ruhig to=wach}}
{{/beat}}
```

| Marker | Pflicht | Wirkung |
|---|---|---|
| `{{beat …}}` | `id`, `kind`, `pace`, `pov`, `title`, `pages` | öffnet einen Beat; `g` 1–6, `status`, `payloadStatus` optional |
| `{{/beat}}` | — | schließt den Beat |
| `{{characters …}}` | mindestens eine Cast-ID | sichtbare Figuren; ohne Marker `[pov]` |
| `{{requires …}}` | `fact:…` oder `knows:…` | Voraussetzung, die vor dem Beat gilt |
| `{{because …}}` | Beat-ID | Ursache; muss vor dem Beat liegen |
| `{{opens …}}` / `{{closes …}}` | `thread:…` | Faden öffnen oder schließen |
| `{{change key=… value=…}}` | `key`, `value` | `fact`/`knows` bool, `trust` Zahl, `place` Ort |
| `{{continuity …}}` | `time`, `place`, `weather` | Text oder `null` |
| `{{emotion …}}` | `from`, `to`, `intensity` | Text oder `null`; Intensität 1–5 oder `null` |
| `{{line who=… g=…}}` | `who`, `g`, Text danach | Dialogzeile |
| `{{caption}}` / `{{sfx}}` | Text danach | Caption oder SFX |
| `{{wall kind=… style=… g=…}}` | `kind`, `style`, `g`; `ref` optional | Meta- oder vierte-Wand-Marker |
| `{{state character=… axis=… from=… to=…}}` | `character`, `axis`, `from`, `to`; `reason` optional | Outfit oder Augen, getrennt vom Ausdruck |
| `{{expression character=… from=… to=…}}` | `character`, `from`, `to` | Ausdruck, getrennt vom Zustand |
| `{{note}}` | Text danach | Autorennotiz, kein Renderfeld |

Beat-IDs folgen dem bestehenden Schema `B01`. Das `K2-03`-Beispiel im Briefing
ist illustrativ; `because` verweist auf dieselben IDs.

Attribute stehen als `key=value`. Werte mit Leerzeichen stehen in `"…"` oder
`'…'`. Listen sind Komma-getrennt. `null`, `true`, `false` und Zahlen werden
typisiert. Ein unbekannter Marker, ein unbekanntes Attribut, ein doppelter
Eintrag und ein fehlendes Pflichtfeld sind Fehler mit Zeilennummer. `continuity`
und `emotion` sind Singleton-Marker; ein zweiter Marker im selben Beat ist ein
Fehler, kein stilles Überschreiben. Der Parser liest kein Systemdatum und
erfindet keinen Wert: fehlende optionale Felder werden `null` oder `[]`,
`payloadStatus` bleibt `partial`.

```bash
npm run story:parse -- story/fixtures/markup-v2.md
npm run story:parse -- story/fixtures/markup-v2.md --out /tmp/beats.json
```

`--check` prüft die geparsten Beats gegen `world.json`, die **referenzierten**
Fäden und die Registry des Live-Kapitels. Ein Teilkapitel ist erlaubt: der Check
filtert die Fäden auf die IDs, die im Markup vorkommen. Ein Faden, den das Markup
schließt, muss darin auch geöffnet werden. Die Sweet-Spot-Bänder und den
Kapitelvertrag prüft nur der volle Lauf: ein Teilkapitel hat keinen Abschnitt und
keine Kapitelgröße. `story:status` bleibt der volle Lauf.

## Registry

[`registry.json`](registry.json) führt pro Figur das Kanon-Bild, Suchmerkmale und
alte Namen. Kanon ist das Referenzbild, nicht der Text im `referenceLock`.
`formerNames` ohne Eintrag im Rename-Ledger sind ein hartes Finding. Eine unbekannte
Cast-ID in `world.cast` ist ebenfalls hart und kein toter Verweis. Die vier IDs
müssen mit `assets/chapter01/v2/cast/cast.json` übereinstimmen; ein Test liest die
Datei nur. `state` (Outfit, Augen) und `expression` sind getrennte Achsen.

## Der Weltzustand

`world.json` ist der Zustand **vor** B01. Nur was die Seiten zeigen oder die Zeitrechnung
belegt, steht dort. Angedeutetes Wissen ist kein hergestellter Fakt. Die Engine faltet die
Beats der Reihe nach: erst `requires` prüfen, dann `changes` anwenden. Ein Beat kann seine
eigene Voraussetzung deshalb nicht selbst erfüllen.

## Die Regeln

**Hart** heißt: die Kausalkette rechnet nicht. Hart blockiert immer und ist nicht
akzeptierbar.

| Regel | Prüfung |
|---|---|
| `requirement-unmet` | Ein `requires` gilt beim Beat nicht. Produziert es kein Beat, ist es eine Lücke. Kommt es später, ist es zu spät. Ein Finding pro fehlender Voraussetzung, mit allen Verbrauchern |
| `decision-unmotivated` | Ein `decision`-Beat zitiert keinen Beat, der eine seiner Voraussetzungen herstellt |
| `beat-orphan` | Ein Beat nach dem ersten hat weder `requires` noch `because` |
| `close-without-open` | Ein Beat schließt einen Faden, der nicht offen ist |

**Weich** heißt: Geschmack. Weich ist eine Warnung mit Zahl und darf im Experimentierlauf
durch.

| Regel | Prüfung |
|---|---|
| `thread-overdue` | Ein offener Faden ist älter als 5 Beats oder 10 Seiten, oder er hat die höchste Schuld im Ledger (Gewicht × Alter, Untergrenze 6) |
| `pacing-debt` | Drei Beats gleicher Dichte hintereinander ohne `rest` oder `peak`. Dichte: low = establishing/transition/rest, mid = interaction/reaction, high = action/peak |
| `effect-dangling` | Ein Fakt oder Wissen wird gesetzt, aber kein späterer Beat braucht oder ändert es |
| `band-weight` / `band-density` | Ein Beat liegt außerhalb des Sweet-Spot-Bands seines Abschnitts. `g: null` bleibt ungemessen |

Jedes Finding trägt zusätzlich `urgency` 1–6 (weich 1–3, hart 4–5). Ein
Strukturbruch ist ein Schemafehler und bricht die Validierung mit Exit 2; er wird
kein Finding.

Die Engine prüft die **deklarierte** Kette, nicht ob die Deklaration wahr ist. Ein `because`
kann eine Seite als Ursache verkleiden; ein `requires` kann eine Behauptung sein. Der Report
zeigt Widersprüche in der Deklaration, keine Wahrheit über die Figuren.

Ein Motiv ist mechanisch definiert: mindestens ein `because`-Beat setzt einen Fakt oder ein
Wissen, das die Entscheidung in `requires` nennt. `trust.` und `place.` werden im Weltzustand
geführt, sind aber keine Voraussetzungen und zählen nicht als Motiv. Wer Beziehungen prüfen
will, braucht eine neue Regel und einen neuen Test.

Die Schwellen stehen in `RULE_DEFAULTS` in [`engine.mjs`](engine.mjs). Wer eine Regel
ändert, ändert ihren Test in [`engine.test.mjs`](engine.test.mjs).

## Die Sweet-Spot-Bänder

Ein Kapitel hat einen Rhythmus. Jeder Abschnitt hat einen Zielbereich, den **Sweet
Spot**. [`bands.json`](bands.json) legt ihn fest; [`bands.mjs`](bands.mjs) prüft ihn.
Ein Band hat zwei Achsen:

| Achse | Werte | Bedeutung |
|---|---|---|
| `g` | 1–6 | Das Gewicht eines Beats, wie im Beat-Feld `g`. |
| `density` | `low`, `mid`, `high` | Die Dichte aus dem Pace, dieselbe Skala wie bei `pacing-debt`. |

Ein Beat außerhalb seines Abschnitts ist ein **weiches** Finding
(`band-weight:B05` oder `band-density:B06`). Es nennt Beat, Wert, Band und Abschnitt.
Es verbietet nichts: ein bewusster Ausbruch darf mit Grund in `allow.json` stehen.
`rest` und `peak` sind keine Ausnahmen; das Band sagt, wo sie hingehören.

`g: null` heißt **ungemessen**: kein Nullwert und nicht „im Band“. Der Report zählt die
Lücke (`Gewicht 0/19 deklariert`); er setzt keinen Standardwert ein. Die Live-Beats
tragen noch kein `g`, deshalb sind ihre Gewichtsbänder offen. Die Dichte ist
gemessen und liegt in jedem Abschnitt im Band. Die Dichte-Bänder halten den
geprüften Rhythmus dieses Kapitels fest; sie sind eine Regressionssicherung,
keine Behauptung, dass ein anderer Rhythmus falsch ist.

Die Abschnitte decken das Kapitel in Lesereihenfolge lückenlos ab. Ein Beat ohne
Band, ein Loch, eine Überlappung, eine falsche Reihenfolge oder ein Band außerhalb
1–6 ist ein **Schemafehler** (Exit 2), kein Finding: eine fehlende Definition ist
keine Geschmacksfrage. Ein neuer Beat braucht deshalb zuerst einen Platz im Band.

| Abschnitt | Beats | `g` | `density` |
|---|---|---:|---|
| Auftakt | B01–B04 | 2–3 | low–mid |
| Die Behauptung | B05–B06 | 3–4 | mid–high |
| Die Regel | B07–B10 | 2–4 | low–mid |
| Die Abnahme | B11–B13 | 2–3 | low–mid |
| Der Vorwurf | B14 | 4–5 | mid–high |
| Der Streit | B15–B17 | 3–5 | mid–high |
| Die Stille | B18 | 2–3 | low–low |
| Das Finale | B19 | 5–6 | high–high |

Die Bänder sind kein Seitenformat. Das Wort „Band“ in `page-dressing.mjs` meint den
Riss zwischen zwei Zellen; hier meint es den Zielbereich eines Kapitelabschnitts.

## Der Kapitelvertrag

[`contract.json`](contract.json) ist der Kapitelvertrag. Die Engine prüft ihn; der
Seiten-Compiler liest ihn nicht. Er ist keine Zusammenfassung, sondern eine Zusage.
Vier Dinge stehen darin, die kein Beat allein beantworten kann:

| Feld | Bedeutung |
|---|---|
| `premise` | Ein Satz: worum es in diesem Kapitel geht. |
| `budget` | Zielgröße: `beats` und `pages` als `[min, max]`. |
| `promises` | Genau eine Entscheidung pro Faden: `answered`, `carried` oder `open`. |
| `exit` | Fakten und Wissen, die nach dem letzten Beat gelten müssen. |

Eine Entscheidung ist entweder:

- `answered` mit `by`: dieser Beat schließt den Faden.
- `carried` mit `to` und `reason`: der Faden geht an ein späteres Kapitel.
- `open` mit `reason`: der Faden bleibt in diesem Kapitel bewusst offen.

Jeder Faden aus `threads.json` muss genau einmal vorkommen. Fehlt einer, ist das ein
Schemafehler (Exit 2); niemand kann die Lücke raten. Vier Regeln prüfen
die Wahrheit:

| Regel | Prüfung |
|---|---|
| `contract-promise-false` | Der Vertrag sagt beantwortet, aber der Faden ist offen oder wird von einem anderen Beat geschlossen; oder er sagt vertagt/offen, aber der Faden ist zu. Hart. |
| `contract-exit-unmet` | Ein `exit`-Eintrag gilt nach dem letzten Beat nicht. Hart. |
| `contract-exit-inherited` | Ein `exit`-Eintrag gilt schon vor B01, und kein Beat setzt ihn. Hart: das ist ein Zustand, kein Ausgang. |
| `contract-budget` | Beats oder Seiten liegen außerhalb des Budgets. Weich, mit Ist und Soll. |

Der Live-Vertrag entscheidet 7 Fäden: 1 beantwortet (B19), 3 nach Kapitel 02 vertagt,
3 offen. Sein Budget ist 18–22 Beats und 14–18 Seiten; das Kapitel liefert 19 und 16.
Alle 5 Ausgangspunkte gelten am Ende, und jeder wird von einem Beat gesetzt: das
Kapitel erbt keinen davon. Deshalb erzeugt der Vertrag heute kein Finding.

## Der Seiten-Compiler

Der erste Compiler-Schritt macht aus Beats ein **Seiten-Rezept**: Layout, Slots und
Licht. Er rendert nichts, schreibt keine Datei und liest keine Uhr; er liefert die
Entscheidung, die der Comic-Teil sonst von Hand trifft. Der Vertrag des Rezepts
steht in [`RECIPE.md`](RECIPE.md).

```bash
npm run story:recipe -- B01          # Rezept der Seite, auf der B01 liegt
npm run story:recipe -- ABN-ACT-01   # Seite mit mehreren Beats
```

Eine Seite kann mehrere Beats tragen: B11, B12 und B13 liegen auf `ABN-ACT-01`. Das
Rezept ist deshalb **pro Seite**. Die Beats werden in Lesereihenfolge zusammengelegt;
der schwerste **gemessene** Beat (`g`; `null` zählt nicht als 0, bei Gleichstand oder
lauter `null` gewinnt der erste) wählt den Pace. `compileBeat` und
`story:recipe -- <beat-id>` nehmen die **erste** Seite eines Beats (`pages[0]`).
Die Seitenform (`story:recipe -- <page-id>`) nimmt die Seite, die du nennst; ein
Beat mit zwei Seiten kann so in zwei Rezepten stehen. Ein Lauf macht ein Rezept;
die 19 Live-Beats nennen je eine Seite.

Das Rezept nennt auch den Hintergrund: `background: { place, scene, view }`. Der Ort
kommt aus `continuity.location` (oder `place`) über
[`backgrounds/places.json`](backgrounds/places.json): eine ID je Ort, alle Rollen an
dieser ID. Die Ansicht kommt aus `kind` und `emotion.intensity`. Die Regel steht in
[`RECIPE.md`](RECIPE.md). Ein unbekannter Ort und ein fehlender Ort brechen mit
`PLACE_UNKNOWN` ab; es gibt keinen Ersatzort. 18 der 19 Live-Beats nennen einen Ort;
nur B10 (Titelkarte) nennt keinen, deshalb stoppt `story:recipe -- P00-10`. Das Rezept rendert nichts.

| Pace | Layout | Shot |
|---|---|---|
| `establishing` | `wide-open` | wide |
| `interaction` | `four-grid` | medium |
| `reaction` | `spotlight` | close |
| `action` | `five-classic` | medium |
| `peak` | `climax-six` | close |
| `rest` | `three-stack` | medium |
| `transition` | `speed-strip` | wide |

Die Zellen kommen aus [`page-layouts.mjs`](../chapter01/v2/page-layouts.mjs): eine
Bibliothek, kein zweiter Katalog. Die POV-Figur belegt die größte Zelle und behält den
Shot des Pace; die anderen Figuren folgen in Lesereihenfolge. Eine Randzelle einer
weiteren Figur unter 15 % Seitenfläche bekommt `close`, sonst `medium`. Hat der Pace zu wenige Zellen, nimmt die Seite
`four-grid`, dann `five-classic`, dann `climax-six`; mehr als sechs Figuren sind ein
Fehler. Dialog geht an die Zelle des Sprechers, eine Stimme ohne Slot an die erste
Zelle. Captions liegen auf der ersten Zelle, SFX auf der POV-Zelle.

Das Licht kommt aus dem POV: Vannon blau, Lillith magenta, Shinon grün, Lhytaria
bernstein; unbekannte IDs fallen auf grau. Der Rim nimmt die Farbe der zweiten Figur.
Die Intensität 1–5 skaliert Key, Rim und Glow; `null` zählt als 3. Der Glow sitzt auf
der POV-Zelle, die Kamera bleibt unten. Anker: `close` oben, sonst unten.

`npm run story:recipe -- B01` gibt für `P00-01` das Layout `wide-open`, einen
`vannon`-Slot mit Shot `wide` und den Key `#38bdf8` mit Stärke 0.34 aus. Zwei Läufe
sind byte-identisch; `recipe.test.mjs` prüft das auch über die CLI und zwei Zeitzonen.

## Zwei Strenge-Stufen

- **Report** (`npm run story:status`): zeigt alles, Exit 0. Der Experimentmodus. Weiche
  Findings dürfen hier stehen bleiben.
- **Gate** (`npm run story:status -- --strict`): Exit 1, solange ein Finding offen ist.
  Jedes akzeptierte Finding braucht einen Eintrag in `allow.json`.

`allow.json` folgt dem Muster der Layout-Baseline: `reason`, `owner`, `expires`,
`maxAccepted` als Decke. Harte Findings sind dort nicht akzeptierbar — eine fehlende
Voraussetzung ist keine Geschmacksfrage. Ein abgelaufener oder verwaister Eintrag ist ein
Fehler (Exit 2), kein stiller Pass. Die Decke ist eine Obergrenze; sie zu senken ist eine
Entscheidung, kein Automatismus.

## Ideen und Rückwärtsplanung

Eine geparkte Idee blockiert nichts. Sie bekommt einen Platz mit Preisschild:

```json
{
  "id": "idea:lillith-kennt-den-auftrag",
  "status": "parked",
  "requires": ["fact:auftrag-existiert"],
  "provides": ["knows:lillith:auftrag-inhalt"],
  "before": "B04",
  "mode": "rewrite",
  "value": 5
}
```

- `mode: rewrite` kostet keinen neuen Beat, nur eine Änderung im Zielbeat (0 Beats, die Seite des Ziels).
- `mode: insert` kostet einen neuen Beat und verschiebt alle folgenden: „19 Beats · 16 Seiten“.
- `unblocks` zählt nur Verbraucher, die **nach** dem Platz der Idee liegen. Eine Idee nach
einem Beat repariert diesen Beat nicht.
- `requires` darf auf einer anderen geparkten Idee stehen. Dann sagt die Engine: „braucht
  `idea:…` (parked)“ statt „kein Beat stellt es her“. Steht eine Idee auf sich selbst, ist
  sie zirkulär, nicht leer.
- `breaks` nennt Fakten, die die Idee zerstört. Die Engine nennt die Beats, die sie danach
  brauchen, und die Ideen, die darauf stehen. Sie entscheidet nicht.

## Das echte Kapitel

Testdaten sind Intro P00 und Abnahme 01: **19 Beats, 16 Story-Seiten, 7 Fäden**
(6 offen, 1 geschlossen), **4 geparkte Ideen**. Der Report vom aktuellen Stand:

```
STORY-STATUS · SESSION ZERO / ABNAHME 01
KAPITELVERTRAG (was das Kapitel verspricht)
  Prämisse: Zwei Menschen streiten über einen Auftrag, den beide gelesen haben — und keiner kann beweisen, was er getan hat.
19 Beats · 16 Seiten · 6 offene Fäden · 1 geschlossener Faden · 4 Ideen (4 geparkt)
2 hart · 3 weich offen · 3 akzeptiert (Decke 3)
  Gesamt: 0 außerhalb · Gewicht 0/19 deklariert (19 ohne g)
  Budget: 19 Beats / 18-22 · 16 Seiten / 14-18
  Fäden: 1 beantwortet · 3 vertagt · 3 offen · 7 entschieden
  Ausgang: 5/5 erreicht
```

Die zwei harten Lücken sind echt und unangenehm:

1. **Lillith weiß den Auftrag, bevor ein Beat ihn zeigt.** B11, B13 und B19 brauchen
   `knows:lillith:auftrag-inhalt`. Kein Beat stellt das her.
2. **Dasselbe für Vannon.** B11 braucht `knows:vannon:auftrag-inhalt`. Kein Beat stellt das her.

Die Zeitrechnung macht es schärfer: Um 03:14 ist der Auftrag drei Stunden alt, also seit
00:14 in der Welt — zwei Stunden **vor** der Sitzung um 02:17. Zehn Intro-Seiten lang
existiert der Auftrag und niemand liest ihn. Die Abnahme streitet dann über seinen Inhalt.
Das ist keine Kleinigkeit, das ist die fehlende erste Kausalkette des Kapitels.

Dazu kommen drei weiche Findings: Lilliths Gegenbeweis-Frage aus B04 bleibt 15 Beats offen;
B02–B04 sind drei Mid-Beats in Folge; die fallende Tasse aus B14 hat keine Folge. Drei
Kapitel-öffnende Fäden sind mit Grund und Ablaufdatum akzeptiert (Sitzungsstart, Test-
Definition, Casting-oder-Story), nicht versteckt.

Die Ideen zeigen den Preis der Reparatur:

| Idee | Status | Preis |
|---|---|---|
| `idea:lillith-kennt-den-auftrag` | bereit | rewrite vor B04 · 0 Beats · P00-04 · entlastet B11/B13/B19 |
| `idea:vannon-liest-den-auftrag` | bereit | insert vor B01 · 19 Beats · 16 Seiten |
| `idea:lillith-startet-die-sitzung` | blockiert | hängt an der Lillith-Idee; schließt den Sitzungs-Faden (Schuld 72) |
| `idea:auftrag-verbrennen` | Konflikt | zerstört `fact:auftrag-existiert`, auf dem zwei andere Ideen stehen |

Wenn dir das zu streng ist: ändere den Beat oder die Regel, nicht die Anzeige.

## Benutzen

```bash
npm run story:status                 # Rangliste: was die Story jetzt braucht
npm run story:status -- --json       # vollständiger v2-Report, festes asOf
npm run story:status -- --strict     # Gate: Exit 1 bei offenem Finding
npm run story:parse -- <datei>       # Kapiteltext mit Markern -> Beats als JSON
npm run story:parse -- <datei> --check  # Live-Welt, Fäden, Registry; ohne Bänder/Vertrag
npm run story:recipe -- B01          # Seiten-Rezept: Layout, Slots, Licht (JSON)
npm run story:test                   # Schema, Engine, Registry, Parser, Bänder, Vertrag, Rezept, Determinismus
```

`beats.json` trägt `asOf: "2026-12-09"`. Der CLI-Report liest die Systemzeit nicht.
Zwei Läufe mit verschiedener TZ und verschiedenem Datum sind byte-identisch; der
Test `deterministic.test.mjs` beweist das.

Einen Beat anlegen: neuen Eintrag in `beats.json` an die Leseposition setzen, `requires`
und `because` auf existierende IDs zeigen lassen, `npm run story:status`. Die Engine sagt,
ob die Kette rechnet. Seiten-IDs kommen aus dem vorhandenen Storyboard; diese Schicht
erfindet keine Seiten.

## Was hier nicht steht

Der Compiler erzeugt Rezepte und benennt eine Hintergrundkulisse, aber noch keine
Seiten-Scene-Contracts (Comic-Layer, Figuren-Cutouts, Texturen). Es fehlen: die Rezeptbibliothek, das Recycle-Ledger mit Ähnlichkeit und
Abklingzeit, der Agent-Loop, die Eskalationsrunde mit höchstens fünf Fragen und das
Entscheidungsprotokoll. Diese Schicht liefert die Eingabe dafür: eine Rangliste, ein
Ledger, eine stabile Beat-Nutzlast und einen geprüften Parser, keine Behauptung.
