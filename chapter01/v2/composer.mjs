// V2 layer composer. A panel is a scene graph, not a flattened image.
// Layer types: plate, image, cutout, silhouette, camera, terminal, diagram, prop, glow, linear, rain, scanlines, vignette, grain, text, overlay.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { mulberry32, hashString } from './random.mjs';
import { drawEffect, effectSource, cutoutBox } from './effects.mjs';
import { edgeBlendConfig, buildEdgeTexture } from './edge-blend.mjs';
import { finishCutout } from './matte-finish.mjs';
import { loadCast } from './cast.mjs';
import { drawShade, drawTornDivider, pageDressing } from './page-dressing.mjs';

export const LAYOUT_FORMAT = 'agent-factory.layout/1';

const require = createRequire(import.meta.url);
const { createCanvas, GlobalFonts, loadImage } = require('@napi-rs/canvas');

export const ROOT = path.resolve(import.meta.dirname, '../..');
const FONT_DIR = path.join(ROOT, 'assets/fonts');
const FONTS = [
  ['Barlow-Regular.ttf', 'Barlow'],
  ['Barlow-Medium.ttf', 'BarlowMed'],
  ['Barlow-SemiBold.ttf', 'BarlowSemi'],
  ['Barlow-Italic.ttf', 'BarlowItalic'],
  ['BarlowCondensed-ExtraBold.ttf', 'BarlowCond'],
  ['Bangers-Regular.ttf', 'Bangers'],
  ['CourierPrime.ttf', 'Mono'],
];
for (const [file, alias] of FONTS) {
  const abs = path.join(FONT_DIR, file);
  if (fs.existsSync(abs)) GlobalFonts.registerFromPath(abs, alias);
}

export const CAMERA_MODES = {
  'leicht erhöht': 'high',
  'leicht seitlich': 'side',
  Untersicht: 'low',
  'leicht tief': 'low',
};

const PALETTE = {
  bg: '#05080f',
  paper: '#f4efe3',
  ink: '#070b12',
  vannon: '#ff9d2e',
  shinon: '#38bdf8',
  green: '#34d399',
  danger: '#ff3d5a',
  gold: '#f5c542',
};

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
export const rgba = (hex, a = 1) => {
  const h = String(hex).replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${a})`;
};

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function wrap(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const word of words) {
    const test = cur ? `${cur} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth || !cur) cur = test;
    else { lines.push(cur); cur = word; }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [''];
}

