// Storyboard for Beispiel 02 — "Der dritte Stuhl" (example chapter, NOT an
// acceptance cut). Built by scripts/build-beispiel.mjs into out/beispiel02/;
// the Abnahme 01 contracts and proof are untouched.
//
// The chapter takes the two cast members Abnahme 01 never used (Shinon,
// Lhytaria) and tells a five-page workshop scene with them. It exists to
// exercise the pipeline outside the frozen acceptance shape and to measure
// the delta between a naive first cut (v1) and a guarded second cut (v2):
//
//   node scripts/build-beispiel.mjs --version=v1
//   node scripts/build-beispiel.mjs --version=v2
//
// v1 repeats the habits the layout guard was built to catch (oversized
// placements, one variant carrying a scene, a mirrored shot, a bubble over a
// face, grain+vignette baked per cell on top of the post pass). v2 keeps the
// same layouts, texts and beats and fixes only the data. See
// docs/beispiel02-vergleich.md for the measured delta.

import { pageLayout, pageLayoutSpec } from './page-layouts.mjs';
import { CHAPTER } from '../../chapter.config.mjs';
import { cutoutSource } from './cast.mjs';

// A cutout or plate is named by its source, not by a path in this repo: the
// store id when the store holds the bytes, the repo file only for the few
// exceptions the store lacks (CHAPTER.store.localCutouts / plates).
const C = cutoutSource;
const BG = (name) => CHAPTER.store.plates[name] || ({'workshop-wide':'proto/proto-bg-workshop-wide.jpg','workshop-vertical':'proto/proto-bg-workshop-vertical.jpg','door':'proto/proto-bg-door.jpg','robot-rain':'proto/proto-bg-robot-rain.jpg','vannon-desk-2':'proto/proto-bg-vannon-desk-2.jpg'})[name] || `assets/chapter01/${name}.jpg`;

