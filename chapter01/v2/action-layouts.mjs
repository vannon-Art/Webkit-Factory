// 20 action page layouts for the V0 chapter, derived from measured panel
// techniques (see docs/action-layout-referenzen.md). Same data shape as the 19
// fixed layouts: a page partition with cells. The additions are slot markers:
// each one names a documented cutout, and the marker silhouette is drawn from
// that cutout's real alpha channel — never from a hand-drawn shape.
//
//   action.figures   number of slots (1, 2 or 3)
//   action.framing   full | bust | close
//   action.angle     low | high | dutch | overhead | eye
//   action.technique id in ACTION_TECHNIQUES (the source of the design)
//   slots[].cell     index into cells
//   slots[].x        anchor line inside the cell (0..1)
//   slots[].baseline y of the figure's alpha bottom inside the cell (0..1, may
//                    pass 1 for an intended bleed)
//   slots[].h        figure height as a fraction of the cell height
//   slots[].bleed    null | top | bottom | left | right — the one edge the
//                    figure is allowed to leave the panel through
//   order            draw order of the slots; required when boxes overlap
//   bubble           reserved speech-bubble area inside a cell
import { rowsToCells, colsToCells, round } from './layout-grid.mjs';
import { loadCast } from './cast.mjs';

const _castForStoreId = loadCast();
const _variantStore = new Map();
for (const _ch of _castForStoreId.characters || []) {
  for (const _v of _ch.variants || []) {
    if (typeof _v.store === 'string') _variantStore.set(_v.id, _v.store);
  }
}
function storeIdFor(cutout) {
  return _variantStore.get(cutout) || `cutouts/${cutout}.png`;
}

