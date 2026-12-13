// Draws the fixed page layouts as a contact sheet, from the same geometry the
// storyboard uses. The sheet is the visible catalog: wireframes with their ids,
// their panel counts, their tears, and — for the 20 action layouts — the slot
// silhouettes taken from the real alpha channel of the named cutouts.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { CHAPTER, ROOT } from '../chapter.config.mjs';
import { loadChapterModule } from './chapter-modules.mjs';

const { PAGE_LAYOUTS } = await loadChapterModule('pageLayouts');
const { drawShade, drawTornDivider, pageDressing } = await loadChapterModule('pageDressing');
const { placeSlot, REFERENCE } = await loadChapterModule('slotFit');
const { alphaProfile, maskPixels } = await loadChapterModule('slotAlpha');

const require = createRequire(import.meta.url);
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');

const OUT = path.join(ROOT, 'out/layouts');
const TRACKED = path.join(ROOT, 'docs', `layout-sheet-${PAGE_LAYOUTS.length}.jpg`);

for (const [file, alias] of [
  ['Barlow-Regular.ttf', 'Barlow'],
  ['Barlow-SemiBold.ttf', 'Barlow SemiBold'],
  ['BarlowCondensed-ExtraBold.ttf', 'Barlow Condensed'],
  ['CourierPrime.ttf', 'Courier Prime'],
]) {
  GlobalFonts.registerFromPath(path.join(ROOT, 'assets/fonts', file), alias);
}

const COLUMNS = 5;
const TILE_W = 340;
const TILE_H = 476;
// A chapter page: dressings are drawn at this size, then scaled into a tile.
const PAGE_W = 1080;
const PAGE_H = 1600;
const GAP_X = 46;
const GAP_Y = 104;
const PAD = 58;
const HEADER = 152;
const FOOTER = 132;
const QUALITY = 88;
const ROWS = Math.ceil(PAGE_LAYOUTS.length / COLUMNS);
const W = PAD * 2 + COLUMNS * TILE_W + (COLUMNS - 1) * GAP_X;
const H = HEADER + ROWS * TILE_H + (ROWS - 1) * GAP_Y + FOOTER;

const canvas = createCanvas(W, H);
const ctx = canvas.getContext('2d');

const ink = '#0b0e14';
const panel = '#1a2333';
const edge = '#3b4b63';
const accent = { strip: '#38bdf8', splash: '#e879f9', torn: '#f59e0b', action: '#22c55e' };

// The silhouette is the store cutout's alpha mask, cut into a colour. Every
// pose is one profile; sheet and gate read the same numbers.
const silhouetteProfiles = new Map();
for (const layout of PAGE_LAYOUTS) {
  for (const slot of layout.action?.slots || []) {
    if (silhouetteProfiles.has(slot.storeId)) continue;
    silhouetteProfiles.set(slot.storeId, await alphaProfile(slot.storeId));
  }
}

function drawSlot(ctx, slot, cell, px, py, pw, ph) {
  const profile = silhouetteProfiles.get(slot.storeId);
  const placed = placeSlot(profile, slot, cell, REFERENCE);
  const kx = pw / PAGE_W;
  const ky = ph / PAGE_H;
  const scale = placed.h / profile.bbox.h;
  const full = {
    x: placed.x - profile.bbox.x * scale,
    y: placed.y - profile.bbox.y * scale,
    w: profile.width * scale,
    h: profile.height * scale,
  };
  const tx = px + full.x * kx;
  const ty = py + full.y * ky;
  const tw = full.w * kx;
  const th = full.h * ky;
  if (tw < 1 || th < 1) return;

  const mask = maskPixels(profile);
  const tmp = createCanvas(mask.w, mask.h);
  const t = tmp.getContext('2d');
  const image = t.createImageData(mask.w, mask.h);
  for (let i = 0; i < mask.levels.length; i += 1) {
    image.data[i * 4] = 34;
    image.data[i * 4 + 1] = 197;
    image.data[i * 4 + 2] = 94;
    image.data[i * 4 + 3] = Math.round((mask.levels[i] / 3) * 158);
  }
  t.putImageData(image, 0, 0);

  const cx = px + cell.x * pw;
  const cy = py + cell.y * ph;
  const cw = cell.w * pw;
  const ch = cell.h * ph;
  ctx.save();
  ctx.beginPath();
  ctx.rect(cx, cy, cw, ch);
  ctx.clip();
  if (slot.mirror) {
    ctx.translate(tx + tw, ty);
    ctx.scale(-1, 1);
    ctx.drawImage(tmp, 0, 0, tw, th);
  } else {
    ctx.drawImage(tmp, tx, ty, tw, th);
  }

  // The marker: the alpha box plus the figure's name. Box and silhouette come
  // from the same store alpha, so a wrong slot is visible before a render.
  const bx = px + placed.x * kx;
  const by = py + placed.y * ky;
  const bw = placed.w * kx;
  const bh = placed.h * ky;
  ctx.setLineDash([4, 3]);
  ctx.strokeStyle = 'rgba(34,197,94,0.9)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
  ctx.setLineDash([]);
  const lx = Math.min(Math.max(bx + 2, cx + 2), cx + cw - 88);
  const ly = Math.max(by + 2, cy + 2);
  ctx.fillStyle = 'rgba(11,14,20,0.8)';
  ctx.fillRect(lx, ly, 86, 14);
  ctx.fillStyle = '#86efac';
  ctx.font = '10px "Courier Prime"';
  ctx.fillText(`${slot.character} · ${slot.id}`, lx + 4, ly + 11);

  if (slot.bleed) {
    const bar = { left: [cx, cy, 3, ch], right: [cx + cw - 3, cy, 3, ch], top: [cx, cy, cw, 3], bottom: [cx, cy + ch - 3, cw, 3] }[slot.bleed];
    ctx.fillStyle = 'rgba(251,191,36,0.85)';
    ctx.fillRect(bar[0], bar[1], bar[2], bar[3]);
  }
  ctx.restore();
}

