// Page dressing: the torn divider and the shade wash. One implementation, two
// readers: the page composer draws chapter pages with it, the catalog sheet
// draws its wireframes with it. No second tear exists.
import { CHAPTER } from '../../chapter.config.mjs';
import { mulberry32, hashString } from './random.mjs';
import { cutoutSource } from './cast.mjs';

const seedOf = (seed) => (typeof seed === 'string' ? hashString(seed) : (seed >>> 0));

// A torn line from x to x+w, built from two frequencies: a slow wander and a
// fine grain. The amplitude tapers at both page edges, so the tear meets the
// trim instead of starting mid-air. The same seed gives the same tear, always.
export function tearPoints({ x, y, w, seed, steps = 48, jitter = 8, wander = 2.2 }) {
  const rnd = mulberry32(seedOf(seed));
  const phase = rnd() * Math.PI * 2;
  const points = [];
  for (let i = 0; i <= steps; i += 1) {
    const f = i / steps;
    const window = Math.pow(Math.sin(Math.PI * f), 0.35);
    const low = Math.sin(f * Math.PI * 2 * wander + phase) * jitter * 0.55;
    const grain = (rnd() - 0.5) * jitter * 0.55;
    points.push({ x: x + w * f, y: y + (low + grain) * window });
  }
  return points;
}

// The band between two panels that the tear separates. For a splash page there
// is no gap, so the band sits on the named line. Module-private on purpose:
// `pageDressing` is the only door to a band.
function tearBand(cells, { axis = 'y', at = 0.5, gap = 0.03 } = {}) {
  if (axis !== 'y') throw new Error(`page-dressing: Riss-Achse ${axis} wird nicht gezeichnet`);
  const pairs = [];
  for (let i = 0; i < (cells || []).length; i += 1) {
    for (let j = 0; j < (cells || []).length; j += 1) {
      if (i === j) continue;
      const a = cells[i];
      const b = cells[j];
      const xOverlap = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const d = b.y - (a.y + a.h);
      if (xOverlap > 0.02 && d > 0.0005) pairs.push({ y: a.y + a.h, h: d, center: a.y + a.h + d / 2 });
    }
  }
  if (pairs.length) {
    pairs.sort((p, q) => Math.abs(p.center - at) - Math.abs(q.center - at));
    const best = pairs[0];
    // No floor: a gap the cells hold is the gap the tear draws, however thin.
    // `pageDressing` compares it with the declared gap and throws on a mismatch.
    return { x: 0, y: best.y, w: 1, h: best.h };
  }
  return { x: 0, y: Math.max(0, at - gap / 2), w: 1, h: gap };
}

// The one place a parsed page turns its `break` into a tear: the normalized
// band and the pixel rect come from here, and both the renderer and the layout
// record read this result. A declared gap that the cells do not hold is an
// error, not a silent relocation.
export function pageDressing(page, { width, height }) {
  const brk = page && page.break;
  if (!brk) return null;
  const band = tearBand(page.cells, brk);
  if (Number.isFinite(brk.gap) && Math.abs(band.h - brk.gap) > 0.001) {
    throw new Error(
      `page-dressing: Zellen lassen ${band.h.toFixed(4)} Gap, deklariert sind ${brk.gap}`,
    );
  }
  return {
    axis: brk.axis || 'y', at: brk.at, seed: brk.seed, band,
    rect: { x: band.x * width, y: band.y * height, w: band.w * width, h: band.h * height },
  };
}