export const ACTION_TECHNIQUES = Object.freeze([
  {
    id: 'T1', name: 'Dreipunktperspektive, Gliedmaßen über die Panelkante',
    source: 'Attack on Titan, Hajime Isayama',
    panel: 'Titan-Angriff: alle Fluchtlinien laufen in drei Punkte, Arme und Beine sind über die Panelkante gezeichnet',
    url: 'https://mediiia.com/project/7532d43a8e2b4672ba760a4cc2b3531d',
  },
  {
    id: 'T2', name: 'Asymmetrie, aggressive Leere, Panel läuft in den Bund',
    source: 'Attack on Titan, Hajime Isayama',
    panel: 'Kompositionen drängen Figuren an den Rand; Panels bluten in die Zwischenräume statt im Raster zu bleiben',
    url: 'https://www.fiheroe.com/blogs/anime-drawing-all-things-animation/attack-on-titan-manga-art-techniques-hajime-isayama',
  },
  {
    id: 'T3', name: 'Kleine Figur über einer großen Leere',
    source: 'Attack on Titan, Kapitel 131 („Freedom“)',
    panel: 'Eren als Kind über einem Meer aus Wolken; die Leere trägt das Bild, nicht die Figur',
    url: 'https://daedalusproduction.com/why-attack-on-titan-manga-panels-still-hit-differently-after-all-these-years-z57',
  },
  {
    id: 'T4', name: 'Vertikale Länge als Maßstab',
    source: 'Solo Leveling, DUBU, Kapitel 6 (Statue of God)',
    panel: 'Das Panel zieht sich über mehrere Bildschirme; die Scrollzeit macht die Statue groß',
    url: 'https://daedalusproduction.com/why-solo-leveling-manga-panels-still-look-better-than-almost-everything-else-13o4',
  },
  {
    id: 'T5', name: 'Untersicht unter die Waffe',
    source: 'Solo Leveling, DUBU, Igris-Kampf',
    panel: 'Die Kamera liegt tief unter dem Großschwert; der Leser wird klein',
    url: 'https://daedalusproduction.com/why-solo-leveling-manga-panels-still-look-better-than-almost-everything-else-13o4',
  },
  {
    id: 'T6', name: 'Gliedmaßen und Waffen verlassen den Rahmen',
    source: 'Solo Leveling, DUBU',
    panel: 'Arme und Klingen ragen aus dem Panel; das Bild ist zu groß für den Bildschirm',
    url: 'https://ipan.nl/why-every-solo-leveling-manga-panel-still-hits-different-years-later-1wc8',
  },
  {
    id: 'T7', name: 'Weite Leere um eine Silhouette',
    source: 'Demon Slayer, Koyoharu Gotouge (Yoriichi)',
    panel: 'Yoriichi steht in fast leerem Weiß; die Aussparung macht ihn unantastbar',
    url: 'https://www.cbr.com/demon-slayer-manga-panels-better-than-anime',
  },
  {
    id: 'T8', name: 'Kreisförmige Tempo-Linien um den Waffenbogen',
    source: 'Demon Slayer, Koyoharu Gotouge',
    panel: 'Die Waffe der rechten Figur beschreibt einen Kreis; die Speedlines folgen dem Bogen',
    url: 'https://www.mangakoaching.com/tutoriels/lignes-de-vitesse',
  },
  {
    id: 'T9', name: 'Drei Blickweiten: weit, mittel, nah',
    source: 'Jujutsu Kaisen, Gege Akutami (Gojo vs. Sukuna)',
    panel: 'Akutami trennt lange, mittlere und nahe Panels und warnt davor, bei einem Winkel zu bleiben',
    url: 'https://www.dexerto.com/anime/jujutsu-kaisen-gege-akutami-explains-gojo-vs-sukuna-panels-2318278',
  },
  {
    id: 'T10', name: 'Aufsicht von oben zeigt die Beziehung zum Raum',
    source: 'Jujutsu Kaisen, Gege Akutami, Panel G',
    panel: 'Gojo und Sukuna Rücken an Rücken in der Domain, von oben; volle Körper und Raum',
    url: 'https://www.dexerto.com/anime/jujutsu-kaisen-gege-akutami-explains-gojo-vs-sukuna-panels-2318278',
  },
  {
    id: 'T11', name: 'Gekippte und überlappende Rahmen',
    source: 'Jujutsu Kaisen, Gege Akutami',
    panel: 'Panels überlappen und kippen im Kampf; das Raster bricht auf',
    url: 'https://thecomicsprofessor.com/jujutsu-kaisens-artistic-innovations-panel-composition-and-action-sequences',
  },
  {
    id: 'T12', name: 'Rahmenbruch: Figur ragt über die Panelkante',
    source: 'Manga-Storyboard-Regeln (LitMemo)',
    panel: 'Eine Figur oder ein Objekt ragt über den Rahmen hinaus; der Moment sprengt das Panel',
    url: 'https://litmemo.com/en/blog/manga-storyboard-guide',
  },
  {
    id: 'T13', name: 'Untersicht plus Lichtbalken im Trefferpanel',
    source: 'Sword Art Online Progressive, Himura',
    panel: 'Große Trefferpanels nutzen Untersicht und viele Lichtbalken, wenn Kirito beeindrucken soll',
    url: 'http://mangatestdrive.blogspot.com/2022/03/review-sword-art-online-progressive.html',
  },
  {
    id: 'T14', name: 'Schwertverkürzung, Diagonale, Panelbruch an gekreuzten Klingen',
    source: 'Clip Studio „How to Draw Powerful Sword Fighting“',
    panel: 'Gekreuzte Klingen: die Spitzen liegen außerhalb des Panels, der Fokus bleibt auf den Körpern',
    url: 'https://www.clipstudio.net/how-to-draw/archives/161982',
  },
  {
    id: 'T15', name: 'Eng beschnittene, überlappende Figuren vor flachem Feld',
    source: 'No Game No Life, Yuu Kamiya',
    panel: 'Figuren überlappen im engen Crop vor geometrischen, flachen Hintergründen',
    url: 'https://midlibrary.io/library/no-game-no-life',
  },
  {
    id: 'T16', name: 'Schwere Schwärzen schlucken die Figur',
    source: 'Attack on Titan, Marley-Arc',
    panel: 'Negativraum und schwere Schwärzen umschließen die Figur; der Raum wirkt bedrohlich',
    url: 'https://daedalusproduction.com/why-attack-on-titan-manga-panels-still-hit-differently-after-all-these-years-z57',
  },
].map((entry) => Object.freeze(entry)));

