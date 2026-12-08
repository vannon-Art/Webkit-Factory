// Kapitel 01 — vertikaler Webtoon-Renderer.
// 52 Panels + Cover, 1080 px breit. Game of Life, Terminal, UI und Notizbuch
// werden prozedural gezeichnet; nur die Masterhintergründe sind generierte Bilder.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import sharp from 'sharp';
import { mulberry32, hashString } from '../webtoon/shuffle.mjs';

const require = createRequire(import.meta.url);
const { createCanvas, GlobalFonts, loadImage } = require('@napi-rs/canvas');

const ROOT = path.resolve(import.meta.dirname, '..');
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'chapter01/chapter.json'), 'utf8'));
const OUT = path.join(ROOT, 'out/chapter01');
const PAGES = path.join(OUT, 'pages');
const W = DATA.meta.width;
const PAL = DATA.meta.palette;

const fonts = [
  ['Barlow-Regular.ttf', 'Barlow'],
  ['Barlow-Medium.ttf', 'BarlowMed'],
  ['Barlow-SemiBold.ttf', 'BarlowSemi'],
  ['Barlow-Italic.ttf', 'BarlowItalic'],
  ['BarlowCondensed-ExtraBold.ttf', 'BarlowCond'],
  ['Bangers-Regular.ttf', 'Bangers'],
  ['CourierPrime.ttf', 'Mono'],
];
for (const [file, alias] of fonts) {
  const abs = path.join(ROOT, 'assets/fonts', file);
  if (fs.existsSync(abs)) GlobalFonts.registerFromPath(abs, alias);
}

