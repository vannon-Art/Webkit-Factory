// Agent Factory – Dossier-Renderer.
// 1200x1600, dunkles Grid, Akzent pro Agent, gerahmtes Porträt.
// Canvas (skia) + JSON. Keine API, keine Modelle.
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { createCanvas, GlobalFonts, loadImage } = require('@napi-rs/canvas');

const ROOT = path.resolve(import.meta.dirname, '..');
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'dossier/agents.json'), 'utf8'));
const OUT = path.join(ROOT, 'out/dossiers');
fs.mkdirSync(OUT, { recursive: true });

const W = DATA.canvas[0], H = DATA.canvas[1];
const B = DATA.base;
const M = 68;

/* ---------- Fonts ---------- */

const fontFiles = [
  ['Barlow-Regular.ttf', 'Barlow'],
  ['Barlow-Medium.ttf', 'BarlowMed'],
  ['Barlow-SemiBold.ttf', 'BarlowSemi'],
  ['Barlow-Italic.ttf', 'BarlowItalic'],
  ['BarlowCondensed-ExtraBold.ttf', 'BarlowCond'],
];
for (const [file, alias] of fontFiles) GlobalFonts.registerFromPath(path.join(ROOT, 'assets/fonts', file), alias);

/* ---------- Helpers ---------- */

