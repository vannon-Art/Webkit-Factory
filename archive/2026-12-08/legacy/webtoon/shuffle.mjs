// Art-Shuffler. Kein Zufalls-Layout pro Render: derselbe Contract + Seed
// ergibt denselben Plan. Die Entscheidung wird als reason mitgeschrieben.
import { buildLayout, variantChoices, variantReasons } from './layouts.mjs';

export function hashString(value) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function focusColor(contract, beat) {
  const speaker = beat.dialogue.find((d) => d.speaker)?.speaker;
  if (speaker && contract.cast[speaker]) return contract.cast[speaker].color;
  const castId = beat.cast.find((id) => contract.cast[id]);
  if (castId) return contract.cast[castId].color;
  if (beat.emotion === 'dread') return contract.meta.palette.lillith;
  if (beat.emotion === 'rage') return contract.meta.palette.vannon;
  if (beat.emotion === 'focus') return contract.meta.palette.lhytaria;
  if (beat.emotion === 'tension') return contract.meta.palette.shinon;
  return contract.meta.palette.vannon;
}

function buildEffects(beat, color, rng) {
  const fx = [];
  const add = (type, props = {}) => fx.push({ type, ...props });
  const high = beat.intensity >= 0.75;
  const calm = beat.emotion === 'calm' || beat.emotion === 'resolve';

  if (['cover', 'reveal', 'impact'].includes(beat.kind)) {
    add('aura', {
      color,
      x: beat.focus[0],
      y: beat.focus[1] * 0.75,
      radius: 0.62,
      strength: beat.kind === 'cover' ? 0.42 : 0.58,
    });
  }
  if (['cover', 'reveal', 'aftermath'].includes(beat.kind)) {
    add('lightleak', { color, angle: -28, strength: calm ? 0.22 : 0.4 });
  }
  if (['action', 'impact'].includes(beat.kind)) {
    add('speedlines', {
      color,
      strength: high ? 0.82 : 0.55,
      origin: [beat.kind === 'impact' ? 0.54 : 0.44, 0.36],
    });
  }
  if (['cover', 'reveal', 'action', 'impact'].includes(beat.kind)) {
    add('particles', {
      color,
      count: Math.round(30 + beat.intensity * 60),
      seed: Math.round(rng() * 1e9),
      strength: 0.5 + beat.intensity * 0.4,
    });
  }
  if (calm) {
    add('dust', {
      color: '#cfe3ff',
      count: 28,
      seed: Math.round(rng() * 1e9),
      strength: 0.35,
    });
  }
  if (beat.intensity >= 0.9) add('glitch', { strength: 0.55, seed: Math.round(rng() * 1e9) });
  add('vignette', { strength: calm ? 0.34 : 0.48 });
  add('grain', { strength: calm ? 0.16 : 0.24, seed: Math.round(rng() * 1e9) });
  return fx;
}

function placeBubbles(beat, layout) {
  const slots = layout.bubbleSlots || [];
  const used = new Set();
  return beat.dialogue.map((line, i) => {
    let idx = slots.findIndex((s, j) => !used.has(j) && s.side === line.side);
    if (idx < 0) idx = slots.findIndex((_, j) => !used.has(j));
    if (idx >= 0) {
      used.add(idx);
      return { ...slots[idx], line };
    }
    const y = Math.min(layout.height - 320, 80 + i * 250);
    return {
      x: 44, y, w: Math.min(440, layout.height / 3),
      anchor: { x: 300, y: y + 150 },
      side: line.side,
      line,
    };
  });
}

export function planChapter(contract) {
  const pages = contract.beats.map((beat, index) => {
    const variant = variantChoices[beat.kind]?.(beat) || 'default';
    const layout = buildLayout({ meta: contract.meta, beat, variant });
    const color = focusColor(contract, beat);
    const rng = mulberry32(hashString(`${contract.meta.seed}:${beat.id}:${variant}`));
    const effects = buildEffects(beat, color, rng);
    const bubbles = placeBubbles(beat, layout);
    const cutouts = (layout.cutoutSlots || []).map((slot, i) => {
      const actor = contract.cast[beat.cast[i]];
      return actor ? { ...slot, art: actor.cutout, color: actor.color, name: actor.name, role: actor.role } : null;
    }).filter(Boolean);
    const reason = `${beat.kind} + ${beat.emotion} ${beat.intensity.toFixed(2)} → ${layout.layout}/${layout.variant} · ${variantReasons[beat.kind]?.(beat, variant) || 'Fallback'} · fx: ${effects.map((e) => e.type).join(', ')}`;

    return {
      index,
      beatId: beat.id,
      kind: beat.kind,
      emotion: beat.emotion,
      intensity: beat.intensity,
      layout: layout.layout,
      layoutId: `${layout.layout}:${layout.variant}`,
      variant: layout.variant,
      reason,
      height: layout.height,
      width: contract.meta.width,
      color,
      panels: layout.panels,
      cutouts,
      bubbleSlots: layout.bubbleSlots,
      bubbles,
      caption: beat.caption ? { text: beat.caption, zone: layout.caption } : null,
      narration: beat.narration,
      sfx: beat.sfx.map((s) => ({ ...s, color: s.color || color })),
      effects,
      zones: layout.zones || null,
      text: {
        kicker: beat.kicker,
        title: beat.title,
        subtitle: beat.subtitle,
        chapter: beat.chapter,
        tagline: beat.tagline,
        credits: beat.credits,
        body: beat.text,
        next: beat.next,
        caption: beat.caption,
        cast: beat.cast,
      },
    };
  });

  return {
    version: 1,
    generator: 'agent-factory-art-shuffler',
    meta: contract.meta,
    cast: contract.cast,
    pageCount: pages.length,
    totalHeight: pages.reduce((sum, p) => sum + p.height, 0),
    pages,
  };
}

export function planSummary(plan) {
  return plan.pages.map((p) => `${p.beatId}: ${p.layoutId} (${p.height}px) — ${p.reason}`);
}