ctx.fillStyle = ink;
ctx.fillRect(0, 0, W, H);

ctx.fillStyle = '#f8fafc';
ctx.font = '46px "Barlow Condensed"';
ctx.fillText(`${PAGE_LAYOUTS.length} SEITEN-LAYOUTS`, PAD, 76);
ctx.fillStyle = '#8ea0bb';
ctx.font = '21px Barlow';
ctx.fillText('19 feste Layouts + 20 Action-Layouts mit echten Alpha-Silhouetten · 3–6 Panels · Riss und Schatten', PAD, 112);
ctx.fillStyle = '#55647c';
ctx.font = '15px "Courier Prime"';
ctx.fillText(`${CHAPTER.v2}/page-layouts.mjs · ${CHAPTER.v2}/action-layouts.mjs`, PAD, 138);

PAGE_LAYOUTS.forEach((layout, index) => {
  const col = index % COLUMNS;
  const row = Math.floor(index / COLUMNS);
  const x0 = PAD + col * (TILE_W + GAP_X);
  const y0 = HEADER + row * (TILE_H + GAP_Y);
  const px = x0;
  const py = y0;
  const pw = TILE_W;
  const ph = TILE_H;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = '#111826';
  ctx.fillRect(x0, y0, TILE_W, TILE_H);
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.rect(px, py, pw, ph);
  ctx.clip();

  const room = ctx.createLinearGradient(px, py, px, py + ph);
  room.addColorStop(0, '#0d1422');
  room.addColorStop(1, '#070a12');
  ctx.fillStyle = room;
  ctx.fillRect(px, py, pw, ph);

  layout.cells.forEach((cell) => {
    const cx = px + cell.x * pw;
    const cy = py + cell.y * ph;
    const cw = cell.w * pw;
    const ch = cell.h * ph;
    ctx.fillStyle = panel;
    ctx.fillRect(cx, cy, cw, ch);
    const light = ctx.createRadialGradient(cx + cw * 0.3, cy + ch * 0.22, 4, cx + cw * 0.3, cy + ch * 0.22, Math.max(cw, ch) * 0.85);
    light.addColorStop(0, 'rgba(56,189,248,0.18)');
    light.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.fillStyle = light;
    ctx.fillRect(cx, cy, cw, ch);
    // horizon: a panel must look like a picture, not a box
    ctx.strokeStyle = 'rgba(226,232,240,0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx + 4, cy + ch * 0.68);
    ctx.lineTo(cx + cw - 4, cy + ch * 0.68);
    ctx.stroke();
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2;
    ctx.strokeRect(cx + 1, cy + 1, cw - 2, ch - 2);
  });

  if (layout.overlay === 'silhouette') {
    drawShade(ctx, { x: px, y: py, w: pw, h: ph }, layout.shade ?? 0.5);
    const area = layout.overlayRect || { x: 0.42, y: 0.12, w: 0.4, h: 0.82 };
    ctx.save();
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = 'rgba(232,121,249,0.6)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px + area.x * pw, py + area.y * ph, area.w * pw, area.h * ph);
    ctx.restore();
  } else if (layout.shade) {
    drawShade(ctx, { x: px, y: py, w: pw, h: ph }, layout.shade);
  }

  if (layout.break) {
    const dressing = pageDressing({ cells: layout.cells, break: layout.break }, { width: PAGE_W, height: PAGE_H });
    if (dressing?.rect) {
      const bw = Math.max(6, Math.round(dressing.rect.w));
      const bh = Math.max(6, Math.round(dressing.rect.h));
      const tmp = createCanvas(bw, bh);
      drawTornDivider(tmp.getContext('2d'), { x: 0, y: 0, w: bw, h: bh, seed: dressing.seed });
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        tmp,
        px + (dressing.rect.x / PAGE_W) * pw,
        py + (dressing.rect.y / PAGE_H) * ph,
        (dressing.rect.w / PAGE_W) * pw,
        (dressing.rect.h / PAGE_H) * ph,
      );
      ctx.restore();
    }
  }

  if (layout.action) {
    const ordered = [...layout.action.slots].sort((a, b) => a.z - b.z);
    for (const slot of ordered) drawSlot(ctx, slot, layout.cells[slot.cell], px, py, pw, ph);
    const bubble = layout.action.bubble;
    if (bubble) {
      const cell = layout.cells[bubble.cell];
      ctx.save();
      ctx.beginPath();
      ctx.rect(px + cell.x * pw, py + cell.y * ph, cell.w * pw, cell.h * ph);
      ctx.clip();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = 'rgba(251,191,36,0.75)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(
        px + (cell.x + bubble.x * cell.w) * pw,
        py + (cell.y + bubble.y * cell.h) * ph,
        bubble.w * cell.w * pw,
        bubble.h * cell.h * ph,
      );
      ctx.restore();
    }
  }

  // page border over everything, so a splash still reads as paper
  ctx.strokeStyle = 'rgba(226,232,240,0.22)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1);
  ctx.restore();

  // kind marker
  const kindColor = layout.action ? accent.action : layout.kind === 'splash' ? accent.splash : layout.break ? accent.torn : accent.strip;
  ctx.fillStyle = kindColor;
  ctx.fillRect(x0, y0 + ph + 20, 18, 4);

  // label
  ctx.fillStyle = '#64748b';
  ctx.font = '17px "Courier Prime"';
  ctx.fillText(String(index + 1).padStart(2, '0'), x0 + 26, y0 + ph + 28);
  ctx.fillStyle = '#f1f5f9';
  ctx.font = '20px "Barlow SemiBold"';
  ctx.fillText(layout.name, x0 + 26, y0 + ph + 54);
  ctx.fillStyle = '#7d8ba3';
  ctx.font = '15px "Courier Prime"';
  if (layout.action) {
    const meta = `${layout.action.figures}F · ${layout.action.framing} · ${layout.action.angle}`;
    ctx.fillText(meta, x0, y0 + ph + 78);
    ctx.fillStyle = '#5f8f72';
    ctx.font = '13px "Courier Prime"';
    ctx.fillText(`${layout.action.technique} · ${layout.action.slots.length} Slots · ${layout.cells.length} Panels`, x0, y0 + ph + 97);
  } else {
    const meta = layout.kind === 'splash' ? '1 Seite' : `${layout.cells.length} Panels`;
    ctx.fillText(`${layout.id} · ${meta}`, x0, y0 + ph + 78);
  }
});

