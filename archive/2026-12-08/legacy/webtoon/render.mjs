// Vertikaler Webtoon-Renderer. Canvas + sharp. Keine API, keine Modelle.
// Input: JSON/YAML/XML-Contract. Output: Seiten, manifest.json, plan.json.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import sharp from 'sharp';
import { loadContract, ROOT } from './load.mjs';
import { planChapter } from './shuffle.mjs';
import { mulberry32, hashString } from './shuffle.mjs';

const require = createRequire(import.meta.url);
const { createCanvas, GlobalFonts, loadImage } = require('@napi-rs/canvas');

/* ---------------------------------------------------------------- fonts */

const fonts = [
  ['Barlow-Regular.ttf', 'Barlow'],
  ['Barlow-Medium.ttf', 'BarlowMed'],
  ['Barlow-SemiBold.ttf', 'BarlowSemi'],
  ['Barlow-Italic.ttf', 'BarlowItalic'],
  ['BarlowCondensed-ExtraBold.ttf', 'BarlowCond'],
  ['Bangers-Regular.ttf', 'Bangers'],
];
for (const [file, alias] of fonts) {
  const abs = path.join(ROOT, 'assets/fonts', file);
  if (fs.existsSync(abs)) GlobalFonts.registerFromPath(abs, alias);
}

/* -------------------------------------------------------------- helpers */