/* --------------------------------------------------------------- helpers */

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const rgba = (hex, a = 1) => {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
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
function fitFont(ctx, text, maxWidth, start, font, min = 18) {
  let size = start;
  ctx.font = `${size}px ${font}`;
  while (ctx.measureText(text).width > maxWidth && size > min) {
    size -= 2;
    ctx.font = `${size}px ${font}`;
  }
  return size;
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
async function image(rel) {
  if (imageCache.has(rel)) return imageCache.get(rel);
  const img = await loadImage(path.join(ROOT, rel));
  imageCache.set(rel, img);
  return img;
}

/* --------------------------------------------------------------- effects */

function rain(ctx, W, H, seed, strength = 1) {
  const rng = mulberry32(hashString(seed));
  ctx.save();
  ctx.strokeStyle = 'rgba(200,235,255,0.24)';
  for (let i = 0; i < 230; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const len = 10 + rng() * 40;
    ctx.globalAlpha = (0.08 + rng() * 0.28) * strength;
    ctx.lineWidth = 0.6 + rng() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - len * 0.18, y + len);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.22 * strength;
  ctx.fillStyle = 'rgba(160,220,255,1)';
  for (let i = 0; i < 70; i++) {
    ctx.beginPath();
    ctx.arc(rng() * W, rng() * H, 0.5 + rng() * 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function vignette(ctx, W, H, strength = 0.48) {
  const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.hypot(W, H) * 0.62);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${strength})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function grain(ctx, W, H, seed, strength = 0.22) {
  const rng = mulberry32(hashString(`grain:${seed}`));
  const tile = createCanvas(180, 240);
  const tc = tile.getContext('2d');
  const data = tc.createImageData(180, 240);
  for (let i = 0; i < 180 * 240; i++) {
    const v = 130 + Math.floor(rng() * 120);
    data.data[i * 4] = v;
    data.data[i * 4 + 1] = v;
    data.data[i * 4 + 2] = v;
    data.data[i * 4 + 3] = Math.floor(rng() * 32);
  }
  tc.putImageData(data, 0, 0);
  ctx.save();
  ctx.globalAlpha = 0.45 * strength;
  ctx.fillStyle = ctx.createPattern(tile, 'repeat');
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

/* --------------------------------------------------------------- game */

function makeGrid(cols, rows, seed) {
  const rng = mulberry32(hashString(`game:${seed}`));
  const g = Array.from({ length: rows }, () => Array(cols).fill(0));
  for (let y = 2; y < rows - 2; y++) {
    for (let x = 2; x < cols - 2; x++) if (rng() < 0.24) g[y][x] = 1;
  }
  const cx = Math.floor(cols / 2), cy = Math.floor(rows / 2);
  for (const [dx, dy] of [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]]) g[cy + dy]?.[cx + dx] !== undefined && (g[cy + dy][cx + dx] = 1);
  for (const [dx, dy] of [[0, 0], [1, 0], [2, 0]]) g[cy - 4 + dy] && (g[cy - 4 + dy][cx - 4] = 1);
  return g;
}
function stepGrid(g) {
  const rows = g.length, cols = g[0].length;
  const n = Array.from({ length: rows }, () => Array(cols).fill(0));
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      let c = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!(dx === 0 && dy === 0)) c += g[y + dy][x + dx];
      n[y][x] = g[y][x] ? (c === 2 || c === 3 ? 1 : 0) : (c === 3 ? 1 : 0);
    }
  }
  return n;
}
function simulate(seed, steps, cols = 26, rows = 18) {
  let g = makeGrid(cols, rows, seed);
  for (let i = 0; i < steps; i++) g = stepGrid(g);
  return g;
}
function drawGameWindow(ctx, x, y, w, h, opts) {
  const { seed, steps, label, frozen } = opts;
  const cols = opts.cols || 26, rows = opts.rows || 18;
  ctx.save();
  ctx.fillStyle = '#03060a';
  rr(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = frozen ? '#7f1d1d' : '#1f3b5e';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#08111d';
  ctx.fillRect(x + 1, y + 1, w - 2, 40);
  ctx.fillStyle = frozen ? '#ef4444' : '#34d399';
  ctx.beginPath();
  ctx.arc(x + 20, y + 21, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9fb0c8';
  ctx.font = '13px Mono';
  ctx.textAlign = 'left';
  ctx.fillText(label || 'GAME OF LIFE', x + 36, y + 26);
  ctx.textAlign = 'right';
  ctx.fillStyle = frozen ? '#ef4444' : '#34d399';
  ctx.fillText(frozen ? 'FROZEN' : 'RUNNING', x + w - 16, y + 26);

  const pad = 26;
  const top = y + 58;
  const gw = w - pad * 2;
  const gh = h - (top - y) - pad;
  const cell = Math.min(gw / cols, gh / rows);
  const ox = x + pad + (gw - cell * cols) / 2;
  const oy = top + (gh - cell * rows) / 2;
  const grid = simulate(seed, steps, cols, rows);

  ctx.fillStyle = '#02050a';
  ctx.fillRect(ox - 4, oy - 4, cell * cols + 8, cell * rows + 8);
  ctx.strokeStyle = 'rgba(56,189,248,0.10)';
  ctx.lineWidth = 0.7;
  for (let i = 0; i <= cols; i++) {
    ctx.beginPath(); ctx.moveTo(ox + i * cell, oy); ctx.lineTo(ox + i * cell, oy + cell * rows); ctx.stroke();
  }
  for (let j = 0; j <= rows; j++) {
    ctx.beginPath(); ctx.moveTo(ox, oy + j * cell); ctx.lineTo(ox + cell * cols, oy + j * cell); ctx.stroke();
  }
  // Ghost history: previous generations stay visible as dead traces.
  if (steps > 0) {
    let hg = simulate(seed, Math.max(0, steps - 7), cols, rows);
    const history = [];
    for (let i = 0; i < 7; i++) { history.push(hg); hg = stepGrid(hg); }
    for (let hi = 0; hi < history.length; hi++) {
      ctx.fillStyle = `rgba(52,211,153,${0.035 + hi * 0.012})`;
      for (let yy = 0; yy < rows; yy++) {
        for (let xx = 0; xx < cols; xx++) {
          if (!history[hi][yy][xx]) continue;
          ctx.fillRect(ox + xx * cell + 2, oy + yy * cell + 2, Math.max(2, cell - 4), Math.max(2, cell - 4));
        }
      }
    }
  }
  const rng = mulberry32(hashString(`cells:${seed}:${steps}`));
  for (let yy = 0; yy < rows; yy++) {
    for (let xx = 0; xx < cols; xx++) {
      if (!grid[yy][xx]) continue;
      const live = rng() > 0.22;
      ctx.fillStyle = live ? '#d1fae5' : '#34d399';
      ctx.shadowColor = '#34d399';
      ctx.shadowBlur = 10;
      rr(ctx, ox + xx * cell + 1, oy + yy * cell + 1, Math.max(2, cell - 2), Math.max(2, cell - 2), Math.max(1, cell * 0.12));
      ctx.fill();
    }
  }
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(56,189,248,0.25)';
  ctx.lineWidth = 1;
  const scan = 0.62;
  ctx.beginPath();
  ctx.moveTo(ox, oy + scan * cell * rows);
  ctx.lineTo(ox + cell * cols, oy + scan * cell * rows);
  ctx.globalAlpha = 0.15;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawGamePanel(ctx, panel, H) {
  ctx.fillStyle = PAL.bg;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W * 0.5, H * 0.35, 0, W * 0.5, H * 0.35, W * 0.75);
  glow.addColorStop(0, 'rgba(52,211,153,0.10)');
  glow.addColorStop(1, 'rgba(52,211,153,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  drawGameWindow(ctx, 60, 90, W - 120, H - 190, {
    seed: panel.game?.seed || 'glider',
    steps: panel.game?.step || 0,
    label: panel.game?.label,
    frozen: panel.game?.frozen,
  });
  if (panel.game?.multi) {
    ctx.save();
    ctx.globalAlpha = 0.96;
    drawGameWindow(ctx, W - 430, 120, 370, 245, {
      seed: panel.game.seed, steps: (panel.game.step || 60) + 1,
      label: 'INSET / GENERATION 061', cols: 20, rows: 14,
    });
    drawGameWindow(ctx, W - 430, 385, 370, 245, {
      seed: panel.game.seed, steps: (panel.game.step || 60) + 2,
      label: 'INSET / GENERATION 062', cols: 20, rows: 14,
    });
    ctx.restore();
  }
}

function drawMontage(ctx, panel, H) {
  ctx.fillStyle = PAL.bg;
  ctx.fillRect(0, 0, W, H);
  const steps = panel.game?.steps || [20, 40, 55];
  const labels = ['NACH 20 MINUTEN', 'NACH 40 MINUTEN', 'NACH 55 MINUTEN'];
  steps.forEach((s, i) => {
    drawGameWindow(ctx, 60, 70 + i * 340, W - 120, 300, {
      seed: panel.game?.seed || 'glider',
      steps: s,
      label: labels[i],
    });
  });
}

/* ------------------------------------------------------------ terminal */

function terminalColor(tone) {
  if (tone === 'shinon') return PAL.shinon;
  if (tone === 'vannon') return PAL.vannon;
  if (tone === 'alert') return PAL.danger;
  if (tone === 'code') return PAL.green;
  return '#e5edf7';
}

function drawTerminalPanel(ctx, panel, H) {
  ctx.fillStyle = '#020408';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(56,189,248,0.055)';
  for (let y = 0; y < H; y += 36) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  for (let x = 0; x < W; x += 36) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }

  const t = panel.terminal || {};
  const bodyBottom = panel.dialogue?.length ? H - 360 : H - 230;
  const x = 64, y = 190, w = W - 128, h = bodyBottom - y;
  ctx.save();
  ctx.shadowColor = t.alert ? rgba(PAL.danger, 0.6) : 'rgba(56,189,248,0.35)';
  ctx.shadowBlur = 34;
  ctx.fillStyle = '#050a10';
  rr(ctx, x, y, w, h, 7);
  ctx.fill();
  ctx.strokeStyle = t.alert ? PAL.danger : '#1f3b5e';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#0a1522';
  ctx.fillRect(x + 1, y + 1, w - 2, 46);
  ctx.fillStyle = '#1f3b5e';
  ctx.fillRect(x + 1, y + 47, w - 2, 1);
  ctx.font = '14px Mono';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9fb0c8';
  ctx.fillText(`› ${(t.title || 'TERMINAL').toUpperCase()}`, x + 22, y + 29);
  ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x + w - 70 + i * 18, y + 24, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 1, y + 48, w - 2, h - 49);
  ctx.clip();
  let cy = y + 100;
  if (t.big) {
    const big = t.big.toUpperCase();
    const size = fitFont(ctx, big, w - 100, t.green ? 104 : 116, 'BarlowCond', 42);
    ctx.font = `${size}px BarlowCond`;
    ctx.textAlign = 'center';
    ctx.fillStyle = t.green ? PAL.green : '#f4efe3';
    ctx.shadowColor = t.green ? PAL.green : PAL.shinon;
    ctx.shadowBlur = 38;
    ctx.fillText(big, x + w / 2, y + 190);
    ctx.shadowColor = 'transparent';
    if (t.green) {
      ctx.font = '14px Mono';
      ctx.fillStyle = rgba(PAL.green, 0.7);
      ctx.fillText('LEGACY QUEUE / AUTH: NONE / ORIGIN: UNKNOWN', x + w / 2, y + 224);
    }
    cy = y + 300;
  }
  ctx.textAlign = 'left';
  const lines = t.lines || [];
  for (const line of lines) {
    const text = typeof line === 'string' ? line : line.text;
    const tone = typeof line === 'string' ? 'system' : line.tone;
    ctx.font = '23px Mono';
    ctx.fillStyle = terminalColor(tone);
    const max = w - 100;
    const wrapped = wrap(ctx, text, max);
    for (const l of wrapped) {
      ctx.fillText(l, x + 44, cy);
      cy += 36;
    }
    cy += 12;
    if (cy > y + h - 40) break;
  }
  if (t.cursor) {
    ctx.fillStyle = PAL.green;
    ctx.fillRect(x + 44, cy - 22, 12, 24);
  }
  if (!t.big && !lines.length) {
    ctx.textAlign = 'center';
    ctx.font = '48px BarlowCond';
    ctx.fillStyle = 'rgba(159,176,200,0.09)';
    ctx.fillText('AWAITING INPUT', x + w / 2, y + h / 2);
    ctx.font = '12px Mono';
    ctx.fillStyle = 'rgba(159,176,200,0.28)';
    ctx.fillText('NO PACKET / SESSION OPEN / NO RESPONSE', x + w / 2, y + h / 2 + 30);
    ctx.textAlign = 'left';
  }
  ctx.restore();

  ctx.textAlign = 'left';
  ctx.font = '11px Mono';
  ctx.fillStyle = 'rgba(159,176,200,0.45)';
  ctx.fillText('AGENT FACTORY // SHINON SESSION // 03:12', x + 22, y + h - 18);
}

