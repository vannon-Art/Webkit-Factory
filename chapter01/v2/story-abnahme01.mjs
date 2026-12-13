// Storyboard for Abnahme 01 (V0). This is the source of the three scene
// contracts: edit the story, run `npm run scenes:build`, and the contracts are
// regenerated. V1 adds chapters by adding pages here, not by copying JSON.
//
// A page is a stack of clipped bands. Each band owns its background, its light,
// its figures and its text. Wide bands use anchor "top" so a figure is a
// medium shot, not a pair of boots. A band that carries a bubble keeps its
// faces above the bubble line: the bubble sits 62 px above the band edge.

import { pageLayout, pageLayoutSpec } from './page-layouts.mjs';
import { CHAPTER } from '../../chapter.config.mjs';
import { cutoutSource } from './cast.mjs';

// A cutout or plate is named by its source, not by a path in this repo: the
// store id when the store holds the bytes, the repo file only for the few
// exceptions the store lacks (CHAPTER.store.localCutouts / plates).
const C = cutoutSource;
const BG = (name) => CHAPTER.store.plates[name] || ({'workshop-wide':'proto/proto-bg-workshop-wide.jpg','workshop-vertical':'proto/proto-bg-workshop-vertical.jpg','door':'proto/proto-bg-door.jpg','robot-rain':'proto/proto-bg-robot-rain.jpg','vannon-desk-2':'proto/proto-bg-vannon-desk-2.jpg'})[name] || `assets/chapter01/${name}.jpg`;

const bg = (name, { focus = [0.5, 0.5], zoom = 1.05, z = -100 } = {}) => ({
  id: 'bg', type: 'image', src: BG(name), rect: { x: 0, y: 0, w: 1, h: 1 }, focus, zoom, z,
});
const cam = (color = '#38bdf8', strength = 0.42) => ({
  id: 'camera', type: 'camera', mode: 'low', strength, band: 0.12, color: '#02070d', lineColor: color, z: -80,
});
const speed = (seed, { color = '#7dd3fc', count = 28, alpha = 0.18, center = [0.5, 0.4] } = {}) => ({
  id: 'pressure', type: 'effect', effect: 'speedlines', seed, center, count, inner: 0.08, outer: 1, color, alpha, width: 2, z: -20,
});
const glow = (x, y, radius, color, alpha = 0.2) => ({ id: 'glow', type: 'glow', x, y, radius, color, alpha, z: -60 });
const plate = (name, rect, extra = {}) => ({
  id: extra.id || name, type: 'cutout', src: C(name), rect, anchor: extra.anchor || 'bottom',
  z: extra.z ?? 10, edgeBlend: { mode: 'soft-light', strength: extra.edge ?? 0.68 }, ...extra,
});
const rim = (name, rect, { side = 'left', color = '#e879f9', strength = 0.5, anchor = 'bottom' } = {}) => ({
  id: `${name}-rim`, type: 'effect', effect: 'rim', character: name.split('-')[0], variant: name,
  rect, anchor, side, color, strength, opacity: 0.6, blend: 'screen', z: 14,
});
const rain = (seed, strength = 0.28) => ({ id: 'rain', type: 'rain', strength, seed, z: 20 });
const scan = (color = '#38bdf8', alpha = 0.03) => ({ id: 'scanlines', type: 'scanlines', step: 7, alpha, color, z: 30 });
const vig = (strength = 0.3) => ({ id: 'vignette', type: 'vignette', strength, z: 40 });
const grain = (seed, strength = 0.12) => ({ id: 'grain', type: 'grain', strength, seed, z: 50 });
const terminal = (rect, lines, title = 'SESSION 000 / ABNAHME') => ({
  id: 'terminal', type: 'terminal', rect, title, lines, color: '#38bdf8', z: -50,
});
const glints = (seed, points) => ({
  id: 'terminal-glints', type: 'effect', effect: 'mechanical', seed, color: '#7dd3fc', blend: 'screen', points, z: 18,
});

const tiers = (heights, { margin = 0.028, gutter = 0.012 } = {}) => {
  const cells = [];
  let y = margin;
  for (const h of heights) {
    cells.push({ rect: { x: margin, y, w: 1 - margin * 2, h } });
    y += h + gutter;
  }
  return cells;
};

