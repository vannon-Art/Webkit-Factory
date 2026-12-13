// Procedural panel effects. These are renderer-side layers, not generated
// images: seeded line work and a cutout-masked rim light stay deterministic
// on CPU and can be re-composed from the serialized layer plan.
import { createCanvas } from '@napi-rs/canvas';
import { mulberry32, hashString } from './random.mjs';
import { loadCast, findVariant } from './cast.mjs';

export const EFFECT_MODES = new Set(['speedlines', 'wind', 'bulb', 'rim', 'mechanical']);

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

function rgba(hex, alpha = 1) {
  const h = String(hex || '#ffffff').replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${clamp(alpha, 0, 1)})`;
}

let castCache = null;
function cast() {
  if (!castCache) castCache = loadCast();
  return castCache;
}

export function effectSource(layer) {
  if (layer.effect !== 'rim') return null;
  if (layer.src) return layer.src;
  const variant = findVariant(cast(), layer.character, layer.variant);
  // A migrated variant names a store id; the composer resolves it like any
  // other source. The legacy path stays for the cutouts the store lacks.
  return variant?.store || variant?.file || null;
}

// Mirrors the cutout geometry in composer.mjs. Keep this in one place when
// adding a second masked effect; otherwise rim light and cutout drift apart.
export function cutoutBox(img, layer, W, H) {
  const r = layer.rect || { x: 0.1, y: 0.1, w: 0.4, h: 0.7 };
  const boxW = r.w * W;
  const boxH = r.h * H;
  const ir = img.width / img.height;
  const br = boxW / boxH;
  let dw;
  let dh;
  if (ir > br) {
    dh = boxH;
    dw = dh * ir;
  } else {
    dw = boxW;
    dh = dw / ir;
  }
  const bx = r.x * W;
  const by = r.y * H;
  const anchor = layer.anchor || 'bottom';
  const dx = bx + (boxW - dw) / 2;
  // top/bottom crop the figure; center fits it. A wide band uses top to get a
  // real medium shot instead of a pair of boots.
  const dy = anchor === 'bottom' ? by + boxH - dh : anchor === 'top' ? by : by + (boxH - dh) / 2;
  return { bx, by, boxW, boxH, dx, dy, dw, dh, cx: dx + dw / 2, cy: dy + dh / 2 };
}

function drawSpeedlines(ctx, layer, W, H) {
  const rng = mulberry32(hashString(`effect:speedlines:${layer.seed || 'scene'}`));
  const cx = (layer.center?.[0] ?? 0.5) * W;
  const cy = (layer.center?.[1] ?? 0.45) * H;
  const count = Math.max(4, Math.round(layer.count ?? 24));
  const inner = (layer.inner ?? 0.08) * Math.max(W, H);
  const outer = (layer.outer ?? 0.9) * Math.max(W, H);
  const alpha = layer.alpha ?? 0.22;
  ctx.save();
  ctx.globalCompositeOperation = layer.blend || 'screen';
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i += 1) {
    const angle = rng() * Math.PI * 2;
    const start = inner + rng() * (outer - inner) * 0.22;
    const end = start + (outer - inner) * (0.45 + rng() * 0.55);
    const width = (layer.width ?? 1.8) * (0.4 + rng() * 2.2);
    ctx.strokeStyle = rgba(layer.color || '#dff4ff', alpha * (0.35 + rng() * 0.65));
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * start, cy + Math.sin(angle) * start);
    ctx.lineTo(cx + Math.cos(angle) * end, cy + Math.sin(angle) * end);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWind(ctx, layer, W, H) {
  const rng = mulberry32(hashString(`effect:wind:${layer.seed || 'scene'}`));
  const count = Math.max(3, Math.round(layer.count ?? 14));
  const direction = layer.direction === 'vertical' ? 'vertical' : 'horizontal';
  ctx.save();
  ctx.globalCompositeOperation = layer.blend || 'screen';
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i += 1) {
    const start = rng();
    const offset = rng();
    const bend = (rng() - 0.5) * 0.18;
    const alpha = (layer.alpha ?? 0.16) * (0.35 + rng() * 0.65);
    ctx.strokeStyle = rgba(layer.color || '#bde8ff', alpha);
    ctx.lineWidth = (layer.width ?? 1.2) * (0.5 + rng() * 1.8);
    ctx.beginPath();
    if (direction === 'vertical') {
      const x = start * W;
      const y0 = offset * H;
      ctx.moveTo(x, y0);
      ctx.quadraticCurveTo(x + bend * W, y0 + H * 0.25, x - bend * W, y0 + H * 0.55);
    } else {
      const y = start * H;
      const x0 = offset * W;
      ctx.moveTo(x0, y);
      ctx.quadraticCurveTo(x0 + W * 0.25, y + bend * H, x0 + W * 0.55, y - bend * H);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawBulb(ctx, layer, W, H) {
  const x = (layer.x ?? 0.78) * W;
  const y = (layer.y ?? 0.2) * H;
  const radius = (layer.radius ?? 0.09) * Math.max(W, H);
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius * 3.2);
  glow.addColorStop(0, rgba(layer.color || '#ffe28a', layer.glow ?? 0.28));
  glow.addColorStop(0.35, rgba(layer.color || '#ffe28a', (layer.glow ?? 0.28) * 0.35));
  glow.addColorStop(1, rgba(layer.color || '#ffe28a', 0));
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = glow;
  ctx.fillRect(x - radius * 3.2, y - radius * 3.2, radius * 6.4, radius * 6.4);
  ctx.strokeStyle = rgba(layer.color || '#ffe28a', 0.9);
  ctx.fillStyle = rgba(layer.color || '#ffe28a', 0.16);
  ctx.lineWidth = Math.max(1, radius * 0.08);
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - radius * 0.36, y + radius * 0.96);
  ctx.lineTo(x + radius * 0.36, y + radius * 0.96);
  ctx.moveTo(x - radius * 0.28, y + radius * 1.18);
  ctx.lineTo(x + radius * 0.28, y + radius * 1.18);
  ctx.stroke();
  ctx.restore();
}

function drawMechanical(ctx, layer, W, H) {
  // A mechanical highlight is a short lens-shaped reflection on a hard edge.
  // Every point is data in the contract; opacity and width taper together.
  const color = layer.color || '#bde8ff';
  const points = Array.isArray(layer.points) ? layer.points : [];
  ctx.save();
  ctx.globalCompositeOperation = layer.blend || 'screen';
  for (const point of points) {
    const x = clamp(Number(point.x), 0, 1) * W;
    const y = clamp(Number(point.y), 0, 1) * H;
    const length = Math.max(2, (point.length ?? 0.05) * W);
    const angle = ((point.angle ?? 0) * Math.PI) / 180;
    const width = Math.max(0.6, point.width ?? 1.2);
    const alpha = clamp(point.alpha ?? layer.alpha ?? 0.4, 0, 1);
    const dx = Math.cos(angle) * length / 2;
    const dy = Math.sin(angle) * length / 2;
    const nx = -Math.sin(angle) * width;
    const ny = Math.cos(angle) * width;
    const gradient = ctx.createLinearGradient(x - dx, y - dy, x + dx, y + dy);
    gradient.addColorStop(0, rgba(color, 0));
    gradient.addColorStop(0.35, rgba(color, alpha * 0.6));
    gradient.addColorStop(0.5, rgba(color, alpha));
    gradient.addColorStop(0.65, rgba(color, alpha * 0.6));
    gradient.addColorStop(1, rgba(color, 0));
    for (const [spread, scale] of [[3.4, 0.18], [1.8, 0.34], [1, 1]]) {
      const sx = nx * spread;
      const sy = ny * spread;
      ctx.globalAlpha = scale;
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.moveTo(x - dx, y - dy);
      ctx.quadraticCurveTo(x + sx, y + sy, x + dx, y + dy);
      ctx.quadraticCurveTo(x - sx, y - sy, x - dx, y - dy);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawRim(ctx, layer, W, H, img) {
  if (!img) return;
  const box = cutoutBox(img, layer, W, H);
  const side = layer.side === 'left' ? 'left' : 'right';
  const strength = clamp(layer.strength ?? 0.5, 0, 1);
  const color = layer.color || '#ffffff';
  const variant = findVariant(cast(), layer.character, layer.variant);
  const focusY = (variant?.anchors?.face?.[1] ?? 0.35) * img.height;

  const off = createCanvas(img.width, img.height);
  const oc = off.getContext('2d');
  oc.drawImage(img, 0, 0);
  const g = oc.createLinearGradient(side === 'left' ? 0 : img.width, focusY, side === 'left' ? img.width : 0, focusY);
  g.addColorStop(0, rgba(color, 0.92 * strength));
  g.addColorStop(0.1, rgba(color, 0.62 * strength));
  g.addColorStop(0.3, rgba(color, 0.18 * strength));
  g.addColorStop(0.52, 'rgba(0,0,0,0)');
  oc.globalCompositeOperation = 'source-atop';
  oc.fillStyle = g;
  oc.fillRect(0, 0, img.width, img.height);

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = layer.opacity ?? 0.7;
  ctx.translate(box.cx, box.cy);
  ctx.rotate(((layer.rotate || 0) * Math.PI) / 180);
  ctx.scale(layer.mirror ? -1 : 1, 1);
  ctx.drawImage(off, -box.dw / 2, -box.dh / 2, box.dw, box.dh);
  ctx.restore();
}

export function drawEffect(ctx, layer, W, H, img = null) {
  switch (layer.effect) {
    case 'speedlines': drawSpeedlines(ctx, layer, W, H); break;
    case 'wind': drawWind(ctx, layer, W, H); break;
    case 'bulb': drawBulb(ctx, layer, W, H); break;
    case 'mechanical': drawMechanical(ctx, layer, W, H); break;
    case 'rim': drawRim(ctx, layer, W, H, img); break;
    default: throw new Error(`Unbekannter Effekt: ${layer.effect}`);
  }
}