const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const rgba = (hex, a = 1) => {
  const h = hex.replace('#', '');
  const n = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const r = parseInt(n.slice(0, 2), 16), g = parseInt(n.slice(2, 4), 16), b = parseInt(n.slice(4, 6), 16);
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

function tracked(ctx, text, x, y, spacing) {
  let cx = x;
  for (const ch of text) {
    ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + spacing;
  }
}

function wrap(ctx, text, maxWidth) {
  const words = String(text).split(/\s+/).filter(Boolean);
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

function fitFont(ctx, text, maxWidth, start, font, min = 18) {
  let size = start;
  ctx.font = `${size}px ${font}`;
  while (ctx.measureText(text).width > maxWidth && size > min) {
    size -= 2;
    ctx.font = `${size}px ${font}`;
  }
  return size;
}

function coverDraw(ctx, image, x, y, w, h, focus = [0.5, 0.5], zoom = 1) {
  const ir = image.width / image.height;
  const tr = w / h;
  let sx, sy, sw, sh;
  if (ir > tr) {
    sh = image.height / zoom;
    sw = sh * tr;
    sx = (image.width - sw) * clamp(focus[0], 0, 1);
    sy = (image.height - sh) * clamp(focus[1], 0, 1);
  } else {
    sw = image.width / zoom;
    sh = sw / tr;
    sx = (image.width - sw) * clamp(focus[0], 0, 1);
    sy = (image.height - sh) * clamp(focus[1], 0, 1);
  }
  ctx.drawImage(image, sx, sy, sw, sh, x, y, w, h);
}

function poly(ctx, points) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

function panelPath(ctx, panel) {
  const { x, y, w, h, clip, r } = panel;
  if (clip === 'slant-b') {
    poly(ctx, [[x, y], [x + w, y], [x + w, y + h - Math.min(64, h * 0.08)], [x, y + h]]);
  } else if (clip === 'slant-tr') {
    const s = Math.min(46, h * 0.12);
    poly(ctx, [[x, y + s], [x + w, y], [x + w, y + h], [x, y + h]]);
  } else if (clip === 'slant-tl') {
    const s = Math.min(46, h * 0.12);
    poly(ctx, [[x, y], [x + w, y + s], [x + w, y + h], [x, y + h]]);
  } else if (clip === 'none') {
    ctx.beginPath();
    ctx.rect(x, y, w, h);
  } else {
    rr(ctx, x, y, w, h, r);
  }
}

/* -------------------------------------------------------- image loading */

const imageCache = new Map();
async function image(rel) {
  if (imageCache.has(rel)) return imageCache.get(rel);
  const img = await loadImage(path.join(ROOT, rel));
  imageCache.set(rel, img);
  return img;
}

/* ---------------------------------------------------------- panel drawing */

async function drawPanel(ctx, panel, W, H, page) {
  const img = await image(panel.art);
  ctx.save();
  panelPath(ctx, panel);
  ctx.clip();
  coverDraw(ctx, img, panel.x, panel.y, panel.w, panel.h, panel.focus, panel.zoom);
  ctx.restore();

  ctx.save();
  panelPath(ctx, panel);
  ctx.clip();

  const S = W / 1080;
  const accent = page.color;

  // Grundgrade
  const shade = ctx.createLinearGradient(0, panel.y, 0, panel.y + panel.h);
  shade.addColorStop(0, 'rgba(4,7,12,0.02)');
  shade.addColorStop(0.62, 'rgba(4,7,12,0.06)');
  shade.addColorStop(1, 'rgba(4,7,12,0.50)');
  ctx.fillStyle = shade;
  ctx.fillRect(panel.x, panel.y, panel.w, panel.h);

  ctx.globalCompositeOperation = 'soft-light';
  ctx.fillStyle = rgba(accent, 0.14);
  ctx.fillRect(panel.x, panel.y, panel.w, panel.h);
  ctx.globalCompositeOperation = 'source-over';

  if (panel.tone === 'poster') {
    const g = ctx.createLinearGradient(0, panel.y + panel.h * 0.52, 0, panel.y + panel.h);
    g.addColorStop(0, 'rgba(4,7,12,0)');
    g.addColorStop(0.62, 'rgba(4,7,12,0.62)');
    g.addColorStop(1, 'rgba(4,7,12,0.96)');
    ctx.fillStyle = g;
    ctx.fillRect(panel.x, panel.y, panel.w, panel.h);
    const top = ctx.createLinearGradient(0, 0, 0, panel.h * 0.26);
    top.addColorStop(0, 'rgba(4,7,12,0.55)');
    top.addColorStop(1, 'rgba(4,7,12,0)');
    ctx.fillStyle = top;
    ctx.fillRect(panel.x, panel.y, panel.w, panel.h);
  }

  if (panel.tone === 'impact') {
    const g = ctx.createLinearGradient(0, panel.y + panel.h * 0.56, 0, panel.y + panel.h);
    g.addColorStop(0, 'rgba(4,7,12,0)');
    g.addColorStop(1, 'rgba(4,7,12,0.88)');
    ctx.fillStyle = g;
    ctx.fillRect(panel.x, panel.y, panel.w, panel.h);
    const glow = ctx.createRadialGradient(panel.x + panel.w * 0.52, panel.y + panel.h * 0.3, 0, panel.x + panel.w * 0.52, panel.y + panel.h * 0.3, panel.w * 0.7);
    glow.addColorStop(0, rgba(accent, 0.16));
    glow.addColorStop(1, rgba(accent, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(panel.x, panel.y, panel.w, panel.h);
  }

  if (panel.tone === 'dark') {
    ctx.fillStyle = 'rgba(4,7,12,0.58)';
    ctx.fillRect(panel.x, panel.y, panel.w, panel.h);
    const g = ctx.createLinearGradient(0, panel.y, 0, panel.y + panel.h);
    g.addColorStop(0, 'rgba(4,7,12,0.14)');
    g.addColorStop(1, 'rgba(4,7,12,0.78)');
    ctx.fillStyle = g;
    ctx.fillRect(panel.x, panel.y, panel.w, panel.h);
  }

  if (panel.tone === 'end') {
    ctx.fillStyle = 'rgba(4,7,12,0.80)';
    ctx.fillRect(panel.x, panel.y, panel.w, panel.h);
    const glow = ctx.createRadialGradient(panel.x + panel.w * 0.5, panel.y + panel.h * 0.36, 0, panel.x + panel.w * 0.5, panel.y + panel.h * 0.36, panel.w * 0.7);
    glow.addColorStop(0, rgba(accent, 0.12));
    glow.addColorStop(1, rgba(accent, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(panel.x, panel.y, panel.w, panel.h);
  }

  ctx.restore();

  // Border nur für gesetzte Panels, nicht für Full-Bleed.
  if (panel.r > 0 || panel.clip !== 'round') {
    ctx.save();
    panelPath(ctx, panel);
    ctx.strokeStyle = 'rgba(255,255,255,0.78)';
    ctx.lineWidth = 1.8 * S;
    ctx.stroke();
    ctx.restore();
  }
}

/* -------------------------------------------------------------- cutouts */

async function drawCutout(ctx, c, W, H, S) {
  if (!c.art) return;
  const img = await image(c.art);
  const color = c.color;

  // Weiches Akzentlicht hinter der Figur, keine harte Rechteckkante.
  const col = ctx.createRadialGradient(c.x + c.w / 2, c.y + c.h * 0.42, 0, c.x + c.w / 2, c.y + c.h * 0.42, c.w * 0.9);
  col.addColorStop(0, rgba(color, 0.26));
  col.addColorStop(0.55, rgba(color, 0.10));
  col.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = col;
  ctx.fillRect(c.x - c.w * 0.3, c.y - c.h * 0.08, c.w * 1.6, c.h * 1.15);

  const ir = img.width / img.height;
  const tr = c.w / c.h;
  let dw = c.w, dh = c.h;
  if (ir > tr) dh = c.w / ir;
  else dw = c.h * ir;
  const dx = c.x + (c.w - dw) / 2;
  const dy = c.y + (c.h - dh);

  const tmp = createCanvas(img.width, img.height);
  const t = tmp.getContext('2d');
  t.drawImage(img, 0, 0);
  t.globalCompositeOperation = 'source-atop';
  t.fillStyle = rgba(color, 0.20);
  t.fillRect(0, 0, img.width, img.height);

  const floor = ctx.createRadialGradient(c.x + c.w / 2, c.y + c.h, 4, c.x + c.w / 2, c.y + c.h, c.w * 0.62);
  floor.addColorStop(0, rgba(color, 0.3));
  floor.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = floor;
  ctx.fillRect(c.x - c.w * 0.2, c.y + c.h - c.w * 0.2, c.w * 1.4, c.w * 0.5);

  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 40 * S;
  ctx.globalAlpha = 0.97;
  ctx.drawImage(tmp, dx, dy, dw, dh);
  ctx.restore();

  // Unterkante in die Dunkelheit auslaufen lassen, damit die Cutouts nicht abgeschnitten wirken.
  const fade = ctx.createLinearGradient(0, c.y + c.h - 90 * S, 0, c.y + c.h + 22 * S);
  fade.addColorStop(0, 'rgba(4,8,14,0)');
  fade.addColorStop(0.62, 'rgba(4,8,14,0.55)');
  fade.addColorStop(1, 'rgba(4,8,14,0.95)');
  ctx.fillStyle = fade;
  ctx.fillRect(c.x - c.w * 0.1, c.y + c.h - 90 * S, c.w * 1.2, 112 * S);

  ctx.fillStyle = 'rgba(4,8,14,0.58)';
  rr(ctx, c.x + 8 * S, c.labelY - 24 * S, c.w - 16 * S, 54 * S, 3 * S);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.font = `${20 * S}px BarlowCond`;
  ctx.fillStyle = color;
  ctx.fillText(c.name, c.x + c.w / 2, c.labelY);
  ctx.font = `${10 * S}px BarlowMed`;
  ctx.fillStyle = 'rgba(244,239,227,0.64)';
  ctx.fillText(c.role, c.x + c.w / 2, c.labelY + 22 * S);
  ctx.textAlign = 'left';
  ctx.font = `${10 * S}px BarlowSemi`;
  ctx.fillStyle = rgba(color, 0.8);
  ctx.fillText(String(c.index).padStart(2, '0'), c.x + 8 * S, c.y + 16 * S);
}

function drawCastText(ctx, page, W, S) {
  const z = page.zones;
  if (!z) return;
  ctx.save();
  ctx.textAlign = 'left';
  ctx.font = `${14 * S}px BarlowSemi`;
  ctx.fillStyle = page.color;
  tracked(ctx, (page.text.kicker || '').toUpperCase(), z.kicker.x, z.kicker.y, 2.2 * S);

  const title = (Array.isArray(page.text.title) ? page.text.title.join(' ') : page.text.title || '').toUpperCase();
  const size = fitFont(ctx, title, z.title.w, 76 * S, 'BarlowCond', 40 * S);
  ctx.font = `${size}px BarlowCond`;
  ctx.fillStyle = '#f7f2e7';
  ctx.fillText(title, z.title.x, z.title.y + size);

  ctx.font = `${22 * S}px BarlowMed`;
  ctx.fillStyle = page.color;
  tracked(ctx, (page.text.subtitle || '').toUpperCase(), z.subtitle.x, z.subtitle.y, 1.4 * S);

  ctx.fillStyle = rgba(page.color, 0.8);
  ctx.fillRect(z.rule.x, z.rule.y, z.rule.w, 1.5 * S);
  ctx.restore();
}

/* --------------------------------------------------------------- effects */

function effectRand(page) {
  return mulberry32(hashString(`${page.beatId}:${page.layoutId}`));
}

function drawAura(ctx, fx, W, H) {
  const x = clamp(fx.x, 0, 1) * W;
  const y = clamp(fx.y, 0, 1) * H;
  const r = Math.max(W, H) * (fx.radius || 0.6);
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(fx.color, 0.32 * (fx.strength || 1)));
  g.addColorStop(0.45, rgba(fx.color, 0.14 * (fx.strength || 1)));
  g.addColorStop(1, rgba(fx.color, 0));
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

function drawLightleak(ctx, fx, W, H) {
  const angle = ((fx.angle || -28) * Math.PI) / 180;
  const x0 = W * 0.5 - Math.cos(angle) * W;
  const y0 = H * 0.1 - Math.sin(angle) * H;
  const x1 = W * 0.5 + Math.cos(angle) * W;
  const y1 = H * 0.1 + Math.sin(angle) * H;
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, rgba(fx.color, 0));
  g.addColorStop(0.42, rgba(fx.color, 0.14 * (fx.strength || 1)));
  g.addColorStop(0.56, 'rgba(255,255,255,0.10)');
  g.addColorStop(1, rgba(fx.color, 0));
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

function drawSpeedlines(ctx, fx, W, H) {
  const rng = mulberry32(hashString(`${fx.origin?.[0]}:${fx.origin?.[1]}:${fx.strength}`));
  const ox = (fx.origin?.[0] ?? 0.5) * W;
  const oy = (fx.origin?.[1] ?? 0.4) * H;
  const maxR = Math.hypot(W, H) * 1.1;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.strokeStyle = rgba('#ffffff', 0.18 * (fx.strength || 1));
  for (let i = 0; i < 90; i++) {
    const a = rng() * Math.PI * 2;
    const r0 = W * (0.12 + rng() * 0.35);
    const r1 = maxR;
    ctx.lineWidth = 0.6 + rng() * 2.4;
    ctx.beginPath();
    ctx.moveTo(ox + Math.cos(a) * r0, oy + Math.sin(a) * r0);
    ctx.lineTo(ox + Math.cos(a) * r1, oy + Math.sin(a) * r1);
    ctx.stroke();
  }
  ctx.strokeStyle = rgba(fx.color, 0.22 * (fx.strength || 1));
  for (let i = 0; i < 28; i++) {
    const a = rng() * Math.PI * 2;
    const r0 = W * (0.22 + rng() * 0.3);
    ctx.lineWidth = 1 + rng() * 2;
    ctx.beginPath();
    ctx.moveTo(ox + Math.cos(a) * r0, oy + Math.sin(a) * r0);
    ctx.lineTo(ox + Math.cos(a) * maxR, oy + Math.sin(a) * maxR);
    ctx.stroke();
  }
  ctx.restore();
}

function drawParticles(ctx, fx, W, H) {
  const rng = mulberry32(fx.seed || 1);
  const count = fx.count || 40;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < count; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const r = 0.8 + rng() * 3.4;
    const a = 0.16 + rng() * 0.55;
    ctx.fillStyle = rgba(rng() > 0.82 ? '#ffffff' : fx.color, a * (fx.strength || 1));
    ctx.shadowColor = fx.color;
    ctx.shadowBlur = r * 4;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawDust(ctx, fx, W, H) {
  const rng = mulberry32(fx.seed || 1);
  ctx.save();
  for (let i = 0; i < (fx.count || 24); i++) {
    const x = rng() * W;
    const y = rng() * H;
    const r = 0.6 + rng() * 2.6;
    ctx.fillStyle = rgba(fx.color || '#cfe3ff', (0.08 + rng() * 0.2) * (fx.strength || 1));
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawGlitch(ctx, fx, W, H, canvas) {
  const rng = mulberry32(fx.seed || 1);
  const snap = createCanvas(W, H);
  snap.getContext('2d').drawImage(canvas, 0, 0);
  ctx.save();
  for (let i = 0; i < 9; i++) {
    const y = rng() * H;
    const h = 2 + rng() * (H * 0.018);
    const dx = (rng() * 2 - 1) * 24 * (fx.strength || 0.5);
    ctx.globalAlpha = 0.28 + rng() * 0.28;
    ctx.drawImage(snap, 0, y, W, h, dx, y, W, h);
  }
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = 'rgba(255,61,90,0.35)';
  ctx.fillRect(0, H * 0.26, W, 2);
  ctx.fillStyle = 'rgba(56,189,248,0.30)';
  ctx.fillRect(0, H * 0.57, W, 2);
  ctx.restore();
}

function drawVignette(ctx, fx, W, H) {
  const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.28, W / 2, H / 2, Math.hypot(W, H) * 0.62);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${fx.strength || 0.45})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function drawGrain(ctx, fx, W, H) {
  const rng = mulberry32(fx.seed || 1);
  const tile = createCanvas(180, 240);
  const tc = tile.getContext('2d');
  const data = tc.createImageData(180, 240);
  for (let i = 0; i < 180 * 240; i++) {
    const v = 140 + Math.floor(rng() * 115);
    data.data[i * 4] = v;
    data.data[i * 4 + 1] = v;
    data.data[i * 4 + 2] = v;
    data.data[i * 4 + 3] = Math.floor(rng() * 30);
  }
  tc.putImageData(data, 0, 0);
  ctx.save();
  ctx.globalAlpha = 0.38 * (fx.strength || 0.2);
  ctx.fillStyle = ctx.createPattern(tile, 'repeat');
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

/* ---------------------------------------------------------------- text */

function drawCoverText(ctx, page, W, S) {
  const z = page.zones;
  if (!z) return;
  const meta = page.meta || {};
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `${15 * S}px BarlowSemi`;
  ctx.fillStyle = page.color;
  tracked(ctx, (page.text.kicker || meta.series || '').toUpperCase(), z.kicker.x, z.kicker.y, 2.4 * S);

  ctx.textAlign = 'right';
  ctx.font = `${11 * S}px BarlowMed`;
  ctx.fillStyle = 'rgba(244,239,227,0.72)';
  ctx.fillText('MANHWA · VERTICAL SCROLL', z.corner.x + z.corner.w - 8 * S, z.corner.y);
  ctx.textAlign = 'left';

  const title = page.text.title?.length ? page.text.title : [meta.series || 'AGENT FACTORY'];
  title.forEach((line, i) => {
    const size = fitFont(ctx, line, z.title.w, 150 * S, 'BarlowCond', 60 * S);
    ctx.font = `${size}px BarlowCond`;
    ctx.fillStyle = i === 0 ? '#f7f2e7' : page.color;
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 30 * S;
    ctx.shadowOffsetY = 4 * S;
    ctx.fillText(line, z.title.x, z.title.y + (i + 1) * size * 0.92);
  });
  ctx.shadowColor = 'transparent';

  ctx.font = `${27 * S}px BarlowSemi`;
  ctx.fillStyle = page.color;
  const chapterLabel = (page.text.subtitle || meta.chapter || '').toUpperCase();
  tracked(ctx, chapterLabel, z.chapter.x, z.chapter.y, 1.2 * S);
  if (page.text.chapter) {
    const off = 0;
    const labelW = ctx.measureText(chapterLabel).width + 18 * S;
    ctx.font = `${27 * S}px BarlowSemi`;
    ctx.fillStyle = 'rgba(247,242,231,0.9)';
    tracked(ctx, ` / ${page.text.chapter.toUpperCase()}`, z.chapter.x + labelW + off, z.chapter.y, 1.2 * S);
  }

  ctx.font = `${19 * S}px BarlowMed`;
  ctx.fillStyle = 'rgba(244,239,227,0.62)';
  tracked(ctx, (page.text.tagline || meta.tagline || '').toUpperCase(), z.tagline.x, z.tagline.y, 2.2 * S);

  ctx.font = `${12 * S}px Barlow`;
  ctx.fillStyle = 'rgba(244,239,227,0.46)';
  ctx.fillText((page.text.credits || meta.credits || '').toUpperCase(), z.credits.x, z.credits.y);
  ctx.restore();
}

function drawRevealText(ctx, page, W, H, S) {
  const z = page.zones;
  if (!z) return;
  ctx.save();
  ctx.textAlign = 'left';
  ctx.font = `${15 * S}px BarlowSemi`;
  ctx.fillStyle = page.color;
  tracked(ctx, (page.text.kicker || '').toUpperCase(), z.kicker.x, z.kicker.y, 2.2 * S);

  const title = (Array.isArray(page.text.title) ? page.text.title.join(' ') : page.text.title || '').toUpperCase();
  const size = fitFont(ctx, title, z.title.w, 84 * S, 'BarlowCond', 44 * S);
  ctx.font = `${size}px BarlowCond`;
  ctx.fillStyle = '#f7f2e7';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 24 * S;
  ctx.fillText(title, z.title.x, z.title.y + size);
  ctx.shadowColor = 'transparent';

  ctx.font = `${26 * S}px BarlowMed`;
  ctx.fillStyle = page.color;
  tracked(ctx, (page.text.subtitle || '').toUpperCase(), z.subtitle.x, z.subtitle.y + 10 * S, 1.2 * S);
  ctx.restore();
}

function drawImpactText(ctx, page, W, H, S) {
  const z = page.zones;
  if (!z) return;
  ctx.save();
  ctx.textAlign = 'left';
  ctx.font = `${15 * S}px BarlowSemi`;
  ctx.fillStyle = page.color;
  tracked(ctx, (page.text.kicker || '').toUpperCase(), z.kicker.x, z.kicker.y, 2.2 * S);

  const title = (Array.isArray(page.text.title) ? page.text.title.join(' ') : page.text.title || '').toUpperCase();
  const size = fitFont(ctx, title, z.title.w, 120 * S, 'BarlowCond', 56 * S);
  ctx.font = `${size}px BarlowCond`;
  ctx.fillStyle = '#f7f2e7';
  ctx.shadowColor = page.color;
  ctx.shadowBlur = 34 * S;
  ctx.fillText(title, z.title.x, z.title.y + size);
  ctx.shadowColor = 'transparent';

  ctx.font = `${24 * S}px BarlowMed`;
  ctx.fillStyle = rgba('#f7f2e7', 0.78);
  tracked(ctx, (page.text.subtitle || '').toUpperCase(), z.subtitle.x, z.subtitle.y, 1.4 * S);
  ctx.restore();
}

function drawEndText(ctx, page, W, H, S) {
  const z = page.zones;
  if (!z) return;
  ctx.save();
  ctx.textAlign = 'left';
  ctx.font = `${15 * S}px BarlowSemi`;
  ctx.fillStyle = page.color;
  tracked(ctx, (page.text.kicker || '').toUpperCase(), z.kicker.x, z.kicker.y, 2.2 * S);

  const title = (Array.isArray(page.text.title) ? page.text.title.join(' ') : page.text.title || '').toUpperCase();
  const size = fitFont(ctx, title, z.title.w, 92 * S, 'BarlowCond', 44 * S);
  ctx.font = `${size}px BarlowCond`;
  ctx.fillStyle = '#f7f2e7';
  ctx.fillText(title, z.title.x, z.title.y + size);

  ctx.font = `${24 * S}px BarlowMed`;
  ctx.fillStyle = page.color;
  tracked(ctx, (page.text.subtitle || '').toUpperCase(), z.subtitle.x, z.subtitle.y, 1.4 * S);

  ctx.font = `${21 * S}px Barlow`;
  ctx.fillStyle = 'rgba(244,239,227,0.74)';
  const body = wrap(ctx, page.text.body || '', z.text.w);
  body.forEach((line, i) => ctx.fillText(line, z.text.x, z.text.y + i * 31 * S));

  ctx.font = `${17 * S}px BarlowSemi`;
  ctx.fillStyle = 'rgba(244,239,227,0.86)';
  tracked(ctx, (page.text.next || '').toUpperCase(), z.next.x, z.next.y, 1.6 * S);

  // Cast-Farbbalken
  const cast = page.text.cast || [];
  cast.forEach((id, i) => {
    const c = page.cast?.[id];
    if (!c) return;
    ctx.fillStyle = c.color;
    ctx.fillRect(z.next.x + i * 58 * S, z.next.y + 44 * S, 44 * S, 3 * S);
  });

  ctx.font = `${11 * S}px Barlow`;
  ctx.fillStyle = 'rgba(244,239,227,0.38)';
  ctx.fillText((page.text.caption || '').toUpperCase(), z.next.x, H - 34 * S);
  ctx.restore();
}

/* ------------------------------------------------------------- captions */

function drawCaption(ctx, page, W, H, S) {
  const caption = page.caption;
  if (!caption?.text || !caption.zone) return;
  const z = caption.zone;
  const pad = 14 * S;
  const size = 15 * S;
  ctx.save();
  ctx.font = `${size}px BarlowSemi`;
  const lines = wrap(ctx, caption.text.toUpperCase(), z.w - pad * 2 - 10 * S);
  const boxH = pad * 2 + lines.length * 21 * S;
  const x = clamp(z.x, 16 * S, W - z.w - 16 * S);
  const y = clamp(z.y, 16 * S, H - boxH - 16 * S);
  ctx.fillStyle = 'rgba(4,8,14,0.82)';
  ctx.strokeStyle = 'rgba(255,255,255,0.13)';
  ctx.lineWidth = 1;
  rr(ctx, x, y, z.w, boxH, 4 * S);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = page.color;
  ctx.fillRect(x, y, 4 * S, boxH);
  ctx.fillStyle = 'rgba(247,242,231,0.88)';
  ctx.textAlign = 'left';
  lines.forEach((line, i) => ctx.fillText(line, x + pad + 8 * S, y + pad + 14 * S + i * 21 * S));
  ctx.restore();
}

/* ------------------------------------------------------------ narration */

function narrationBox(ctx, n, W, H, S) {
  if (!n.text) return;
  const maxW = Math.min((n.w || 480) * S, W - 40 * S);
  const size = n.style === 'paper' ? 23 * S : 21 * S;
  const font = n.style === 'voice' ? 'BarlowItalic' : 'Barlow';
  const padX = 20 * S;
  const padY = 17 * S;
  ctx.font = `${size}px ${font}`;
  const lines = wrap(ctx, n.text, maxW - padX * 2);
  const boxH = padY * 2 + lines.length * (size + 9 * S);
  const x = clamp(n.x * W, 18 * S, W - maxW - 18 * S);
  const y = clamp(n.y * H, 18 * S, H - boxH - 18 * S);

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 16 * S;
  ctx.shadowOffsetY = 6 * S;

  if (n.style === 'paper') {
    ctx.fillStyle = '#f4efe3';
    ctx.strokeStyle = '#070b12';
    ctx.lineWidth = 2.2 * S;
    rr(ctx, x, y, maxW, boxH, 5 * S);
    ctx.fill();
    ctx.stroke();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = pageAccent(n, W);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 28 * S, y);
    ctx.lineTo(x, y + 28 * S);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#111722';
    ctx.textAlign = 'left';
    lines.forEach((line, i) => ctx.fillText(line, x + padX, y + padY + size + i * (size + 9 * S)));
  } else {
    ctx.fillStyle = 'rgba(4,9,16,0.78)';
    ctx.strokeStyle = n.style === 'voice' ? 'rgba(244,239,227,0.45)' : 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1.2 * S;
    if (n.style === 'voice') ctx.setLineDash([6 * S, 4 * S]);
    rr(ctx, x, y, maxW, boxH, 5 * S);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.shadowColor = 'transparent';
    const accent = pageAccent(n, W);
    ctx.fillStyle = accent;
    ctx.fillRect(x, y, 3.5 * S, boxH);
    ctx.fillStyle = 'rgba(247,242,231,0.93)';
    ctx.textAlign = 'left';
    lines.forEach((line, i) => ctx.fillText(line, x + padX, y + padY + size + i * (size + 9 * S)));
  }
  ctx.restore();
}

let currentAccent = '#ff9d2e';
function pageAccent(_n, _W) { return currentAccent; }

/* ---------------------------------------------------------------- bubble */

function bubblePath(ctx, x, y, w, h, r, tail) {
  rr(ctx, x, y, w, h, r);
  if (tail) {
    const [a, b, c] = tail;
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.lineTo(c[0], c[1]);
    ctx.closePath();
  }
}

function drawBubble(ctx, bubble, W, H, S) {
  const line = bubble.line;
  if (!line?.text) return;
  const isShout = line.style === 'shout';
  const textSize = (isShout ? 29 : 27) * S;
  const lineH = textSize * 1.24;
  const padX = 22 * S;
  const padTop = 17 * S;
  const labelH = 17 * S;
  const padBottom = 18 * S;
  const maxTextW = bubble.w - padX * 2;
  ctx.font = `${textSize}px Barlow`;
  const lines = wrap(ctx, line.text, isShout ? maxTextW * 0.82 : maxTextW);
  const h = padTop + labelH + lines.length * lineH + padBottom;
  const x = clamp(bubble.x, 16 * S, W - bubble.w - 16 * S);
  const y = clamp(bubble.y, 16 * S, H - h - 16 * S);

  const cx = x + bubble.w / 2;
  const cy = y + h / 2;
  let ax = bubble.anchor.x;
  let ay = bubble.anchor.y;
  // Tail-Anker auf sinnvolle Distanz halten.
  if (Math.abs(ay - cy) < h * 0.4) ay = cy + (ay > cy ? h * 0.7 : -h * 0.7);
  if (Math.abs(ax - cx) < bubble.w * 0.2) ax = cx + (ax > cx ? bubble.w * 0.35 : -bubble.w * 0.35);

  let tail;
  if (ay > y + h) tail = [[cx - 13 * S, y + h - 1], [ax, ay], [cx + 13 * S, y + h - 1]];
  else if (ay < y) tail = [[cx - 13 * S, y + 1], [ax, ay], [cx + 13 * S, y + 1]];
  else if (ax < x) tail = [[x + 1, cy - 12 * S], [ax, ay], [x + 1, cy + 12 * S]];
  else tail = [[x + bubble.w - 1, cy - 12 * S], [ax, ay], [x + bubble.w - 1, cy + 12 * S]];

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 18 * S;
  ctx.shadowOffsetY = 7 * S;
  ctx.fillStyle = '#f7f3e9';
  ctx.strokeStyle = '#070b12';
  ctx.lineWidth = 3 * S;
  ctx.lineJoin = 'round';

  if (isShout) {
    const pts = 18;
    ctx.beginPath();
    for (let i = 0; i < pts * 2; i++) {
      const a = (i / (pts * 2)) * Math.PI * 2 - Math.PI / 2;
      const rr2 = i % 2 === 0 ? 1 : 1.10;
      const px = cx + Math.cos(a) * (bubble.w / 2) * rr2;
      const py = cy + Math.sin(a) * (h / 2) * rr2;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    if (tail) {
      ctx.moveTo(tail[0][0], tail[0][1]);
      ctx.lineTo(tail[1][0], tail[1][1]);
      ctx.lineTo(tail[2][0], tail[2][1]);
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();
  } else {
    bubblePath(ctx, x, y, bubble.w, h, 16 * S, tail);
    ctx.fill();
    ctx.stroke();
  }
  ctx.shadowColor = 'transparent';

  const speaker = line.speaker || '';
  const color = currentAccent;
  ctx.textAlign = 'left';
  ctx.font = `${11.5 * S}px BarlowSemi`;
  ctx.fillStyle = color;
  tracked(ctx, speaker.toUpperCase(), cx - bubble.w * 0.5 + padX, y + padTop + 11 * S, 1.5 * S);
  ctx.textAlign = 'center';
  ctx.font = `${textSize}px Barlow`;
  ctx.fillStyle = '#0b1018';
  lines.forEach((l, i) => {
    ctx.fillText(l, cx, y + padTop + labelH + textSize + i * lineH);
  });
  ctx.restore();
}

/* ------------------------------------------------------------------- SFX */

function drawSfx(ctx, sfx, W, H, S) {
  if (!sfx.text) return;
  ctx.save();
  const size = Math.max(28 * S, sfx.size * S);
  ctx.font = `${size}px Bangers`;
  const text = sfx.text.toUpperCase();
  let finalSize = size;
  while (ctx.measureText(text).width > W * 0.78 && finalSize > 24 * S) {
    finalSize -= 2 * S;
    ctx.font = `${finalSize}px Bangers`;
  }
  const x = clamp(sfx.x * W, 40 * S, W - 40 * S);
  const y = clamp(sfx.y * H, finalSize, H - 20 * S);
  ctx.translate(x, y);
  ctx.rotate((sfx.rotate * Math.PI) / 180);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 18 * S;
  ctx.shadowOffsetY = 5 * S;
  ctx.strokeStyle = '#070b12';
  ctx.lineWidth = 8 * S;
  ctx.strokeText(text, 0, 0);
  ctx.shadowColor = sfx.color;
  ctx.shadowBlur = 26 * S;
  ctx.fillStyle = sfx.color;
  ctx.fillText(text, 0, 0);
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 1.5 * S;
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.strokeText(text, 0, 0);
  ctx.restore();
}

/* ------------------------------------------------------------------ page */

async function renderPage(page, plan, index) {
  const W = plan.meta.width;
  const H = page.height;
  const S = W / 1080;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  currentAccent = page.color;

  ctx.fillStyle = plan.meta.palette.bg;
  ctx.fillRect(0, 0, W, H);
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, 'rgba(11,20,34,0.6)');
  bg.addColorStop(1, 'rgba(3,6,10,0.9)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  for (const panel of page.panels) {
    await drawPanel(ctx, panel, W, H, page);
  }

  for (const fx of page.effects) {
    if (fx.type === 'aura') drawAura(ctx, fx, W, H);
    else if (fx.type === 'lightleak') drawLightleak(ctx, fx, W, H);
    else if (fx.type === 'speedlines') drawSpeedlines(ctx, fx, W, H);
    else if (fx.type === 'particles') drawParticles(ctx, fx, W, H);
    else if (fx.type === 'dust') drawDust(ctx, fx, W, H);
    else if (fx.type === 'glitch') drawGlitch(ctx, fx, W, H, canvas);
  }

  for (const c of page.cutouts || []) await drawCutout(ctx, c, W, H, S);

  const zonePage = { ...page, meta: plan.meta, cast: plan.cast, zones: page.zones };
  if (page.kind === 'cover') drawCoverText(ctx, zonePage, W, S);
  if (page.kind === 'cast') drawCastText(ctx, zonePage, W, S);
  if (page.kind === 'reveal') drawRevealText(ctx, zonePage, W, H, S);
  if (page.kind === 'impact') drawImpactText(ctx, zonePage, W, H, S);
  if (page.kind === 'end') drawEndText(ctx, zonePage, W, H, S);

  drawCaption(ctx, zonePage, W, H, S);
  for (const n of page.narration) narrationBox(ctx, n, W, H, S);
  for (const b of page.bubbles) drawBubble(ctx, b, W, H, S);
  for (const s of page.sfx) drawSfx(ctx, s, W, H, S);

  const vig = page.effects.find((f) => f.type === 'vignette');
  if (vig) drawVignette(ctx, vig, W, H);
  const grain = page.effects.find((f) => f.type === 'grain');
  if (grain) drawGrain(ctx, grain, W, H);

  const png = canvas.toBuffer('image/png');
  const name = `${String(index).padStart(2, '0')}-${page.beatId.replace(/^\d+-/, '')}.jpg`;
  const file = path.join(pagesDir, name);
  await sharp(png).jpeg({ quality: 92, mozjpeg: true }).toFile(file);
  return { name, file };
}

/* -------------------------------------------------------------- run */

const args = process.argv.slice(2);
let contractFile = 'webtoon/story.json';
let outArg = 'out/webtoon';
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--out') outArg = args[++i];
  else if (!args[i].startsWith('--')) contractFile = args[i];
}
const outDir = path.isAbsolute(outArg) ? outArg : path.join(ROOT, outArg);
const pagesDir = path.join(outDir, 'pages');
fs.rmSync(pagesDir, { recursive: true, force: true });
fs.mkdirSync(pagesDir, { recursive: true });

const { contract, format } = loadContract(contractFile);
const plan = planChapter(contract);
fs.writeFileSync(path.join(outDir, 'plan.json'), JSON.stringify({ ...plan, format, source: contractFile }, null, 2));

const started = Date.now();
const rendered = [];
for (const [i, page] of plan.pages.entries()) {
  const out = await renderPage(page, plan, i);
  rendered.push(out);
  console.log(`page ${String(i).padStart(2, '0')} ${page.kind}/${page.layoutId} ${page.height}px -> ${path.relative(ROOT, out.file)}`);
}

const manifest = {
  version: 1,
  series: plan.meta.series,
  chapter: plan.meta.chapter,
  title: plan.meta.title,
  tagline: plan.meta.tagline,
  location: plan.meta.location,
  width: plan.meta.width,
  pageCount: plan.pages.length,
  totalHeight: plan.totalHeight,
  format,
  pages: plan.pages.map((p, i) => ({
    file: `pages/${rendered[i].name}`,
    beatId: p.beatId,
    kind: p.kind,
    layout: p.layoutId,
    emotion: p.emotion,
    intensity: p.intensity,
    color: p.color,
    width: plan.meta.width,
    height: p.height,
    reason: p.reason,
  })),
};
fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2));

const ms = Date.now() - started;
console.log(`webtoon: ${plan.pages.length} pages, ${plan.totalHeight}px, ${ms} ms, format ${format}`);
console.log(`manifest -> ${path.relative(ROOT, path.join(outDir, 'manifest.json'))}`);
console.log(`plan     -> ${path.relative(ROOT, path.join(outDir, 'plan.json'))}`);