const page = (id, height, meta, cells) => ({ id, height, ...meta, cells });
// A cell is a rect plus its content. The rect comes from the layout library.
const cellAt = (layout, index) => ({ rect: layout[index] });
// A page takes its kind, tear and overlay from the layout library.
const withLayout = (definition, spec) => ({
  ...definition,
  layoutKind: spec.kind,
  ...(spec.break ? { break: spec.break } : {}),
  ...(spec.overlay ? { overlay: spec.overlay } : {}),
  ...(Number.isFinite(spec.shade) ? { shade: spec.shade } : {}),
  ...(spec.overlayVariant
    ? { overlayVariant: spec.overlayVariant, overlayRect: spec.overlayRect, overlayAnchor: spec.overlayAnchor }
    : {}),
});

const sceneMeta = (over) => ({
  purpose: 'Ein Beat, ein Bild. Kein Panel ohne Aufgabe.',
  rhythm: 'action',
  emotion: { from: 'wary', to: 'alert', intensity: 0.7 },
  camera: { distance: 'medium', angle: 'Untersicht', lens: '35mm', perspective: 'Flucht nach hinten', focus: 'die Figur, die den Raum besitzt' },
  composition: { anchor: 'Figur rechts, Licht links', negativeSpace: 'untere Kante für Text', eyeline: 'zur Gegenseite', rule: 'Wer den Raum besitzt, besitzt das Panel' },
  continuity: { time: '03:14', location: 'Hinterhof', weather: 'nass' },
  ...over,
});

/* ---------------------------------------------------------------- Artwork */

const artwork = {
  format: 'agent-factory.scene/2',
  id: 'ABN-ART',
  chapter: 'ABNAHME',
  scene: 'A0',
  title: 'Die Stadt schläft nicht',
  time: '03:14',
  location: 'Treppenhaus',
  width: 1600,
  referenceLock: { vannon: 'Braune Jacke, Amber-Augen, Kopfhörer', lillith: 'Magenta-Haar, violettes Mantelfutter, Silberkette' },
  panels: [
    {
      id: 'ABN-ART-01',
      height: 2200,
      purpose: 'Cover: Verkauf des Kapitels in einem Bild. Zwei Figuren, eine Treppe, ein Ausgang.',
      // Key visual, not a story beat: no cast slot is judged (see rest/peak).
      rhythm: 'peak',
      emotion: { from: 'wary', to: 'committed', intensity: 0.82 },
      acting: { vannon: { pose: 'stand-wary', gaze: 'up the stairs' }, lillith: { pose: 'challenge', gaze: 'back at Vannon' } },
      camera: { distance: 'wide', angle: 'Untersicht', lens: '24mm', focus: 'Lillith und der Ausgang' },
      composition: { anchor: 'Lillith rechts, Vannon unten links', negativeSpace: 'oberes Drittel für den Titel', rule: 'Der Ausgang ist heller als beide Gesichter' },
      continuity: { time: '03:14', location: 'Treppenhaus', weather: 'Regen hat aufgehört' },
      kicker: 'ABNAHME 01 / V0 · PRODUCTION CUT',
      title: 'DIE STADT SCHLÄFT NICHT',
      subtitle: 'Vannon und Lillith / Treppenhaus, 03:14',
      credits: 'AGENT FACTORY · V0 · 1600 × 2200',
      layers: [
        { id: 'bg', type: 'image', src: BG('stairwell'), rect: { x: 0, y: 0, w: 1, h: 1 }, focus: [0.5, 0.58], zoom: 1.04, z: -100 },
        cam('#38bdf8', 0.28),
        glow(0.74, 0.23, 0.42, '#f59e0b', 0.22),
        speed('A0-cover', { color: '#7dd3fc', count: 30, alpha: 0.12, center: [0.52, 0.34] }),
        plate('vannon-stand-wary', { x: 0.03, y: 0.4, w: 0.32, h: 0.47 }, { tint: '#ff9d2e', tintAlpha: 0.04, id: 'vannon' }),
        plate('lillith-challenge', { x: 0.3, y: 0.17, w: 0.64, h: 0.75 }, { tint: '#e879f9', tintAlpha: 0.035, id: 'lillith' }),
        rim('lillith-challenge', { x: 0.3, y: 0.17, w: 0.64, h: 0.75 }, { side: 'right', color: '#fbbf24', strength: 0.45 }),
        rain('A0-cover', 0.16),
        scan(),
        vig(0.36),
        grain('A0-cover', 0.12),
      ],
    },
  ],
};

