// Draws the fixed page layouts as a contact sheet, from the same geometry the
// storyboard uses. The sheet is the visible catalog: wireframes with their ids,
// their panel counts and their tears.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { PAGE_LAYOUTS } from '../chapter01/v2/page-layouts.mjs';
import { drawShade, drawTornDivider, pageDressing } from '../chapter01/v2/page-dressing.mjs';

const require = createRequire(import.meta.url);
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'out/layouts');

for (const [file, alias] of [
  ['Barlow-Regular.ttf', 'Barlow'],
  ['Barlow-SemiBold.ttf', 'Barlow SemiBold'],
  ['BarlowCondensed-ExtraBold.ttf', 'Barlow Condensed'],
  ['CourierPrime.ttf', 'Courier Prime'],
]) {
  GlobalFonts.registerFromPath(path.join(ROOT, 'assets/fonts', file), alias);
}

const COLUMNS = 5;
const TILE_W = 300;
const TILE_H = 420;
// A chapter page: dressings are drawn at this size, then scaled into a tile.
const PAGE_W = 1080;
const PAGE_H = 1600;
const GAP_X = 46;
const GAP_Y = 92;
const PAD = 58;
const HEADER = 152;
const FOOTER = 132;
const ROWS = Math.ceil(PAGE_LAYOUTS.length / COLUMNS);
const W = PAD * 2 + COLUMNS * TILE_W + (COLUMNS - 1) * GAP_X;
const H = HEADER + ROWS * TILE_H + (ROWS - 1) * GAP_Y + FOOTER;

const canvas = createCanvas(W, H);
const ctx = canvas.getContext('2d');

const ink = '#0b0e14';
const panel = '#1a2333';
const edge = '#3b4b63';
const accent = { strip: '#38bdf8', splash: '#e879f9', torn: '#f59e0b' };

ctx.fillStyle = ink;
ctx.fillRect(0, 0, W, H);

ctx.fillStyle = '#f8fafc';
ctx.font = '46px "Barlow Condensed"';
ctx.fillText(`${PAGE_LAYOUTS.length} FESTE SEITEN-LAYOUTS`, PAD, 76);
ctx.fillStyle = '#8ea0bb';
ctx.font = '21px Barlow';
ctx.fillText('3–6 Panels · eine volle Seite mit Silhouette und Schatten · gerissenes Papier als Trennung', PAD, 112);
ctx.fillStyle = '#55647c';
ctx.font = '15px "Courier Prime"';
ctx.fillText('chapter01/v2/page-layouts.mjs', PAD, 138);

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
    // Wireframe, not a figure: the catalog marks the area, the page fills it
    // with a real cutout. No second silhouette drawing exists.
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
    // Same door as the page: the sheet asks `pageDressing` for the band.
    const dressing = pageDressing({ cells: layout.cells, break: layout.break }, { width: PAGE_W, height: PAGE_H });
    if (dressing?.rect) {
      // Same function, same seed, drawn at page size and point-sampled into the
      // tile: the paper-to-void ratio survives the shrink instead of blurring.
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

  // page border over everything, so a splash still reads as paper
  ctx.strokeStyle = 'rgba(226,232,240,0.22)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1);
  ctx.restore();

  // kind marker
  ctx.fillStyle = accent[layout.kind === 'splash' ? 'splash' : layout.break ? 'torn' : 'strip'];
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
  const meta = layout.kind === 'splash' ? '1 Seite' : `${layout.cells.length} Panels`;
  ctx.fillText(`${layout.id} · ${meta}`, x0, y0 + ph + 78);
});

ctx.fillStyle = '#55647c';
ctx.font = '15px "Courier Prime"';
ctx.fillText('npm run layouts:sheet · Geometrie ist die Quelle, nicht das Bild', PAD, H - 22);

// The catalog is the data. rows/cols are the source form, not part of the
// catalog, and the sheet hash pins the drawing to the geometry.
const layout = PAGE_LAYOUTS.map(({ rows, cols, ...rest }) => rest);
const jpeg = canvas.toBuffer('image/jpeg', 92);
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
  if (!current) {
    console.error('LAYOUTS FAIL: out/layouts/layouts.json fehlt (npm run layouts:sheet)');
    process.exit(1);
  }
  const drift = JSON.stringify(current.layouts) !== JSON.stringify(layout);
  const staleSheet = current.sheet?.sha256 !== digest;
  if (drift || staleSheet) {
    console.error(`LAYOUTS FAIL: ${drift ? 'Katalog weicht von page-layouts.mjs ab' : ''} ${staleSheet ? 'Bogen ist nicht der Katalog (neu zeichnen)' : ''}`.trim());
    process.exit(1);
  }
  console.log(`LAYOUTS PASS: ${PAGE_LAYOUTS.length} Layouts, Bogen = Katalog`);
  process.exit(0);
}

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, `${PAGE_LAYOUTS.length}-layouts.jpg`), jpeg);
fs.writeFileSync(catalogPath, next);
console.log(`sheet: ${path.join(OUT, `${PAGE_LAYOUTS.length}-layouts.jpg`)} (${W}x${H}) · ${PAGE_LAYOUTS.length} layouts`);
