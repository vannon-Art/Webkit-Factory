// Draws the 20 fixed page layouts as a contact sheet, from the same geometry
// the storyboard uses. The sheet is the visible catalog: 20 wireframes with
// their ids, their panel counts, their tears and their silhouettes.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { PAGE_LAYOUTS } from '../chapter01/v2/page-layouts.mjs';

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
ctx.fillText('20 FESTE SEITEN-LAYOUTS', PAD, 76);
ctx.fillStyle = '#8ea0bb';
ctx.font = '21px Barlow';
ctx.fillText('3–6 Panels · eine volle Seite mit Silhouette und Schatten · gerissenes Papier als Trennung', PAD, 112);
ctx.fillStyle = '#55647c';
ctx.font = '15px "Courier Prime"';
ctx.fillText('chapter01/v2/page-layouts.mjs', PAD, 138);

const seeded = (seed) => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

// A standing figure: head, shoulders, coat. Coordinates in page fractions.
function silhouette(c, px, py, pw, ph) {
  const cx = px + pw / 2;
  const headY = py + ph * 0.2;
  const headR = pw * 0.12;
  const shoulderY = headY + headR * 1.02;
  c.save();
  c.fillStyle = 'rgba(3,5,10,0.95)';
  c.beginPath();
  c.arc(cx, headY, headR, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.moveTo(cx - pw * 0.1, shoulderY);
  c.quadraticCurveTo(cx - pw * 0.33, shoulderY + ph * 0.06, cx - pw * 0.34, py + ph);
  c.lineTo(cx + pw * 0.34, py + ph);
  c.quadraticCurveTo(cx + pw * 0.33, shoulderY + ph * 0.06, cx + pw * 0.1, shoulderY);
  c.closePath();
  c.fill();
  // rim light on the right edge of the figure
  c.strokeStyle = 'rgba(232,121,249,0.7)';
  c.lineWidth = 2.5;
  c.beginPath();
  c.arc(cx, headY, headR, -Math.PI * 0.4, Math.PI * 0.4);
  c.stroke();
  c.beginPath();
  c.moveTo(cx + headR * 0.92, headY + headR * 0.4);
  c.quadraticCurveTo(cx + pw * 0.33, shoulderY + ph * 0.06, cx + pw * 0.34, py + ph);
  c.stroke();
  c.restore();
}

// A torn paper edge: dark gap, two jagged lips, a soft shadow.
function tear(c, px, py, pw, ph, axis, at, seed) {
  const rnd = seeded(seed);
  c.save();
  if (axis === 'corner') {
    const size = at * Math.min(pw, ph);
    c.beginPath();
    c.moveTo(px + pw, py);
    c.lineTo(px + pw, py + size * 0.9);
    for (let i = 8; i >= 1; i -= 1) {
      const f = i / 8;
      c.lineTo(px + pw - size * f + (rnd() - 0.5) * 12, py + size * f * 0.92 + (rnd() - 0.5) * 8);
    }
    c.lineTo(px + pw - size, py);
    c.closePath();
    // the missing corner shows what is behind the page, so it reads as a tear
    const behind = c.createLinearGradient(px + pw - size, py, px + pw, py + size);
    behind.addColorStop(0, '#02040a');
    behind.addColorStop(1, '#0e1626');
    c.fillStyle = behind;
    c.fill();
    c.strokeStyle = 'rgba(243,245,249,0.95)';
    c.lineWidth = 4;
    c.stroke();
    c.strokeStyle = 'rgba(0,0,0,0.6)';
    c.lineWidth = 10;
    c.stroke();
  } else {
    const y = py + ph * at;
    const steps = 18;
    const points = [];
    for (let i = 0; i <= steps; i += 1) {
      const f = i / steps;
      points.push([px + pw * f, y + (i === 0 || i === steps ? 0 : (rnd() - 0.5) * 22)]);
    }
    // the tear reads as a gap: a dark band first
    c.beginPath();
    c.moveTo(points[0][0], points[0][1] - 7);
    for (const [x, yy] of points) c.lineTo(x, yy - 7);
    for (let i = points.length - 1; i >= 0; i -= 1) c.lineTo(points[i][0], points[i][1] + 7);
    c.closePath();
    c.fillStyle = '#080b12';
    c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.55)';
    c.lineWidth = 9;
    c.beginPath();
    points.forEach(([x, yy], index) => (index ? c.lineTo(x, yy + 4) : c.moveTo(x, yy + 4)));
    c.stroke();
    c.strokeStyle = 'rgba(243,245,249,0.92)';
    c.lineWidth = 2.5;
    c.beginPath();
    points.forEach(([x, yy], index) => (index ? c.lineTo(x, yy) : c.moveTo(x, yy)));
    c.stroke();
  }
  c.restore();
}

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
    ctx.fillStyle = `rgba(4,6,12,${layout.shade ?? 0.5})`;
    ctx.fillRect(px, py, pw, ph);
    silhouette(ctx, px, py, pw, ph);
  } else if (layout.shade) {
    ctx.fillStyle = `rgba(4,6,12,${layout.shade})`;
    ctx.fillRect(px, py, pw, ph);
  }

  if (layout.break) {
    tear(ctx, px, py, pw, ph, layout.break.axis, layout.break.at, layout.break.seed);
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
  sheet: { file: '20-layouts.jpg', width: W, height: H, bytes: jpeg.length, sha256: digest },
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
fs.writeFileSync(path.join(OUT, '20-layouts.jpg'), jpeg);
fs.writeFileSync(catalogPath, next);
console.log(`sheet: ${path.join(OUT, '20-layouts.jpg')} (${W}x${H}) · ${PAGE_LAYOUTS.length} layouts`);