/* ----------------------------------------------------------------- Action */

// three-stack, shaped by the beat: the caption band is a little taller.
const A1_LAYOUT = pageLayout('three-stack', { weights: [0.3, 0.3, 0.32] });

const A1 = page('ABN-ACT-01', 1600, sceneMeta({
  purpose: 'Aufstellung: Der Auftrag liegt zwischen beiden, bevor jemand spricht.',
  // A stand-off, not a room tour: both figures hold their action pose.
  rhythm: 'action',
  emotion: { from: 'wary', to: 'alert', intensity: 0.55 },
}), [
  {
    ...cellAt(A1_LAYOUT, 0),
    caption: '03:14. Der Regen ist vorbei. Der Auftrag ist drei Stunden alt.',
    captionPos: 'bottom',
    layers: [
      bg('backstreet', { focus: [0.5, 0.46], zoom: 1.02 }),
      cam('#38bdf8', 0.34),
      glow(0.2, 0.24, 0.34, '#38bdf8', 0.16),
      speed('A1-1', { count: 22, alpha: 0.12 }),
      plate('vannon-stand-wary', { x: 0.04, y: 0.28, w: 0.14, h: 0.62 }, { id: 'vannon', anchor: 'bottom' }),
      rain('A1-1', 0.3),
      vig(0.3),
      grain('A1-1'),
    ],
  },
  {
    ...cellAt(A1_LAYOUT, 1),
    dialogue: [{ speaker: 'vannon', text: 'Ich habe nichts verändert.', side: 'left' }],
    layers: [
      bg('backstreet', { focus: [0.34, 0.42], zoom: 1.2 }),
      cam('#ff9d2e', 0.32),
      speed('A1-2', { color: '#ff9d2e', count: 18, alpha: 0.1 }),
      plate('vannon-stand-wary', { x: 0.24, y: 0, w: 0.42, h: 1 }, { id: 'vannon', anchor: 'top' }),
      rain('A1-2', 0.2),
      vig(0.3),
      grain('A1-2'),
    ],
  },
  {
    ...cellAt(A1_LAYOUT, 2),
    dialogue: [{ speaker: 'lillith', text: 'Dann hast du ihn nicht gelesen.', side: 'right' }],
    layers: [
      bg('backstreet', { focus: [0.66, 0.44], zoom: 1.14 }),
      cam('#e879f9', 0.44),
      speed('A1-3', { color: '#e879f9', count: 28, alpha: 0.16 }),
      plate('lillith-challenge', { x: 0.22, y: 0, w: 0.46, h: 1 }, { id: 'lillith', anchor: 'top' }),
      rim('lillith-challenge', { x: 0.22, y: 0, w: 0.46, h: 1 }, { side: 'right', color: '#e879f9', strength: 0.55, anchor: 'top' }),
      rain('A1-3', 0.16),
      vig(0.32),
      grain('A1-3'),
    ],
  },
]);

// A torn page: the accusation, then the paper rips before his answer.
const A2_SPEC = pageLayoutSpec('split-torn');
const A2_LAYOUT = A2_SPEC.cells;