function hexRgba(hex, alpha = 1) {
  const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function tracked(ctx, str, x, y, spacing) {
  let cx = x;
  for (const ch of str) {
    ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + spacing;
  }
}

function trackedWidth(ctx, str, spacing) {
  let w = 0;
  for (const ch of str) w += ctx.measureText(ch).width + spacing;
  return w;
}

function wrap(ctx, str, maxWidth) {
  const words = str.split(/\s+/);
  const lines = [];
  let cur = '';
  for (const word of words) {
    const test = cur ? `${cur} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth || !cur) cur = test;
    else { lines.push(cur); cur = word; }
  }
  if (cur) lines.push(cur);
  return lines;
}

function paragraph(ctx, str, x, y, size, lineHeight, maxWidth, color, font = 'Barlow') {
  ctx.font = `${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  const lines = wrap(ctx, str, maxWidth);
  lines.forEach((line, i) => ctx.fillText(line, x, y + i * lineHeight));
  return lines.length * lineHeight;
}

/* ---------- Background ---------- */

function drawBackground(ctx, accent) {
  ctx.fillStyle = B.background;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(28,49,80,0.42)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0.5; x < W; x += 40) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
  for (let y = 0.5; y < H; y += 40) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
  ctx.stroke();

  const g1 = ctx.createRadialGradient(980, 360, 0, 980, 360, 780);
  g1.addColorStop(0, hexRgba(accent, 0.20));
  g1.addColorStop(1, hexRgba(accent, 0));
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, W, H);

  const g2 = ctx.createRadialGradient(120, 1420, 0, 120, 1420, 720);
  g2.addColorStop(0, 'rgba(27,79,138,0.22)');
  g2.addColorStop(1, 'rgba(27,79,138,0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, W, H);

  const vig = ctx.createRadialGradient(600, 720, 280, 600, 720, 1080);
  vig.addColorStop(0.55, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
}

/* ---------- Portrait ---------- */

const CARD = { x: 478, y: 218, w: 658, h: 712, r: 22 };

async function drawPortrait(ctx, agent) {
  const { x, y, w, h, r } = CARD;
  const img = await loadImage(path.join(ROOT, agent.portrait));

  // Glow
  ctx.save();
  ctx.strokeStyle = agent.accent;
  ctx.lineWidth = 2;
  ctx.shadowColor = agent.accent;
  ctx.shadowBlur = 38;
  ctx.globalAlpha = 0.9;
  rr(ctx, x, y, w, h, r);
  ctx.stroke();
  ctx.restore();

  // Karte
  ctx.save();
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = '#0c1728';
  ctx.fill();
  ctx.clip();

  // Cover-Crop
  const ir = img.width / img.height;
  const tr = w / h;
  let sx = 0, sy = 0, sw = img.width, sh = img.height;
  if (ir > tr) { sw = img.height * tr; sx = (img.width - sw) / 2; }
  else { sh = img.width / tr; sy = (img.height - sh) / 2; }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();

  // Rahmen
  ctx.save();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = 'rgba(255,255,255,0.80)';
  rr(ctx, x + 1.2, y + 1.2, w - 2.4, h - 2.4, r - 1);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = hexRgba(agent.accent, 0.65);
  rr(ctx, x + 0.75, y + 0.75, w - 1.5, h - 1.5, r);
  ctx.stroke();
  ctx.restore();
}

/* ---------- Text ---------- */

function drawOverlay(ctx, agent) {
  const accent = agent.accent;

  // Kopf
  ctx.textAlign = 'left';
  ctx.font = '17px BarlowSemi';
  ctx.fillStyle = accent;
  tracked(ctx, `${DATA.brand} / DOSSIER ${agent.dossier}`, M, 62, 2.2);

  let nameSize = 112;
  ctx.font = `${nameSize}px BarlowCond`;
  while (ctx.measureText(agent.name).width > 405 && nameSize > 80) {
    nameSize -= 2;
    ctx.font = `${nameSize}px BarlowCond`;
  }
  ctx.fillStyle = B.ink;
  ctx.fillText(agent.name, M - 2, 172);

  ctx.font = `${agent.subtitleSize || 26}px BarlowSemi`;
  ctx.fillStyle = accent;
  tracked(ctx, agent.subtitle, M, 212, 0.7);

  ctx.fillStyle = hexRgba(accent, 0.85);
  ctx.fillRect(M, 238, W - M * 2, 1.5);

  // Linke Spalte
  let y = 300;
  const colW = 350;

  ctx.font = '16px BarlowSemi';
  ctx.fillStyle = accent;
  tracked(ctx, 'LEITMOTIV', M, y, 2.2);
  let h = paragraph(ctx, agent.leitmotiv, M, y + 40, 24, 35, colW, B.body);
  y = y + 40 + h + 34;

  ctx.font = '16px BarlowSemi';
  ctx.fillStyle = accent;
  tracked(ctx, 'CHARAKTER', M, y, 2.2);
  h = paragraph(ctx, agent.charakter, M, y + 40, 24, 35, colW, B.body);
  y = y + 40 + h + 26;

  // Blinder Fleck
  const boxX = M, boxW = 362, pad = 24;
  const boxY = Math.max(700, y);
  ctx.font = '19px Barlow';
  const blindLines = wrap(ctx, agent.blind, boxW - pad * 2);
  const boxH = 76 + blindLines.length * 28 + 16;
  ctx.fillStyle = 'rgba(10,26,47,0.72)';
  rr(ctx, boxX, boxY, boxW, boxH, 18);
  ctx.fill();
  ctx.strokeStyle = hexRgba(accent, 0.9);
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.font = '16px BarlowSemi';
  ctx.fillStyle = accent;
  tracked(ctx, 'BLINDER FLECK', boxX + pad, boxY + 40, 1.8);
  ctx.font = '19px Barlow';
  ctx.fillStyle = B.body;
  blindLines.forEach((line, i) => ctx.fillText(line, boxX + pad, boxY + 76 + i * 28));

  // Panel
  const panelX = M, panelY = 1018, panelW = W - M * 2, panelH = 380;
  ctx.fillStyle = 'rgba(11,24,48,0.82)';
  rr(ctx, panelX, panelY, panelW, panelH, 20);
  ctx.fill();
  ctx.strokeStyle = B.panelBorder;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.font = '21px BarlowSemi';
  ctx.fillStyle = accent;
  tracked(ctx, 'WAS SIE EINBRINGT', panelX + 32, panelY + 54, 1.6);

  const cols = [panelX + 32, panelX + 557];
  const rows = [panelY + 112, panelY + 182];
  agent.contributions.forEach((item, i) => {
    const cx = cols[i % 2], cy = rows[Math.floor(i / 2)];
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(cx + 6, cy - 6, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '18px Barlow';
    ctx.fillStyle = B.body;
    ctx.fillText(item, cx + 26, cy);
  });

  ctx.font = '14px BarlowMed';
  ctx.fillStyle = B.muted;
  tracked(ctx, 'SYSTEMBEITRAG', panelX + 32, panelY + 320, 1.4);
  ctx.font = '18px BarlowSemi';
  ctx.fillStyle = B.ink;
  ctx.fillText(agent.system, panelX + 190, panelY + 320);

  // Zitat
  const qX = M, qY = 1430, qW = W - M * 2, qH = 98;
  let qSize = 21;
  ctx.font = `italic ${qSize}px BarlowItalic`;
  const quote = `„${agent.quote}“`;
  while (qSize > 15.5 && ctx.measureText(quote).width > qW - 48) {
    qSize -= 0.5;
    ctx.font = `italic ${qSize}px BarlowItalic`;
  }
  ctx.fillStyle = agent.quoteBg;
  rr(ctx, qX, qY, qW, qH, 14);
  ctx.fill();
  ctx.fillStyle = '#0a1322';
  ctx.fillText(quote, qX + 32, qY + qH / 2 + qSize * 0.34);

  // Fußzeile
  ctx.font = '14px Barlow';
  ctx.fillStyle = B.muted;
  ctx.textAlign = 'left';
  ctx.fillText(agent.footer, M, 1570);
  ctx.textAlign = 'right';
  ctx.font = '14px BarlowMed';
  ctx.fillText(agent.page, W - M, 1570);
  ctx.textAlign = 'left';
}

/* ---------- Grain ---------- */

function grain(ctx) {
  const n = createCanvas(240, 320);
  const nc = n.getContext('2d');
  const data = nc.createImageData(240, 320);
  for (let i = 0; i < 240 * 320; i++) {
    const v = 160 + Math.floor(Math.random() * 90);
    data.data[i * 4] = v;
    data.data[i * 4 + 1] = v;
    data.data[i * 4 + 2] = v;
    data.data[i * 4 + 3] = Math.floor(Math.random() * 26);
  }
  nc.putImageData(data, 0, 0);
  ctx.save();
  ctx.globalAlpha = 0.30;
  ctx.fillStyle = ctx.createPattern(n, 'repeat');
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

/* ---------- Run ---------- */

for (const agent of DATA.agents) {
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  drawBackground(ctx, agent.accent);
  drawOverlay(ctx, agent);
  await drawPortrait(ctx, agent);
  grain(ctx);

  const png = canvas.toBuffer('image/png');
  const file = path.join(OUT, `${agent.dossier}-${agent.id}.jpg`);
  await sharp(png).jpeg({ quality: 94, mozjpeg: true }).toFile(file);
  console.log('dossier', agent.dossier, agent.name, '->', path.relative(ROOT, file));
}

fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({
  count: DATA.agents.length,
  items: DATA.agents.map((a) => ({
    id: a.id,
    dossier: a.dossier,
    page: a.page,
    name: a.name,
    subtitle: a.subtitle,
    accent: a.accent,
    file: `${a.dossier}-${a.id}.jpg`,
  })),
}, null, 2));
console.log('index -> out/dossiers/index.json');
