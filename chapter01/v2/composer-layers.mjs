// Rendering primitives and layer painters for the V2 composer. The composer
// keeps orchestration, text and layout; this module owns pixels and image caches.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { mulberry32, hashString } from './random.mjs';
import { cutoutBox } from './effects.mjs';
import { edgeBlendConfig, buildEdgeTexture } from './edge-blend.mjs';
import { finishCutout } from './matte-finish.mjs';
import { drawContactShadow } from './contact-shadow.mjs';
import { keyImage, glassMask, KEY_DEFAULTS } from './greenscreen.mjs';
import { ROOT } from '../../chapter.config.mjs';
import { isStoreId, resolveAsset } from './store-resolve.mjs';

// composer.mjs imports ROOT from here; chapter.config.mjs owns the value.
export { ROOT };
const require = createRequire(import.meta.url);
const { createCanvas, loadImage } = require('@napi-rs/canvas');

export const CAMERA_MODES = {
  'leicht erhöht': 'high',
  'leicht seitlich': 'side',
  Untersicht: 'low',
  'leicht tief': 'low',
};

export const PALETTE = {
  bg: '#05080f',
  paper: '#f4efe3',
  ink: '#070b12',
  vannon: '#ff9d2e',
  shinon: '#38bdf8',
  green: '#34d399',
  danger: '#ff3d5a',
  gold: '#f5c542',
};