// Draw the tear inside a pixel band. Both paper lips stay inside the band, so
// no panel art is painted over: the gap itself is the drawing.
export function drawTornDivider(ctx, { x, y, w, h, seed, ink = '#05070d', paper = '#f2efe6' }) {
  if (!(w > 0 && h > 2)) return;
  const rnd = mulberry32(seedOf(seed));
  // Everything scales with the band, so a 300 px tile and a 1080 px page show
  // the same paper edge.
  const body = Math.max(2, Math.min(10, h * 0.2));
  const jitter = Math.max(1, Math.min(h * 0.16, 8));
  const steps = Math.max(14, Math.round(w / 14));
  const trim = Math.max(0.8, h * 0.025);

  ctx.save();
  // Hard clip: no stroke, fiber or wedge can reach a panel, whatever the seed.
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = ink;
  ctx.fillRect(x, y, w, h);

  // The torn edge is the boundary between paper and void, so the paper face
  // sits on the band edge and only its inner line is irregular.
  for (const [edgeY, dir] of [[y, 1], [y + h, -1]]) {
    const points = tearPoints({ x, y: edgeY + dir * body, w, seed: seed + dir * 7, steps, jitter });
    ctx.beginPath();
    ctx.moveTo(x, edgeY);
    ctx.lineTo(x + w, edgeY);
    for (let i = points.length - 1; i >= 0; i -= 1) ctx.lineTo(points[i].x, points[i].y);
    ctx.closePath();
    const face = ctx.createLinearGradient(0, edgeY, 0, edgeY + dir * body * 1.7);
    face.addColorStop(0, paper);
    face.addColorStop(0.5, 'rgba(214,209,197,0.9)');
    face.addColorStop(1, 'rgba(120,112,98,0.3)');
    ctx.fillStyle = face;
    ctx.fill();
    // the lit trim edge, inside the band by half a stroke
    ctx.beginPath();
    ctx.moveTo(x, edgeY + dir * trim / 2);
    ctx.lineTo(x + w, edgeY + dir * trim / 2);
    ctx.strokeStyle = 'rgba(255,253,247,0.9)';
    ctx.lineWidth = trim;
    ctx.stroke();
  }

  // Fibers: short threads that hang from both inner edges into the gap.
  ctx.strokeStyle = 'rgba(242,239,230,0.4)';
  ctx.lineWidth = 1;
  const fibers = Math.max(6, Math.round(w / 70));
  for (let i = 0; i < fibers; i += 1) {
    const fx = x + 4 + rnd() * Math.max(1, w - 8);
    const fromTop = rnd() > 0.5;
    const fy = fromTop ? y + body : y + h - body;
    const len = Math.min(h * 0.14, 2 + rnd() * h * 0.12);
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + (rnd() - 0.5) * 10, fy + (fromTop ? 1 : -1) * len);
    ctx.stroke();
  }
  ctx.restore();
}

// Expand a layout page into real layers: the shade wash and a silhouette layer.
// The compiler calls this, so the contract, the renderer, the guard and the
// usage counter all see the same silhouette — no second drawing path.
export function dressPanel(panel) {
  if (!panel.overlay) return panel;
  if (panel.overlay !== 'silhouette') throw new Error(`page-dressing: unbekanntes Overlay ${panel.overlay}`);
  const extra = [];
  if (Number.isFinite(panel.shade) && panel.shade > 0) {
    extra.push({ id: 'layout-shade', type: 'shade', alpha: panel.shade, color: '4,6,12', z: 6 });
  }
  if (panel.overlayVariant) {
    // The layout owns the placement; a missing rect is a data error, not a
    // second default that silently disagrees with the catalog.
    if (!panel.overlayRect) throw new Error('page-dressing: overlayRect fehlt im Contract');
    extra.push({
      id: 'layout-silhouette', type: 'silhouette',
      src: cutoutSource(panel.overlayVariant),
      rect: panel.overlayRect,
      anchor: panel.overlayAnchor || 'top', z: 12,
      // near-solid: a shadow, not a veil. The room stays readable around it.
      color: '#05080f', opacity: 0.94, edgeBlend: false,
    });
  }
  if (!extra.length) return panel;
  if (panel.cells?.length) {
    if (panel.cells.length !== 1) throw new Error('page-dressing: Overlay nur auf einer vollen Seite');
    return { ...panel, cells: [{ ...panel.cells[0], layers: [...(panel.cells[0].layers || []), ...extra] }] };
  }
  return { ...panel, layers: [...(panel.layers || []), ...extra] };
}

// A dark wash over the room, so a figure can read as a shadow.
export function drawShade(ctx, rect, alpha = 0.45, color = '4,6,12') {
  const a = Math.max(0, Math.min(0.92, Number(alpha) || 0));
  if (a <= 0) return;
  ctx.save();
  ctx.fillStyle = `rgba(${color},${a})`;
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  ctx.restore();
}
