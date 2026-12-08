// Gekiga Kit – lokaler Renderer.
// Eingabe: kit/manifest.json + assets/cutouts + assets/background-crop
// Ausgabe: out/portraits, out/cards, out/cast-sheet, out/pages/page-06
// Kein Netzwerk, kein Modell, keine API. Nur sharp + opentype.js.
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const opentype = require('opentype.js');

const ROOT = path.resolve(import.meta.dirname, '..');
const M = JSON.parse(fs.readFileSync(path.join(ROOT, 'kit/manifest.json'), 'utf8'));
const OUT = path.join(ROOT, 'out');
for (const d of ['portraits', 'cards', 'pages']) fs.mkdirSync(path.join(OUT, d), { recursive: true });
fs.mkdirSync(path.join(ROOT, 'assets/textures'), { recursive: true });

const P = M.palette;
const rgb = (hex) => ({ r: parseInt(hex.slice(1, 3), 16), g: parseInt(hex.slice(3, 5), 16), b: parseInt(hex.slice(5, 7), 16) });
const clamp = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
const lerp = (a, b, t) => a + (b - a) * t;
const slug = (s) => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-');

/* ---------- Text als Pfade (kein Fontconfig) ---------- */

function loadFont(rel) {
  const b = fs.readFileSync(path.join(ROOT, rel));
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
}
const FONTS = {
  serif: loadFont('assets/fonts/LibreBaskerville.ttf'),
  mono: loadFont('assets/fonts/CourierPrime.ttf'),
};

function textEl(str, x, y, size, { font = 'serif', fill = P.ink, spacing = 0, anchor = 'start', opacity = 1 } = {}) {
  const f = FONTS[font];
  const chars = [...str];
  const width = f.getAdvanceWidth(str, size) + spacing * Math.max(0, chars.length - 1);
  let cx = anchor === 'middle' ? x - width / 2 : anchor === 'end' ? x - width : x;
  let d = '';
  for (const ch of chars) {
    if (ch.trim()) d += f.getPath(ch, cx, y, size).toPathData(2) + ' ';
    cx += f.getAdvanceWidth(ch, size) + spacing;
  }
  if (d.includes('NaN') || d.includes('Infinity')) throw new Error(`Kaputte Pfaddaten in: ${str}`);
  return `<path d="${d}" fill="${fill}" opacity="${opacity}"/>`;
}

/* ---------- Duotone / Grading ---------- */

function duotone(buf, look, { background = false } = {}) {
  return sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true }).then(({ data, info }) => {
    const sh = rgb(look.shadow), hi = rgb(look.highlight), ac = rgb(look.accent);
    const c = look.contrast ?? 1;
    const dim = background ? 0.78 : 1;
    for (let i = 0; i < data.length; i += 4) {
      const r = clamp((data[i] - 128) * c + 128);
      const g = clamp((data[i + 1] - 128) * c + 128);
      const b = clamp((data[i + 2] - 128) * c + 128);
      const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const isAccent = r > 55 && r > g * 1.32 && r > b * 1.28;
      if (isAccent) {
        const k = (0.55 + 0.45 * (L / 255)) * dim;
        data[i] = clamp(ac.r * k);
        data[i + 1] = clamp(ac.g * k);
        data[i + 2] = clamp(ac.b * k);
      } else {
        const t = L / 255;
        data[i] = clamp(lerp(sh.r, hi.r, t) * dim);
        data[i + 1] = clamp(lerp(sh.g, hi.g, t) * dim);
        data[i + 2] = clamp(lerp(sh.b, hi.b, t) * dim);
      }
    }
    return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
  });
}

async function grade(buf, look, opts = {}) {
  if (look.mode === 'duotone') return duotone(buf, look, opts);
  const c = look.contrast ?? 1;
  let img = sharp(buf).linear(c, -(128 * c - 128));
  if (opts.background) img = img.modulate({ saturation: 0.35, brightness: 0.92 }).blur(0.8);
  return img.png().toBuffer();
}

/* ---------- Texturen / Overlays ---------- */