function coverDraw(ctx, img, x, y, w, h, focus = [0.5, 0.5], zoom = 1) {
  const ir = img.width / img.height;
  const tr = w / h;
  let sw, sh, sx, sy;
  if (ir > tr) {
    sh = img.height / zoom;
    sw = sh * tr;
    sx = (img.width - sw) * clamp(focus[0], 0, 1);
    sy = (img.height - sh) * clamp(focus[1], 0, 1);
  } else {
    sw = img.width / zoom;
    sh = sw / tr;
    sx = (img.width - sw) * clamp(focus[0], 0, 1);
    sy = (img.height - sh) * clamp(focus[1], 0, 1);
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

const imageCache = new Map();
const matteStats = new Map();
const matteKey = (rel) => `matte:${rel}`;

export function getMatteStats() {
  return [...matteStats.values()].sort((a, b) => a.source.localeCompare(b.source));
}

export async function image(rel, { matte = false } = {}) {
  const key = matte ? matteKey(rel) : rel;
  if (imageCache.has(key)) return imageCache.get(key);
  let img;
  if (matte) {
    const source = await fs.promises.readFile(path.join(ROOT, rel));
    const finished = await finishCutout(source);
    matteStats.set(rel, { source: rel, ...finished.stats });
    img = await loadImage(finished.buffer);
  } else {
    img = await loadImage(path.join(ROOT, rel));
  }
  imageCache.set(key, img);
  return img;
}

function hexToRgb(hex) {
  const h = String(hex || '#ffffff').replace('#', '');
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}

function drawPlateLayer(ctx, layer, W, H) {
  const img = imageCache.get(layer.src);
  if (!img) throw new Error(`Plate fehlt: ${layer.src}`);
  ctx.drawImage(img, 0, 0, W, H);
}

function drawImageLayer(ctx, layer, W, H) {
  const img = imageCache.get(layer.src);
  if (!img) return;
  const r = layer.rect || { x: 0, y: 0, w: 1, h: 1 };
  ctx.save();
  coverDraw(ctx, img, r.x * W, r.y * H, r.w * W, r.h * H, layer.focus || [0.5, 0.5], layer.zoom || 1);
  ctx.restore();
}

function drawCutoutGeometry(ctx, img, layer, { dw, dh, cx, cy }) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(((layer.rotate || 0) * Math.PI) / 180);
  ctx.scale(layer.mirror ? -1 : 1, 1);
  ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  ctx.restore();
}

function drawCutoutLayer(ctx, layer, W, H) {
  const img = layer.matteFinish === false
    ? imageCache.get(layer.src)
    : imageCache.get(matteKey(layer.src)) || imageCache.get(layer.src);
  if (!img) return;
  const geometry = cutoutBox(img, layer, W, H);
  const { bx, by, boxW, boxH, dw, dh, cx, cy } = geometry;
  const edgeConfig = edgeBlendConfig(layer);

  // Freeze the already-composited lower layers before this actor is painted.
  // The edge pass samples this backdrop, never the cutout or its shadow.
  let backdrop = null;
  if (edgeConfig) {
    backdrop = createCanvas(W, H);
    backdrop.getContext('2d').drawImage(ctx.canvas, 0, 0);
  }

  let source = img;
  if (layer.tint) {
    const tmp = createCanvas(img.width, img.height);
    const tc = tmp.getContext('2d');
    tc.drawImage(img, 0, 0);
    const rgb = hexToRgb(layer.tint);
    tc.globalCompositeOperation = 'source-atop';
    tc.fillStyle = `rgba(${rgb.r},${rgb.g},${rgb.b},${layer.tintAlpha ?? 0.14})`;
    tc.fillRect(0, 0, img.width, img.height);
    tc.globalCompositeOperation = 'source-over';
    source = tmp;
  }

  ctx.save();
  ctx.globalAlpha = layer.opacity ?? 1;
  ctx.globalCompositeOperation = layer.blend || 'source-over';
  if (layer.shadow !== false) {
    ctx.shadowColor = layer.shadowColor || 'rgba(0,0,0,0.72)';
    ctx.shadowBlur = layer.shadowBlur ?? 28;
    ctx.shadowOffsetY = layer.shadowOffsetY ?? 10;
  }
  drawCutoutGeometry(ctx, source, layer, geometry);
  ctx.restore();

  // A soft contact shadow anchors the actor to the floor.
  if (layer.floorShadow !== false) {
    const sy = by + boxH - 8;
    const g = ctx.createRadialGradient(cx, sy, 4, cx, sy, dw * 0.62);
    g.addColorStop(0, 'rgba(0,0,0,0.55)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = g;
    ctx.fillRect(cx - dw * 0.7, sy - dw * 0.2, dw * 1.4, dw * 0.4);
    ctx.restore();
  }

  // Draw the backdrop texture back through the feathered alpha band. The mask
  // is the cutout's own alpha at output resolution, so the band scales with the
  // drawn size and does not alter fully opaque or fully transparent pixels.
  if (edgeConfig && backdrop) {
    const maskCanvas = createCanvas(W, H);
    drawCutoutGeometry(maskCanvas.getContext('2d'), img, layer, geometry);
    const maskData = maskCanvas.getContext('2d').getImageData(0, 0, W, H).data;
    const backdropData = backdrop.getContext('2d').getImageData(0, 0, W, H).data;
    const texture = buildEdgeTexture({ backdropData, maskData, width: W, height: H, config: edgeConfig });
    if (texture) {
      ctx.save();
      ctx.globalAlpha = (layer.opacity ?? 1) * edgeConfig.strength;
      ctx.globalCompositeOperation = edgeConfig.mode;
      ctx.drawImage(texture.canvas, 0, 0);
      ctx.restore();
    }
  }
}

function drawSilhouetteLayer(ctx, layer, W, H) {
  // A silhouette is a cutout with a solid alpha fill; keeping it a separate
  // layer type makes the intent explicit in the contract and in QA.
  drawCutoutLayer(ctx, {
    ...layer,
    // A silhouette is a graphic shape, not a textured actor; only opt in
    // explicitly if a silhouette ever needs the edge blend.
    edgeBlend: layer.edgeBlend ?? false,
    tint: layer.color || '#05080f',
    tintAlpha: 1,
    shadow: false,
    floorShadow: false,
    opacity: layer.opacity ?? 0.82,
  }, W, H);
}

function drawPropLayer(ctx, layer, W, H) {
  const r = layer.rect || { x: 0.1, y: 0.7, w: 0.16, h: 0.16 };
  const x = r.x * W;
  const y = r.y * H;
  const w = r.w * W;
  const h = r.h * H;
  const kind = layer.kind || layer.prop || 'note';
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(((layer.rotate || 0) * Math.PI) / 180);
  ctx.translate(-cx, -cy);
  if (kind === 'note') {
    ctx.shadowColor = 'rgba(0,0,0,0.42)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = layer.paper || '#f5c542';
    rr(ctx, x, y, w, h, 3);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(30,24,8,0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = 'rgba(30,24,8,0.16)';
    ctx.beginPath();
    ctx.moveTo(x + w - w * 0.2, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + h * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = layer.ink || '#1a160c';
    ctx.font = `${Math.max(12, Math.round(h * 0.22))}px BarlowSemi`;
    const text = String(layer.text || 'MERKEN');
    const lines = text.split('\n');
    lines.forEach((line, i) => ctx.fillText(line, x + 12, y + h * 0.55 + i * h * 0.28));
  } else if (kind === 'mug') {
    ctx.fillStyle = layer.color || '#e7ddc7';
    ctx.strokeStyle = 'rgba(20,16,10,0.5)';
    ctx.lineWidth = 2;
    rr(ctx, x, y + h * 0.22, w * 0.76, h * 0.7, Math.max(3, w * 0.08));
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + w * 0.78, y + h * 0.54, w * 0.18, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(32,25,16,0.35)';
    ctx.beginPath();
    ctx.ellipse(x + w * 0.38, y + h * 0.24, w * 0.34, h * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(240,230,210,0.32)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x + w * (0.3 + i * 0.13), y + h * 0.18);
      ctx.quadraticCurveTo(x + w * (0.24 + i * 0.13), y + h * 0.08, x + w * (0.31 + i * 0.13), y - h * 0.02);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = 'rgba(244,239,227,0.9)';
    ctx.font = '12px Mono';
    ctx.fillText(`PROP: ${kind}`, x, y);
  }
  ctx.restore();
}

function drawCameraLayer(ctx, layer, W, H) {
  const mode = layer.mode || CAMERA_MODES[layer.angle] || 'neutral';
  const strength = Math.max(0, Math.min(1, layer.strength ?? 0.6));
  const lineColor = layer.lineColor || PALETTE.shinon;
  const dark = layer.color || '#02070d';
  const vp = {
    x: (layer.vanishX ?? 0.5) * W,
    y: (layer.vanishY ?? (mode === 'high' ? 0.44 : 0.34)) * H,
  };
  ctx.save();
  if (mode === 'low') {
    // Low angle: a physical foreground desk/floor edge and lines that
    // converge above the subject. This is composition, not a label.
    const band = H * (layer.band ?? 0.14) * strength;
    const top = H - band;
    const lip = top + band * 0.2;
    const g = ctx.createLinearGradient(0, top, 0, H);
    g.addColorStop(0, rgba(dark, 0.2));
    g.addColorStop(0.18, rgba(dark, 0.82));
    g.addColorStop(1, rgba(dark, 0.99));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, lip);
    ctx.quadraticCurveTo(W * 0.5, top - band * 0.1, W, lip);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();
    // The lit lip is the physical desk edge; the dark mass below is the
    // foreground face of the desk. Both are part of the composition.
    ctx.fillStyle = rgba(dark, 0.92);
    ctx.fillRect(0, lip, W, H - lip);
    ctx.strokeStyle = rgba(lineColor, 0.78);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, lip);
    ctx.quadraticCurveTo(W * 0.5, top - band * 0.1, W, lip);
    ctx.stroke();
    ctx.strokeStyle = rgba(lineColor, 0.4);
    ctx.lineWidth = 1;
    for (const sx of [0.08, 0.22, 0.5, 0.78, 0.92]) {
      ctx.beginPath();
      ctx.moveTo(W * sx, H);
      ctx.lineTo(vp.x, vp.y);
      ctx.stroke();
    }
    // A second foreground lip sells the eye-level below the desk.
    ctx.fillStyle = rgba(dark, 0.5);
    ctx.fillRect(0, H - H * 0.025 * strength, W, H * 0.025 * strength);
    if (layer.pillar) {
      const side = layer.pillarSide || 'right';
      const pw = W * (layer.pillarWidth ?? 0.09);
      const px = side === 'left' ? 0 : W - pw;
      const inner = side === 'left' ? pw : W - pw;
      const topY = H * (layer.pillarTop ?? 0.58);
      ctx.fillStyle = rgba(dark, 0.78);
      ctx.beginPath();
      ctx.moveTo(px, topY);
      ctx.lineTo(inner, topY + H * 0.04);
      ctx.lineTo(inner - (side === 'left' ? -1 : 1) * pw * 0.22, H);
      ctx.lineTo(px, H);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rgba(lineColor, 0.3);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(inner, topY + H * 0.04);
      ctx.lineTo(inner - (side === 'left' ? -1 : 1) * pw * 0.22, H);
      ctx.stroke();
    }
  } else if (mode === 'high') {
    // High angle: a floor plane with converging depth lines and a low
    // horizon. It sits behind the actor, so the floor reads under him.
    const planeTop = H * (0.62 - strength * 0.05);
    ctx.fillStyle = rgba(dark, 0.18 * strength);
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, planeTop);
    ctx.lineTo(W, planeTop);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba(lineColor, 0.2);
    ctx.lineWidth = 1;
    for (const sx of [0.06, 0.2, 0.38, 0.5, 0.62, 0.8, 0.94]) {
      ctx.beginPath();
      ctx.moveTo(W * sx, H);
      ctx.lineTo(vp.x, vp.y);
      ctx.stroke();
    }
    for (const sy of [0.72, 0.82, 0.92]) {
      ctx.beginPath();
      ctx.moveTo(0, H * sy);
      ctx.lineTo(W, H * sy);
      ctx.stroke();
    }
    ctx.strokeStyle = rgba(lineColor, 0.34);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, planeTop);
    ctx.lineTo(W, planeTop);
    ctx.stroke();
  } else if (mode === 'side') {
    // Side angle: a foreground pillar/monitor edge and a vanishing point
    // pushed off the central axis. The slab occludes the edge of the frame.
    const side = layer.side || 'left';
    const edge = W * (0.055 + strength * 0.04);
    const inner = side === 'left' ? edge : W - edge;
    const outer = side === 'left' ? 0 : W;
    ctx.fillStyle = rgba(dark, 0.74);
    ctx.beginPath();
    ctx.moveTo(outer, 0);
    ctx.lineTo(inner, 0);
    ctx.lineTo(inner - (side === 'left' ? 1 : -1) * edge * 0.36, H);
    ctx.lineTo(outer, H);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba(lineColor, 0.34);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(inner, 0);
    ctx.lineTo(inner - (side === 'left' ? 1 : -1) * edge * 0.36, H);
    ctx.stroke();
    ctx.strokeStyle = rgba(lineColor, 0.15);
    ctx.lineWidth = 1;
    for (const sy of [0.16, 0.36, 0.58, 0.8]) {
      ctx.beginPath();
      ctx.moveTo(inner, H * sy);
      ctx.lineTo(vp.x, vp.y);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawTerminalLayer(ctx, layer, W, H) {
  const r = layer.rect || { x: 0.08, y: 0.12, w: 0.84, h: 0.7 };
  const x = r.x * W;
  const y = r.y * H;
  const w = r.w * W;
  const h = r.h * H;
  const accent = layer.color || PALETTE.shinon;
  const alert = layer.alert ? PALETTE.danger : accent;
  const compact = layer.compact === true;
  const headerH = compact ? 38 : 52;
  ctx.save();
  ctx.shadowColor = rgba(accent, 0.28);
  ctx.shadowBlur = 36;
  ctx.fillStyle = 'rgba(2,7,13,0.94)';
  ctx.strokeStyle = rgba(accent, 0.58);
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.shadowColor = 'transparent';

  ctx.fillStyle = rgba(accent, 0.12);
  ctx.fillRect(x + 1, y + 1, w - 2, headerH);
  ctx.strokeStyle = rgba(accent, 0.28);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 1, y + headerH + 1);
  ctx.lineTo(x + w - 1, y + headerH + 1);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = `${compact ? 11 : 14}px Mono`;
  ctx.fillStyle = accent;
  ctx.fillText(String(layer.title || 'TERMINAL').toUpperCase(), x + (compact ? 12 : 24), y + (compact ? 23 : 32));
  if (!compact) {
    ctx.textAlign = 'right';
    ctx.fillStyle = rgba(accent, 0.55);
    ctx.fillText('SESSION / 001', x + w - 24, y + 32);
    ctx.textAlign = 'left';
  }

  if (layer.mode === 'tasks') {
    const tasks = layer.tasks || [];
    const top = y + 88;
    const rowH = Math.min(74, (h - 120) / Math.max(tasks.length, 1));
    tasks.forEach((task, i) => {
      const ty = top + i * rowH;
      const tone = task.status === 'blocked' ? PALETTE.danger : task.status === 'done' ? PALETTE.green : accent;
      ctx.fillStyle = 'rgba(255,255,255,0.025)';
      rr(ctx, x + 24, ty, w - 48, rowH - 12, 4);
      ctx.fill();
      ctx.fillStyle = tone;
      ctx.fillRect(x + 24, ty, 3, rowH - 12);
      ctx.font = '12px Mono';
      ctx.fillStyle = rgba(tone, 0.8);
      ctx.fillText(`${task.id || `T-${String(i + 1).padStart(2, '0')}`} / ${String(task.status || 'queued').toUpperCase()}`, x + 44, ty + 20);
      ctx.font = '18px BarlowMed';
      ctx.fillStyle = 'rgba(244,239,227,0.92)';
      ctx.fillText(task.label || '', x + 44, ty + 45);
      if (i < tasks.length - 1) {
        ctx.strokeStyle = rgba(accent, 0.22);
        ctx.beginPath();
        ctx.moveTo(x + 36, ty + rowH - 14);
        ctx.lineTo(x + 36, ty + rowH);
        ctx.stroke();
      }
    });
  } else if (layer.big) {
    const size = Math.min(76, (w - 60) / Math.max(String(layer.big).length * 0.62, 1));
    ctx.font = `${size}px BarlowCond`;
    ctx.fillStyle = alert;
    ctx.shadowColor = alert;
    ctx.shadowBlur = 28;
    ctx.fillText(String(layer.big), x + 32, y + h * 0.54);
    ctx.shadowColor = 'transparent';
    ctx.font = '14px Mono';
    ctx.fillStyle = rgba(accent, 0.6);
    ctx.fillText(layer.sub || 'AWAITING INPUT', x + 34, y + h * 0.62);
  } else {
    const lines = layer.lines || [];
    const fontSize = compact ? 13 : lines.length > 7 ? 15 : lines.length > 4 ? 17 : 19;
    ctx.font = `${fontSize}px Mono`;
    lines.forEach((line, i) => {
      const text = typeof line === 'string' ? line : line.text;
      const tone = typeof line === 'string' ? accent : line.tone === 'alert' ? PALETTE.danger : line.tone === 'vannon' ? PALETTE.vannon : line.tone === 'shinon' ? PALETTE.shinon : accent;
      ctx.fillStyle = rgba(tone, 0.94);
      ctx.fillText(String(text), x + (compact ? 12 : 28), y + (compact ? 60 : 92) + i * (fontSize * 1.62));
    });
  }

  // Scanlines and a cursor sell the screen as a physical object.
  ctx.globalAlpha = 0.10;
  ctx.strokeStyle = accent;
  for (let sy = y + headerH + 6; sy < y + h - 8; sy += 5) {
    ctx.beginPath();
    ctx.moveTo(x + 8, sy);
    ctx.lineTo(x + w - 8, sy);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (layer.cursor !== false) {
    ctx.fillStyle = alert;
    const cursorY = layer.mode === 'tasks' ? y + h - 28 : y + (compact ? 60 : 92) + ((layer.lines || []).length) * 31;
    ctx.fillRect(x + (compact ? 12 : 28), cursorY, compact ? 7 : 10, compact ? 14 : 20);
  }
  ctx.restore();
}

function drawRadialGlow(ctx, layer, W, H) {
  const x = (layer.x ?? 0.5) * W;
  const y = (layer.y ?? 0.5) * H;
  const radius = (layer.radius ?? 0.5) * Math.max(W, H);
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, rgba(layer.color || PALETTE.shinon, layer.alpha ?? 0.22));
  g.addColorStop(0.5, rgba(layer.color || PALETTE.shinon, (layer.alpha ?? 0.22) * 0.35));
  g.addColorStop(1, rgba(layer.color || PALETTE.shinon, 0));
  ctx.save();
  ctx.globalCompositeOperation = layer.blend || 'screen';
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

function drawLinearLayer(ctx, layer, W, H) {
  const x0 = (layer.x0 ?? 0) * W;
  const y0 = (layer.y0 ?? 0) * H;
  const x1 = (layer.x1 ?? 1) * W;
  const y1 = (layer.y1 ?? 1) * H;
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const stop of layer.stops || [{ at: 0, color: layer.color || '#000000', alpha: 0 }, { at: 1, color: layer.color || '#000000', alpha: 1 }]) {
    g.addColorStop(stop.at, rgba(stop.color || layer.color || '#000000', stop.alpha ?? 0.2));
  }
  ctx.save();
  ctx.globalCompositeOperation = layer.blend || 'source-over';
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

function drawRain(ctx, layer, W, H) {
  const rng = mulberry32(hashString(`v2-rain:${layer.seed || 'workshop'}`));
  const strength = layer.strength ?? 0.4;
  ctx.save();
  ctx.strokeStyle = `rgba(190,225,255,${0.20 * strength})`;
  for (let i = 0; i < 160 * strength; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const len = 12 + rng() * 34;
    ctx.globalAlpha = 0.25 + rng() * 0.55;
    ctx.lineWidth = 0.5 + rng() * 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - len * 0.16, y + len);
    ctx.stroke();
  }
  ctx.restore();
}

function drawScanlines(ctx, layer, W, H) {
  ctx.save();
  ctx.globalAlpha = layer.alpha ?? 0.08;
  ctx.fillStyle = layer.color || PALETTE.shinon;
  for (let y = 0; y < H; y += layer.step || 6) ctx.fillRect(0, y, W, 1);
  ctx.restore();
}

function drawVignette(ctx, layer, W, H) {
  const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.24, W / 2, H / 2, Math.hypot(W, H) * 0.64);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${layer.strength ?? 0.48})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function drawGrain(ctx, layer, W, H) {
  const rng = mulberry32(hashString(`v2-grain:${layer.seed || 'scene'}`));
  const tile = createCanvas(180, 240);
  const tc = tile.getContext('2d');
  const data = tc.createImageData(180, 240);
  for (let i = 0; i < 180 * 240; i++) {
    const v = 130 + Math.floor(rng() * 120);
    data.data[i * 4] = v;
    data.data[i * 4 + 1] = v;
    data.data[i * 4 + 2] = v;
    data.data[i * 4 + 3] = Math.floor(rng() * 30);
  }
  tc.putImageData(data, 0, 0);
  ctx.save();
  ctx.globalAlpha = 0.34 * (layer.strength ?? 0.18);
  ctx.fillStyle = ctx.createPattern(tile, 'repeat');
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

function drawDiagramLayer(ctx, layer, W, H) {
  const r = layer.rect || { x: 0.08, y: 0.28, w: 0.84, h: 0.54 };
  const x = r.x * W;
  const y = r.y * H;
  const w = r.w * W;
  const h = r.h * H;
  const accent = layer.color || PALETTE.shinon;
  const nodes = (layer.nodes || []).map((n) => ({
    ...n,
    px: x + (n.x ?? 0) * w,
    py: y + (n.y ?? 0) * h,
    pw: (n.w ?? 0.28) * w,
    ph: (n.h ?? 0.2) * h,
  }));
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const statusColor = (status) => status === 'blocked' ? PALETTE.danger : status === 'done' ? PALETTE.green : status === 'active' ? accent : 'rgba(150,180,205,0.7)';
  const center = (n) => ({ x: n.px + n.pw / 2, y: n.py + n.ph / 2 });
  ctx.save();
  ctx.fillStyle = 'rgba(2,7,13,0.72)';
  rr(ctx, x, y, w, h, 6);
  ctx.fill();
  ctx.strokeStyle = rgba(accent, 0.24);
  ctx.lineWidth = 1;
  ctx.stroke();
  // A faint grid makes the diagram read as a constructed system.
  ctx.globalAlpha = 0.12;
  ctx.strokeStyle = accent;
  for (let gx = x + 12; gx < x + w; gx += 26) {
    ctx.beginPath(); ctx.moveTo(gx, y + 8); ctx.lineTo(gx, y + h - 8); ctx.stroke();
  }
  for (let gy = y + 12; gy < y + h; gy += 26) {
    ctx.beginPath(); ctx.moveTo(x + 8, gy); ctx.lineTo(x + w - 8, gy); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const edge of layer.edges || []) {
    const a = byId.get(edge.from);
    const b = byId.get(edge.to);
    if (!a || !b) continue;
    const ca = center(a);
    const cb = center(b);
    const blocked = edge.status === 'blocked';
    ctx.strokeStyle = blocked ? rgba(PALETTE.danger, 0.8) : rgba(accent, 0.52);
    ctx.lineWidth = blocked ? 2 : 1.5;
    ctx.setLineDash(blocked ? [7, 6] : []);
    ctx.beginPath();
    ctx.moveTo(ca.x, ca.y);
    ctx.lineTo(cb.x, cb.y);
    ctx.stroke();
    ctx.setLineDash([]);
    const angle = Math.atan2(cb.y - ca.y, cb.x - ca.x);
    ctx.fillStyle = blocked ? rgba(PALETTE.danger, 0.9) : rgba(accent, 0.7);
    ctx.beginPath();
    ctx.moveTo(cb.x, cb.y);
    ctx.lineTo(cb.x - Math.cos(angle - 0.45) * 11, cb.y - Math.sin(angle - 0.45) * 11);
    ctx.lineTo(cb.x - Math.cos(angle + 0.45) * 11, cb.y - Math.sin(angle + 0.45) * 11);
    ctx.closePath();
    ctx.fill();
  }
  for (const n of nodes) {
    const tone = statusColor(n.status);
    ctx.fillStyle = 'rgba(6,15,24,0.94)';
    ctx.strokeStyle = rgba(tone, 0.75);
    ctx.lineWidth = n.status === 'active' || n.status === 'blocked' ? 2 : 1;
    rr(ctx, n.px, n.py, n.pw, n.ph, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = tone;
    ctx.fillRect(n.px, n.py, 3, n.ph);
    ctx.font = '10px Mono';
    ctx.fillStyle = rgba(tone, 0.9);
    ctx.fillText(`${n.id} / ${String(n.status || 'queued').toUpperCase()}`, n.px + 12, n.py + 19);
    const words = String(n.label || '').split(' ');
    const lines = [];
    let line = '';
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > n.pw - 24 && line) { lines.push(line); line = word; } else line = test;
    }
    if (line) lines.push(line);
    ctx.font = '15px BarlowMed';
    ctx.fillStyle = 'rgba(244,239,227,0.94)';
    lines.slice(0, 2).forEach((l, i) => ctx.fillText(l, n.px + 12, n.py + 42 + i * 18));
    if (n.status === 'active') {
      ctx.fillStyle = rgba(accent, 0.22);
      ctx.fillRect(n.px + 12, n.py + n.ph - 14, n.pw - 24, 4);
      ctx.fillStyle = accent;
      ctx.fillRect(n.px + 12, n.py + n.ph - 14, (n.pw - 24) * 0.46, 4);
    }
  }
  if (layer.note) {
    ctx.font = '11px Mono';
    ctx.fillStyle = rgba(accent, 0.6);
    ctx.fillText(layer.note, x + 14, y + h - 12);
  }
  ctx.restore();
}

const layerList = (panelOrLayers) => Array.isArray(panelOrLayers) ? panelOrLayers : (panelOrLayers?.layers || []);

export async function preloadLayers(panelOrLayers) {
  for (const layer of layerList(panelOrLayers)) {
    if ((layer.type === 'cutout' || layer.type === 'silhouette') && layer.src) {
      await image(layer.src, { matte: layer.matteFinish !== false });
    } else if ((layer.type === 'plate' || layer.type === 'image') && layer.src) {
      await image(layer.src);
    }
    if (layer.type === 'effect') {
      const src = effectSource(layer);
      if (src) await image(src);
    }
  }
}

export const SCENE_LABEL_BOX = { x: 28, y: 28, w: 520, h: 42 };

/* Layout ist Geometrie, nicht Geschmack. Die Zeichenfunktionen und der
   Geometrie-Recorder (layoutPanel) benutzen dieselben Helfer, damit der Guard
   genau das prüft, was der Renderer wirklich malt. */

function dialoguePlacements(ctx, lines, W, H) {
  if (!lines?.length) return [];
  if (lines.length === 1 && lines[0].text.length > 80) {
    const m = bubbleMetrics(ctx, lines[0], 850);
    return [{ line: lines[0], x: (W - m.w) / 2, y: H - m.h - 62, m }];
  }
  const left = lines.filter((l) => l.side === 'left');
  const right = lines.filter((l) => l.side !== 'left');
  const sides = Number(left.length > 0) + Number(right.length > 0);
  const halfCell = Math.floor((W - 84 - 24) / Math.max(sides, 1));
  const maxW = Math.min(lines.length > 2 ? 470 : 510, halfCell);
  const out = [];
  const place = (arr, side) => {
    let y = H - 54;
    for (let i = arr.length - 1; i >= 0; i--) {
      const m = bubbleMetrics(ctx, arr[i], maxW);
      y -= m.h;
      out.push({ line: arr[i], x: side === 'left' ? 42 : W - m.w - 42, y, m });
      y -= 10;
    }
  };
  place(left, 'left');
  place(right, 'right');
  return out;
}

function captionBox(ctx, data, W, H) {
  const size = 22;
  ctx.font = `${size}px BarlowItalic`;
  const lines = wrap(ctx, data.text, 700);
  const pad = 20;
  const lineH = size * 1.4;
  const h = pad * 2 + lines.length * lineH;
  const x = 42;
  const y = data.pos === 'bottom' ? H - h - 48 : 92;
  return { x, y, w: 760, h, lines, size, pad, lineH };
}

function coverLayout(ctx, layer, W, H) {
  const text = String(layer.data?.text || '').trim();
  if (!text) return [];
  const scale = W / 1080;
  const items = [];
  const push = (subtype, value, x, y, size, font) => {
    ctx.font = `${size}px ${font}`;
    items.push({ subtype, text: value, x, y, size, font, w: ctx.measureText(value).width });
  };
  if (layer.subtype === 'cover-kicker') {
    push(layer.subtype, text.toUpperCase(), W * 0.055, H * 0.058, Math.round(17 * scale), 'BarlowSemi');
  } else if (layer.subtype === 'cover-title') {
    const size = Math.round(78 * scale);
    ctx.font = `${size}px BarlowCond`;
    wrap(ctx, text, W * 0.88).slice(0, 3).forEach((line, i) => push(layer.subtype, line, W * 0.055, H * 0.12 + i * size * 1.03, size, 'BarlowCond'));
  } else if (layer.subtype === 'cover-subtitle') {
    const size = Math.round(25 * scale);
    ctx.font = `${size}px Barlow`;
    wrap(ctx, text, W * 0.62).slice(0, 2).forEach((line, i) => push(layer.subtype, line, W * 0.055, H * 0.905 + i * 34 * scale, size, 'Barlow'));
  } else if (layer.subtype === 'cover-tagline') {
    push(layer.subtype, text, W * 0.055, H * 0.315, Math.round(19 * scale), 'BarlowItalic');
  } else if (layer.subtype === 'cover-credits') {
    push(layer.subtype, text.toUpperCase(), W * 0.055, H * 0.955, Math.round(13 * scale), 'Mono');
  }
  return items;
}

export function applyLayers(ctx, panelOrLayers, W, H) {
  const order = [...layerList(panelOrLayers)].sort((a, b) => (a.z ?? 0) - (b.z ?? 0));
  for (const layer of order) {
    // V1 overlays are explicitly baked into the plate. They remain in the plan
    // as metadata, but the renderer must not draw them twice.
    if (layer.render === false) continue;
    ctx.save();
    ctx.globalAlpha = layer.opacity ?? 1;
    ctx.globalCompositeOperation = layer.blend || 'source-over';
    switch (layer.type) {
      case 'plate': drawPlateLayer(ctx, layer, W, H); break;
      case 'image': drawImageLayer(ctx, layer, W, H); break;
      case 'cutout': drawCutoutLayer(ctx, layer, W, H); break;
      case 'silhouette': drawSilhouetteLayer(ctx, layer, W, H); break;
      case 'camera': drawCameraLayer(ctx, layer, W, H); break;
      case 'terminal': drawTerminalLayer(ctx, layer, W, H); break;
      case 'diagram': drawDiagramLayer(ctx, layer, W, H); break;
      case 'prop': drawPropLayer(ctx, layer, W, H); break;
      case 'glow': drawRadialGlow(ctx, layer, W, H); break;
      case 'linear': drawLinearLayer(ctx, layer, W, H); break;
      case 'rain': drawRain(ctx, layer, W, H); break;
      case 'scanlines': drawScanlines(ctx, layer, W, H); break;
      case 'vignette': drawVignette(ctx, layer, W, H); break;
      case 'grain': drawGrain(ctx, layer, W, H); break;
      case 'effect': drawEffect(ctx, layer, W, H, imageCache.get(effectSource(layer))); break;
      case 'text': drawTextLayer(ctx, layer, W, H); break;
      case 'shade': drawShade(ctx, { x: 0, y: 0, w: W, h: H }, layer.alpha ?? 0.45, layer.color); break;
      case 'overlay': throw new Error('Overlay-Layer ist nur als baked Metadata erlaubt');
      default: throw new Error(`Unbekannter Layer-Typ: ${layer.type}`);
    }
    ctx.restore();
  }
}

/* --------------------------------------------------------------- text */

function drawSceneLabel(ctx, data) {
  const s = data;
  if (!s) return;
  const box = SCENE_LABEL_BOX;
  ctx.save();
  ctx.fillStyle = 'rgba(3,8,14,0.74)';
  rr(ctx, box.x, box.y, box.w, box.h, 4);
  ctx.fill();
  ctx.fillStyle = PALETTE.shinon;
  ctx.fillRect(box.x, box.y, 3, box.h);
  ctx.font = '13px BarlowSemi';
  ctx.fillStyle = PALETTE.shinon;
  ctx.fillText(`SCENE ${s.id} / ${s.time} / ${s.location}`, box.x + 16, box.y + 27);
  ctx.restore();
}

const SPEAKER_STYLE = {
  vannon: { label: 'VANNON', accent: PALETTE.vannon, fill: '#f7f3e9', ink: '#0b1018', border: PALETTE.ink, size: 23, font: 'Barlow' },
  shinon: { label: 'SHINON / TERMINAL', accent: PALETTE.shinon, fill: 'rgba(3,9,17,0.96)', ink: '#e5edf7', border: PALETTE.shinon, size: 20, font: 'Mono' },
  lhytaria: { label: 'LHYTARIA', accent: '#c7d2fe', fill: '#f2effd', ink: '#121020', border: '#2a2748', size: 21, font: 'Barlow' },
  lillith: { label: 'LILLITH', accent: '#e879f9', fill: '#f8eefb', ink: '#1d0b1a', border: '#4a1b3f', size: 21, font: 'Barlow' },
};
function speakerStyle(id) {
  return SPEAKER_STYLE[id] || SPEAKER_STYLE.vannon;
}

function bubbleMetrics(ctx, line, maxW) {
  const style = speakerStyle(line.speaker);
  const size = style.size;
  const font = style.font;
  const padX = 22;
  const padTop = 16;
  const labelH = 18;
  const padBottom = 16;
  const lineH = size * 1.34;
  ctx.font = `${size}px ${font}`;
  const lines = wrap(ctx, line.text, maxW - padX * 2);
  return { w: maxW, h: padTop + labelH + lines.length * lineH + padBottom, lines, size, font, lineH, padX, padTop, labelH, style };
}

function fillIsDark(fill) {
  const value = String(fill || '').trim();
  const hex = value.startsWith('#') ? value.slice(1) : null;
  if (hex) {
    const full = hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex;
    const r = parseInt(full.slice(0, 2), 16);
    const g = parseInt(full.slice(2, 4), 16);
    const b = parseInt(full.slice(4, 6), 16);
    return (r * 0.299 + g * 0.587 + b * 0.114) < 96;
  }
  const match = value.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (!match) return false;
  const [, r, g, b] = match.map(Number);
  return (r * 0.299 + g * 0.587 + b * 0.114) < 96;
}

function bubblePath(ctx, x, y, w, h) {
  const r = 13;
  const tailLeft = x + 36;
  const tailRight = x + 56;
  const tipX = x + 20;
  const tipY = y + h + 20;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(tailRight, y + h);
  ctx.lineTo(tipX, tipY);
  ctx.lineTo(tailLeft, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

function bubbleShade(ctx, x, y, w, h, fill, tailDrop = 24) {
  const dark = fillIsDark(fill);
  const gradient = ctx.createLinearGradient(0, y, 0, y + h);
  if (dark) {
    gradient.addColorStop(0, 'rgba(255,255,255,0.10)');
    gradient.addColorStop(0.32, 'rgba(255,255,255,0.035)');
    gradient.addColorStop(0.62, 'rgba(0,0,0,0)');
    gradient.addColorStop(1, 'rgba(0,0,0,0.20)');
  } else {
    gradient.addColorStop(0, 'rgba(255,255,255,0.36)');
    gradient.addColorStop(0.24, 'rgba(255,255,255,0.10)');
    gradient.addColorStop(0.58, 'rgba(0,0,0,0)');
    gradient.addColorStop(1, 'rgba(12,7,18,0.10)');
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(x, y, w, h + tailDrop);
}

function drawBubble(ctx, x, y, line, m) {
  const style = m.style || speakerStyle(line.speaker);
  const accent = style.accent;
  const fill = style.fill;
  const ink = style.ink;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.58)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = fill;
  ctx.strokeStyle = style.border;
  ctx.lineWidth = line.speaker === 'shinon' ? 2 : 3;
  ctx.lineJoin = 'round';
  bubblePath(ctx, x, y, m.w, m.h);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.save();
  bubblePath(ctx, x, y, m.w, m.h);
  ctx.clip();
  bubbleShade(ctx, x, y, m.w, m.h, fill);
  ctx.restore();
  bubblePath(ctx, x, y, m.w, m.h);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = '11px BarlowSemi';
  ctx.fillStyle = accent;
  ctx.fillText(style.label, x + m.padX, y + m.padTop + 11);
  ctx.font = `${m.size}px ${m.font}`;
  ctx.fillStyle = ink;
  m.lines.forEach((l, i) => ctx.fillText(l, x + m.padX, y + m.padTop + m.labelH + m.size + i * m.lineH));
  ctx.restore();
}

function drawDialogue(ctx, lines, W, H) {
  for (const place of dialoguePlacements(ctx, lines, W, H)) {
    drawBubble(ctx, place.x, place.y, place.line, place.m);
  }
}

function drawCaption(ctx, data, W, H) {
  if (!data?.text) return;
  ctx.save();
  const g = captionBox(ctx, data, W, H);
  ctx.fillStyle = 'rgba(3,8,14,0.84)';
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  rr(ctx, g.x, g.y, g.w, g.h, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.vannon;
  ctx.fillRect(g.x, g.y, 4, g.h);
  ctx.fillStyle = 'rgba(247,242,231,0.94)';
  g.lines.forEach((l, i) => ctx.fillText(l, g.x + g.pad, g.y + g.pad + g.size + i * g.lineH));
  ctx.restore();
}

function drawSfx(ctx, sfx, W, H) {
  for (const s of sfx || []) {
    ctx.save();
    const size = s.size || 56;
    ctx.font = `${size}px Bangers`;
    ctx.translate((s.x ?? 0.5) * W, (s.y ?? 0.3) * H);
    ctx.rotate(((s.rotate || 0) * Math.PI) / 180);
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 9;
    ctx.strokeText(String(s.text).toUpperCase(), 0, 0);
    ctx.fillStyle = s.color || PALETTE.vannon;
    ctx.shadowColor = s.color || PALETTE.vannon;
    ctx.shadowBlur = 22;
    ctx.fillText(String(s.text).toUpperCase(), 0, 0);
    ctx.restore();
  }
}

const COVER_FILL = {
  'cover-kicker': PALETTE.shinon,
  'cover-title': '#f4efe3',
  'cover-subtitle': 'rgba(244,239,227,0.86)',
  'cover-tagline': PALETTE.vannon,
  'cover-credits': 'rgba(244,239,227,0.6)',
};

function drawCoverText(ctx, layer, W, H) {
  const items = coverLayout(ctx, layer, W, H);
  if (!items.length) return;
  const scale = W / 1080;
  ctx.save();
  ctx.textAlign = 'left';
  ctx.shadowColor = 'rgba(0,0,0,0.72)';
  ctx.shadowBlur = 22 * scale;
  ctx.shadowOffsetY = 5 * scale;
  for (const item of items) {
    if (item.subtype === 'cover-kicker') {
      ctx.fillStyle = PALETTE.shinon;
      ctx.fillRect(item.x, item.y - 15 * scale, 56 * scale, 3 * scale);
    }
    ctx.font = `${item.size}px ${item.font}`;
    ctx.fillStyle = COVER_FILL[item.subtype] || '#f4efe3';
    ctx.fillText(item.text, item.x, item.y);
    if (item.subtype === 'cover-credits') {
      ctx.fillStyle = PALETTE.shinon;
      ctx.fillRect(W * 0.055, H * 0.965, 34 * scale, 2 * scale);
    }
  }
  ctx.restore();
}

function drawTextLayer(ctx, layer, W, H) {
  switch (layer.subtype) {
    case 'sceneLabel': drawSceneLabel(ctx, layer.data, W); break;
    case 'cover-kicker':
    case 'cover-title':
    case 'cover-subtitle':
    case 'cover-tagline':
    case 'cover-credits': drawCoverText(ctx, layer, W, H); break;
    case 'caption': drawCaption(ctx, layer.data, W, H); break;
    case 'dialogue': drawDialogue(ctx, layer.lines, W, H); break;
    case 'sfx': drawSfx(ctx, layer.sfx, W, H); break;
    default: throw new Error(`Unbekannter Text-Layer-Subtyp: ${layer.subtype}`);
  }
}

// Every visible part of a panel becomes a layer. The contract keeps the
// direction fields (emotion/acting/camera/composition); this compiler turns
// the actual drawing instructions into a serializable, panel-agnostic plan.
// A legacy V1 page can be supplied as a full-page `plate`. Its text/overlay
// data is still serialized as separate metadata layers, but marked as baked:
// the pixels are already in the plate and must not be painted twice.
export function compilePanelLayers(panel, { plate = null } = {}) {
  const baked = Boolean(plate);
  const layers = plate
    ? [{ id: 'plate', type: 'plate', src: plate, z: -1000, intent: 'V1-Rasterbasis; keine semantische Figur/kein semantischer Hintergrund' }]
    : [...(panel.layers || [])];
  const textLayer = (layer) => ({ ...layer, render: !baked, bakedIntoPlate: baked });
  let z = 1000;
  if (panel.sceneLabel) {
    layers.push(textLayer({ id: 'text-scene-label', type: 'text', subtype: 'sceneLabel', z: z++, data: panel.sceneLabel, intent: 'Scene-Label als Text-Layer' }));
  }
  if (panel.caption) {
    layers.push(textLayer({ id: 'text-caption', type: 'text', subtype: 'caption', z: z++, data: { text: panel.caption, pos: panel.captionPos || 'top' }, intent: 'Caption als Text-Layer' }));
  }
  if (panel.dialogue?.length) {
    layers.push(textLayer({ id: 'text-dialogue', type: 'text', subtype: 'dialogue', z: z++, lines: panel.dialogue, intent: 'Sprechblasen als Text-Layer' }));
  }
  for (const [i, sfx] of (panel.sfx || []).entries()) {
    layers.push(textLayer({ id: `text-sfx-${i + 1}`, type: 'text', subtype: 'sfx', z: z++, sfx: [sfx], intent: 'SFX als Text-Layer' }));
  }
  for (const [role, value] of [
    ['kicker', panel.kicker],
    ['title', Array.isArray(panel.title) ? panel.title.join(' ') : panel.title],
    ['subtitle', panel.subtitle],
    ['tagline', panel.tagline],
    ['credits', panel.credits],
  ]) {
    if (!value) continue;
    layers.push(textLayer({ id: `text-cover-${role}`, type: 'text', subtype: `cover-${role}`, z: z++, data: { text: value }, intent: `Cover-${role} als Text-Layer` }));
  }
  if (panel.overlay) {
    layers.push({ id: `overlay-${panel.overlay}`, type: 'overlay', subtype: panel.overlay, z: 950, render: false, bakedIntoPlate: baked, data: { overlay: panel.overlay }, intent: 'V1-Overlay; im Plate eingebrannt' });
  }
  for (const [kind, data] of [
    ['terminal', panel.terminal],
    ['ui', panel.ui],
    ['game', panel.game],
    ['seven', panel.seven],
    ['note', panel.note],
  ]) {
    if (!data) continue;
    layers.push({ id: `overlay-${kind}`, type: 'overlay', subtype: kind, z: 951, render: false, bakedIntoPlate: baked, data: { [kind]: data }, intent: `V1-${kind}-Overlay; im Plate eingebrannt` });
  }
  return layers;
}

export async function composeLayerPlan(layers, { width = 1080, height } = {}) {
  if (!Number.isFinite(height)) throw new Error('composeLayerPlan benötigt height');
  await preloadLayers(layers);
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, width, height);
  applyLayers(ctx, layers, width, height);
  return canvas;
}

export async function composePanel(panel, { width = 1080 } = {}) {
  const height = panel.height;
  if (!Number.isFinite(height)) throw new Error('composePanel benötigt height');
  if (!panel.cells?.length) {
    // A tear needs a page split; a single-layer page would drop it silently.
    if (panel.break) throw new Error(`${panel.id}: break auf einer Seite ohne Zellen`);
    return composeLayerPlan(compilePanelLayers(panel), { width, height });
  }
  // A manga page is a stack of clipped panels, not one poster. Each cell is
  // rendered on its own canvas at cell size and then placed in the page.
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(0, 0, width, height);
  for (const cell of panel.cells) {
    const r = cell.rect;
    const cw = Math.max(1, Math.round(r.w * width));
    const ch = Math.max(1, Math.round(r.h * height));
    const x = Math.round(r.x * width);
    const y = Math.round(r.y * height);
    const sub = await composeLayerPlan(compilePanelLayers({ ...cell, height: ch }), { width: cw, height: ch });
    ctx.save();
    rr(ctx, x, y, cw, ch, cell.radius ?? 2);
    ctx.clip();
    ctx.drawImage(sub, x, y);
    ctx.restore();
    // On a torn page the sheet has no frames: the tear is the only border.
    if (!panel.break && cell.border !== false) {
      ctx.save();
      ctx.strokeStyle = 'rgba(2,4,8,0.92)';
      ctx.lineWidth = 3;
      rr(ctx, x + 1.5, y + 1.5, cw - 3, ch - 3, cell.radius ?? 2);
      ctx.stroke();
      ctx.restore();
    }
  }
  // Both the pixels and the layout record come from this one dressing.
  const dressing = pageDressing(panel, { width, height });
  if (dressing?.rect) drawTornDivider(ctx, { ...dressing.rect, seed: dressing.seed });
  return canvas;
}

/* ------------------------------------------------------------- geometry */

// The renderer reports the boxes it draws. It never decides whether they are
// good. layout-guard.mjs judges the record; the build copies it into
// report.json so the proof can check it without re-rendering.
let castIndex = null;
function castVariantFor(src) {
  if (!castIndex) {
    castIndex = new Map();
    for (const character of loadCast().characters || []) {
      for (const variant of character.variants || []) {
        castIndex.set(path.basename(variant.file), { ...variant, characterId: character.id });
      }
    }
  }
  return castIndex.get(path.basename(src)) || null;
}

const round4 = (value) => Math.round(value * 10000) / 10000;
const boxOf = (x, y, w, h) => ({ x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) });

async function layoutSingle(panel, width) {
  const height = panel.height;
  if (!Number.isFinite(height)) throw new Error('layoutPanel benötigt height');
  const layers = compilePanelLayers(panel);
  await preloadLayers(layers);
  const ctx = createCanvas(8, 8).getContext('2d');
  const text = [];
  const actors = [];
  const plates = [];

  for (const layer of [...layers].sort((a, b) => (a.z ?? 0) - (b.z ?? 0))) {
    if (layer.render === false) continue;
    if (layer.type === 'cutout' || layer.type === 'silhouette') {
      const img = imageCache.get(matteKey(layer.src)) || imageCache.get(layer.src);
      if (!img) continue;
      const box = cutoutBox(img, layer, width, height);
      const variant = castVariantFor(layer.src);
      const face = variant?.anchors?.face;
      // The head is a fraction of the drawn height, not of the narrower side.
      const headRadius = variant?.framing === 'close' ? 0.17 : 0.07;
      const anchorX = layer.mirror && Array.isArray(face) ? 1 - face[0] : face?.[0];
      actors.push({
        src: layer.src,
        file: path.basename(layer.src),
        character: variant?.characterId || null,
        variant: variant?.id || null,
        slot: variant?.slot || null,
        rect: layer.rect || null,
        mirror: Boolean(layer.mirror),
        box: boxOf(box.dx, box.dy, box.dw, box.dh),
        source: { w: img.width, h: img.height },
        scale: round4(box.dw / img.width),
        face: Array.isArray(face)
          ? { x: Math.round(box.dx + anchorX * box.dw), y: Math.round(box.dy + face[1] * box.dh), r: Math.round(headRadius * box.dh) }
          : null,
      });
      continue;
    }
    if (layer.type === 'plate' || layer.type === 'image') {
      const img = imageCache.get(layer.src);
      if (!img) continue;
      const r = layer.rect || { x: 0, y: 0, w: 1, h: 1 };
      const bw = r.w * width;
      const bh = r.h * height;
      const ir = img.width / img.height;
      const tr = bw / bh;
      const zoom = layer.zoom || 1;
      const sw = ir > tr ? (img.height / zoom) * tr : img.width / zoom;
      // drawPlateLayer stretches to W x H; image layers crop like coverDraw.
      const scale = layer.type === 'plate' ? Math.max(width / img.width, height / img.height) : bw / sw;
      plates.push({
        src: layer.src,
        file: path.basename(layer.src),
        kind: layer.type,
        source: { w: img.width, h: img.height },
        box: boxOf(r.x * width, r.y * height, bw, bh),
        scale: round4(scale),
      });
      continue;
    }
    if (layer.type !== 'text') continue;
    if (layer.subtype === 'dialogue') {
      for (const place of dialoguePlacements(ctx, layer.lines || [], width, height)) {
        text.push({ kind: 'dialogue', speaker: place.line.speaker, box: boxOf(place.x, place.y, place.m.w, place.m.h + 20) });
      }
    } else if (layer.subtype === 'caption') {
      const g = captionBox(ctx, layer.data, width, height);
      text.push({ kind: 'caption', box: boxOf(g.x, g.y, g.w, g.h) });
    } else if (layer.subtype === 'sceneLabel') {
      text.push({ kind: 'sceneLabel', box: { ...SCENE_LABEL_BOX } });
    } else if (layer.subtype === 'sfx') {
      for (const s of layer.sfx || []) {
        const size = s.size || 56;
        ctx.font = `${size}px Bangers`;
        const w = ctx.measureText(String(s.text).toUpperCase()).width;
        text.push({ kind: 'sfx', approximate: true, box: boxOf((s.x ?? 0.5) * width - w / 2, (s.y ?? 0.3) * height - size, w, size * 1.2) });
      }
    } else if (String(layer.subtype).startsWith('cover-')) {
      for (const item of coverLayout(ctx, layer, width, height)) {
        text.push({ kind: item.subtype, box: boxOf(item.x, item.y - item.size, item.w, item.size * 1.2) });
      }
    }
  }
  return { format: LAYOUT_FORMAT, width, height, text, actors, plates };
}

// Page-level geometry. Cells are offset into page coordinates and carry their
// clip rect, so the guard can tell "cropped on purpose" from "head cut off".
export async function layoutPanel(panel, { width = 1080 } = {}) {
  const height = panel.height;
  if (!Number.isFinite(height)) throw new Error('layoutPanel benötigt height');
  if (!panel.cells?.length) {
    if (panel.break) throw new Error(`${panel.id}: break auf einer Seite ohne Zellen`);
    const single = await layoutSingle(panel, width);
    return { ...single, width, height };
  }
  const page = { format: LAYOUT_FORMAT, width, height, kind: panel.layoutKind || 'panels', cells: [], text: [], actors: [], plates: [] };
  if (panel.overlay) page.overlay = panel.overlay;
  if (Number.isFinite(panel.shade)) page.shade = panel.shade;
  const dressing = pageDressing(panel, { width, height });
  if (dressing) {
    page.break = {
      axis: dressing.axis, at: dressing.at, seed: dressing.seed,
      band: dressing.rect
        ? { x: Math.round(dressing.rect.x), y: Math.round(dressing.rect.y), w: Math.round(dressing.rect.w), h: Math.round(dressing.rect.h) }
        : null,
    };
  }
  for (const cell of panel.cells) {
    const r = cell.rect;
    const cw = Math.max(1, Math.round(r.w * width));
    const ch = Math.max(1, Math.round(r.h * height));
    const x = Math.round(r.x * width);
    const y = Math.round(r.y * height);
    const clip = { x, y, w: cw, h: ch };
    page.cells.push(clip);
    const sub = await layoutSingle({ ...cell, height: ch }, cw);
    for (const item of sub.text) page.text.push({ ...item, clip, box: { ...item.box, x: item.box.x + x, y: item.box.y + y } });
    for (const actor of sub.actors) {
      page.actors.push({
        ...actor,
        clip,
        box: { ...actor.box, x: actor.box.x + x, y: actor.box.y + y },
        face: actor.face ? { ...actor.face, x: actor.face.x + x, y: actor.face.y + y } : null,
      });
    }
    for (const plate of sub.plates) page.plates.push({ ...plate, x, y, clip });
  }
  return page;
}