const A2_BASE = page('ABN-ACT-02', 1600, sceneMeta({
  purpose: 'Der Riss: Sie sagt den Satz, der die Tasse fallen lässt.',
  rhythm: 'action',
  emotion: { from: 'alert', to: 'aggressive', intensity: 0.86 },
}), [
  {
    ...cellAt(A2_LAYOUT, 0),
    dialogue: [{ speaker: 'lillith', text: 'Du hast ihn ausgeführt.', side: 'right' }],
    layers: [
      bg('backstreet', { focus: [0.58, 0.46], zoom: 1.2 }),
      cam('#e879f9', 0.5),
      speed('A2-1', { color: '#e879f9', count: 36, alpha: 0.18 }),
      plate('lillith-challenge', { x: 0.2, y: 0, w: 0.46, h: 1 }, { id: 'lillith', anchor: 'top' }),
      rim('lillith-challenge', { x: 0.2, y: 0, w: 0.46, h: 1 }, { side: 'left', color: '#e879f9', strength: 0.55, anchor: 'top' }),
      rain('A2-1', 0.16),
      vig(0.3),
      grain('A2-1'),
    ],
  },
  {
    ...cellAt(A2_LAYOUT, 1),
    // after the tear he answers with his face, not with a line
    layers: [
      bg('backstreet', { focus: [0.4, 0.38], zoom: 1.24 }),
      cam('#38bdf8', 0.36),
      plate('vannon-stand-wary', { x: 0.26, y: 0, w: 0.4, h: 1 }, { id: 'vannon', anchor: 'top' }),
      rim('vannon-stand-wary', { x: 0.26, y: 0, w: 0.4, h: 1 }, { side: 'right', color: '#38bdf8', strength: 0.4, anchor: 'top' }),
      rain('A2-2', 0.2),
      vig(0.3),
      grain('A2-2'),
    ],
  },
  {
    ...cellAt(A2_LAYOUT, 2),
    sfx: [{ text: 'KLIRR', x: 0.5, y: 0.7, size: 52, rotate: -8, color: '#fbbf24' }],
    layers: [
      bg('backstreet', { focus: [0.5, 0.92], zoom: 1.35 }),
      cam('#fbbf24', 0.28),
      rain('A2-3', 0.26),
      vig(0.34),
      grain('A2-3'),
    ],
  },
  {
    ...cellAt(A2_LAYOUT, 3),
    // the wide beat after the tear: wet street, his answer, no face
    caption: 'Die Tasse war voll. Jetzt ist sie Beweis.',
    captionPos: 'top',
    dialogue: [{ speaker: 'vannon', text: 'Ich habe ihn verstanden.', side: 'left' }],
    layers: [
      bg('backstreet', { focus: [0.5, 0.68], zoom: 1.1 }),
      cam('#38bdf8', 0.3),
      rain('A2-4', 0.24),
      vig(0.34),
      grain('A2-4'),
    ],
  },
]);

const A2 = withLayout(A2_BASE, A2_SPEC);

const A3 = page('ABN-ACT-03', 1600, sceneMeta({
  purpose: 'Reaktion: Er hebt die Stimme nicht. Das ist der Punkt.',
  rhythm: 'reaction',
  emotion: { from: 'shock', to: 'defensive', intensity: 0.78 },
}), [
  {
    ...tiers([0.56, 0.39])[0],
    sfx: [{ text: 'NEIN', x: 0.8, y: 0.16, size: 50, rotate: 5, color: '#ff9d2e' }],
    layers: [
      bg('workshop-wide', { focus: [0.5, 0.4], zoom: 1.3 }),
      glow(0.76, 0.3, 0.4, '#38bdf8', 0.18),
      plate('vannon-close-defensive', { x: 0.1, y: 0, w: 0.78, h: 1 }, { id: 'vannon', anchor: 'top' }),
      rim('vannon-close-defensive', { x: 0.1, y: 0, w: 0.78, h: 1 }, { side: 'right', color: '#38bdf8', strength: 0.44, anchor: 'top' }),
      scan(),
      vig(0.3),
      grain('A3-1'),
    ],
  },
  {
    ...tiers([0.56, 0.39])[1],
    caption: 'Hinter der Tür rechnet etwas weiter.',
    captionPos: 'bottom',
    layers: [
      bg('workshop-wide', { focus: [0.74, 0.24], zoom: 1.2 }),
      glow(0.72, 0.3, 0.5, '#38bdf8', 0.22),
      terminal({ x: 0.48, y: 0.06, w: 0.46, h: 0.56 }, ['cast: 4 / 4', 'state: unresolved']),
      scan('#38bdf8', 0.04),
      vig(0.36),
      grain('A3-2'),
    ],
  },
]);