ctx.fillStyle = '#55647c';
ctx.font = '15px "Courier Prime"';
ctx.fillText('npm run layouts:sheet · Geometrie ist die Quelle, nicht das Bild', PAD, H - 22);

// The catalog is the data. rows/cols are the source form, not part of the
// catalog, and the sheet hash pins the drawing to the geometry.
const layout = PAGE_LAYOUTS.map(({ rows, cols, ...rest }) => rest);
const jpeg = canvas.toBuffer('image/jpeg', QUALITY);
const digest = crypto.createHash('sha256').update(jpeg).digest('hex');
const catalog = {
  format: 'agent-factory.page-layouts/1',
  count: PAGE_LAYOUTS.length,
  sheet: { file: `${PAGE_LAYOUTS.length}-layouts.jpg`, width: W, height: H, bytes: jpeg.length, sha256: digest },
  layouts: layout,
};
const catalogPath = path.join(OUT, 'layouts.json');
const next = `${JSON.stringify(catalog, null, 2)}\n`;

if (process.argv.includes('--check')) {
  const current = fs.existsSync(catalogPath) ? JSON.parse(fs.readFileSync(catalogPath, 'utf8')) : null;
  const trackedCurrent = fs.existsSync(TRACKED) ? fs.readFileSync(TRACKED) : null;
  const errors = [];
  if (!current) errors.push('out/layouts/layouts.json fehlt (npm run layouts:sheet)');
  else {
    if (JSON.stringify(current.layouts) !== JSON.stringify(layout)) errors.push('Katalog weicht von page-layouts.mjs ab');
    if (current.sheet?.sha256 !== digest) errors.push('Bogen ist nicht der Katalog (neu zeichnen)');
  }
  if (!trackedCurrent) errors.push(`${path.relative(ROOT, TRACKED)} fehlt`);
  else if (!trackedCurrent.equals(jpeg)) errors.push(`${path.relative(ROOT, TRACKED)} ist nicht der aktuelle Bogen`);
  if (errors.length) {
    console.error(`LAYOUTS FAIL: ${errors.join(' · ')}`);
    process.exit(1);
  }
  console.log(`LAYOUTS PASS: ${PAGE_LAYOUTS.length} Layouts, Bogen = Katalog = docs/${path.basename(TRACKED)}`);
  process.exit(0);
}

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, `${PAGE_LAYOUTS.length}-layouts.jpg`), jpeg);
fs.writeFileSync(catalogPath, next);
fs.writeFileSync(TRACKED, jpeg);
console.log(`sheet: ${path.join(OUT, `${PAGE_LAYOUTS.length}-layouts.jpg`)} (${W}x${H}, ${(jpeg.length / 1024).toFixed(0)} KiB) · ${PAGE_LAYOUTS.length} layouts`);
console.log(`tracked: ${path.relative(ROOT, TRACKED)}`);
