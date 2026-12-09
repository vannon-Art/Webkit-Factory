// Page dressing: the torn divider and the shade wash. One implementation, two
// readers: the page composer draws chapter pages with it, the catalog sheet
// draws its wireframes with it. No second tear exists.
import { mulberry32, hashString } from './random.mjs';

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
export function drawTornDivider(ctx, { x, y, w, h, seed, ink = '#05070d', paper = '#f2efe6' }) {
  if (!(w > 0 && h > 2)) return;
  const rnd = mulberry32(seedOf(seed));
  // Everything scales with the band, so a 300 px tile and a 1080 px page show
  // the same paper edge.
  const body = Math.max(3, Math.min(9, h * 0.17));
  const jitter = Math.max(1.5, h * 0.2);
  const steps = Math.max(14, Math.round(w / 14));

  ctx.save();
  ctx.fillStyle = ink;
  ctx.fillRect(x, y, w, h);

  // Each half keeps its own torn edge, fully inside the band: the sheet's cut
  // face is a wedge of paper that fades into the void, not a hairline.
  for (const [edgeY, dir] of [[y + 1.2, 1], [y + h - 1.2, -1]]) {
    const points = tearPoints({ x, y: edgeY, w, seed: seed + dir * 7, steps, jitter });
    const last = points.length - 1;
    ctx.beginPath();
    points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    for (let i = last; i >= 0; i -= 1) {
      const p = points[i];
      // the cut face is widest mid-page and runs out at both trim edges
      const fade = Math.pow(Math.sin((Math.PI * i) / last), 0.5);
      ctx.lineTo(p.x, p.y + dir * body * fade);
    }
    ctx.closePath();
    const face = ctx.createLinearGradient(0, edgeY, 0, edgeY + dir * body);
    face.addColorStop(0, paper);
    face.addColorStop(0.42, 'rgba(214,209,197,0.9)');
    face.addColorStop(1, 'rgba(120,112,98,0.35)');
    ctx.fillStyle = face;
    ctx.fill();
    // the lit edge of the sheet
    ctx.beginPath();
    points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.strokeStyle = 'rgba(255,253,247,0.95)';
    ctx.lineWidth = Math.max(1, h * 0.03);
    ctx.stroke();
  }

  // Fibers: short threads that hang from both lips into the gap.
  ctx.strokeStyle = 'rgba(242,239,230,0.4)';
  ctx.lineWidth = 1;
  const fibers = Math.max(6, Math.round(w / 70));
  for (let i = 0; i < fibers; i += 1) {
    const fx = x + rnd() * w;
    const fromTop = rnd() > 0.5;
    const fy = fromTop ? y + body : y + h - body;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + (rnd() - 0.5) * 10, fy + (fromTop ? 1 : -1) * (2 + rnd() * h * 0.14));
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

// The catalog glyph: the sheet has no room art, so it draws a standing figure.
// Chapter pages never use it — they dress a real cutout as a silhouette layer
// through `dressPanel`, and both keep the same shape language.
export function drawSilhouetteGlyph(ctx, { x, y, w, h, fill = 'rgba(3,5,10,0.95)', rim = 'rgba(232,121,249,0.7)' }) {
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