const A4 = page('ABN-ACT-04', 1600, sceneMeta({
  purpose: 'Die Tür: Sie nimmt ihm den Fluchtweg, ohne ihn zu berühren.',
  rhythm: 'action',
  emotion: { from: 'aggressive', to: 'amused', intensity: 0.9 },
}), [
  {
    ...tiers([0.3, 0.3, 0.32])[0],
    dialogue: [{ speaker: 'vannon', text: 'Nicht hier.', side: 'left' }],
    layers: [
      bg('backstreet', { focus: [0.62, 0.5], zoom: 1.18 }),
      cam('#fbbf24', 0.4),
      glow(0.5, 0.4, 0.3, '#f59e0b', 0.16),
      plate('lillith-challenge', { x: 0.58, y: 0.22, w: 0.16, h: 0.66 }, { id: 'lillith', anchor: 'bottom' }),
      plate('vannon-stand-wary', { x: 0.12, y: 0.26, w: 0.14, h: 0.62 }, { id: 'vannon', anchor: 'bottom' }),
      rain('A4-1', 0.14),
      vig(0.3),
      grain('A4-1'),
    ],
  },
  {
    ...tiers([0.3, 0.3, 0.32])[1],
    caption: 'Die Tür ist offen. Sie war es nicht.',
    captionPos: 'bottom',
    layers: [
      bg('door', { focus: [0.52, 0.5], zoom: 1.16 }),
      cam('#ff9d2e', 0.4),
      glow(0.42, 0.46, 0.28, '#f59e0b', 0.18),
      rain('A4-2', 0.22),
      vig(0.36),
      grain('A4-2'),
    ],
  },
  {
    ...tiers([0.3, 0.3, 0.32])[2],
    sfx: [{ text: 'JETZT', x: 0.2, y: 0.16, size: 52, rotate: -9, color: '#fbbf24' }],
    dialogue: [{ speaker: 'lillith', text: 'Genau hier.', side: 'right' }],
    layers: [
      bg('backstreet', { focus: [0.38, 0.4], zoom: 1.32 }),
      cam('#e879f9', 0.42),
      speed('A4-3', { color: '#e879f9', count: 24, alpha: 0.12 }),
      plate('lillith-challenge', { x: 0.17, y: 0, w: 0.5, h: 1 }, { id: 'lillith', anchor: 'top' }),
      rim('lillith-challenge', { x: 0.17, y: 0, w: 0.5, h: 1 }, { side: 'left', color: '#e879f9', strength: 0.5, anchor: 'top' }),
      rain('A4-3', 0.12),
      vig(0.3),
      grain('A4-3'),
    ],
  },
]);

// A shaded splash: Lillith as a silhouette over the room, Vannon under the lamp.
const A5_SPEC = pageLayoutSpec('splash-silhouette');

const A5_BASE = page('ABN-ACT-05', 1600, sceneMeta({
  purpose: 'Nachhall: Der Streit ist drinnen angekommen. Das Terminal ist die dritte Person.',
  rhythm: 'rest',
  emotion: { from: 'aggressive', to: 'tired', intensity: 0.6 },
}), [
  {
    ...cellAt(A5_SPEC.cells, 0),
    caption: 'Werkstatt. 03:16. Zwei Stühle, eine Rechnung.',
    captionPos: 'top',
    dialogue: [
      { speaker: 'vannon', text: 'Du hast es gewusst.', side: 'left' },
      { speaker: 'lillith', text: 'Ich habe gehofft, du merkst es.', side: 'right' },
    ],
    layers: [
      // the room holds the upper two thirds; the lower third is shadow, so the
      // landscape plate is never upscaled to a portrait page
      { id: 'bg', type: 'image', src: BG('workshop-wide'), rect: { x: 0, y: 0, w: 1, h: 0.66 }, focus: [0.5, 0.5], zoom: 1, z: -100 },
      glow(0.7, 0.36, 0.46, '#38bdf8', 0.2),
      glow(0.42, 0.86, 0.5, '#0b1220', 0.5),
      glints('A5-1', [
        { x: 0.925, y: 0.24, length: 0.05, angle: 90, width: 2.2, alpha: 0.3 },
        { x: 0.9, y: 0.5, length: 0.05, angle: 8, width: 2.2, alpha: 0.22 },
      ]),
      plate('vannon-desk-guarded', { x: 0.02, y: 0.3, w: 0.34, h: 0.66 }, { id: 'vannon', anchor: 'bottom' }),
      rain('A5-1', 0.12),
      vig(0.36),
      grain('A5-1'),
    ],
  },
]);

