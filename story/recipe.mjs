// The first compiler step: a page recipe. A beat names an intention; the
// recipe names the layout, the cast slots and the light. It is still data:
// no pixels, no assets, no renderer, no clock.
//
// A page can carry more than one beat (B11, B12 and B13 share ABN-ACT-01),
// so the compiler works per page and merges the beats that point at it. The
// heaviest beat picks the pace; a tie goes to the reading order. A beat that
// needs more figures than its layout has cells gets the next larger layout.

import fs from 'node:fs';

import { pageLayoutSpec } from '../chapter01/v2/page-layouts.mjs';

export const RECIPE_FORMAT = 'agent-factory.page-recipe/1';

// The background rule reads two static data files: the location map and the
// rig. No beat owns a camera angle, so the compiler derives one from the beat's
// kind and emotion. The table is fixed; a missing view id fails at load time.
const LOCATIONS = JSON.parse(fs.readFileSync(new URL('./backgrounds/locations.json', import.meta.url), 'utf8'));
const RIG = JSON.parse(fs.readFileSync(new URL('./backgrounds/rig.json', import.meta.url), 'utf8'));
export const BACKGROUND_DEFAULT_LOCATION = 'backstreet';

// A calm beat keeps the view that names its kind. A charged beat (intensity 4
// or 5) turns to the second view. `null` intensity counts as 3, the middle.
const BACKGROUND_VIEWS = {
  setup: { calm: 'front', charged: 'left' },
  interaction: { calm: 'left', charged: 'right' },
  decision: { calm: 'front', charged: 'back' },
  reaction: { calm: 'right', charged: 'left' },
  reveal: { calm: 'back', charged: 'front' },
  rest: { calm: 'front', charged: 'right' },
  transition: { calm: 'right', charged: 'back' },
};
const RIG_VIEWS = new Set(RIG.views.map((view) => view.id));
for (const [kind, pair] of Object.entries(BACKGROUND_VIEWS)) {
  for (const view of [pair.calm, pair.charged]) {
    if (!RIG_VIEWS.has(view)) throw new Error(`Hintergrund-Regel für ${kind} nennt unbekannte Ansicht „${view}“`);
  }
}

export function backgroundFor(beat) {
  const raw = beat?.continuity?.location ?? beat?.continuity?.place ?? null;
  const key = typeof raw === 'string' && Object.prototype.hasOwnProperty.call(LOCATIONS, raw)
    ? raw
    : BACKGROUND_DEFAULT_LOCATION;
  const pair = BACKGROUND_VIEWS[beat?.kind] ?? BACKGROUND_VIEWS.setup;
  const intensity = Number.isFinite(beat?.emotion?.intensity) ? beat.emotion.intensity : 3;
  return { scene: LOCATIONS[key], view: intensity >= 4 ? pair.charged : pair.calm };
}

// Render palette, not canon. An unknown cast ID falls back to slate.
const PALETTE = {
  vannon: '#38bdf8',
  shinon: '#34d399',
  lhytaria: '#fbbf24',
  lillith: '#e879f9',
};
const FALLBACK = '#94a3b8';

const PACES = {
  establishing: { layout: 'wide-open', shot: 'wide', key: 0.34, rim: 0.4, glow: 0.16, camera: 0.26 },
  interaction: { layout: 'four-grid', shot: 'medium', key: 0.36, rim: 0.38, glow: 0.14, camera: 0.28 },
  reaction: { layout: 'spotlight', shot: 'close', key: 0.4, rim: 0.44, glow: 0.18, camera: 0.3 },
  action: { layout: 'five-classic', shot: 'medium', key: 0.42, rim: 0.46, glow: 0.18, camera: 0.32 },
  peak: { layout: 'climax-six', shot: 'close', key: 0.46, rim: 0.5, glow: 0.22, camera: 0.34 },
  rest: { layout: 'three-stack', shot: 'medium', key: 0.24, rim: 0.3, glow: 0.12, camera: 0.18 },
  transition: { layout: 'speed-strip', shot: 'wide', key: 0.3, rim: 0.34, glow: 0.14, camera: 0.24 },
};

// The only layouts the compiler may fall back to when a page has more figures
// than the pace layout has cells. All are strips and carry no fixed overlay.
const LARGER = ['four-grid', 'five-classic', 'climax-six'];

const round = (value) => Math.round(value * 1000) / 1000;
const area = (cell) => cell.w * cell.h;

function dominant(beats) {
  let best = beats[0];
  for (const beat of beats) {
    if ((beat.g ?? -1) > (best.g ?? -1)) best = beat;
  }
  return best;
}

