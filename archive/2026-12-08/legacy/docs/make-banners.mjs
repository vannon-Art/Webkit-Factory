// README-Banner für Agent Factory. Keine Stock-Bilder: alles wird aus den
// tatsächlich gerenderten Kapitel-Seiten und Referenz-Assets komponiert.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import sharp from 'sharp';

const require = createRequire(import.meta.url);
const { createCanvas, GlobalFonts, loadImage } = require('@napi-rs/canvas');
const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'docs');
fs.mkdirSync(OUT, { recursive: true });

for (const [file, alias] of [
  ['Barlow-Regular.ttf', 'Barlow'],
  ['Barlow-Medium.ttf', 'BarlowMed'],
  ['Barlow-SemiBold.ttf', 'BarlowSemi'],
  ['Barlow-Italic.ttf', 'BarlowItalic'],
  ['BarlowCondensed-ExtraBold.ttf', 'BarlowCond'],
  ['Bangers-Regular.ttf', 'Bangers'],
  ['CourierPrime.ttf', 'Mono'],
]) {
  const abs = path.join(ROOT, 'assets/fonts', file);
  if (fs.existsSync(abs)) GlobalFonts.registerFromPath(abs, alias);
}

const W = 1600;
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const rgba = (hex, a = 1) => {
  const h = hex.replace('#', '');
  return `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},${a})`;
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
function cover(ctx, img, x, y, w, h, focus = [0.5, 0.5], zoom = 1) {
  const ir = img.width / img.height, tr = w / h;
  let sw, sh, sx, sy;
  if (ir > tr) { sh = img.height / zoom; sw = sh * tr; sx = (img.width - sw) * clamp(focus[0], 0, 1); sy = (img.height - sh) * clamp(focus[1], 0, 1); }
  else { sw = img.width / zoom; sh = sw / tr; sx = (img.width - sw) * clamp(focus[0], 0, 1); sy = (img.height - sh) * clamp(focus[1], 0, 1); }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}
function frame(ctx, img, x, y, w, h, accent = '#38bdf8', radius = 10) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = '#05080f';
  rr(ctx, x - 5, y - 5, w + 10, h + 10, radius + 4);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.save();
  rr(ctx, x, y, w, h, radius);
  ctx.clip();
  cover(ctx, img, x, y, w, h, [0.5, 0.42], 1);
  ctx.restore();
  ctx.strokeStyle = rgba(accent, 0.8);
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, radius);
  ctx.stroke();
  ctx.restore();
}
function grid(ctx, h, step = 44) {
  ctx.strokeStyle = 'rgba(56,189,248,0.07)';
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  for (let y = 0; y < h; y += step) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
}
function bg(ctx, h) {
  ctx.fillStyle = '#05080f';
  ctx.fillRect(0, 0, W, h);
  grid(ctx, h);
  const g = ctx.createRadialGradient(1120, 120, 0, 1120, 120, 900);
  g.addColorStop(0, 'rgba(56,189,248,0.18)');
  g.addColorStop(1, 'rgba(56,189,248,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, h);
  const o = ctx.createRadialGradient(220, 700, 0, 220, 700, 800);
  o.addColorStop(0, 'rgba(255,157,46,0.12)');
  o.addColorStop(1, 'rgba(255,157,46,0)');
  ctx.fillStyle = o;
  ctx.fillRect(0, 0, W, h);
}
function save(canvas, name, quality = 93) {
  return sharp(canvas.toBuffer('image/png')).jpeg({ quality, mozjpeg: true }).toFile(path.join(OUT, name));
}

const city = await loadImage(path.join(ROOT, 'assets/chapter01/city-normal.jpg'));
const coverImg = await loadImage(path.join(ROOT, 'out/chapter01/pages/00-c01.jpg'));
const seven = await loadImage(path.join(ROOT, 'out/chapter01/pages/48-p08-05.jpg'));
const terminal = await loadImage(path.join(ROOT, 'out/chapter01/pages/52-p08-09.jpg'));
const backstreet = await loadImage(path.join(ROOT, 'out/chapter01/pages/06-p02-01.jpg'));
const cityPage = await loadImage(path.join(ROOT, 'out/chapter01/pages/50-p08-07.jpg'));
const desk = await loadImage(path.join(ROOT, 'assets/chapter01/vannon-desk-2.jpg'));
const street = await loadImage(path.join(ROOT, 'assets/chapter01/vannon-street-2.jpg'));

/* ---------------------------------------------------------------- hero */
{
  const H = 800;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  bg(ctx, H);
  ctx.save();
  ctx.globalAlpha = 0.3;
  cover(ctx, city, 0, 0, W, H, [0.5, 0.45], 1.1);
  ctx.restore();
  const shade = ctx.createLinearGradient(0, 0, W, 0);
  shade.addColorStop(0, 'rgba(5,8,15,0.98)');
  shade.addColorStop(0.48, 'rgba(5,8,15,0.82)');
  shade.addColorStop(0.74, 'rgba(5,8,15,0.2)');
  shade.addColorStop(1, 'rgba(5,8,15,0.55)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'left';
  ctx.font = '15px BarlowSemi';
  ctx.fillStyle = '#38bdf8';
  tracked(ctx, 'AGENT FACTORY / VANNON-ART', 78, 76, 3);
  ctx.font = '12px Mono';
  ctx.fillStyle = 'rgba(244,239,227,0.55)';
  ctx.fillText('VERTICAL WEBTOON PRODUCTION ENGINE', 80, 104);

  ctx.font = '128px BarlowCond';
  ctx.fillStyle = '#f4efe3';
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 30;
  ctx.fillText('AGENT', 72, 270);
  ctx.fillStyle = '#ff9d2e';
  ctx.fillText('FACTORY', 72, 390);
  ctx.shadowColor = 'transparent';

  ctx.font = '33px BarlowCond';
  ctx.fillStyle = '#f4efe3';
  ctx.fillText('AUS EINEM CONTRACT WIRD EIN KAPITEL.', 78, 458);
  ctx.font = '19px Barlow';
  ctx.fillStyle = 'rgba(244,239,227,0.74)';
  ctx.fillText('Vertical Scroll. Full Color. 1080 px Breite.', 80, 493);
  ctx.fillText('Panels, Bubbles und SFX werden gerendert, nicht gebrannt.', 80, 522);

  const stats = [
    ['52', 'PANELS'],
    ['53', 'PAGES'],
    ['54.9K', 'PX HEIGHT'],
    ['8', 'SCENES'],
  ];
  stats.forEach(([n, l], i) => {
    const x = 78 + i * 172;
    ctx.font = '46px BarlowCond';
    ctx.fillStyle = i === 1 ? '#38bdf8' : '#f4efe3';
    ctx.fillText(n, x, 640);
    ctx.font = '11px BarlowSemi';
    ctx.fillStyle = 'rgba(159,176,200,0.72)';
    tracked(ctx, l, x, 662, 1.8);
    if (i < stats.length - 1) {
      ctx.strokeStyle = 'rgba(56,189,248,0.28)';
      ctx.beginPath(); ctx.moveTo(x + 142, 606); ctx.lineTo(x + 142, 664); ctx.stroke();
    }
  });

  ctx.strokeStyle = 'rgba(56,189,248,0.35)';
  ctx.beginPath(); ctx.moveTo(78, 704); ctx.lineTo(780, 704); ctx.stroke();
  ctx.font = '12px Mono';
  ctx.fillStyle = 'rgba(159,176,200,0.62)';
  ctx.fillText('CONTRACT   >   PLAN   >   CANVAS   >   PDF', 78, 736);

  frame(ctx, coverImg, 1040, 58, 350, 560, '#38bdf8', 12);
  frame(ctx, seven, 930, 280, 245, 390, '#34d399', 10);
  frame(ctx, terminal, 1370, 330, 185, 300, '#34d399', 10);

  await save(canvas, 'banner-hero.jpg');
}

/* -------------------------------------------------------------- engine */
{
  const H = 860;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  bg(ctx, H);
  ctx.textAlign = 'left';
  ctx.font = '14px BarlowSemi';
  ctx.fillStyle = '#38bdf8';
  tracked(ctx, 'DIE MASCHINE', 78, 64, 3);
  ctx.font = '82px BarlowCond';
  ctx.fillStyle = '#f4efe3';
  ctx.fillText('VON CONTRACT ZU SEITE.', 78, 148);
  ctx.font = '20px Barlow';
  ctx.fillStyle = 'rgba(244,239,227,0.62)';
  ctx.fillText('Vier Stufen. Keine Bildmodell-Abhängigkeit im Renderer.', 80, 184);

  const boxes = [
    { n: '01', title: 'CONTRACT', sub: 'chapter.json / story.json|yaml|xml', body: ['Format: JSON, YAML, XML', 'Panels, Dialog, Assets', 'ein Objekt pro Beat'], color: '#38bdf8' },
    { n: '02', title: 'PLAN', sub: 'webtoon/shuffle.mjs', body: ['deterministischer Seed', 'Layout + Bubbles + FX', 'plan.json mit Begründung'], color: '#a78bfa' },
    { n: '03', title: 'CANVAS', sub: 'chapter01/render.mjs', body: ['Panels + Game of Life', 'Terminal, UI, Notizbuch', 'Bubbles + SFX + Grain'], color: '#ff9d2e' },
    { n: '04', title: 'OUTPUT', sub: 'out/ + make-pdf.mjs', body: ['JPEG-Seiten + Manifest', '53-Seiten-PDF', 'Storyboard + Graph'], color: '#34d399' },
  ];
  const bw = 326, bh = 300, gap = 40, y = 270;
  boxes.forEach((b, i) => {
    const x = 78 + i * (bw + gap);
    ctx.fillStyle = 'rgba(8,16,27,0.92)';
    ctx.strokeStyle = rgba(b.color, 0.55);
    ctx.lineWidth = 1.5;
    rr(ctx, x, y, bw, bh, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = b.color;
    ctx.fillRect(x, y, 3, bh);
    ctx.font = '12px Mono';
    ctx.fillStyle = rgba(b.color, 0.85);
    ctx.fillText(b.n, x + 22, y + 32);
    ctx.font = '38px BarlowCond';
    ctx.fillStyle = '#f4efe3';
    ctx.fillText(b.title, x + 22, y + 82);
    ctx.font = '12px Mono';
    ctx.fillStyle = 'rgba(159,176,200,0.72)';
    ctx.fillText(b.sub, x + 22, y + 108);
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.beginPath(); ctx.moveTo(x + 22, y + 130); ctx.lineTo(x + bw - 22, y + 130); ctx.stroke();
    b.body.forEach((line, j) => {
      ctx.fillStyle = 'rgba(244,239,227,0.72)';
      ctx.font = '15px Barlow';
      ctx.fillText(line, x + 22, y + 168 + j * 34);
    });
    if (i < boxes.length - 1) {
      ctx.strokeStyle = 'rgba(56,189,248,0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + bw + 8, y + bh / 2);
      ctx.lineTo(x + bw + gap - 8, y + bh / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + bw + gap - 18, y + bh / 2 - 6);
      ctx.lineTo(x + bw + gap - 8, y + bh / 2);
      ctx.lineTo(x + bw + gap - 18, y + bh / 2 + 6);
      ctx.stroke();
    }
  });

  const support = [
    ['REFERENZEN', 'assets/chapter01, assets/webtoon, assets/fonts', '#38bdf8'],
    ['STORYBOARD', 'chapter01/storyboard.csv + scenes-*.mmd', '#a78bfa'],
    ['KAUSALITÄT', 'chapter01/graph.json · 53 Nodes / 64 Edges', '#34d399'],
  ];
  support.forEach(([t, s, c], i) => {
    const x = 78 + i * 486;
    const yy = 650;
    ctx.fillStyle = 'rgba(5,10,16,0.8)';
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    rr(ctx, x, yy, 446, 104, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c;
    ctx.font = '12px BarlowSemi';
    tracked(ctx, t, x + 20, yy + 30, 1.8);
    ctx.font = '14px Mono';
    ctx.fillStyle = 'rgba(244,239,227,0.62)';
    ctx.fillText(s, x + 20, yy + 66);
  });
  ctx.font = '11px Mono';
  ctx.fillStyle = 'rgba(159,176,200,0.42)';
  ctx.fillText('KEINE MODELL-CALLS IM RENDERER // REPRODUZIERBAR AUS DEM CONTRACT', 78, 804);

  await save(canvas, 'banner-engine.jpg');
}

/* ------------------------------------------------------------- chapter */
{
  const H = 720;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  bg(ctx, H);
  ctx.save();
  ctx.globalAlpha = 0.28;
  cover(ctx, cityPage, 0, 0, W, H, [0.5, 0.5], 1.1);
  ctx.restore();
  const shade = ctx.createLinearGradient(0, 0, W, 0);
  shade.addColorStop(0, 'rgba(5,8,15,0.98)');
  shade.addColorStop(0.55, 'rgba(5,8,15,0.86)');
  shade.addColorStop(1, 'rgba(5,8,15,0.36)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'left';
  ctx.font = '14px BarlowSemi';
  ctx.fillStyle = '#ff9d2e';
  tracked(ctx, 'KAPITEL 01 / 02:17 – 03:12', 78, 72, 2.2);
  ctx.font = '108px BarlowCond';
  ctx.fillStyle = '#f4efe3';
  ctx.fillText('EIN MUSTER', 74, 194);
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('NAMENS ZUFALL', 74, 294);
  ctx.font = '21px Barlow';
  ctx.fillStyle = 'rgba(244,239,227,0.72)';
  ctx.fillText('Vannon baut ein System. Das System beginnt,', 78, 352);
  ctx.fillText('ohne ihn weiterzudenken.', 78, 382);
  const stats = [['52', 'PANELS'], ['8', 'SCENES'], ['53', 'PDF PAGES'], ['54.900', 'PX']];
  stats.forEach(([n, l], i) => {
    const x = 78 + i * 188;
    ctx.font = '38px BarlowCond';
    ctx.fillStyle = i === 2 ? '#34d399' : '#f4efe3';
    ctx.fillText(n, x, 500);
    ctx.font = '10px BarlowSemi';
    ctx.fillStyle = 'rgba(159,176,200,0.7)';
    tracked(ctx, l, x, 522, 1.6);
  });
  ctx.font = '12px Mono';
  ctx.fillStyle = 'rgba(159,176,200,0.55)';
  ctx.fillText('GAME OF LIFE / TERMINAL / TASK-UI / NOTIZBUCH', 78, 610);

  frame(ctx, coverImg, 900, 52, 290, 470, '#ff9d2e', 10);
  frame(ctx, backstreet, 1200, 120, 180, 300, '#38bdf8', 8);
  frame(ctx, seven, 1380, 300, 160, 270, '#34d399', 8);

  await save(canvas, 'banner-chapter01.jpg');
}

/* ----------------------------------------------------------- references */
{
  const H = 680;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  bg(ctx, H);
  ctx.textAlign = 'left';
  ctx.font = '14px BarlowSemi';
  ctx.fillStyle = '#38bdf8';
  tracked(ctx, 'REFERENZEN / CHARACTER LOCK', 78, 66, 2.4);
  ctx.font = '80px BarlowCond';
  ctx.fillStyle = '#f4efe3';
  ctx.fillText('VANNON.', 76, 156);
  ctx.font = '20px Barlow';
  ctx.fillStyle = 'rgba(244,239,227,0.68)';
  ctx.fillText('Keine Figur, die pro Panel neu erfunden wird.', 78, 194);

  const rows = [
    ['IDENTITÄT', 'Vannon · Entwickler · 27'],
    ['MARKER', 'dunkelbraune Haare · Amber-Augen · Stoppeln'],
    ['AUSSTATTUNG', 'schwarze Kopfhörer · braune Techwear'],
    ['REFERENZ', 'vannon-desk-2 · vannon-street-2'],
  ];
  rows.forEach(([k, v], i) => {
    const y = 266 + i * 62;
    ctx.font = '11px BarlowSemi';
    ctx.fillStyle = '#38bdf8';
    tracked(ctx, k, 78, y, 1.8);
    ctx.font = '23px Barlow';
    ctx.fillStyle = '#f4efe3';
    ctx.fillText(v, 78, y + 28);
    ctx.strokeStyle = 'rgba(56,189,248,0.18)';
    ctx.beginPath(); ctx.moveTo(78, y + 44); ctx.lineTo(720, y + 44); ctx.stroke();
  });
  ctx.font = '12px Mono';
  ctx.fillStyle = 'rgba(159,176,200,0.48)';
  ctx.fillText('KONSISTENZ IST EIN ASSET-VERTRAG, KEIN SEED-VERSPRECHEN.', 78, 600);

  frame(ctx, desk, 810, 62, 250, 340, '#38bdf8', 10);
  frame(ctx, street, 1080, 140, 220, 300, '#ff9d2e', 10);
  ctx.save();
  ctx.beginPath(); ctx.arc(1440, 260, 112, 0, Math.PI * 2); ctx.clip();
  cover(ctx, desk, 1328, 148, 224, 224, [0.5, 0.18], 1.5);
  ctx.restore();
  ctx.strokeStyle = 'rgba(56,189,248,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(1440, 260, 112, 0, Math.PI * 2); ctx.stroke();
  ctx.font = '10px Mono';
  ctx.fillStyle = 'rgba(159,176,200,0.6)';
  ctx.fillText('REF / FACE', 1388, 402);

  await save(canvas, 'banner-references.jpg');
}

console.log('banners:', fs.readdirSync(OUT).filter((f) => f.endsWith('.jpg')).join(', '));