const A5 = withLayout(A5_BASE, {
  ...A5_SPEC,
  overlayVariant: 'lillith-lean-smirk',
  overlayAnchor: 'top',
});

/* --------------------------------------------------------------- Dialogue */

const D1 = page('ABN-DLG-01', 1600, sceneMeta({
  purpose: 'Der Peak: vier Zeilen, zwei Gesichter, kein Ausweg aus dem Satz.',
  rhythm: 'peak',
  emotion: { from: 'guarded', to: 'hurt', intensity: 0.88 },
  continuity: { time: '03:16', location: 'Werkstatt', weather: 'drinnen' },
}), [
  {
    ...tiers([0.3, 0.3, 0.32])[0],
    dialogue: [{ speaker: 'vannon', text: 'Du hast den Auftrag verändert.', side: 'left' }],
    layers: [
      bg('workshop-wide', { focus: [0.5, 0.5], zoom: 1.06 }),
      cam('#38bdf8', 0.24),
      plate('vannon-stand-wary', { x: 0.06, y: 0.32, w: 0.15, h: 0.66 }, { id: 'vannon', anchor: 'bottom' }),
      plate('lillith-challenge', { x: 0.7, y: 0.3, w: 0.17, h: 0.68 }, { id: 'lillith', anchor: 'bottom' }),
      rim('lillith-challenge', { x: 0.7, y: 0.3, w: 0.17, h: 0.68 }, { side: 'left', color: '#e879f9', strength: 0.4 }),
      vig(0.34),
      grain('D1-1'),
    ],
  },
  {
    ...tiers([0.3, 0.3, 0.32])[1],
    dialogue: [{ speaker: 'lillith', text: 'Ich habe ihn verstanden.', side: 'right' }],
    layers: [
      bg('workshop-wide', { focus: [0.58, 0.34], zoom: 1.22 }),
      cam('#e879f9', 0.32),
      plate('lillith-close-amused', { x: 0.48, y: 0, w: 0.34, h: 1 }, { id: 'lillith', anchor: 'top' }),
      rim('lillith-close-amused', { x: 0.48, y: 0, w: 0.34, h: 1 }, { side: 'left', color: '#e879f9', strength: 0.42, anchor: 'top' }),
      vig(0.3),
      grain('D1-2'),
    ],
  },
  {
    ...tiers([0.3, 0.3, 0.32])[2],
    dialogue: [
      { speaker: 'vannon', text: 'Das ist nicht dasselbe.', side: 'left' },
      { speaker: 'lillith', text: 'Für dich nicht.', side: 'right' },
    ],
    layers: [
      bg('workshop-wide', { focus: [0.44, 0.3], zoom: 1.26 }),
      cam('#e879f9', 0.3),
      glow(0.3, 0.28, 0.3, '#e879f9', 0.12),
      plate('lillith-close-amused', { x: 0.06, y: 0, w: 0.3, h: 1 }, { id: 'lillith', anchor: 'top' }),
      rim('lillith-close-amused', { x: 0.06, y: 0, w: 0.3, h: 1 }, { side: 'right', color: '#e879f9', strength: 0.44, anchor: 'top' }),
      vig(0.3),
      grain('D1-3'),
    ],
  },
]);

const action = {
  format: 'agent-factory.scene/2',
  id: 'ABN-ACT',
  chapter: 'ABNAHME',
  scene: 'A1',
  title: 'Der Auftrag, der Riss, die Tür',
  time: '03:14–03:16',
  location: 'Hinterhof / Werkstatt',
  width: 1080,
  referenceLock: { vannon: 'Braune Jacke, Amber-Augen, Kopfhörer', lillith: 'Magenta-Haar, violettes Mantelfutter, Silberkette' },
  panels: [A1, A2, A3, A4, A5],
};

const dialogue = {
  format: 'agent-factory.scene/2',
  id: 'ABN-DLG',
  chapter: 'ABNAHME',
  scene: 'A2',
  title: 'Das ist nicht dasselbe',
  time: '03:12',
  location: 'Werkstatt',
  width: 1080,
  referenceLock: { vannon: 'Braune Jacke, Amber-Augen, Kopfhörer', lillith: 'Magenta-Haar, violettes Mantelfutter, Silberkette' },
  panels: [D1],
};

export const scenes = { artwork, action, dialogue };
