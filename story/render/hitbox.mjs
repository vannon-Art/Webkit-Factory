// Hitboxes and contact.
//
// A hitbox is the real alpha box of a drawn object, not its placement rect: a
// cutout with transparent margins occupies less than its rect, and a layout that
// trusts the rect leaves gaps that look like mistakes.
//
// `separate` moves boxes until no two overlap. It never shrinks a box and never
// drops one. Where a box is pushed, it is pushed exactly to the edge of the box
// that blocked it, so the two touch: forms are brought together, not scattered.
export const EPS = 0.5;

/** Alpha box of a raw RGBA buffer. */
export function alphaBox(data, width, height, threshold = 8) {
  let x0 = width; let y0 = height; let x1 = -1; let y1 = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] <= threshold) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) return null;
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

const overlapX = (a, b) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
const overlapY = (a, b) => Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
export const overlaps = (a, b) => overlapX(a, b) > EPS && overlapY(a, b) > EPS;

/**
 * Push boxes apart until none overlap. Deterministic: the list order decides who
 * moves. A moved box lands flush against its blocker (gap 0) or `gap` px away.
 * @param {{id:string, box:{x:number,y:number,w:number,h:number}}[]} items
 * @param {{bounds:{w:number,h:number}, gap?:number}} options
 */
export function separate(items, { bounds, gap = 0 } = {}) {
  const placed = [];
  const moves = [];
  for (const item of items) {
    const box = { ...item.box };
    let moved = { dx: 0, dy: 0 };
    let touches = [];
    let guard = 0;
    for (;;) {
      const hit = placed.find((other) => overlaps(box, other.box));
      if (!hit) break;
      if (guard++ > 64) throw new Error(`hitbox: ${item.id} findet keinen Platz`);
      // Prefer a horizontal move; fall back to vertical when the page ends.
      const dx = overlapX(box, hit.box) + gap;
      const right = box.x + dx;
      if (bounds && right + box.w > bounds.w + EPS) {
        const dy = overlapY(box, hit.box) + gap;
        if (bounds && box.y + dy + box.h > bounds.h + EPS) {
          throw new Error(`hitbox: ${item.id} passt nicht auf die Seite (${Math.round(box.y + dy + box.h)} > ${bounds.h})`);
        }
        box.y += dy;
        moved.dy += dy;
        touches.push(hit.id);
        continue;
      }
      box.x += dx;
      moved.dx += dx;
      touches.push(hit.id);
    }
    placed.push({ id: item.id, box });
    if (moved.dx || moved.dy) moves.push({ id: item.id, ...moved, touches: [...new Set(touches)] });
  }
  return { placed, moves, clean: placed.every((a, i) => placed.slice(i + 1).every((b) => !overlaps(a.box, b.box))) };
}

/** Do two boxes touch (share an edge within tolerance) instead of overlapping? */
export const touches = (a, b, tol = 1) =>
  (Math.abs(a.x + a.w - b.x) <= tol || Math.abs(b.x + b.w - a.x) <= tol) && overlapY(a, b) > EPS;