export const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
export const rgba = (hex, a = 1) => {
  const h = String(hex).replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${a})`;
};

export function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function wrap(ctx, text, maxWidth) {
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

export const imageCache = new Map();
const matteStats = new Map();
const keyStats = new Map();
export const matteKey = (rel) => `matte:${rel}`;
export const keyedKey = (rel) => `key:${rel}`;
// A store layer carries an absolute cache path; a repo layer a relative one.
export const localPath = (rel) => (path.isAbsolute(rel) ? rel : path.join(ROOT, rel));
// A source name resolves in one order: absolute path, repo file, store id from
// the committed catalog. The third case is the migration: the bytes are gone
// from the repo, the name stays a store id and the catalog supplies a verified
// cache file. A name that matches none of the three is a hard error — never a
// silent fallback to a different image.
export async function sourcePath(rel) {
  if (path.isAbsolute(rel)) return rel;
  const local = path.join(ROOT, rel);
  if (fs.existsSync(local)) return local;
  if (isStoreId(rel)) return (await resolveAsset(rel)).file;
  throw new Error(`Quelle weder im Repo noch im Store: ${rel}`);
}
// The cache key a draw function must read for a given layer.
export const sourceKey = (layer) => (layer.key ? keyedKey(layer.src) : layer.src);

export function getMatteStats() {
  return [...matteStats.values()].sort((a, b) => a.source.localeCompare(b.source));
}

export function getKeyStats() {
  return [...keyStats.values()].sort((a, b) => a.source.localeCompare(b.source));
}

export async function image(rel, { matte = false, key = null } = {}) {
  const cacheKey = key ? keyedKey(rel) : matte ? matteKey(rel) : rel;
  if (imageCache.has(cacheKey)) return imageCache.get(cacheKey);
  let img;
  if (key) {
    const source = await fs.promises.readFile(await sourcePath(rel));
    const keyed = await keyImage(source, typeof key === 'object' ? { ...KEY_DEFAULTS, ...key } : KEY_DEFAULTS);
    keyStats.set(rel, { source: rel, width: keyed.width, height: keyed.height, keyedRatio: keyed.keyedRatio });
    img = await loadImage(keyed.buffer);
  } else if (matte) {
    const source = await fs.promises.readFile(await sourcePath(rel));
    const finished = await finishCutout(source);
    matteStats.set(rel, { source: rel, ...finished.stats });
    img = await loadImage(finished.buffer);
  } else {
    img = await loadImage(await sourcePath(rel));
  }
  imageCache.set(cacheKey, img);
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

export function drawPlateLayer(ctx, layer, W, H) {
  const img = imageCache.get(layer.src);
  if (!img) throw new Error(`Plate fehlt: ${layer.src}`);
  // A store interior plate is 2:3 like the page; an exterior plate is 3:2. A
  // stretch turns the street into a smear. `fit: cover` keeps one scale for
  // both axes, which is also the scale `layoutPanel` already reports for a
  // plate. Without the flag the old stretch behaviour stays byte-identical.
  if (layer.fit === 'cover') {
    coverDraw(ctx, img, 0, 0, W, H, layer.focus || [0.5, 0.5], layer.zoom || 1);
    return;
  }
  ctx.drawImage(img, 0, 0, W, H);
}

export function drawImageLayer(ctx, layer, W, H) {
  const img = imageCache.get(sourceKey(layer));
  if (!img) return;
  const r = layer.rect || { x: 0, y: 0, w: 1, h: 1 };
  ctx.save();
  // FX overlays (rain, sparks, speed lines) ride on this layer type. Without
  // opacity they would cover the page at full strength; the layer's alpha was
  // ignored before, so a transparent plate read as a solid one.
  ctx.globalAlpha = layer.opacity ?? 1;
  coverDraw(ctx, img, r.x * W, r.y * H, r.w * W, r.h * H, layer.focus || [0.5, 0.5], layer.zoom || 1);
  ctx.restore();
}

// An `opening` or a `prop` that ships as a greenscreen PNG is drawn from the
// keyed copy, never from the raw file. `crop` is the source box in fractions;
// `rect` is where it lands on the page. A prop that carries a place light gets
// its contact shadow first, so the shadow is under the object and not on it.
export function drawSourceLayer(ctx, layer, W, H) {
  const img = imageCache.get(sourceKey(layer));
  if (!img) return;
  const r = layer.rect || { x: 0, y: 0, w: 1, h: 1 };
  const x = r.x * W;
  const y = r.y * H;
  const w = r.w * W;
  const h = r.h * H;
  if (layer.storeRole === 'prop' && layer.light) {
    drawContactShadow(ctx, {
      cx: x + w / 2,
      floorY: (Number.isFinite(layer.floor) ? layer.floor * H : y + h),
      width: w,
      light: layer.light,
    });
  }
  const c = layer.crop;
  ctx.save();
  ctx.globalAlpha = layer.opacity ?? 1;
  if (c) {
    ctx.drawImage(img, c.x * img.width, c.y * img.height, c.w * img.width, c.h * img.height, x, y, w, h);
  } else if ((layer.fit || 'stretch') === 'cover') {
    coverDraw(ctx, img, x, y, w, h, layer.focus || [0.5, 0.5], layer.zoom || 1);
  } else {
    ctx.drawImage(img, x, y, w, h);
  }
  ctx.restore();
}

// The glass mask of a keyed opening, as a canvas at source resolution. Cached:
// one opening is punched once per build, not once per panel.
const glassMasks = new Map();
function glassMaskCanvas(img, cacheKey) {
  if (glassMasks.has(cacheKey)) return glassMasks.get(cacheKey);
  const source = createCanvas(img.width, img.height);
  const sc = source.getContext('2d');
  sc.drawImage(img, 0, 0);
  const image = sc.getImageData(0, 0, img.width, img.height);
  const { mask, count } = glassMask(image.data, img.width, img.height);
  const out = createCanvas(img.width, img.height);
  const oc = out.getContext('2d');
  const pixels = oc.createImageData(img.width, img.height);
  for (let i = 0; i < mask.length; i += 1) {
    if (!mask[i]) continue;
    pixels.data[i * 4] = 255;
    pixels.data[i * 4 + 1] = 255;
    pixels.data[i * 4 + 2] = 255;
    pixels.data[i * 4 + 3] = 255;
  }
  oc.putImageData(pixels, 0, 0);
  const result = { canvas: out, count };
  glassMasks.set(cacheKey, result);
  return result;
}

// A room plate punches its own windows. The hole is not a guessed rectangle:
// it is the glass of the keyed opening — the transparent region the frame
// encloses — mapped into the opening's rect. The room is composited on its own
// canvas first, so `destination-out` can never eat through the exterior below it.
export function drawRoomLayer(ctx, layer, W, H) {
  const img = imageCache.get(layer.src);
  if (!img) throw new Error(`Raum-Platte fehlt: ${layer.src}`);
  const holes = layer.holes || [];
  if (!holes.length) {
    ctx.drawImage(img, 0, 0, W, H);
    return;
  }
  const room = createCanvas(W, H);
  const rc = room.getContext('2d');
  rc.drawImage(img, 0, 0, W, H);
  rc.globalCompositeOperation = 'destination-out';
  for (const hole of holes) {
    const holeImg = imageCache.get(hole.key ? keyedKey(hole.src) : hole.src);
    if (!holeImg) throw new Error(`Öffnung fehlt: ${hole.src}`);
    const r = hole.rect || { x: 0, y: 0, w: 1, h: 1 };
    const x = r.x * W;
    const y = r.y * H;
    const w = r.w * W;
    const h = r.h * H;
    const glass = glassMaskCanvas(holeImg, hole.key ? keyedKey(hole.src) : hole.src);
    if (!glass.count) throw new Error(`Öffnung ${hole.src}: kein Glas gefunden (Rahmen nicht geschlossen?)`);
    // Draw the glass alpha only: it is opaque exactly where the pane is, so
    // `destination-out` removes the room there and nowhere else.
    const c = hole.crop;
    rc.save();
    rc.beginPath();
    rc.rect(x, y, w, h);
    rc.clip();
    if (c) {
      rc.drawImage(glass.canvas, c.x * holeImg.width, c.y * holeImg.height, c.w * holeImg.width, c.h * holeImg.height, x, y, w, h);
    } else {
      rc.drawImage(glass.canvas, x, y, w, h);
    }
    rc.restore();
  }
  ctx.drawImage(room, 0, 0);
}

// The documented placeholder: a marked box with the missing id. It never draws
// a different asset, and it never passes as art.
export function drawPlaceholderLayer(ctx, layer, W, H) {
  const r = layer.rect || { x: 0.1, y: 0.1, w: 0.8, h: 0.8 };
  const x = r.x * W;
  const y = r.y * H;
  const w = r.w * W;
  const h = r.h * H;
  ctx.save();
  ctx.fillStyle = 'rgba(255,0,214,0.14)';
  ctx.strokeStyle = '#ff00d6';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 8]);
  rr(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ff00d6';
  ctx.textAlign = 'center';
  ctx.font = '18px Mono';
  ctx.fillText('MISSING STORE ASSET', x + w / 2, y + h / 2 - 6);
  ctx.font = '14px Mono';
  ctx.fillText(String(layer.placeholder?.id || 'unknown'), x + w / 2, y + h / 2 + 18);
  ctx.restore();
}

export function drawCutoutGeometry(ctx, img, layer, { dw, dh, cx, cy }) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(((layer.rotate || 0) * Math.PI) / 180);
  ctx.scale(layer.mirror ? -1 : 1, 1);
  ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  ctx.restore();
}

export function drawCutoutLayer(ctx, layer, W, H) {
  const img = layer.matteFinish === false
    ? imageCache.get(layer.src)
    : imageCache.get(matteKey(layer.src)) || imageCache.get(layer.src);
  if (!img) return;
  const geometry = cutoutBox(img, layer, W, H);
  const { bx, by, boxW, boxH, dw, dh, cx, cy } = geometry;
  const edgeConfig = edgeBlendConfig(layer);

  // Place light present: one soft, light-directed shadow under the feet, drawn
  // before the actor. No light (the frozen Abnahme pages): the old radial stays.
  if (layer.light) {
    drawContactShadow(ctx, {
      cx,
      floorY: Number.isFinite(layer.floor) ? layer.floor * H : by + boxH,
      width: dw,
      light: layer.light,
    });
  }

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

  // Legacy contact shadow for pages without a place light. Frozen on purpose:
  // the seven Abnahme pages must not change for a light the story never named.
  if (!layer.light && layer.floorShadow !== false) {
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

export function drawSilhouetteLayer(ctx, layer, W, H) {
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
    // A silhouette is a painted shape, not an object in the room: it casts no
    // contact shadow of its own.
    light: null,
    opacity: layer.opacity ?? 0.82,
  }, W, H);
}

export function drawPropLayer(ctx, layer, W, H) {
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

export function drawCameraLayer(ctx, layer, W, H) {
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

export function drawTerminalLayer(ctx, layer, W, H) {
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

export function drawRadialGlow(ctx, layer, W, H) {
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

export function drawLinearLayer(ctx, layer, W, H) {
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

export function drawRain(ctx, layer, W, H) {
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

export function drawScanlines(ctx, layer, W, H) {
  ctx.save();
  ctx.globalAlpha = layer.alpha ?? 0.08;
  ctx.fillStyle = layer.color || PALETTE.shinon;
  for (let y = 0; y < H; y += layer.step || 6) ctx.fillRect(0, y, W, 1);
  ctx.restore();
}

export function drawVignette(ctx, layer, W, H) {
  const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.24, W / 2, H / 2, Math.hypot(W, H) * 0.64);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${layer.strength ?? 0.48})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

export function drawGrain(ctx, layer, W, H) {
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

export function drawDiagramLayer(ctx, layer, W, H) {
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