/* ------------------------------------------------------------------ UI */

function drawUI(ctx, panel, H) {
  ctx.fillStyle = '#060b12';
  ctx.fillRect(0, 0, W, H);
  const ui = panel.ui || {};
  ctx.font = '14px Mono';
  ctx.textAlign = 'left';
  ctx.fillStyle = PAL.shinon;
  ctx.fillText(ui.mode === 'permissions' ? 'SHINON / PERMISSIONS' : 'SHINON / TASK GRAPH', 64, 70);
  ctx.fillStyle = 'rgba(159,176,200,0.5)';
  ctx.fillText(`03:05 // ${ui.mode === 'permissions' ? 'SCOPE: READ' : 'NODES: 04 // EDGES: 03'}`, 64, 92);
  ctx.strokeStyle = '#1f3b5e';
  ctx.beginPath();
  ctx.moveTo(64, 110);
  ctx.lineTo(W - 64, 110);
  ctx.stroke();

  if (ui.mode === 'conflict') {
    const x = 70, y = 180, w = W - 140, h = H - 330;
    ctx.fillStyle = 'rgba(255,61,90,0.06)';
    ctx.strokeStyle = PAL.danger;
    ctx.lineWidth = 2;
    rr(ctx, x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PAL.danger;
    ctx.font = '15px Mono';
    ctx.fillText('CONFLICT / BLOCKER', x + 30, y + 38);
    ctx.font = '25px BarlowMed';
    ctx.fillStyle = '#f4efe3';
    const lines = wrap(ctx, ui.conflict || 'Zielkonflikt.', w - 60);
    lines.forEach((l, i) => ctx.fillText(l, x + 30, y + 88 + i * 34));
    const cardW = (w - 150) / 2, cardH = 190, cardY = y + 150;
    const cards = [
      { x: x + 30, title: 'T-01 / QUICK PROTOTYPE', speed: 'SPEED 9 / 10', keep: 'MAINTAINABILITY 2 / 10', color: PAL.vannon },
      { x: x + 30 + cardW + 90, title: 'T-02 / EXTENSIBLE', speed: 'SPEED 4 / 10', keep: 'MAINTAINABILITY 9 / 10', color: PAL.shinon },
    ];
    for (const c of cards) {
      ctx.fillStyle = 'rgba(5,10,16,0.72)';
      ctx.strokeStyle = c.color;
      ctx.lineWidth = 1.5;
      rr(ctx, c.x, cardY, cardW, cardH, 6);
      ctx.fill();
      ctx.stroke();
      ctx.font = '13px Mono';
      ctx.fillStyle = c.color;
      ctx.fillText(c.title, c.x + 18, cardY + 30);
      ctx.font = '22px BarlowMed';
      ctx.fillStyle = '#f4efe3';
      ctx.fillText(c.speed, c.x + 18, cardY + 82);
      ctx.fillStyle = '#9fb0c8';
      ctx.font = '18px Barlow';
      ctx.fillText(c.keep, c.x + 18, cardY + 118);
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath(); ctx.moveTo(c.x + 18, cardY + 140); ctx.lineTo(c.x + cardW - 18, cardY + 140); ctx.stroke();
      ctx.font = '12px Mono';
      ctx.fillStyle = 'rgba(159,176,200,0.65)';
      ctx.fillText('NO SAFE MERGE', c.x + 18, cardY + 168);
    }
    ctx.textAlign = 'center';
    ctx.font = '34px BarlowCond';
    ctx.fillStyle = PAL.danger;
    ctx.fillText('VS', x + w / 2, cardY + 105);
    ctx.textAlign = 'left';
    ctx.font = '14px Mono';
    ctx.fillStyle = 'rgba(255,61,90,0.8)';
    ctx.fillText('AUTO-RESOLVE: DISABLED // HUMAN DECISION REQUIRED', x + 30, y + h - 28);
    return;
  }

  if (ui.mode === 'permissions') {
    const x = 64, y = 150, w = W - 128;
    const headers = ['PROCESS', 'SCOPE', 'STATUS'];
    const colX = [x + 28, x + 330, x + 700];
    ctx.font = '13px Mono';
    ctx.fillStyle = 'rgba(159,176,200,0.55)';
    headers.forEach((h, i) => ctx.fillText(h, colX[i], y));
    ctx.strokeStyle = '#1f3b5e';
    ctx.beginPath(); ctx.moveTo(x, y + 18); ctx.lineTo(x + w, y + 18); ctx.stroke();
    const rows = ui.rows || [];
    rows.forEach((row, i) => {
      const ry = y + 64 + i * 78;
      ctx.fillStyle = 'rgba(10,18,32,0.8)';
      rr(ctx, x, ry - 38, w, 62, 5);
      ctx.fill();
      ctx.font = '19px Mono';
      ctx.fillStyle = '#e5edf7';
      ctx.fillText(row.process, colX[0], ry);
      ctx.fillStyle = '#9fb0c8';
      ctx.fillText(row.scope, colX[1], ry);
      ctx.fillStyle = PAL.green;
      ctx.beginPath();
      ctx.arc(colX[2] + 5, ry - 6, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillText('OK', colX[2] + 18, ry);
    });
    const by = y + 64 + rows.length * 78 + 24;
    ctx.font = '14px Mono';
    ctx.fillStyle = PAL.green;
    ctx.fillText('TRUST: CLEAN // NO FOREIGN PROCESS // NO ESCALATION', x + 28, by);
    // Audit footer: fills the dead half of the page with evidence, not decoration.
    const ay = Math.max(by + 54, 620);
    ctx.strokeStyle = 'rgba(56,189,248,0.22)';
    ctx.beginPath(); ctx.moveTo(x, ay); ctx.lineTo(x + w, ay); ctx.stroke();
    ctx.font = '12px Mono';
    ctx.fillStyle = 'rgba(159,176,200,0.55)';
    ctx.fillText('AUDIT LOG / LAST 4 EVENTS', x + 28, ay + 26);
    const log = [
      ['03:04:58', 'orchestrator', 'scope=tasks/*', 'allow'],
      ['03:05:01', 'builder', 'scope=workspace/*', 'allow'],
      ['03:05:03', 'reviewer', 'scope=tests/*', 'allow'],
      ['03:05:06', 'legacy-daemon', 'scope=factory.seed', 'allow'],
    ];
    log.forEach((row, i) => {
      const ly = ay + 60 + i * 34;
      ctx.fillStyle = 'rgba(159,176,200,0.55)';
      ctx.fillText(row[0], x + 28, ly);
      ctx.fillStyle = '#e5edf7';
      ctx.fillText(row[1], x + 140, ly);
      ctx.fillStyle = 'rgba(159,176,200,0.7)';
      ctx.fillText(row[2], x + 360, ly);
      ctx.fillStyle = PAL.green;
      ctx.fillText(row[3], x + 700, ly);
    });
    return;
  }

  const tasks = ui.tasks || [];
  const cw = 430, ch = 220, gap = 24;
  const startX = (W - cw * 2 - gap) / 2;
  const startY = 170;
  const colors = { done: PAL.green, active: PAL.shinon, blocked: PAL.danger, queued: '#9fb0c8' };
  tasks.forEach((t, i) => {
    const x = startX + (i % 2) * (cw + gap);
    const y = startY + Math.floor(i / 2) * (ch + gap);
    ctx.fillStyle = '#0a1220';
    ctx.strokeStyle = i === 2 ? PAL.danger : '#1f3b5e';
    ctx.lineWidth = i === 2 ? 2 : 1;
    rr(ctx, x, y, cw, ch, 8);
    ctx.fill();
    ctx.stroke();
    ctx.font = '13px Mono';
    ctx.fillStyle = 'rgba(159,176,200,0.6)';
    ctx.fillText(t.id, x + 20, y + 30);
    ctx.font = '23px BarlowMed';
    ctx.fillStyle = '#f4efe3';
    const lines = wrap(ctx, t.label, cw - 40);
    lines.forEach((l, j) => ctx.fillText(l, x + 20, y + 72 + j * 30));
    ctx.fillStyle = colors[t.status] || '#9fb0c8';
    ctx.beginPath();
    ctx.arc(x + 26, y + ch - 28, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '12px Mono';
    ctx.fillText(t.status.toUpperCase(), x + 42, y + ch - 23);
  });
  ctx.strokeStyle = 'rgba(56,189,248,0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.moveTo(startX + cw, startY + ch / 2);
  ctx.lineTo(startX + cw + gap, startY + ch / 2);
  ctx.lineTo(startX + cw + gap, startY + ch + gap / 2);
  ctx.lineTo(startX + cw, startY + ch + gap / 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Dependency map under the task cards.
  const fy = startY + 2 * (ch + gap) + 12;
  const fh = Math.min(270, H - fy - 150);
  if (fh > 140) {
    ctx.fillStyle = 'rgba(8,16,27,0.7)';
    ctx.strokeStyle = '#1f3b5e';
    ctx.lineWidth = 1;
    rr(ctx, 90, fy, W - 180, fh, 6);
    ctx.fill();
    ctx.stroke();
    ctx.font = '12px Mono';
    ctx.fillStyle = 'rgba(159,176,200,0.55)';
    ctx.fillText('DEPENDENCY MAP / CURRENT', 112, fy + 26);
    const nodePos = [
      { id: 'T-01', x: 150, y: fy + 72 },
      { id: 'T-02', x: 430, y: fy + 72 },
      { id: 'T-03', x: 710, y: fy + 72 },
      { id: 'T-04', x: 430, y: fy + 150 },
    ];
    const nodes = nodePos.map((n) => {
      const t = tasks.find((x) => x.id === n.id);
      return { ...n, c: colors[t?.status] || '#9fb0c8' };
    });
    ctx.strokeStyle = 'rgba(56,189,248,0.4)';
    ctx.beginPath();
    ctx.moveTo(nodes[0].x + 100, nodes[0].y + 20); ctx.lineTo(nodes[1].x, nodes[1].y + 20);
    ctx.moveTo(nodes[1].x + 100, nodes[1].y + 20); ctx.lineTo(nodes[2].x, nodes[2].y + 20);
    ctx.moveTo(nodes[1].x + 50, nodes[1].y + 40); ctx.lineTo(nodes[3].x + 50, nodes[3].y);
    ctx.stroke();
    for (const n of nodes) {
      ctx.fillStyle = 'rgba(5,10,16,0.9)';
      ctx.strokeStyle = n.c;
      ctx.lineWidth = 1.5;
      rr(ctx, n.x, n.y, 100, 40, 5);
      ctx.fill();
      ctx.stroke();
      ctx.font = '13px Mono';
      ctx.fillStyle = n.c;
      ctx.fillText(n.id, n.x + 30, n.y + 25);
    }
    const blocked = tasks.filter((t) => t.status === 'blocked').length;
    const queued = tasks.filter((t) => t.status === 'queued').length;
    ctx.font = '11px Mono';
    ctx.fillStyle = 'rgba(159,176,200,0.45)';
    ctx.fillText(`EDGES: 3 // CYCLES: 0 // ${blocked} BLOCKED / ${queued} QUEUED`, 112, fy + fh - 18);
  }
}

/* --------------------------------------------------------------- note */

function drawPaperPage(ctx, x, y, w, h, lines, label, size = 38) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(-0.012);
  ctx.translate(-(x + w / 2), -(y + h / 2));
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = PAL.paper;
  rr(ctx, x, y, w, h, 3);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(7,11,18,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(30,64,100,0.16)';
  for (let ly = y + 100; ly < y + h - 50; ly += 54) {
    ctx.beginPath();
    ctx.moveTo(x + 46, ly);
    ctx.lineTo(x + w - 40, ly);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(180,60,60,0.28)';
  ctx.beginPath();
  ctx.moveTo(x + 88, y + 30);
  ctx.lineTo(x + 88, y + h - 30);
  ctx.stroke();
  ctx.fillStyle = 'rgba(7,11,18,0.5)';
  ctx.font = '12px Mono';
  ctx.textAlign = 'left';
  ctx.fillText(label || 'NOTIZBUCH', x + 52, y + 48);
  ctx.fillStyle = '#101722';
  let cy = y + 145;
  for (const line of lines) {
    ctx.font = `${size}px BarlowItalic`;
    const wrapped = wrap(ctx, line, w - 120);
    for (const l of wrapped) {
      ctx.fillText(l, x + 112, cy);
      cy += size * 1.45;
    }
    cy += 8;
  }
  ctx.strokeStyle = 'rgba(20,30,45,0.4)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x + w - 110, y + h - 110);
  ctx.lineTo(x + w - 70, y + h - 40);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(200,210,225,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + w - 108, y + h - 108);
  ctx.lineTo(x + w - 72, y + h - 44);
  ctx.stroke();
  ctx.restore();
}

function drawNoteSketch(ctx, x, y, w, h, compact = false) {
  ctx.save();
  ctx.strokeStyle = 'rgba(18,28,40,0.72)';
  ctx.fillStyle = 'rgba(18,28,40,0.72)';
  ctx.lineWidth = 2;
  ctx.font = '13px Mono';
  ctx.textAlign = 'center';
  if (compact) {
    const cell = 18;
    const ox = x + w / 2 - cell * 3;
    const oy = y + 10;
    ctx.strokeStyle = 'rgba(18,28,40,0.35)';
    for (let i = 0; i <= 6; i++) {
      ctx.beginPath(); ctx.moveTo(ox + i * cell, oy); ctx.lineTo(ox + i * cell, oy + cell * 5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ox, oy + i * cell); ctx.lineTo(ox + cell * 6, oy + i * cell); ctx.stroke();
    }
    for (const [gx, gy] of [[3, 2], [3, 3], [2, 1], [4, 1], [2, 4], [4, 4], [3, 5]]) {
      ctx.fillStyle = 'rgba(18,28,40,0.75)';
      ctx.fillRect(ox + gx * cell + 3, oy + gy * cell + 3, cell - 6, cell - 6);
    }
    ctx.fillStyle = 'rgba(18,28,40,0.6)';
    ctx.fillText('7 / ?', x + w / 2, y + h - 2);
    ctx.restore();
    return;
  }
  const bw = 150, bh = 54;
  const boxes = [
    { x: x + 10, y: y + 22, label: 'SEED' },
    { x: x + w / 2 - bw / 2, y: y + 22, label: 'TASK' },
    { x: x + w - bw - 10, y: y + 22, label: '???' },
  ];
  for (const b of boxes) {
    ctx.fillStyle = 'rgba(239,232,214,0.5)';
    ctx.strokeStyle = 'rgba(18,28,40,0.72)';
    ctx.fillRect(b.x, b.y, bw, bh);
    ctx.strokeRect(b.x, b.y, bw, bh);
    ctx.fillStyle = 'rgba(18,28,40,0.8)';
    ctx.fillText(b.label, b.x + bw / 2, b.y + 34);
  }
  ctx.strokeStyle = 'rgba(18,28,40,0.65)';
  ctx.beginPath();
  ctx.moveTo(boxes[0].x + bw, boxes[0].y + bh / 2);
  ctx.lineTo(boxes[1].x, boxes[1].y + bh / 2);
  ctx.moveTo(boxes[1].x + bw, boxes[1].y + bh / 2);
  ctx.lineTo(boxes[2].x, boxes[2].y + bh / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(boxes[1].x - 14, boxes[1].y + bh / 2 - 5);
  ctx.lineTo(boxes[1].x - 2, boxes[1].y + bh / 2);
  ctx.lineTo(boxes[1].x - 14, boxes[1].y + bh / 2 + 5);
  ctx.stroke();
  ctx.font = '13px BarlowItalic';
  ctx.fillStyle = 'rgba(18,28,40,0.7)';
  ctx.fillText('kein Regelwerk', x + w / 2, y + bh + 44);
  // Hand-drawn seven-cell motif in the corner.
  const cell = 18, ox = x + w - 150, oy = y + h - 110;
  ctx.strokeStyle = 'rgba(18,28,40,0.3)';
  for (let i = 0; i <= 5; i++) {
    ctx.beginPath(); ctx.moveTo(ox + i * cell, oy); ctx.lineTo(ox + i * cell, oy + cell * 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ox, oy + i * cell); ctx.lineTo(ox + cell * 5, oy + i * cell); ctx.stroke();
  }
  for (const [gx, gy] of [[2, 1], [2, 2], [1, 0], [3, 0], [1, 3], [3, 3], [2, 4]]) {
    ctx.fillStyle = 'rgba(18,28,40,0.7)';
    ctx.fillRect(ox + gx * cell + 2, oy + gy * cell + 2, cell - 4, cell - 4);
  }
  ctx.strokeStyle = 'rgba(120,80,50,0.22)';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(x + w - 50, y + 16, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawNotePanel(ctx, panel, H) {
  ctx.fillStyle = '#080b10';
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W * 0.5, H * 0.35, 0, W * 0.5, H * 0.35, W * 0.7);
  glow.addColorStop(0, 'rgba(255,157,46,0.10)');
  glow.addColorStop(1, 'rgba(255,157,46,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  const note = panel.note || {};
  drawPaperPage(ctx, 100, 100, W - 200, H - 320, note.lines || [], note.label, 40);
  if (H >= 950) drawNoteSketch(ctx, 150, H - 520, W - 300, 260, false);
  else drawNoteSketch(ctx, W - 260, H - 370, 160, 120, true);
}

/* -------------------------------------------------------------- seven */

function drawSevenPanel(ctx, panel, H) {
  ctx.fillStyle = '#020408';
  ctx.fillRect(0, 0, W, H);
  ctx.font = '14px Mono';
  ctx.textAlign = 'left';
  ctx.fillStyle = PAL.green;
  ctx.fillText('UNKNOWN PATTERN // 7 CELLS', 64, 82);
  ctx.fillStyle = 'rgba(159,176,200,0.55)';
  ctx.fillText('SOURCE: NONE // RULE MATCH: NONE // STATUS: UNEXPLAINED', 64, 106);

  const cells = panel.seven?.cells || [];
  const cell = 86;
  const grid = 9;
  const ox = (W - cell * grid) / 2;
  const oy = 300;
  ctx.strokeStyle = 'rgba(52,211,153,0.18)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= grid; i++) {
    ctx.beginPath(); ctx.moveTo(ox + i * cell, oy); ctx.lineTo(ox + i * cell, oy + cell * grid); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ox, oy + i * cell); ctx.lineTo(ox + cell * grid, oy + i * cell); ctx.stroke();
  }
  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = 'rgba(56,189,248,0.4)';
  ctx.beginPath();
  ctx.moveTo(ox + cell * 4.5, oy - 20);
  ctx.lineTo(ox + cell * 4.5, oy + cell * grid + 20);
  ctx.stroke();
  ctx.setLineDash([]);
  for (const [gx, gy] of cells) {
    ctx.fillStyle = '#d1fae5';
    ctx.shadowColor = PAL.green;
    ctx.shadowBlur = 26;
    rr(ctx, ox + gx * cell + 8, oy + gy * cell + 8, cell - 16, cell - 16, 6);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = rgba(PAL.green, 0.24);
    rr(ctx, ox + gx * cell + 18, oy + gy * cell + 18, cell - 36, cell - 36, 3);
    ctx.fill();
  }
  ctx.font = '12px Mono';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(52,211,153,0.7)';
  ctx.fillText('NO SEED MATCH / NO RULE MATCH / 7 CELLS', W / 2, oy + cell * grid + 56);
  ctx.textAlign = 'left';
}

/* ------------------------------------------------------------- overlays */

function drawPackage(ctx, panel, H) {
  const x = W * 0.56, y = H * 0.72, w = W * 0.2, h = W * 0.14;
  ctx.save();
  ctx.fillStyle = '#8b5e34';
  ctx.strokeStyle = 'rgba(30,20,12,0.8)';
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(245,230,200,0.35)';
  ctx.fillRect(x + w * 0.12, y + h * 0.18, w * 0.76, h * 0.12);
  ctx.fillRect(x + w * 0.12, y + h * 0.6, w * 0.76, h * 0.1);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(x + w * 0.16, y + h * 0.74, w * 0.2, 3);
  ctx.restore();
}

function drawAdOverlay(ctx, panel, H) {
  const ad = panel.ad || {};
  const cx = W * 0.5, cy = H * 0.4;
  ctx.save();
  ctx.strokeStyle = PAL.gold;
  ctx.shadowColor = PAL.gold;
  ctx.shadowBlur = 26;
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, W * (0.33 + i * 0.055), H * (0.05 + i * 0.018), -0.25, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.shadowColor = 'transparent';
  const g = ctx.createLinearGradient(0, H * 0.78, 0, H);
  g.addColorStop(0, 'rgba(4,7,12,0)');
  g.addColorStop(1, 'rgba(4,7,12,0.92)');
  ctx.fillStyle = g;
  ctx.fillRect(0, H * 0.7, W, H * 0.3);
  ctx.textAlign = 'left';
  ctx.font = '15px BarlowSemi';
  ctx.fillStyle = PAL.gold;
  tracked(ctx, 'PARADIGM CONSORTIUM', 66, H - 170, 2.4);
  ctx.font = '52px BarlowCond';
  ctx.fillStyle = '#f4efe3';
  ctx.fillText((ad.line1 || 'YOUR FUTURE.').toUpperCase(), 62, H - 108);
  ctx.font = '28px BarlowMed';
  ctx.fillStyle = PAL.gold;
  tracked(ctx, (ad.line2 || 'FULLY AUTONOMOUS.').toUpperCase(), 64, H - 68, 1.4);
  ctx.restore();
}

function drawSignOverlay(ctx) {
  ctx.save();
  const x = W * 0.5, y = 82;
  ctx.textAlign = 'center';
  ctx.font = '64px BarlowCond';
  ctx.shadowColor = PAL.danger;
  ctx.shadowBlur = 34;
  ctx.strokeStyle = '#2a0508';
  ctx.lineWidth = 10;
  ctx.strokeText('REPAIR', x, y);
  ctx.fillStyle = '#ff5a6e';
  ctx.fillText('REPAIR', x, y);
  ctx.shadowColor = 'transparent';
  ctx.font = '13px Mono';
  ctx.fillStyle = 'rgba(255,140,150,0.8)';
  ctx.fillText('OPEN 24H // NO RETURNS // NO REFUNDS', x, y + 30);
  ctx.restore();
}

function drawDoorSignText(ctx, H) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(24,28,32,0.78)';
  ctx.font = '30px BarlowItalic';
  ctx.fillText('REPAIR', W / 2, H * 0.425);
  ctx.font = '16px BarlowItalic';
  ctx.fillStyle = 'rgba(24,28,32,0.62)';
  ctx.fillText('SEIT 1998', W / 2, H * 0.47);
  ctx.fillText('KEINE GARANTIE', W / 2, H * 0.505);
  ctx.strokeStyle = 'rgba(120,30,35,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(W / 2, H * 0.555, 34, 0.2, Math.PI * 1.7);
  ctx.stroke();
  ctx.restore();
}

function drawDoorNote(ctx, panel) {
  const lines = panel.note?.lines || ['NICHT KLINGELN.', 'BUILD LÄUFT.'];
  const w = 344, h = 196, x = W / 2 - w / 2, y = 238;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(-0.025);
  ctx.translate(-(x + w / 2), -(y + h / 2));
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 7;
  ctx.fillStyle = '#efe8d6';
  rr(ctx, x, y, w, h, 2);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(20,25,32,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Tape strips: the note has to look taped to the door, not dropped on it.
  ctx.fillStyle = 'rgba(216,204,178,0.82)';
  ctx.fillRect(x + 18, y - 10, 58, 22);
  ctx.fillRect(x + w - 78, y - 10, 58, 22);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x + 22, y - 8, 50, 3);
  ctx.fillRect(x + w - 74, y - 8, 50, 3);
  ctx.font = '10px Mono';
  ctx.fillStyle = 'rgba(20,25,32,0.55)';
  ctx.textAlign = 'left';
  ctx.fillText('AN DER TÜR', x + 24, y + 30);
  ctx.font = '28px BarlowItalic';
  ctx.fillStyle = '#101722';
  lines.forEach((line, i) => ctx.fillText(line, x + 28, y + 78 + i * 42));
  ctx.strokeStyle = 'rgba(20,25,32,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + w - 76, y + h - 34);
  ctx.lineTo(x + w - 28, y + h - 18);
  ctx.stroke();
  ctx.restore();
}

function drawMonitorGlow(ctx, H) {
  const g = ctx.createRadialGradient(W * 0.82, H * 0.6, 0, W * 0.82, H * 0.6, W * 0.55);
  g.addColorStop(0, 'rgba(56,189,248,0.22)');
  g.addColorStop(1, 'rgba(56,189,248,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function drawServerLights(ctx, H) {
  const rng = mulberry32(hashString('server-lights'));
  ctx.save();
  for (let i = 0; i < 34; i++) {
    const x = W * 0.48 + rng() * W * 0.1;
    const y = H * 0.28 + rng() * H * 0.36;
    ctx.fillStyle = rng() > 0.3 ? PAL.green : PAL.danger;
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(x, y, 2 + rng() * 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawArtPanel(ctx, panel, H) {
  const img = imageCache.get(panel.art);
  if (img) coverDraw(ctx, img, 0, 0, W, H, panel.focus || [0.5, 0.5], panel.zoom || 1);
  const grade = ctx.createLinearGradient(0, 0, 0, H);
  grade.addColorStop(0, 'rgba(4,7,12,0.10)');
  grade.addColorStop(0.6, 'rgba(4,7,12,0.08)');
  grade.addColorStop(1, 'rgba(4,7,12,0.62)');
  ctx.fillStyle = grade;
  ctx.fillRect(0, 0, W, H);
  if (panel.overlay === 'rain') rain(ctx, W, H, panel.id, 0.8);
  if (panel.overlay === 'ad') drawAdOverlay(ctx, panel, H);
  if (panel.overlay === 'sign') drawSignOverlay(ctx);
  if (panel.id === 'P02-02') drawDoorSignText(ctx, H);
  if (panel.overlay === 'note') drawDoorNote(ctx, panel);
  if (panel.overlay === 'monitor') drawMonitorGlow(ctx, H);
  if (panel.overlay === 'server') drawServerLights(ctx, H);
  if (panel.props?.includes('package')) drawPackage(ctx, panel, H);
}

/* --------------------------------------------------------------- text */

function drawSceneLabel(ctx, panel) {
  const s = panel.sceneLabel;
  if (!s) return;
  const x = 38, y = 36;
  ctx.save();
  ctx.fillStyle = 'rgba(4,8,14,0.72)';
  rr(ctx, x - 10, y - 18, 500, 38, 4);
  ctx.fill();
  ctx.fillStyle = PAL.shinon;
  ctx.fillRect(x - 10, y - 18, 3, 38);
  ctx.font = '13px BarlowSemi';
  ctx.fillStyle = PAL.shinon;
  ctx.textAlign = 'left';
  tracked(ctx, `SCENE ${s.id} / ${s.time} / ${s.location}`, x, y + 7, 1.7);
  ctx.restore();
}

function drawCaption(ctx, panel, H, top) {
  if (!panel.caption) return;
  const paper = panel.captionStyle === 'paper';
  const maxW = paper ? 850 : 780;
  const size = paper ? 24 : 22;
  const font = paper ? 'BarlowItalic' : 'Barlow';
  const pad = 22;
  ctx.save();
  ctx.font = `${size}px ${font}`;
  const lines = wrap(ctx, panel.caption, maxW - pad * 2);
  const lineH = size * 1.42;
  const h = pad * 2 + lines.length * lineH;
  const x = 60;
  const y = top ? (panel.sceneLabel ? 110 : 58) : H - h - 62;
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 5;
  if (paper) {
    ctx.fillStyle = PAL.paper;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2;
    rr(ctx, x, y, maxW, h, 4);
    ctx.fill();
    ctx.stroke();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = PAL.vannon;
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x + 26, y); ctx.lineTo(x, y + 26); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#111722';
  } else {
    ctx.fillStyle = 'rgba(4,9,16,0.82)';
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1;
    rr(ctx, x, y, maxW, h, 4);
    ctx.fill();
    ctx.stroke();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = PAL.vannon;
    ctx.fillRect(x, y, 4, h);
    ctx.fillStyle = 'rgba(247,242,231,0.92)';
  }
  ctx.textAlign = 'left';
  lines.forEach((l, i) => ctx.fillText(l, x + pad, y + pad + size + i * lineH));
  ctx.restore();
}

function bubbleMetrics(line, maxW) {
  const shinon = line.speaker === 'shinon';
  const size = shinon ? 20 : 24;
  const font = shinon ? 'Mono' : 'Barlow';
  const lineH = size * 1.35;
  const padX = 22, padTop = 18, labelH = 18, padBottom = 18;
  const measure = createCanvas(10, 10).getContext('2d');
  measure.font = `${size}px ${font}`;
  const lines = wrap(measure, line.text, maxW - padX * 2);
  const h = padTop + labelH + lines.length * lineH + padBottom;
  return { w: maxW, h, lines, size, font, lineH, padX, padTop, labelH };
}

function drawBubble(ctx, x, y, line, m) {
  const shinon = line.speaker === 'shinon';
  const accent = shinon ? PAL.shinon : PAL.vannon;
  const fill = shinon ? 'rgba(4,10,18,0.94)' : '#f7f3e9';
  const ink = shinon ? '#e5edf7' : '#0b1018';
  const r = 14;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 7;
  ctx.fillStyle = fill;
  ctx.strokeStyle = shinon ? PAL.shinon : PAL.ink;
  ctx.lineWidth = shinon ? 2 : 3;
  rr(ctx, x, y, m.w, m.h, r);
  ctx.fill();
  ctx.stroke();
  ctx.shadowColor = 'transparent';
  // Tail
  ctx.beginPath();
  ctx.moveTo(x + 34, y + m.h - 1);
  ctx.lineTo(x + 20, y + m.h + 22);
  ctx.lineTo(x + 54, y + m.h - 1);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = shinon ? PAL.shinon : PAL.ink;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = `${11}px ${shinon ? 'Mono' : 'BarlowSemi'}`;
  ctx.fillStyle = accent;
  ctx.fillText(shinon ? 'SHINON / TERMINAL' : 'VANNON', x + m.padX, y + m.padTop + 11);
  ctx.font = `${m.size}px ${m.font}`;
  ctx.fillStyle = ink;
  m.lines.forEach((l, i) => ctx.fillText(l, x + m.padX, y + m.padTop + m.labelH + m.size + i * m.lineH));
  ctx.restore();
}

function drawDialogue(ctx, panel, H) {
  const lines = panel.dialogue || [];
  if (!lines.length) return;
  const long = lines.length === 1 && lines[0].text.length > 90;
  if (long) {
    const m = bubbleMetrics(lines[0], 860);
    const x = (W - m.w) / 2;
    drawBubble(ctx, x, H - m.h - 70, lines[0], m);
    return;
  }
  const left = lines.filter((l) => l.side === 'left');
  const right = lines.filter((l) => l.side !== 'left');
  const maxW = lines.length > 2 ? 480 : 520;
  const drawSide = (arr, side) => {
    let y = H - 64;
    for (let i = arr.length - 1; i >= 0; i--) {
      const m = bubbleMetrics(arr[i], maxW);
      y -= m.h;
      const x = side === 'left' ? 48 : W - m.w - 48;
      drawBubble(ctx, x, y, arr[i], m);
      y -= 12;
    }
  };
  drawSide(left, 'left');
  drawSide(right, 'right');
}

function drawSfx(ctx, panel, H) {
  for (const s of panel.sfx || []) {
    ctx.save();
    const size = s.size || 60;
    ctx.font = `${size}px Bangers`;
    const text = String(s.text || '').toUpperCase();
    ctx.translate(clamp(s.x, 0, 1) * W, clamp(s.y, 0, 1) * H);
    ctx.rotate(((s.rotate || 0) * Math.PI) / 180);
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 9;
    ctx.strokeText(text, 0, 0);
    ctx.fillStyle = s.color || PAL.vannon;
    ctx.shadowColor = s.color || PAL.vannon;
    ctx.shadowBlur = 22;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }
}

/* --------------------------------------------------------------- cover */

function drawCover(ctx, panel, H) {
  const img = imageCache.get(panel.art);
  if (img) coverDraw(ctx, img, 0, 0, W, H, panel.focus || [0.5, 0.4], 1.04);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(4,7,12,0.62)');
  g.addColorStop(0.35, 'rgba(4,7,12,0.18)');
  g.addColorStop(0.72, 'rgba(4,7,12,0.55)');
  g.addColorStop(1, 'rgba(4,7,12,0.97)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  rain(ctx, W, H, 'cover-01', 0.55);

  ctx.textAlign = 'left';
  ctx.font = '14px BarlowSemi';
  ctx.fillStyle = PAL.shinon;
  tracked(ctx, (panel.kicker || 'AGENT FACTORY').toUpperCase(), 58, 64, 2.4);
  ctx.font = '12px Mono';
  ctx.fillStyle = 'rgba(244,239,227,0.55)';
  ctx.textAlign = 'right';
  ctx.fillText('52 PANELS / 8 SCENES', W - 58, 62);

  ctx.textAlign = 'left';
  ctx.font = '150px BarlowCond';
  ctx.fillStyle = '#f4efe3';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 30;
  ctx.fillText('KAPITEL', 50, H - 430);
  ctx.fillStyle = PAL.shinon;
  ctx.fillText('01', 50, H - 300);
  ctx.shadowColor = 'transparent';

  ctx.font = '60px BarlowCond';
  ctx.fillStyle = '#f4efe3';
  const sub = (panel.subtitle || '').toUpperCase();
  const subSize = fitFont(ctx, sub, W - 120, 60, 'BarlowCond', 32);
  ctx.font = `${subSize}px BarlowCond`;
  ctx.fillText(sub, 54, H - 218);

  ctx.font = '14px BarlowSemi';
  ctx.fillStyle = PAL.shinon;
  tracked(ctx, (panel.tagline || '').toUpperCase(), 58, H - 178, 1.8);

  ctx.font = '14px Mono';
  ctx.fillStyle = 'rgba(244,239,227,0.55)';
  ctx.fillText((panel.caption || '').toUpperCase(), 58, H - 126);
  ctx.fillText((panel.credits || '').toUpperCase(), 58, H - 102);
  ctx.font = '11px Mono';
  ctx.fillStyle = 'rgba(244,239,227,0.32)';
  ctx.fillText('ADAPTION NACH DEM PRODUKTIONSKRYPT // VERTICAL SCROLL', 58, H - 64);
}

/* --------------------------------------------------------------- run */

fs.rmSync(PAGES, { recursive: true, force: true });
fs.mkdirSync(PAGES, { recursive: true });

const started = Date.now();
const rendered = [];
for (const [i, panel] of DATA.panels.entries()) {
  const H = panel.height;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = PAL.bg;
  ctx.fillRect(0, 0, W, H);

  if (panel.kind === 'cover') {
    await image(panel.art);
    drawCover(ctx, panel, H);
  } else if (panel.kind === 'art') {
    await image(panel.art);
    drawArtPanel(ctx, panel, H);
  } else if (panel.kind === 'game') {
    drawGamePanel(ctx, panel, H);
  } else if (panel.kind === 'montage') {
    drawMontage(ctx, panel, H);
  } else if (panel.kind === 'terminal') {
    drawTerminalPanel(ctx, panel, H);
  } else if (panel.kind === 'ui') {
    drawUI(ctx, panel, H);
  } else if (panel.kind === 'note') {
    drawNotePanel(ctx, panel, H);
  } else if (panel.kind === 'seven') {
    drawSevenPanel(ctx, panel, H);
  }

  if (panel.kind !== 'cover') {
    drawSceneLabel(ctx, panel);
    const hasDialogue = (panel.dialogue || []).length > 0;
    const captionTop = hasDialogue || panel.overlay === 'ad' || panel.kind === 'terminal';
    drawCaption(ctx, panel, H, captionTop);
    drawDialogue(ctx, panel, H);
    drawSfx(ctx, panel, H);
  }

  vignette(ctx, W, H, panel.kind === 'game' || panel.kind === 'terminal' ? 0.55 : 0.4);
  grain(ctx, W, H, panel.id, 0.18);

  const name = `${String(i).padStart(2, '0')}-${panel.id.toLowerCase()}.jpg`;
  const file = path.join(PAGES, name);
  await sharp(canvas.toBuffer('image/png')).jpeg({ quality: 92, mozjpeg: true }).toFile(file);
  rendered.push({ name, panel });
  console.log(`${String(i + 1).padStart(2, '0')}/${DATA.panels.length} ${panel.id} ${panel.kind} ${H}px`);
}

const manifest = {
  version: 1,
  series: DATA.meta.series,
  chapter: DATA.meta.chapter,
  title: DATA.meta.title,
  subtitle: DATA.meta.subtitle,
  time: DATA.meta.time,
  width: W,
  pageCount: rendered.length,
  panelCount: DATA.panels.length - 1,
  totalHeight: rendered.reduce((s, r) => s + r.panel.height, 0),
  pages: rendered.map(({ name, panel }, i) => ({
    file: `pages/${name}`,
    index: i + 1,
    id: panel.id,
    scene: panel.scene || '00',
    kind: panel.kind,
    height: panel.height,
    width: W,
    caption: panel.caption || '',
    label: panel.sceneLabel?.location || '',
  })),
};
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2));
fs.writeFileSync(path.join(OUT, 'chapter.json'), JSON.stringify(DATA, null, 2));

const ms = Date.now() - started;
console.log(`chapter 01: ${rendered.length} pages, ${manifest.panelCount} panels, ${manifest.totalHeight}px, ${ms} ms`);
console.log(`manifest -> ${path.relative(ROOT, path.join(OUT, 'manifest.json'))}`);