const bg = (name, { focus = [0.5, 0.5], zoom = 1.05 } = {}) => ({
  id: 'bg', type: 'image', src: BG(name), rect: { x: 0, y: 0, w: 1, h: 1 }, focus, zoom, z: -100,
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
const terminal = (rect, lines, title = 'SESSION 000 / BEISPIEL') => ({
  id: 'terminal', type: 'terminal', rect, title, lines, color: '#38bdf8', z: -50,
});
const vig = (strength = 0.3) => ({ id: 'vignette', type: 'vignette', strength, z: 40 });
const grain = (seed, strength = 0.12) => ({ id: 'grain', type: 'grain', strength, seed, z: 50 });

const cellAt = (layout, index) => ({ rect: layout[index] });
const page = (id, height, meta, cells) => ({ id, height, ...meta, cells });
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

export function beispielScenes(version = 'v1') {
  const v2 = version === 'v2';
  // Per-cell finish: v1 bakes vignette+grain into every cell (the post pass
  // then finishes a second time); v2 leaves finishing to the one post pass.
  const finish = (seed, strength = 0.3) => (v2 ? [] : [vig(strength), grain(seed)]);
  const pick = (v1rect, v2rect) => (v2 ? v2rect : v1rect);

  const sceneMeta = (over) => ({
    purpose: 'Beispielkapitel: Werkstatt, 03:41. Ein dritter Stuhl, den niemand bestellt hat.',
    rhythm: 'action',
    emotion: { from: 'wary', to: 'alert', intensity: 0.6 },
    camera: { distance: 'medium', angle: 'Untersicht', lens: '35mm', perspective: 'Flucht nach hinten', focus: 'die Figur, die den Raum besitzt' },
    composition: { anchor: 'Figur gegen Licht', negativeSpace: 'untere Kante für Text', eyeline: 'zur Gegenseite', rule: 'Wer den Raum besitzt, besitzt das Panel' },
    continuity: { time: '03:41', location: 'Werkstatt', weather: 'Regen an der Tür' },
    ...over,
  });

  /* --------------------------------------------------------------- Cover */
  // v1 draws the cover at 1600px from an 880px plate and two small cutouts
  // (the accepted Abnahme debt). v2 draws it at interior width: the plate
  // stays under the 1.6x cap and no cutout passes 1.25x.
  const coverW = v2 ? 1080 : 1600;
  const lhytariaCover = pick(
    { x: 0.3, y: 0.17, w: 0.64, h: 0.75 },
    { x: 0.42, y: 0.2, w: 0.38, h: 0.72 },
  );
  const shinonCover = pick(
    { x: 0.03, y: 0.4, w: 0.34, h: 0.5 },
    { x: 0.08, y: 0.42, w: 0.3, h: 0.5 },
  );
  const artwork = {
    format: 'agent-factory.scene/2',
    id: 'B02-ART',
    chapter: 'BEISPIEL',
    scene: 'B0',
    title: 'Der dritte Stuhl',
    time: '03:41',
    location: 'Werkstatt',
    width: coverW,
    referenceLock: { shinon: 'Terminal', lhytaria: 'Editierplatz' },
    panels: [
      {
        id: 'B02-ART-01',
        height: Math.round((coverW * 2200) / 1600),
        purpose: 'Cover des Beispielkapitels: zwei Figuren, ein Stuhl zu viel.',
        rhythm: 'peak',
        emotion: { from: 'wary', to: 'committed', intensity: 0.8 },
        camera: { distance: 'wide', angle: 'Untersicht', lens: '24mm', focus: 'Lhytaria und der Stuhl' },
        composition: { anchor: 'Lhytaria rechts, Shinon unten links', negativeSpace: 'oberes Drittel für den Titel', rule: 'Der leere Stuhl ist heller als beide Gesichter' },
        continuity: { time: '03:41', location: 'Werkstatt', weather: 'Regen' },
        kicker: 'BEISPIEL 02 · KEIN ABNAHME-SCHNITT',
        title: 'DER DRITTE STUHL',
        subtitle: 'Shinon und Lhytaria / Werkstatt, 03:41',
        credits: `AGENT FACTORY · BEISPIELKAPITEL · ${version.toUpperCase()}`,
        layers: [
          { id: 'bg', type: 'image', src: BG('stairwell'), rect: { x: 0, y: 0, w: 1, h: 1 }, focus: [0.5, 0.58], zoom: 1.04, z: -100 },
          cam('#38bdf8', 0.28),
          glow(0.74, 0.23, 0.42, '#f59e0b', 0.22),
          speed('B0-cover', { color: '#7dd3fc', count: 30, alpha: 0.12, center: [0.52, 0.34] }),
          plate('shinon-command', shinonCover, { id: 'shinon' }),
          plate('lhytaria-arms-crossed', lhytariaCover, { id: 'lhytaria' }),
          rim('lhytaria-arms-crossed', lhytariaCover, { side: 'right', color: '#c7d2fe', strength: 0.45 }),
          rain('B0-cover', 0.16),
          ...finish('B0-cover', 0.36),
        ],
      },
    ],
  };

  /* -------------------------------------------------------- Establishing */
  // wide-open: one wide cell, three small ones. Rhythm establishing, so every
  // actor must come from the establishing slot.
  const P2_LAYOUT = pageLayout('wide-open');
  const lhytariaWide = pick(
    { x: 0.08, y: 0, w: 0.8, h: 1 },
    { x: 0.3, y: 0.04, w: 0.34, h: 0.94 },
  );
  const shinonWide = pick(
    { x: 0.55, y: 0, w: 0.42, h: 1 },
    { x: 0.68, y: 0.08, w: 0.26, h: 0.88 },
  );
  const P2 = page('B02-EST-01', 1600, sceneMeta({
    purpose: 'Ankommen: Die Werkstatt um 03:41, drei Stühle, zwei besetzt.',
    rhythm: 'establishing',
    emotion: { from: 'tired', to: 'alert', intensity: 0.5 },
  }), [
    {
      ...cellAt(P2_LAYOUT, 0),
      caption: '03:41. Die Werkstatt, einer Regenpause zu spät.',
      captionPos: 'bottom',
      layers: [
        bg('workshop-wide', { focus: [0.5, 0.5], zoom: 1.05 }),
        cam('#38bdf8', 0.3),
        glow(0.72, 0.3, 0.46, '#38bdf8', 0.2),
        plate('lhytaria-edit-focused', lhytariaWide, { id: 'lhytaria', anchor: 'top' }),
        plate('shinon-terminal-neutral', shinonWide, { id: 'shinon', anchor: 'top' }),
        ...finish('B2-1', 0.32),
      ],
    },
    {
      ...cellAt(P2_LAYOUT, 1),
      dialogue: [{ speaker: 'vannon', text: 'Wer hat den dritten Stuhl gebracht?', side: 'left' }],
      layers: [
        bg('backstreet', { focus: [0.5, 0.46], zoom: 1.08 }),
        cam('#ff9d2e', 0.32),
        plate('vannon-desk-guarded', { x: 0.18, y: 0.1, w: 0.55, h: 0.86 }, { id: 'vannon', anchor: 'bottom' }),
        rain('B2-2', 0.24),
        ...finish('B2-2', 0.3),
      ],
    },
    {
      ...cellAt(P2_LAYOUT, 2),
      layers: [
        bg('workshop-wide', { focus: [0.74, 0.24], zoom: 1.2 }),
        glow(0.72, 0.3, 0.5, '#38bdf8', 0.22),
        terminal({ x: 0.1, y: 0.08, w: 0.8, h: 0.62 }, ['chairs: 3 / 2 used', 'state: waiting'], 'WORKSHOP / 03:41'),
        ...finish('B2-3', 0.34),
      ],
    },
    {
      ...cellAt(P2_LAYOUT, 3),
      // v1 puts an action-slot Lhytaria on an establishing page (slot mismatch);
      // v2 keeps the page inside its slot and varies the variant instead.
      ...(v2
        ? {
            dialogue: [{ speaker: 'shinon', text: 'Ich nicht. Ich war nie hier.', side: 'right' }],
            layers: [
              bg('door', { focus: [0.52, 0.5], zoom: 1.12 }),
              cam('#38bdf8', 0.3),
              plate('shinon-terminal-neutral', { x: 0.3, y: 0.06, w: 0.42, h: 0.9 }, { id: 'shinon', anchor: 'top' }),
              rain('B2-4', 0.18),
              ...finish('B2-4', 0.3),
            ],
          }
        : {
            dialogue: [{ speaker: 'lhytaria', text: 'Der Stuhl war immer da.', side: 'right' }],
            layers: [
              bg('door', { focus: [0.52, 0.5], zoom: 1.12 }),
              cam('#c7d2fe', 0.3),
              plate('lhytaria-arms-crossed', { x: 0.1, y: 0, w: 0.85, h: 1 }, { id: 'lhytaria', anchor: 'top' }),
              rain('B2-4', 0.18),
              ...finish('B2-4', 0.3),
            ],
          }),
    },
  ]);

  /* -------------------------------------------------------------- Action */
  // four-grid. Rhythm action. v1 lets Lhytaria carry the scene (3 of 4
  // placements, one of them mirrored and oversized); v2 rotates the cast.
  const P3_LAYOUT = pageLayout('four-grid');
  const lhytariaCard = (anchor = 'top') => plate('lhytaria-arms-crossed',
    pick({ x: 0.08, y: 0, w: 0.85, h: 1 }, { x: 0.28, y: 0.04, w: 0.42, h: 0.92 }),
    { id: 'lhytaria', anchor });
  const P3 = page('B02-ACT-01', 1600, sceneMeta({
    purpose: 'Der dritte Stuhl wird verhandelt: vier Blicke, ein Möbelstück.',
    rhythm: 'action',
    emotion: { from: 'alert', to: 'amused', intensity: 0.75 },
  }), [
    {
      ...cellAt(P3_LAYOUT, 0),
      dialogue: [{ speaker: 'lhytaria', text: 'Er steht im Weg.', side: 'right' }],
      layers: [
        bg('workshop-wide', { focus: [0.44, 0.42], zoom: 1.16 }),
        cam('#c7d2fe', 0.4),
        speed('B3-1', { color: '#c7d2fe', count: 24, alpha: 0.14 }),
        // v1 mirrors the same bitmap the next cell uses for its answer.
        plate('lhytaria-arms-crossed', pick({ x: 0.08, y: 0, w: 0.85, h: 1 }, { x: 0.28, y: 0.04, w: 0.42, h: 0.92 }),
          { id: 'lhytaria', anchor: 'top', ...(v2 ? {} : { mirror: true }) }),
        ...finish('B3-1', 0.3),
      ],
    },
    {
      ...cellAt(P3_LAYOUT, 1),
      dialogue: [{ speaker: 'shinon', text: 'Er steht seit 03:12 im Weg.', side: 'left' }],
      layers: [
        bg('workshop-wide', { focus: [0.6, 0.4], zoom: 1.2 }),
        cam('#38bdf8', 0.36),
        ...(v2
          ? [plate('shinon-command', { x: 0.3, y: 0.04, w: 0.4, h: 0.92 }, { id: 'shinon', anchor: 'top' })]
          // v1: same bitmap, same box as the mirrored first cell — a duplicate shot, not a new one.
          : [lhytariaCard()]),
        ...finish('B3-2', 0.3),
      ],
    },
    {
      ...cellAt(P3_LAYOUT, 2),
      sfx: [{ text: 'KRACK', x: 0.5, y: 0.62, size: 48, rotate: -7, color: '#fbbf24' }],
      layers: [
        bg('backstreet', { focus: [0.5, 0.9], zoom: 1.3 }),
        cam('#fbbf24', 0.28),
        rain('B3-3', 0.26),
        ...(v2
          ? [plate('vannon-stand-wary', { x: 0.32, y: 0.04, w: 0.38, h: 0.92 }, { id: 'vannon', anchor: 'top' })]
          : [lhytariaCard()]),
        ...finish('B3-3', 0.34),
      ],
    },
    {
      ...cellAt(P3_LAYOUT, 3),
      dialogue: [{ speaker: 'vannon', text: 'Dann schieben wir ihn eben.', side: 'left' }],
      layers: [
        bg('door', { focus: [0.48, 0.46], zoom: 1.18 }),
        cam('#ff9d2e', 0.36),
        speed('B3-4', { color: '#ff9d2e', count: 20, alpha: 0.12 }),
        plate('shinon-command', pick({ x: 0.1, y: 0, w: 0.8, h: 1 }, { x: 0.3, y: 0.04, w: 0.4, h: 0.92 }), { id: 'shinon', anchor: 'top' }),
        ...finish('B3-4', 0.3),
      ],
    },
  ]);

  /* ------------------------------------------------------------- Dialogue */
  // beat-five: five lines, five looks. Rhythm dialogue, so only dialogue-slot
  // (close) variants may appear. v1 parks a close-up in the middle of its
  // cell and lets the long bubble run over the face; v2 moves the figure out
  // of the bubble zone and meets the bubble on its own side.
  const P4_LAYOUT = pageLayout('beat-five');
  const lhytariaClose = pick(
    { x: 0.3, y: 0, w: 0.55, h: 1 },
    // v2: a single line over 80 chars gets an 850px centred bubble (see
    // dialoguePlacements) that no close-up can escape, so the line is split
    // into two left-side bubbles below and the figure stands clear on the
    // right. The wording is unchanged, only the segmentation.
    { x: 0.58, y: 0.06, w: 0.38, h: 0.88 },
  );
  const P4 = page('B02-DLG-01', 1600, sceneMeta({
    purpose: 'Der Peak: fünf Zeilen über einen Stuhl, der nie das Problem war.',
    rhythm: 'dialogue',
    emotion: { from: 'guarded', to: 'hurt', intensity: 0.85 },
    continuity: { time: '03:44', location: 'Werkstatt', weather: 'drinnen' },
  }), [
    {
      ...cellAt(P4_LAYOUT, 0),
      dialogue: [{ speaker: 'vannon', text: 'Niemand hat ihn bestellt.', side: 'left' }],
      layers: [
        bg('workshop-wide', { focus: [0.44, 0.34], zoom: 1.22 }),
        cam('#ff9d2e', 0.3),
        plate('vannon-close-defensive', pick({ x: 0.35, y: 0, w: 0.5, h: 1 }, { x: 0.52, y: 0.02, w: 0.44, h: 0.96 }), { id: 'vannon', anchor: 'top' }),
        ...finish('B4-1', 0.3),
      ],
    },
    {
      ...cellAt(P4_LAYOUT, 1),
      dialogue: v2
        ? [
            { speaker: 'lhytaria', text: 'Er stand schon da, als der Auftrag noch neu war', side: 'left' },
            { speaker: 'lhytaria', text: 'und wir beide so taten, als wäre nichts.', side: 'left' },
          ]
        : [{ speaker: 'lhytaria', text: 'Er stand schon da, als der Auftrag noch neu war und wir beide so taten, als wäre nichts.', side: 'right' }],
      layers: [
        bg('workshop-wide', { focus: [0.58, 0.36], zoom: 1.24 }),
        cam('#c7d2fe', 0.34),
        plate('lhytaria-close-skeptical', lhytariaClose, { id: 'lhytaria', anchor: 'top' }),
        rim('lhytaria-close-skeptical', lhytariaClose, { side: 'left', color: '#c7d2fe', strength: 0.42, anchor: 'top' }),
        ...finish('B4-2', 0.3),
      ],
    },
    {
      ...cellAt(P4_LAYOUT, 2),
      dialogue: [{ speaker: 'shinon', text: 'Das Terminal sagt: Stuhl seit 03:12.', side: 'left' }],
      layers: [
        bg('workshop-wide', { focus: [0.62, 0.3], zoom: 1.26 }),
        cam('#38bdf8', 0.3),
        plate('shinon-close-concerned', pick({ x: 0.28, y: 0, w: 0.52, h: 1 }, { x: 0.44, y: 0.08, w: 0.42, h: 0.84 }), { id: 'shinon', anchor: 'top' }),
        ...finish('B4-3', 0.3),
      ],
    },
    {
      ...cellAt(P4_LAYOUT, 3),
      dialogue: [
        { speaker: 'vannon', text: 'Dann bleibt er.', side: 'left' },
        { speaker: 'lhytaria', text: 'Er bleibt.', side: 'right' },
      ],
      layers: [
        bg('workshop-wide', { focus: [0.5, 0.32], zoom: 1.28 }),
        cam('#e879f9', 0.3),
        // v2: two bubbles cover nearly the whole band width, so neither face
        // may reach down to the bubble line — both figures shrink to a medium
        // shot whose heads stay above it (the Abnahme band convention).
        plate('lhytaria-close-skeptical', pick({ x: 0.3, y: 0, w: 0.55, h: 1 }, { x: 0.08, y: 0.02, w: 0.18, h: 0.9 }), { id: 'lhytaria', anchor: 'top' }),
        plate('vannon-close-defensive', pick({ x: 0.62, y: 0, w: 0.34, h: 1 }, { x: 0.74, y: 0.02, w: 0.18, h: 0.9 }), { id: 'vannon', anchor: 'top' }),
        ...finish('B4-4', 0.3),
      ],
    },
    {
      ...cellAt(P4_LAYOUT, 4),
      caption: 'Drei Stühle. Einer zu viel, keiner zu wenig.',
      captionPos: 'bottom',
      layers: [
        bg('door', { focus: [0.5, 0.6], zoom: 1.18 }),
        cam('#38bdf8', 0.26),
        rain('B4-5', 0.16),
        ...finish('B4-5', 0.34),
      ],
    },
  ]);

  /* --------------------------------------------------------------- Splash */
  // splash-silhouette: Lhytaria as the shadow over the room, Shinon small at
  // the terminal. Rhythm rest is unmapped, so no slot is judged.
  const P5_SPEC = pageLayoutSpec('splash-silhouette');
  const P5_BASE = page('B02-DLG-02', 1600, sceneMeta({
    purpose: 'Nachhall: Der Stuhl bleibt. Die Frage geht.',
    rhythm: 'rest',
    emotion: { from: 'hurt', to: 'tired', intensity: 0.55 },
    continuity: { time: '03:47', location: 'Werkstatt', weather: 'drinnen' },
  }), [
    {
      ...cellAt(P5_SPEC.cells, 0),
      caption: '03:47. Der dritte Stuhl hat gewonnen.',
      captionPos: 'top',
      dialogue: [{ speaker: 'shinon', text: 'Session geschlossen. Stuhl bleibt offen.', side: 'left' }],
      layers: [
        { id: 'bg', type: 'image', src: BG('workshop-wide'), rect: { x: 0, y: 0, w: 1, h: 0.66 }, focus: [0.5, 0.5], zoom: 1, z: -100 },
        glow(0.7, 0.36, 0.46, '#38bdf8', 0.2),
        glow(0.42, 0.86, 0.5, '#0b1220', 0.5),
        plate('shinon-terminal-neutral', pick({ x: 0.04, y: 0.34, w: 0.4, h: 0.62 }, { x: 0.06, y: 0.38, w: 0.26, h: 0.56 }), { id: 'shinon', anchor: 'bottom' }),
        ...finish('B5-1', 0.36),
      ],
    },
  ]);
  const P5 = withLayout(P5_BASE, { ...P5_SPEC, overlayVariant: 'lhytaria-edit-focused', overlayAnchor: 'top' });

  const establishing = {
    format: 'agent-factory.scene/2', id: 'B02-EST', chapter: 'BEISPIEL', scene: 'B2',
    title: 'Ankommen', time: '03:41', location: 'Werkstatt', width: 1080,
    referenceLock: { shinon: 'Terminal', lhytaria: 'Editierplatz' },
    panels: [P2],
  };
  const action = {
    format: 'agent-factory.scene/2', id: 'B02-ACT', chapter: 'BEISPIEL', scene: 'B3',
    title: 'Der Stuhl wird verhandelt', time: '03:42–03:43', location: 'Werkstatt', width: 1080,
    referenceLock: { shinon: 'Terminal', lhytaria: 'Editierplatz' },
    panels: [P3],
  };
  const dialogue = {
    format: 'agent-factory.scene/2', id: 'B02-DLG', chapter: 'BEISPIEL', scene: 'B4',
    title: 'Der dritte Stuhl bleibt', time: '03:44–03:47', location: 'Werkstatt', width: 1080,
    referenceLock: { shinon: 'Terminal', lhytaria: 'Editierplatz' },
    panels: [P4, P5],
  };

  return { artwork, establishing, action, dialogue };
}