const svg = (w, h, body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`);

const overlayCache = new Map();
function overlays(w, h) {
  const key = `${w}x${h}`;
  if (overlayCache.has(key)) return overlayCache.get(key);
  const halftone = svg(w, h, `
    <defs><pattern id="d" width="6" height="6" patternUnits="userSpaceOnUse">
      <circle cx="3" cy="3" r="1.05" fill="${P.ink}"/></pattern></defs>
    <rect width="100%" height="100%" fill="url(#d)" opacity="0.07"/>`);
  const vignette = svg(w, h, `
    <defs><radialGradient id="v" cx="50%" cy="42%" r="78%">
      <stop offset="52%" stop-color="#000" stop-opacity="0"/>
      <stop offset="100%" stop-color="#000" stop-opacity="0.42"/></radialGradient></defs>
    <rect width="100%" height="100%" fill="url(#v)"/>`);
  const frame = svg(w, h, `<rect x="1.5" y="1.5" width="${w - 3}" height="${h - 3}" fill="none" stroke="${P.ink}" stroke-width="3"/>`);
  overlayCache.set(key, { halftone, vignette, frame });
  return overlayCache.get(key);
}

let noiseBuf = null;
async function grain() {
  if (noiseBuf) return noiseBuf;
  const w = 240, h = 320, data = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const v = 40 + Math.floor(Math.random() * 200);
    data[i * 4] = v; data[i * 4 + 1] = v; data[i * 4 + 2] = v;
    data[i * 4 + 3] = Math.floor(Math.random() * 11);
  }
  noiseBuf = await sharp(data, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
  return noiseBuf;
}

/* ---------- Caches ---------- */

const bgCache = new Map();
async function background(bg, look, w, h) {
  const key = `${bg.id}|${look.id}|${w}x${h}`;
  if (bgCache.has(key)) return bgCache.get(key);
  let img = await sharp(path.join(ROOT, bg.file)).resize(w, h, { fit: 'cover', position: 'centre' }).png().toBuffer();
  img = await grade(img, look, { background: true });
  bgCache.set(key, img);
  return img;
}

const charCache = new Map();
async function character(ch, look, targetH, maxW) {
  const key = `${ch.id}|${look.id}|${targetH}|${maxW}`;
  if (charCache.has(key)) return charCache.get(key);
  let cut = await sharp(path.join(ROOT, ch.cutout)).trim({ threshold: 1 }).png().toBuffer();
  cut = await sharp(cut).resize({ height: targetH, width: maxW, fit: 'inside', kernel: 'lanczos3' }).png().toBuffer();
  cut = await grade(cut, look);
  charCache.set(key, cut);
  return cut;
}

/* ---------- Panel ---------- */

async function panel({ ch, bg, look, w, h, scale = 0.96, border = true, yShift = 0 }) {
  const [bgBuf, n] = await Promise.all([background(bg, look, w, h), grain()]);
  const targetH = Math.min(Math.round(h * scale), h);
  const cut = await character(ch, look, targetH, Math.round(w * 0.98));
  const cm = await sharp(cut).metadata();
  const left = Math.round((w - cm.width) / 2);
  const top = h - cm.height + Math.round(h * 0.015) + yShift;
  const o = overlays(w, h);
  const layers = [
    { input: bgBuf, left: 0, top: 0 },
    { input: cut, left, top },
    { input: o.halftone, blend: 'multiply' },
    { input: o.vignette, blend: 'multiply' },
    { input: n, tile: true, blend: 'over' },
  ];
  if (border) layers.push({ input: o.frame, blend: 'over' });
  const sizes = await Promise.all(layers.map(async (l) => {
    const m = await sharp(l.input).metadata();
    return `${m.width}x${m.height}${l.tile ? ' tile' : ''}${l.blend ? ' ' + l.blend : ''}`;
  }));
  const bad = sizes.filter((s) => { const [ww, hh] = s.split(' ')[0].split('x').map(Number); return ww > w || hh > h; });
  if (bad.length) console.log('LAYERS', { w, h, ch: ch.id, look: look.id, bg: bg.id, sizes, bad });
  return sharp({ create: { width: w, height: h, channels: 3, background: P.paper } })
    .composite(layers)
    .jpeg({ quality: 90, mozjpeg: true })
    .toBuffer();
}

/* ---------- Karten / Sheet ---------- */

async function card(ch, index) {
  const W = M.canvas.card[0], H = M.canvas.card[1];
  const bandY = H - 96;
  const cut = await sharp(path.join(ROOT, ch.cutout)).trim({ threshold: 1 }).resize({ height: Math.round(H * 0.70), width: W - 40, fit: 'inside' }).png().toBuffer();
  const cm = await sharp(cut).metadata();
  const left = Math.round((W - cm.width) / 2);
  const top = H - cm.height + 22;
  const n = await grain();
  const head = svg(W, H, `
    <rect width="100%" height="100%" fill="${P.paper}"/>
    <rect x="0" y="0" width="14" height="100%" fill="${P.accent}"/>
    ${textEl(`${String(index + 1).padStart(2, '0')} / 06`, 58, 132, 26, { font: 'mono', fill: P.accent, spacing: 7 })}
    ${textEl(ch.name, 58, 248, 86, { fill: P.ink })}
    ${textEl(ch.role.toUpperCase(), 60, 300, 24, { font: 'mono', fill: P.ink, spacing: 3, opacity: 0.62 })}
    <line x1="58" y1="332" x2="${W - 58}" y2="332" stroke="${P.ink}" stroke-width="2"/>`);
  const band = svg(W, H, `
    <rect x="0" y="${bandY}" width="${W}" height="96" fill="${P.paper}"/>
    <line x1="0" y1="${bandY}" x2="${W}" y2="${bandY}" stroke="${P.ink}" stroke-width="2"/>`);
  const foot = svg(W, H, `
    ${textEl(ch.tags.join(' · ').toUpperCase(), 58, H - 40, 21, { font: 'mono', fill: P.ink, spacing: 2, opacity: 0.6 })}
    ${textEl(ch.id.toUpperCase(), W - 58, H - 40, 21, { font: 'mono', fill: P.ink, spacing: 2, opacity: 0.6, anchor: 'end' })}`);
  return sharp({ create: { width: W, height: H, channels: 3, background: P.paper } })
    .composite([{ input: head }, { input: cut, left, top }, { input: band }, { input: foot }, { input: n, tile: true, blend: 'over' }])
    .jpeg({ quality: 91, mozjpeg: true })
    .toBuffer();
}

async function castSheet(cards) {
  const W = 1470, H = 1440, pad = 45, cw = 440, chh = 587;
  const header = svg(W, H, `
    <rect width="100%" height="100%" fill="${P.paper}"/>
    ${textEl('GEKIGA KIT / CAST', pad, 82, 24, { font: 'mono', fill: P.accent, spacing: 8 })}
    ${textEl('6 PORTRAITS · 1 STIL · 0 API', W - pad, 82, 22, { font: 'mono', fill: P.ink, spacing: 3, opacity: 0.6, anchor: 'end' })}`);
  const scaled = await Promise.all(cards.map((c) => sharp(c).resize(cw, chh, { fit: 'cover' }).toBuffer()));
  const layers = [{ input: header }];
  scaled.forEach((c, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    layers.push({ input: c, left: pad + col * (cw + 40), top: 120 + row * (chh + 40) });
  });
  return sharp({ create: { width: W, height: H, channels: 3, background: P.paper } })
    .composite(layers).jpeg({ quality: 90, mozjpeg: true }).toBuffer();
}

/* ---------- Seite 06 ---------- */

async function pageSix() {
  const W = 1200, H = 1740;
  const [pA, pB, pC, pD, pE] = await Promise.all([
    panel({ ch: M.characters[0], bg: M.backgrounds[0], look: M.looks[0], w: 1136, h: 580, scale: 0.98 }),
    panel({ ch: M.characters[1], bg: M.backgrounds[1], look: M.looks[1], w: 556, h: 470, scale: 0.99 }),
    panel({ ch: M.characters[2], bg: M.backgrounds[2], look: M.looks[2], w: 556, h: 470, scale: 0.98 }),
    panel({ ch: M.characters[3], bg: M.backgrounds[0], look: M.looks[2], w: 360, h: 430, scale: 0.98 }),
    panel({ ch: M.characters[4], bg: M.backgrounds[1], look: M.looks[0], w: 360, h: 430, scale: 0.98 }),
  ]);
  const n = await grain();
  const o = overlays(W, H);
  const fBlock = svg(376, 430, `
    <defs><pattern id="d" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r="1.2" fill="${P.ink}"/></pattern></defs>
    <rect width="376" height="430" fill="${P.accent}"/>
    <rect width="376" height="430" fill="url(#d)" opacity="0.16"/>
    ${textEl('06', 32, 300, 176, { fill: P.paper })}
    ${textEl('FÜNF ASSETS', 34, 348, 20, { font: 'mono', fill: P.paper, spacing: 3 })}
    ${textEl('NULL NEUE BILDER', 34, 378, 20, { font: 'mono', fill: P.paper, spacing: 3 })}
    <rect x="1.5" y="1.5" width="373" height="427" fill="none" stroke="${P.ink}" stroke-width="3"/>`);
  const chrome = svg(W, H, `
    <rect width="100%" height="100%" fill="${P.paper}"/>
    ${textEl('SEITE 06', 32, 70, 26, { font: 'mono', fill: P.ink, spacing: 9 })}
    ${textEl('5 PORTRAITS · 0 GENERIERUNGEN', W - 32, 70, 20, { font: 'mono', fill: P.accent, spacing: 3, anchor: 'end' })}
    ${textEl('GEKIGA KIT — LOKAL AUS VORHANDENEN LAYERN GEBAUT', 32, H - 34, 18, { font: 'mono', fill: P.ink, spacing: 2, opacity: 0.55 })}
    ${textEl('1200 × 1740', W - 32, H - 34, 18, { font: 'mono', fill: P.ink, spacing: 2, opacity: 0.55, anchor: 'end' })}`);
  return sharp({ create: { width: W, height: H, channels: 3, background: P.paper } })
    .composite([
      { input: chrome },
      { input: pA, left: 32, top: 120 },
      { input: pB, left: 32, top: 724 },
      { input: pC, left: 612, top: 724 },
      { input: pD, left: 32, top: 1218 },
      { input: pE, left: 412, top: 1218 },
      { input: fBlock, left: 792, top: 1218 },
      { input: o.halftone, blend: 'multiply' },
      { input: n, tile: true, blend: 'over' },
    ])
    .jpeg({ quality: 92, mozjpeg: true })
    .toBuffer();
}

/* ---------- Texturen als Einzeldateien ---------- */

async function textures() {
  const halftone = svg(600, 600, `<defs><pattern id="d" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.3" fill="${P.ink}"/></pattern></defs><rect width="600" height="600" fill="url(#d)"/>`);
  const speedlines = svg(1200, 1600, `<g stroke="${P.ink}" stroke-width="2" opacity="0.55">${Array.from({ length: 90 }, (_, i) => { const a = (i / 90) * Math.PI * 2; return `<line x1="600" y1="800" x2="${600 + Math.cos(a) * 1100}" y2="${800 + Math.sin(a) * 1500}"/>`; }).join('')}</g>`);
  const w = 600, h = 800, data = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) { const v = 210 + Math.floor(Math.random() * 45); data[i * 4] = v; data[i * 4 + 1] = v; data[i * 4 + 2] = v; data[i * 4 + 3] = 255; }
  const paper = await sharp(data, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
  for (const [name, buf] of [['halftone', halftone], ['speedlines', speedlines], ['paper', paper]]) {
    await sharp(buf).png().toFile(path.join(ROOT, 'assets/textures', `${name}.png`));
    console.log('texture', name);
  }
}

/* ---------- Run ---------- */

const index = [];
const cards = [];
if (!process.env.ONLY_PAGE) {
  for (const [i, ch] of M.characters.entries()) {
    cards.push(await card(ch, i));
    fs.writeFileSync(path.join(OUT, 'cards', `${String(i + 1).padStart(2, '0')}-${slug(ch.name)}.jpg`), cards[i]);
    for (const look of M.looks) {
      for (const bg of M.backgrounds) {
        const file = `${slug(ch.name)}-${look.id}-${bg.id}.jpg`;
        const buf = await panel({ ch, bg, look, w: 1200, h: 1600 });
        fs.writeFileSync(path.join(OUT, 'portraits', file), buf);
        index.push({ file: `portraits/${file}`, character: ch.id, name: ch.name, look: look.id, background: bg.id });
      }
    }
  }
  fs.writeFileSync(path.join(OUT, 'cards', 'cast-sheet.jpg'), await castSheet(cards));
}
fs.writeFileSync(path.join(OUT, 'pages', 'page-06.jpg'), await pageSix());
await textures();
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({ generatedAt: new Date().toISOString(), style: 'gekiga-vermilion', count: index.length, palette: P, portraits: index }, null, 2));
console.log(`done: ${index.length} portraits, ${cards.length} cards, 1 page, 3 textures`);
