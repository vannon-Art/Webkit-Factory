// Page dressing: the torn divider and the shade wash. One implementation, two
// readers: the page composer draws chapter pages with it, the catalog sheet
// draws its wireframes with it. No second tear exists.
import { mulberry32, hashString } from './random.mjs';

const seedOf = (seed) => (typeof seed === 'string' ? hashString(seed) : (seed >>> 0));

// A jagged line from x to x+w. The same seed gives the same tear, always.
export function tearPoints({ x, y, w, seed, steps = 18, jitter = 8 }) {
  const rnd = mulberry32(seedOf(seed));
  const points = [];
  for (let i = 0; i <= steps; i += 1) {
    const edge = i === 0 || i === steps;
    const offset = edge ? 0 : (rnd() - 0.5) * 2 * jitter;
    points.push({ x: x + (w * i) / steps, y: y + offset });
  }
  return points;
}

// The band between two panels that the tear separates. For a splash page there
// is no gap, so the band sits on the named line.
export function tearBand(cells, { axis = 'y', at = 0.5, gap = 0.03 } = {}) {
  if (axis === 'corner') return null;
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
    if (best.h < 0.006) return null;
    return { x: 0, y: best.y, w: 1, h: best.h };
  }
  return { x: 0, y: Math.max(0, at - gap / 2), w: 1, h: gap };
}

// Draw the tear inside a pixel band. Both paper lips stay inside the band, so
// no panel art is painted over: the gap itself is the drawing.
export function drawTornDivider(ctx, { x, y, w, h, seed, ink = '#05070d', paper = '#f2efe6', width = 1080 }) {
  if (!(w > 0 && h > 2)) return;
  const rnd = mulberry32(seedOf(seed));
  const lip = Math.max(2.4, Math.min(4.5, width / 300));
  const jitter = Math.max(2, h * 0.34);
  const steps = Math.max(12, Math.round(w / 18));

  ctx.save();
  // The void behind the sheet. A vertical falloff at both lips gives it depth
  // instead of a flat bar.
  ctx.fillStyle = ink;
  ctx.fillRect(x, y, w, h);
  const depth = ctx.createLinearGradient(0, y, 0, y + h);
  depth.addColorStop(0, 'rgba(0,0,0,0.85)');
  depth.addColorStop(0.5, 'rgba(0,0,0,0.35)');
  depth.addColorStop(1, 'rgba(0,0,0,0.85)');
  ctx.fillStyle = depth;
  ctx.fillRect(x, y, w, h);

  // Each half keeps its own torn edge, fully inside the band.
  for (const [edgeY, dir] of [[y + lip, 1], [y + h - lip, -1]]) {
    const points = tearPoints({ x, y: edgeY, w, seed: seed + dir * 7, steps, jitter });
    // the paper body behind the lip
    ctx.beginPath();
    points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.lineWidth = lip * 2.2;
    ctx.stroke();
    // the lit edge of the sheet
    ctx.strokeStyle = paper;
    ctx.lineWidth = lip;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(120,110,96,0.55)';
    ctx.lineWidth = Math.max(1, lip * 0.35);
    ctx.beginPath();
    points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y + dir * lip * 0.55) : ctx.moveTo(p.x, p.y + dir * lip * 0.55)));
    ctx.stroke();
  }

  // Fibers: short threads that hang from both lips into the gap.
  ctx.strokeStyle = 'rgba(242,239,230,0.4)';
  ctx.lineWidth = 1;
  const fibers = Math.max(6, Math.round(w / 70));
  for (let i = 0; i < fibers; i += 1) {
    const fx = x + rnd() * w;
    const fromTop = rnd() > 0.5;
    const fy = fromTop ? y + lip + rnd() * h * 0.22 : y + h - lip - rnd() * h * 0.22;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + (rnd() - 0.5) * 10, fy + (fromTop ? 1 : -1) * (2 + rnd() * h * 0.16));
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
    extra.push({
      id: 'layout-silhouette', type: 'silhouette',
      src: `assets/chapter01/v2/cast/cutouts/${panel.overlayVariant}.png`,
      rect: panel.overlayRect || { x: 0.4, y: 0.08, w: 0.5, h: 0.86 },
      anchor: panel.overlayAnchor || 'top', z: 12,
      color: '#05080f', opacity: 0.86, edgeBlend: false,
    });
  }
  if (!extra.length) return panel;
  if (panel.cells?.length) {
    if (panel.cells.length !== 1) throw new Error('page-dressing: Overlay nur auf einer vollen Seite');
    return { ...panel, cells: [{ ...panel.cells[0], layers: [...(panel.cells[0].layers || []), ...extra] }] };
  }
  return { ...panel, layers: [...(panel.layers || []), ...extra] };
}

// A missing corner: the page is torn off at one corner and the void shows.
export function drawTornCorner(ctx, { x, y, w, h, size = 0.18, seed, ink = '#05070d', paper = '#f2efe6' }) {
  const rnd = mulberry32(seedOf(seed));
  const s = Math.min(w, h) * size;
  const points = [{ x: x + w, y }];
  const steps = 9;
  for (let i = 1; i <= steps; i += 1) {
    const f = i / steps;
    points.push({ x: x + w - s * f + (rnd() - 0.5) * s * 0.16, y: y + s * f * 0.92 + (rnd() - 0.5) * s * 0.14 });
  }
  points.push({ x: x + w - s, y });
  ctx.save();
  ctx.beginPath();
  points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.fillStyle = ink;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.strokeStyle = paper;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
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

// Wireframe figure for the catalog sheet: head, neck, coat. The composer does
// not need it — it has real cutouts and uses the silhouette layer type.
export function drawSilhouetteFigure(ctx, { x, y, w, h, fill = 'rgba(3,5,10,0.95)', rim = 'rgba(232,121,249,0.7)' }) {
  const cx = x + w / 2;
  const headY = y + h * 0.2;
  const headR = w * 0.12;
  const shoulderY = headY + headR * 1.02;
  ctx.save();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(cx, headY, headR, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.1, shoulderY);
  ctx.quadraticCurveTo(cx - w * 0.33, shoulderY + h * 0.06, cx - w * 0.34, y + h);
  ctx.lineTo(cx + w * 0.34, y + h);
  ctx.quadraticCurveTo(cx + w * 0.33, shoulderY + h * 0.06, cx + w * 0.1, shoulderY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, headY, headR, -Math.PI * 0.4, Math.PI * 0.4);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx + headR * 0.92, headY + headR * 0.4);
  ctx.quadraticCurveTo(cx + w * 0.33, shoulderY + h * 0.06, cx + w * 0.34, y + h);
  ctx.stroke();
  ctx.restore();
}