export const TECHNIQUE_IDS = ACTION_TECHNIQUES.map((entry) => entry.id);

// A slot names a documented cutout by its store path. The store is the source:
// `scripts/store-sync.mjs` downloads that exact PNG, verifies its sha256 against
// index/cutouts.json and derives the alpha profile the rules and the sheet use.
const slot = (id, character, cutout, cell, framing, x, baseline, h, extra = {}) => Object.freeze({
  id,
  character,
  cutout,
  storeId: storeIdFor(cutout),
  cell,
  framing,
  x: round(x),
  baseline: round(baseline),
  h: round(h),
  align: extra.align || 'center',
  bleed: extra.bleed || null,
  mirror: Boolean(extra.mirror),
  z: extra.z ?? 10,
});

const bubble = (cell, x, y, w, h) => Object.freeze({ cell, x: round(x), y: round(y), w: round(w), h: round(h) });

const action = (meta) => Object.freeze({
  figures: meta.slots.length,
  framing: meta.framing,
  angle: meta.angle,
  technique: meta.technique,
  useCase: meta.useCase,
  ...(meta.situation ? { situation: meta.situation } : {}),
  slots: Object.freeze(meta.slots),
  order: Object.freeze(meta.order || []),
  bubble: meta.bubble,
});

const layout = (id, name, intent, rows, meta) => Object.freeze({
  id, name, intent, kind: 'strip', cells: rowsToCells(rows), rows, action: action(meta),
});

const columns = (id, name, intent, cols, meta) => Object.freeze({
  id, name, intent, kind: 'strip', cells: colsToCells(cols), cols, action: action(meta),
});

const splash = (id, name, intent, meta) => Object.freeze({
  id, name, intent, kind: 'splash', cells: [{ x: 0, y: 0, w: 1, h: 1 }],
  action: action({ ...meta, slots: meta.slots.map((entry) => ({ ...entry, cell: 0 })) }),
});