function layoutFor(pace, count) {
  const profile = PACES[pace];
  if (!profile) throw new Error(`unbekannter Pace „${pace}“`);
  const preferred = pageLayoutSpec(profile.layout);
  if (preferred.cells.length >= count) return preferred;
  for (const id of LARGER) {
    const spec = pageLayoutSpec(id);
    if (spec.cells.length >= count) return spec;
  }
  throw new Error(`${count} Figuren passen in kein Layout`);
}

function layoutView(spec) {
  return {
    id: spec.id,
    kind: spec.kind,
    ...(spec.break ? { break: spec.break } : {}),
    ...(spec.overlay ? { overlay: spec.overlay } : {}),
    ...(Number.isFinite(spec.shade) ? { shade: spec.shade } : {}),
  };
}

function textView(line) {
  return { who: line.who, text: line.text, ...(line.g !== undefined ? { g: line.g } : {}) };
}

export function compilePage(page, beats) {
  if (typeof page !== 'string' || !page) throw new Error('Seiten-ID fehlt');
  if (!Array.isArray(beats) || beats.length === 0) throw new Error(`Seite „${page}“ hat keinen Beat`);
  const stranger = beats.find((beat) => !(beat.pages ?? []).includes(page));
  if (stranger) throw new Error(`${stranger.id} liegt nicht auf ${page}`);

  const lead = dominant(beats);
  const profile = PACES[lead.pace];
  if (!profile) throw new Error(`unbekannter Pace „${lead.pace}“ (${lead.id})`);

  const characters = [];
  for (const beat of beats) {
    for (const id of beat.characters ?? []) {
      if (!characters.includes(id)) characters.push(id);
    }
  }
  if (!characters.length) characters.push(lead.pov);
  // The point-of-view figure owns the first and largest slot, every other
  // figure follows in reading order.
  const ordered = [lead.pov, ...characters.filter((id) => id !== lead.pov)];

  const spec = layoutFor(lead.pace, ordered.length);
  const cells = spec.cells.map((rect, index) => ({
    index,
    rect,
    slots: [],
    text: { dialogue: [], caption: [], sfx: [] },
  }));

  // The largest cell carries the point of view; the next largest carries the
  // next figure. A detail cell stays empty when the page has one figure.
  const bySize = [...cells].sort((a, b) => area(b.rect) - area(a.rect) || a.index - b.index);
  ordered.forEach((character, index) => {
    const cell = bySize[index];
    // A small edge cell gets a head, not a full figure. The POV keeps the
    // shot of the pace; every other figure is close in a cell under 15% of
    // the page and medium otherwise.
    const shot = index === 0 ? profile.shot : (area(cell.rect) < 0.15 ? 'close' : 'medium');
    cell.slots.push({
      character,
      shot,
      anchor: shot === 'close' ? 'top' : 'bottom',
      side: index % 2 === 0 ? 'left' : 'right',
    });
  });

  const slotCell = new Map(cells.flatMap((cell) => cell.slots.map((slot) => [slot.character, cell.index])));
  for (const beat of beats) {
    for (const line of beat.dialogue ?? []) {
      // A speaker with a slot gets the cell of that slot. A speaker without a
      // slot (an off-page voice) goes to the first cell in reading order.
      cells[slotCell.get(line.who) ?? 0].text.dialogue.push(textView(line));
    }
    cells[0].text.caption.push(...(beat.caption ?? []));
    cells[slotCell.get(beat.pov) ?? 0].text.sfx.push(...(beat.sfx ?? []));
  }

  const povIndex = slotCell.get(lead.pov) ?? 0;
  const povCell = cells[povIndex].rect;
  const keyColor = PALETTE[lead.pov] ?? FALLBACK;
  const rimColor = PALETTE[ordered[1]] ?? keyColor;
  const intensity = Number.isFinite(lead.emotion?.intensity) ? lead.emotion.intensity : 3;
  const factor = 0.85 + 0.3 * ((intensity - 1) / 4);

  return {
    format: RECIPE_FORMAT,
    page,
    beats: beats.map((beat) => beat.id),
    pace: lead.pace,
    pov: lead.pov,
    background: backgroundFor(lead),
    layout: layoutView(spec),
    cells,
    light: {
      key: {
        color: keyColor,
        strength: round(profile.key * factor),
        side: cells[povIndex].slots.find((slot) => slot.character === lead.pov)?.side ?? 'left',
      },
      fill: { color: '#02070d', strength: 0.18 },
      rim: { color: rimColor, strength: round(profile.rim * factor) },
      glow: {
        x: round(povCell.x + povCell.w / 2),
        y: round(povCell.y + povCell.h / 2),
        radius: 0.32,
        color: keyColor,
        alpha: round(profile.glow * factor),
      },
      camera: { mode: 'low', strength: profile.camera },
    },
  };
}

export function compileBeat(beat) {
  const page = (beat.pages ?? [])[0];
  if (!page) throw new Error(`${beat.id}: keine Seite`);
  return compilePage(page, [beat]);
}
