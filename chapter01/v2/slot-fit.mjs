// Slot geometry and the five hard placement rules. Pure: the caller passes the
// alpha profiles. A layout that breaks one rule is not shipped, it is fixed.
export const REFERENCE = Object.freeze({ width: 1080, height: 1600 });
export const HEADROOM = 0.04;
const EDGE_EPS = 1e-6;
const BUBBLE_PAD = 0.006;

export function cellBox(cell, ref = REFERENCE) {
  return { x: cell.x * ref.width, y: cell.y * ref.height, w: cell.w * ref.width, h: cell.h * ref.height };
}

// The drawn box is the alpha bbox of the cutout, scaled to the slot height. The
// width follows the silhouette, never a typed number.
export function placeSlot(profile, slot, cell, ref = REFERENCE) {
  const box = cellBox(cell, ref);
  const h = slot.h * box.h;
  const scale = h / profile.bbox.h;
  const w = profile.bbox.w * scale;
  let x;
  if (slot.align === 'left') x = box.x + slot.x * box.w;
  else if (slot.align === 'right') x = box.x + slot.x * box.w - w;
  else x = box.x + slot.x * box.w - w / 2;
  const y = box.y + slot.baseline * box.h - h;
  return { x, y, w, h, scale, box };
}

// A hand box is bbox-relative on the source, so it moves with the figure.
export function handBox(profile, slot, placed, ref = REFERENCE) {
  const mirrored = slot.mirror
    ? { x: profile.bbox.w - profile.hand.x - profile.hand.w, y: profile.hand.y, w: profile.hand.w, h: profile.hand.h }
    : profile.hand;
  return {
    x: placed.x + mirrored.x * placed.scale,
    y: placed.y + mirrored.y * placed.scale,
    w: mirrored.w * placed.scale,
    h: mirrored.h * placed.scale,
  };
}

const overflow = (rect, box) => ({
  left: Math.max(0, box.x - rect.x),
  top: Math.max(0, box.y - rect.y),
  right: Math.max(0, rect.x + rect.w - (box.x + box.w)),
  bottom: Math.max(0, rect.y + rect.h - (box.y + box.h)),
});
const overlaps = (a, b, pad = 0) =>
  Math.min(a.x + a.w + pad, b.x + b.w + pad) - Math.max(a.x - pad, b.x - pad) > EDGE_EPS &&
  Math.min(a.y + a.h + pad, b.y + b.h + pad) - Math.max(a.y - pad, b.y - pad) > EDGE_EPS;
const pct = (value) => `${(value * 100).toFixed(1)}%`;
const inside = (rect, box, eps = 0.5) =>
  rect.x >= box.x - eps && rect.y >= box.y - eps &&
  rect.x + rect.w <= box.x + box.w + eps && rect.y + rect.h <= box.y + box.h + eps;

