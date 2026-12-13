// Depth from the scene, not from the layer class.
//
// A store stack used to give every prop z 300 and every figure z 400. A table
// could therefore never stand in front of a figure, no matter what the picture
// meant. The only ordering a scene really carries is the floor line: the
// object whose base is lowest on the page is nearest the camera.
//
// This module owns that rule and nothing else: derive the floor, refuse an
// ambiguous pair, quantise the floor into the standing z band.
export const STANDING_ROLES = Object.freeze(['prop', 'figure']);
// Band for everything that stands on the floor. It sits above the room (100)
// and the opening (200) and below the text (1000+).
export const STANDING_Z = Object.freeze({ base: 300, span: 600 });
// Two bases closer than this (page fractions, ~3 px at 1600) cannot be ordered:
// they are the same foot line and the picture says nothing about who is nearer.
export const FLOOR_TOLERANCE = 0.002;

const EDGE_EPS = 1e-6;
export const round4 = (value) => Math.round(value * 10000) / 10000;

export class DepthOrderError extends Error {
  constructor(message, detail = {}) {
    super(message);
    this.name = 'DepthOrderError';
    this.code = 'DEPTH_ORDER';
    Object.assign(this, detail);
  }
}

/** The floor line of one stack item, in page fractions (0..1, may pass 1). */
export function floorOfItem(item) {
  if (Number.isFinite(item?.floor)) return round4(item.floor);
  const rect = item?.rect;
  if (!rect || !['x', 'y', 'w', 'h'].every((key) => Number.isFinite(rect[key]))) return null;
  return round4(rect.y + rect.h);
}

/** The z a standing object gets from its base line. `index` breaks exact ties. */
export function depthZ(floor, index = 0) {
  return round4(STANDING_Z.base + floor * STANDING_Z.span + index * 0.001);
}

const overlaps = (a, b) =>
  Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > EDGE_EPS &&
  Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > EDGE_EPS;

/**
 * Sort standing items far to near. Items whose bases are indistinguishable and
 * whose boxes overlap are an error: the scene does not say who is in front, so
 * a renderer that picks one silently is lying about the depth.
 * @param {{id:string, role:string, rect?:object, floor:number, index:number}[]} entries
 */
export function orderStanding(entries) {
  for (let i = 0; i < entries.length; i += 1) {
    for (let j = i + 1; j < entries.length; j += 1) {
      const a = entries[i];
      const b = entries[j];
      if (!a.rect || !b.rect) continue;
      if (Math.abs(a.floor - b.floor) > FLOOR_TOLERANCE) continue;
      if (!overlaps(a.rect, b.rect)) continue;
      throw new DepthOrderError(
        `Tiefe nicht entscheidbar: ${a.id} und ${b.id} stehen auf derselben Fusslinie ` +
        `(${a.floor.toFixed(4)} / ${b.floor.toFixed(4)}, Toleranz ${FLOOR_TOLERANCE}) und überlappen sich. ` +
        'Die Szene muss eine Grundlinie nennen (floor) oder die Objekte trennen.',
        { pair: [a.id, b.id], floors: [a.floor, b.floor] },
      );
    }
  }
  return [...entries].sort((a, b) => (a.floor - b.floor) || (a.index - b.index));
}