export const ACTION_LAYOUTS = Object.freeze([
  splash('act-diagonal-slash', 'Diagonale Klinge', 'Eine Figur schneidet über die ganze Seite; die Klinge ist die Diagonale.',
    {
      framing: 'full', angle: 'low', technique: 'T1',
      useCase: 'Ein Treffer, der die Seite allein trägt — kein zweiter Beat, kein Kommentar.',
      slots: [slot('v1', 'vannon', 'vannon-stand-wary', 0, 'full', 0.42, 0.95, 0.84)],
      bubble: bubble(0, 0.66, 0.05, 0.3, 0.1),
    }),

  layout('act-low-angle-hero', 'Untersicht-Held', 'Weites Panel oben, drei Antworten darunter. Die Untersicht hebt die Figur.',
    [[1.8, [1]], [1, [1, 1]], [1, [1]]],
    {
      framing: 'full', angle: 'low', technique: 'T5',
      useCase: 'Auftritt einer Figur, die den Raum besitzt; die drei kleinen Panels liefern Reaktionen.',
      slots: [slot('v1', 'vannon', 'vannon-stand-wary', 0, 'full', 0.5, 0.94, 0.84)],
      bubble: bubble(0, 0.62, 0.06, 0.3, 0.11),
    }),

  layout('act-close-impact', 'Treffer im Close', 'Ein großer Close, zwei Splitter darunter. Das Gesicht trägt den Schlag.',
    [[1.5, [1]], [1, [1, 1]]],
    {
      framing: 'close', angle: 'eye', technique: 'T12',
      useCase: 'Der Moment des Aufpralls im Gesicht; der Close bricht unten aus dem Panel.',
      slots: [slot('v1', 'vannon', 'vannon-close-defensive', 0, 'close', 0.46, 1.08, 1.0, { bleed: 'bottom' })],
      bubble: bubble(1, 0.05, 0.2, 0.4, 0.16),
    }),

  layout('act-two-shot-standoff', 'Zweier-Aufstellung', 'Zwei Figuren im selben Raum, die Mitte bleibt leer. Der erste Beat.',
    [[1.4, [1]], [1, [1, 1]]],
    {
      framing: 'full', angle: 'eye', technique: 'T2',
      useCase: 'Zwei Figuren, die sich noch nicht berühren; die Leere zwischen ihnen ist der Abstand.',
      slots: [
        slot('v1', 'vannon', 'vannon-stand-wary', 0, 'full', 0.26, 0.95, 0.84, { z: 10 }),
        slot('l1', 'lillith', 'lillith-challenge', 0, 'full', 0.74, 0.95, 0.84, { z: 20 }),
      ],
      order: ['v1', 'l1'],
      bubble: bubble(1, 0.55, 0.05, 0.38, 0.16),
    }),

  layout('act-bust-to-bust', 'Brust an Brust', 'Zwei Büsten in einem breiten Panel, ein Overlap mit klarer Reihenfolge.',
    [[1.7, [1]], [1, [1]], [1, [1]]],
    {
      framing: 'bust', angle: 'eye', technique: 'T9',
      useCase: 'Zwei Gesichter dicht beieinander; die vordere Figur schneidet die hintere an.',
      slots: [
        slot('a1', 'lhytaria', 'lhytaria-close-skeptical', 0, 'bust', 0.34, 1.03, 0.95, { z: 10, bleed: 'bottom' }),
        slot('b1', 'vannon', 'vannon-close-defensive', 0, 'bust', 0.68, 0.96, 0.86, { z: 20 }),
      ],
      order: ['a1', 'b1'],
      bubble: bubble(1, 0.06, 0.06, 0.4, 0.18),
    }),

  layout('act-three-prong', 'Dreizack', 'Drei Figuren in einem weiten Panel, zwei Antworten darunter. Drei Fronten.',
    [[1.6, [1]], [1, [1, 1]], [1, [1, 1]]],
    {
      framing: 'full', angle: 'high', technique: 'T9',
      useCase: 'Drei Figuren, die einen Raum in drei Richtungen besetzen; kein Paar, ein Dreieck.',
      slots: [
        slot('v1', 'vannon', 'vannon-stand-wary', 0, 'full', 0.22, 0.94, 0.82, { z: 10 }),
        slot('s1', 'shinon', 'shinon-command', 0, 'full', 0.5, 0.94, 0.82, { z: 20 }),
        slot('l1', 'vex', 'vex-stand-neutral', 0, 'full', 0.79, 0.94, 0.82, { z: 30 }),
      ],
      order: ['v1', 's1', 'l1'],
      bubble: bubble(1, 0.55, 0.06, 0.38, 0.16),
    }),

  layout('act-overhead-crowd', 'Aufsicht-Menge', 'Drei Figuren von oben, ein weites Panel. Der Raum erzählt die Beziehung.',
    [[1.6, [1]], [1, [1, 1]], [1, [1]]],
    {
      framing: 'full', angle: 'overhead', technique: 'T10',
      useCase: 'Drei Figuren, deren Abstand zueinander die Aussage ist; von oben sichtbar.',
      slots: [
        slot('a1', 'lhytaria', 'lhytaria-arms-crossed', 0, 'full', 0.2, 0.94, 0.82, { z: 10 }),
        slot('b1', 'shinon', 'shinon-command', 0, 'full', 0.5, 0.94, 0.82, { z: 20 }),
        slot('c1', 'lillith', 'lillith-lean-smirk', 0, 'full', 0.8, 0.94, 0.82, { z: 30 }),
      ],
      order: ['a1', 'b1', 'c1'],
      bubble: bubble(1, 0.55, 0.06, 0.38, 0.16),
    }),

  splash('act-dutch-chase', 'Gekippte Hetze', 'Eine Figur, das ganze Panel gekippt. Bewegung ohne Gegner.',
    {
      framing: 'bust', angle: 'dutch', technique: 'T11',
      useCase: 'Flucht oder Verfolgung; der Rahmen kippt mit der Figur.',
      slots: [slot('s1', 'shinon', 'shinon-command', 0, 'bust', 0.48, 0.96, 0.9)],
      bubble: bubble(0, 0.03, 0.06, 0.2, 0.1),
    }),

  splash('act-negative-void', 'Leere um die Figur', 'Kleine Figur, große Leere. Das Panel ist leerer als die Figur.',
    {
      framing: 'full', angle: 'eye', technique: 'T7',
      useCase: 'Eine Figur, die allein ist; die Leere ist die Aussage, nicht der Hintergrund.',
      slots: [slot('v1', 'vannon', 'vannon-stand-wary', 0, 'full', 0.3, 0.82, 0.52)],
      bubble: bubble(0, 0.55, 0.12, 0.3, 0.1),
    }),

  columns('act-tall-fall', 'Tiefer Fall', 'Drei hohe Bahnen, die Figur klein oben. Die Länge ist der Fall.',
    [[1, [1]], [1.6, [1]], [1, [1]]],
    {
      framing: 'full', angle: 'high', technique: 'T4',
      useCase: 'Ein Sturz oder eine Wand; die Panelhöhe misst die Tiefe.',
      slots: [slot('s1', 'shinon', 'shinon-command', 1, 'full', 0.5, 0.78, 0.58)],
      bubble: bubble(2, 0.1, 0.06, 0.8, 0.1),
    }),

  columns('act-triptych-clash', 'Triptychon-Clash', 'Drei Bahnen, zwei Figuren, ein Aufprall über die Fugen.',
    [[1, [1]], [1.2, [1]], [1, [1]]],
    {
      framing: 'full', angle: 'low', technique: 'T8',
      useCase: 'Zwei Figuren in getrennten Bahnen; der Angriffsbogen verbindet sie über den Bund.',
      slots: [
        slot('a1', 'lhytaria', 'lhytaria-arms-crossed', 0, 'full', 0.5, 0.95, 0.4, { z: 10 }),
        slot('v1', 'vannon', 'vannon-stand-wary', 1, 'full', 0.5, 1.02, 0.5, { z: 20, bleed: 'bottom' }),
        slot('s1', 'morrow', 'morrow-stand-tense', 2, 'full', 0.5, 0.95, 0.3, { z: 30 }),
      ],
      order: ['a1', 'v1', 's1'],
      bubble: bubble(0, 0.08, 0.05, 0.84, 0.08),
    }),

  splash('act-silhouette-loom', 'Silhouette im Raum', 'Zwei Figuren, eine überlappt die andere. Die zweite ist ein Schatten.',
    {
      framing: 'full', angle: 'eye', technique: 'T2',
      useCase: 'Eine Figur und ihr Schatten im selben Bild; die Überlappung ist die Drohung.',
      slots: [
        slot('v1', 'vannon', 'vannon-stand-wary', 0, 'full', 0.36, 0.96, 0.84, { z: 10 }),
        slot('l1', 'lillith', 'lillith-lean-smirk', 0, 'full', 0.7, 1.02, 0.95, { z: 20, bleed: 'bottom' }),
      ],
      order: ['v1', 'l1'],
      bubble: bubble(0, 0.01, 0.03, 0.1, 0.07),
    }),

  layout('act-close-eyes', 'Zwei Closes', 'Zwei Gesichter, ein Panel. Der Blickwechsel ohne Dialog.',
    [[1.5, [1]], [1, [1, 1]], [1, [1]]],
    {
      framing: 'close', angle: 'eye', technique: 'T15',
      useCase: 'Zwei Reaktionen im selben Panel; die vordere Figur schneidet die hintere.',
      slots: [
        slot('a1', 'shinon', 'shinon-close-concerned', 0, 'close', 0.33, 1.06, 0.98, { z: 10, bleed: 'bottom' }),
        slot('b1', 'lillith', 'lillith-close-amused', 0, 'close', 0.7, 1.06, 0.98, { z: 20, bleed: 'bottom' }),
      ],
      order: ['a1', 'b1'],
      bubble: bubble(1, 0.55, 0.12, 0.38, 0.18),
    }),

  layout('act-strip-rush', 'Streifen-Hetze', 'Fünf schmale Streifen, eine Figur. Tempo ohne Ort.',
    [[1, [1]], [1, [1]], [1, [1]], [1, [1]], [1, [1]]],
    {
      framing: 'bust', angle: 'dutch', technique: 'T6',
      useCase: 'Ein Lauf oder eine Rutschpartie; jeder Streifen ist ein Schritt.',
      slots: [slot('s1', 'shinon', 'shinon-command', 2, 'bust', 0.5, 0.94, 0.86)],
      bubble: bubble(0, 0.6, 0.08, 0.36, 0.12),
    }),

  layout('act-wide-aftermath', 'Nachhall weit', 'Zwei Blicke, ein weites Feld mit drei Figuren. Der Raum nach dem Schlag.',
    [[1, [1, 1]], [1.2, [1]]],
    {
      framing: 'full', angle: 'high', technique: 'T3',
      useCase: 'Drei Figuren nach dem Treffer; die Leere zeigt, was übrig ist.',
      slots: [
        slot('v1', 'vannon', 'vannon-desk-guarded', 2, 'full', 0.25, 0.94, 0.8, { z: 10 }),
        slot('a1', 'lhytaria', 'lhytaria-edit-focused', 2, 'full', 0.5, 0.94, 0.8, { z: 20 }),
        slot('s1', 'shinon', 'shinon-terminal-neutral', 2, 'full', 0.78, 0.94, 0.8, { z: 30 }),
      ],
      order: ['v1', 'a1', 's1'],
      bubble: bubble(1, 0.06, 0.06, 0.4, 0.16),
    }),

  layout('special-frontal-impact', 'Sonderfall: Frontalaufprall', 'Der Schlag kommt von rechts außerhalb des Bildes und drückt die Figur in die Knie, unten aus dem Panel.',
    [[1.3, [1]], [1, [1, 1]], [1, [1]]],
    {
      framing: 'bust', angle: 'high', technique: 'T6',
      useCase: 'Ein Treffer aus dem Off; die Figur verlässt das Panel über die untere Kante.',
      situation: 'Frontalaufprall von rechts außerhalb des Bildes: die Figur wird in die Knie gedrückt und verlässt das Panel über die untere Kante.',
      slots: [slot('v1', 'vannon', 'vannon-close-defensive', 0, 'bust', 0.46, 1.1, 0.95, { bleed: 'bottom' })],
      bubble: bubble(1, 0.05, 0.06, 0.4, 0.18),
    }),

  layout('special-fall-void', 'Sonderfall: Sturz in die Tiefe', 'Die Figur hängt klein oben im hohen Panel; der Rest ist Fall.',
    [[1, [1]], [1.6, [1]], [1, [1]]],
    {
      framing: 'full', angle: 'high', technique: 'T7',
      useCase: 'Ein Sturz ohne Grund im Bild; die Leere unter der Figur ist der Fallweg.',
      situation: 'Sturz in die Tiefe: die Figur hängt klein im oberen Drittel, das Panel fällt weiter als sie.',
      slots: [slot('s1', 'shinon', 'shinon-command', 1, 'full', 0.5, 0.52, 0.3)],
      bubble: bubble(2, 0.15, 0.06, 0.7, 0.12),
    }),

  splash('special-crossfire', 'Sonderfall: Kreuzfeuer', 'Zwei Figuren im selben Panel, die Angriffslinien kreuzen sich vor der Mitte.',
    {
      framing: 'full', angle: 'low', technique: 'T14',
      useCase: 'Zwei Angriffe treffen sich in der Mitte; beide Körper bleiben im Rahmen, die Mitte gehört der Waffe.',
      situation: 'Kreuzfeuer: zwei Figuren stehen sich im selben Panel gegenüber, ihre Angriffslinien kreuzen sich vor der Mitte; beide bleiben im Rahmen, die Mitte gehört der Waffe.',
      slots: [
        slot('v1', 'vannon', 'vannon-stand-wary', 0, 'full', 0.26, 0.95, 0.78, { z: 10 }),
        slot('l1', 'lillith', 'lillith-challenge', 0, 'full', 0.66, 0.95, 0.6, { z: 20 }),
      ],
      order: ['v1', 'l1'],
      bubble: bubble(0, 0.02, 0.01, 0.2, 0.07),
    }),

  layout('special-shadow-above', 'Sonderfall: Schatten über der Figur', 'Eine kleine Figur unten, eine übergroße Silhouette darüber, die oben aus dem Panel läuft.',
    [[1.2, [1]], [1, [1]], [1, [1]]],
    {
      framing: 'full', angle: 'low', technique: 'T16',
      useCase: 'Die Bedrohung ist größer als das Panel; die kleine Figur steht darunter.',
      situation: 'Schatten über der Figur: eine kleine Figur steht unten, eine übergroße Silhouette darüber verlässt den Rahmen nach oben.',
      slots: [
        slot('s1', 'lillith', 'lillith-lean-smirk', 0, 'full', 0.5, 0.94, 1.26, { z: 10, bleed: 'top' }),
        slot('v1', 'vannon', 'vannon-stand-wary', 0, 'full', 0.5, 0.96, 0.44, { z: 20 }),
      ],
      order: ['s1', 'v1'],
      bubble: bubble(1, 0.06, 0.07, 0.4, 0.16),
    }),

  layout('special-audience-foreground', 'Sonderfall: Zuschauer im Vordergrund', 'Zwei Rücken stehen unten am Panelrand, die kämpfende Figur ist klein dazwischen.',
    [[1.4, [1]], [1, [1, 1]], [1, [1]]],
    {
      framing: 'full', angle: 'high', technique: 'T15',
      useCase: 'Ein Kampf, den andere sehen; die Vordergrundfiguren sind angeschnitten, der Kampf ist fern.',
      situation: 'Zuschauer im Vordergrund: zwei Figuren stehen unten am Rand und sind angeschnitten, die kämpfende Figur steht klein zwischen ihnen.',
      slots: [
        slot('a1', 'shinon', 'shinon-terminal-neutral', 0, 'full', 0.18, 1.12, 1.0, { z: 10, bleed: 'bottom' }),
        slot('b1', 'lillith', 'lillith-lean-smirk', 0, 'full', 0.82, 1.12, 1.0, { z: 20, bleed: 'bottom' }),
        slot('c1', 'vannon', 'vannon-stand-wary', 0, 'full', 0.5, 0.86, 0.42, { z: 30 }),
      ],
      order: ['a1', 'b1', 'c1'],
      bubble: bubble(1, 0.55, 0.06, 0.38, 0.16),
    }),
]);

export const ACTION_LAYOUT_IDS = ACTION_LAYOUTS.map((entry) => entry.id);
export const SPECIAL_LAYOUT_IDS = Object.freeze(ACTION_LAYOUTS.filter((entry) => entry.id.startsWith('special-')).map((entry) => entry.id));