export function checkActionLayout(layout, profiles, ref = REFERENCE) {
  const rules = [];
  const add = (id, ok, detail) => rules.push({ id, ok, detail });
  const placed = layout.action.slots.map((slot) => {
    const profile = profiles.get(slot.storeId);
    if (!profile) throw new Error(`slot-fit: kein Alpha-Profil für ${slot.storeId}`);
    return { slot, profile, rect: placeSlot(profile, slot, layout.cells[slot.cell], ref) };
  });

  // Rule 1 — figure fully inside the panel, or out of it through exactly one edge.
  const bleedDetails = [];
  let bleedOk = true;
  for (const { slot, rect } of placed) {
    const over = overflow(rect, rect.box);
    const counted = ['top', 'bottom', 'left', 'right'].filter((edge) => {
      const dim = edge === 'left' || edge === 'right' ? rect.w : rect.h;
      return over[edge] > Math.max(0.5, dim * 0.004);
    });
    const declared = slot.bleed ? [slot.bleed] : [];
    const matches = counted.length === declared.length && counted.every((edge) => declared.includes(edge));
    if (!matches) bleedOk = false;
    bleedDetails.push(`${slot.id}: Kanten [${counted.join(',') || 'keine'}] deklariert [${declared.join(',') || 'keine'}] (${counted.map((edge) => `${edge} ${pct(over[edge] / (edge === 'left' || edge === 'right' ? rect.w : rect.h))}`).join(', ') || '0%'})`);
  }
  add('single-bleed', bleedOk, bleedDetails.join(' · '));

  // Rule 2 — every overlap has a declared draw order.
  const order = layout.action.order || [];
  const pairDetails = [];
  let orderOk = true;
  for (let i = 0; i < placed.length; i += 1) {
    for (let j = i + 1; j < placed.length; j += 1) {
      const a = placed[i];
      const b = placed[j];
      if (!overlaps(a.rect, b.rect)) continue;
      const ia = order.indexOf(a.slot.id);
      const ib = order.indexOf(b.slot.id);
      const declared = ia >= 0 && ib >= 0 && ((ia < ib) === (a.slot.z < b.slot.z));
      if (!declared) orderOk = false;
      pairDetails.push(`${a.slot.id}/${b.slot.id}: ${declared ? `Reihenfolge ${order.join(' < ')}` : 'Overlap ohne gültige Reihenfolge'}`);
    }
  }
  if (!pairDetails.length) pairDetails.push('kein Overlap');
  add('overlap-order', orderOk, pairDetails.join(' · '));

  // Rule 3 — hands and held props stay in the visible area.
  const handDetails = [];
  let handOk = true;
  for (const { slot, profile, rect } of placed) {
    const hand = handBox(profile, slot, rect, ref);
    const over = overflow(hand, rect.box);
    const bad = ['left', 'top', 'right', 'bottom'].filter((edge) => over[edge] > 0.5);
    if (bad.length) handOk = false;
    handDetails.push(`${slot.id}: ${bad.length ? `Handband beschnitten (${bad.join(', ')})` : 'Handband sichtbar'}`);
  }
  add('hands-visible', handOk, handDetails.join(' · '));

  // Rule 4 — at least 4% of the panel height clear on every edge that does not bleed.
  const headDetails = [];
  let headOk = true;
  for (const { slot, rect } of placed) {
    const over = overflow(rect, rect.box);
    const limits = { top: rect.box.y, bottom: rect.box.y + rect.box.h, left: rect.box.x, right: rect.box.x + rect.box.w };
    const gaps = {
      top: rect.y - limits.top,
      bottom: limits.bottom - (rect.y + rect.h),
      left: rect.x - limits.left,
      right: limits.right - (rect.x + rect.w),
    };
    const required = HEADROOM * rect.box.h;
    const failing = ['top', 'bottom', 'left', 'right'].filter((edge) => {
      if (slot.bleed === edge) return false;
      if (over[edge] > 0.5) return true;
      return gaps[edge] < required - EDGE_EPS;
    });
    if (failing.length) headOk = false;
    headDetails.push(`${slot.id}: ${failing.length ? `zu wenig Rand ${failing.join(', ')}` : 'Rand ok'} (min ${pct(HEADROOM)} = ${required.toFixed(1)}px)`);
  }
  add('headroom-4pct', headOk, headDetails.join(' · '));

  // Rule 5 — the reserved bubble area cuts no figure.
  const bubble = layout.action.bubble;
  let bubbleOk = true;
  let bubbleDetail = 'keine Sprechblase';
  if (bubble) {
    const box = cellBox(layout.cells[bubble.cell], ref);
    const rect = { x: box.x + bubble.x * box.w, y: box.y + bubble.y * box.h, w: bubble.w * box.w, h: bubble.h * box.h };
    if (!inside(rect, box, 0.01)) {
      bubbleOk = false;
      bubbleDetail = 'Blase liegt außerhalb ihres Panels';
    } else {
      const hits = placed.filter(({ rect: figure }) => overlaps(figure, rect, BUBBLE_PAD * box.w));
      if (hits.length) bubbleOk = false;
      bubbleDetail = hits.length ? `Blase schneidet ${hits.map((hit) => hit.slot.id).join(', ')}` : 'Blase frei';
    }
  }
  add('bubble-clear', bubbleOk, bubbleDetail);

  return {
    id: layout.id,
    ok: rules.every((rule) => rule.ok),
    rules,
    slots: placed.map(({ slot, rect }) => ({
      id: slot.id, character: slot.character, storeId: slot.storeId, cell: slot.cell,
      x: Math.round(rect.x), y: Math.round(rect.y), w: Math.round(rect.w), h: Math.round(rect.h),
    })),
  };
}
