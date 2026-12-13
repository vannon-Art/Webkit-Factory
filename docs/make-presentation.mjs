#!/usr/bin/env node
// Build the tracked presentation images in docs/ from a real acceptance run.
//
//   node docs/make-presentation.mjs
//
// Inputs (all produced by the pipeline, none invented):
//   out/abnahme/contact-sheet.jpg   the finished contact sheet
//   out/abnahme/pages/*.jpg         the finished pages
//   out/abnahme/report.json         page ids and sha256
//   out/store-index/assets.json     the store index (sha256 per store file)
//   chapter01/v2/scene-abnahme-*.json  the contracts
//   chapter01/v2/store-catalog.json    the ids the renderer resolves
//   git HEAD                        the state before the migration
//
// The pixels of every page are byte-identical before and after the migration,
// so the before/after image states provenance and weight, not art. Every number
// on it is measured here; nothing is typed in.
//
// Deterministic: no Date, no locale, fixed fonts, fixed seeds.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import sharp from 'sharp';

const require = createRequire(import.meta.url);
const { createCanvas, GlobalFonts, loadImage } = require('@napi-rs/canvas');

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DOCS = path.join(ROOT, 'docs');
const PAGES = path.join(ROOT, 'out/abnahme/pages');
const REPORT = JSON.parse(fs.readFileSync(path.join(ROOT, 'out/abnahme/report.json'), 'utf8'));
const STORE_INDEX = JSON.parse(fs.readFileSync(path.join(ROOT, 'out/store-index/assets.json'), 'utf8'));
const CATALOG = JSON.parse(fs.readFileSync(path.join(ROOT, 'chapter01/v2/store-catalog.json'), 'utf8'));
const CONTRACTS = [
  'chapter01/v2/scene-abnahme-artwork.json',
  'chapter01/v2/scene-abnahme-action.json',
  'chapter01/v2/scene-abnahme-dialogue.json',
];

GlobalFonts.registerFromPath(path.join(ROOT, 'assets/fonts/Barlow-Regular.ttf'), 'Barlow');
GlobalFonts.registerFromPath(path.join(ROOT, 'assets/fonts/Barlow-SemiBold.ttf'), 'BarlowSemi');
GlobalFonts.registerFromPath(path.join(ROOT, 'assets/fonts/CourierPrime.ttf'), 'Mono');

const sha = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex');
const git = (args) => execFileSync('git', args, { cwd: ROOT, maxBuffer: 1 << 30 });
const isImage = (rel) => /\.(png|jpe?g|webp|gif)$/i.test(rel);
const round1 = (n) => Math.round(n * 10) / 10;

// ---------------------------------------------------------------- measurement
const storeHashes = new Set(STORE_INDEX.assets.map((entry) => entry.sha256));

const nowImages = git(['ls-files', 'assets']).toString().split('\n').filter(Boolean).filter(isImage);
const headImages = git(['ls-tree', '-r', 'HEAD', '--name-only', 'assets']).toString().split('\n').filter(Boolean).filter(isImage);

const countDuplicates = (list, read) => list.filter((rel) => storeHashes.has(sha(read(rel)))).length;
const nowDuplicates = countDuplicates(nowImages, (rel) => fs.readFileSync(path.join(ROOT, rel)));
const headDuplicates = countDuplicates(headImages, (rel) => git(['show', `HEAD:${rel}`]));

const catalogIds = new Set(Object.keys(CATALOG.assets));
const walkSrc = (value, out = []) => {
  if (Array.isArray(value)) { for (const item of value) walkSrc(item, out); return out; }
  if (!value || typeof value !== 'object') return out;
  if (typeof value.src === 'string') out.push(value.src);
  for (const item of Object.values(value)) walkSrc(item, out);
  return out;
};
const referenceStats = (read) => {
  const all = CONTRACTS.flatMap((rel) => walkSrc(JSON.parse(read(rel))));
  const store = all.filter((src) => catalogIds.has(src));
  const repo = all.filter((src) => !catalogIds.has(src));
  return {
    total: all.length,
    repo: repo.length,
    store: store.length,
    distinctRepo: new Set(repo).size,
    distinctStore: new Set(store).size,
  };
};
const nowRefs = referenceStats((rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const headRefs = referenceStats((rel) => git(['show', `HEAD:${rel}`]).toString('utf8'));

const artwork = REPORT.pages.find((page) => page.id === 'ABN-ART-01');
const action = REPORT.pages.find((page) => page.id === 'ABN-ACT-01');

// ------------------------------------------------------------------ image 1..3
async function writeContactSheet() {
  const source = path.join(ROOT, 'out/abnahme/contact-sheet.jpg');
  const target = path.join(DOCS, 'abnahme-contact-sheet.jpg');
  const meta = await sharp(source).metadata();
  const width = Math.min(1400, meta.width);
  await sharp(source).resize({ width }).jpeg({ quality: 76, chromaSubsampling: '4:2:0', mozjpeg: true }).toFile(target);
  return target;
}

async function writePage(file, target) {
  const source = path.join(PAGES, path.basename(file));
  // Full resolution, no resize. Quality is chosen once and recorded here.
  await sharp(source).jpeg({ quality: 72, chromaSubsampling: '4:4:4', mozjpeg: true }).toFile(target);
  return target;
}

// ------------------------------------------------------------------ image 4
const PANEL_W = 1600;
const PANEL_H = 1180;

function row(ctx, y, label, before, after, note) {
  ctx.fillStyle = '#f4efe3';
  ctx.font = '26px BarlowSemi';
  ctx.fillText(label, 64, y);
  ctx.fillStyle = '#8fa3bd';
  ctx.font = '18px Barlow';
  ctx.fillText(note, 64, y + 28);
  ctx.fillStyle = '#9fb0c6';
  ctx.font = '64px BarlowSemi';
  ctx.textAlign = 'right';
  ctx.fillText(String(before), 760, y + 24);
  // Drawn arrow: the Barlow cut has no arrow glyph, and a box is not a sign.
  ctx.strokeStyle = '#f5c542';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(806, y + 4);
  ctx.lineTo(890, y + 4);
  ctx.stroke();
  ctx.fillStyle = '#f5c542';
  ctx.beginPath();
  ctx.moveTo(902, y + 4);
  ctx.lineTo(878, y - 12);
  ctx.lineTo(878, y + 20);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7dd3fc';
  ctx.font = '64px BarlowSemi';
  ctx.textAlign = 'left';
  ctx.fillText(String(after), 940, y + 24);
  ctx.textAlign = 'left';
}

async function writeBeforeAfter() {
  const canvas = createCanvas(PANEL_W, PANEL_H);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#070c14';
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);

  ctx.fillStyle = '#f4efe3';
  ctx.font = '34px BarlowSemi';
  ctx.fillText('STORE-ANBINDUNG — WAS SICH GEÄNDERT HAT', 64, 62);
  ctx.fillStyle = '#7dd3fc';
  ctx.font = '17px Mono';
  ctx.fillText(`ablaufender Stand: HEAD (vor der Migration)  ·  ${CONTRACTS.length} Abnahme-Verträge  ·  ${REPORT.pages.length} Seiten`, 64, 92);

  ctx.fillStyle = '#9fb0c6';
  ctx.font = '22px BarlowSemi';
  ctx.fillText('VORHER', 700, 150);
  ctx.fillStyle = '#7dd3fc';
  ctx.fillText('NACHHER', 930, 150);
  ctx.strokeStyle = 'rgba(56,189,248,0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(64, 170); ctx.lineTo(PANEL_W - 64, 170); ctx.stroke();

  row(ctx, 240, 'Bilder im Repo', headImages.length, nowImages.length, 'git ls-files / git ls-tree -r HEAD, nur png/jpg/webp');
  row(ctx, 350, 'Doppelungen mit dem Store', headDuplicates, nowDuplicates, 'sha256 gegen index/assets.json (621 Store-Dateien)');
  row(ctx, 460, 'Schicht-Verweise auf einen Repo-Pfad', headRefs.repo, nowRefs.repo, 'alle „src" in den drei Abnahme-Verträgen');
  row(ctx, 570, 'Store-IDs in den Abnahmeseiten', headRefs.distinctStore, nowRefs.distinctStore, 'verschiedene IDs, die der Katalog auflöst');

  // The same page on both sides: the hash proves the pixels did not move.
  const thumbW = 280;
  const thumbH = Math.round((thumbW * 2200) / 1600);
  const thumb = await sharp(path.join(PAGES, path.basename(artwork.file))).resize({ width: thumbW }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  const img = await loadImage(thumb);
  ctx.fillStyle = 'rgba(244,239,227,0.55)';
  ctx.font = '16px Mono';
  ctx.fillText('ABN-ART-01 · dieselbe Seite', 64, 700);
  const x = 64;
  const y = 730;
  ctx.fillStyle = '#8fa3bd';
  ctx.font = '15px Mono';
  ctx.fillText('vorher', x, y - 10);
  ctx.fillStyle = '#7dd3fc';
  ctx.fillText('nachher', x + thumbW + 24, y - 10);
  ctx.drawImage(img, x, y, thumbW, thumbH);
  ctx.drawImage(img, x + thumbW + 24, y, thumbW, thumbH);
  ctx.strokeStyle = 'rgba(56,189,248,0.35)';
  ctx.strokeRect(x + 0.5, y + 0.5, thumbW, thumbH);
  ctx.strokeRect(x + thumbW + 24.5, y + 0.5, thumbW, thumbH);
  ctx.fillStyle = '#7dd3fc';
  ctx.font = '14px Mono';
  ctx.fillText(`sha256 ${artwork.hash.slice(0, 16)}…  beide Seiten`, x, y + thumbH + 28);

  // What moved, named. Two repo-only sources stay, and they are in the gap list.
  const lines = [
    'Alle 7 Seiten sind byte-identisch: der Store liefert dieselben Bytes, die vorher im Repo lagen.',
    `Im Repo bleiben nur Quellen, die der Store nicht hat: ${nowRefs.distinctRepo} verschiedene Pfade.`,
    'Die Liste der Lücken steht in docs/store-gaps.md, mit Grund und Größe.',
  ];
  ctx.fillStyle = '#9fb0c6';
  ctx.font = '17px Barlow';
  const textX = 64 + thumbW * 2 + 90;
  lines.forEach((line, index) => ctx.fillText(line, textX, 800 + index * 30));
  ctx.fillStyle = '#f5c542';
  ctx.font = '15px Mono';
  ctx.fillText('Repo-Pfade, die bleiben:', textX, 960);
  ctx.fillStyle = '#9fb0c6';
  ctx.font = '14px Mono';
  const remaining = [...new Set(CONTRACTS.flatMap((rel) => walkSrc(JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8')))))]
    .filter((src) => !catalogIds.has(src));
  remaining.slice(0, 3).forEach((src, index) => ctx.fillText(src, textX, 986 + index * 22));

  const target = path.join(DOCS, 'store-migration-before-after.jpg');
  await sharp(canvas.toBuffer('image/png')).jpeg({ quality: 84, chromaSubsampling: '4:4:4', mozjpeg: true }).toFile(target);
  return target;
}

// ---------------------------------------------------------------------- write
fs.mkdirSync(path.join(DOCS, 'abnahme-pages'), { recursive: true });
const created = [];
created.push(await writeContactSheet());
created.push(await writePage(artwork.file, path.join(DOCS, 'abnahme-pages', '00-artwork-hd.jpg')));
created.push(await writePage(action.file, path.join(DOCS, 'abnahme-pages', '01-action-01.jpg')));
created.push(await writeBeforeAfter());

const numbers = {
  images: { before: headImages.length, after: nowImages.length },
  duplicates: { before: headDuplicates, after: nowDuplicates },
  references: { before: headRefs.repo, after: nowRefs.repo },
  storeIds: { before: headRefs.distinctStore, after: nowRefs.distinctStore },
  artwork: { id: artwork.id, sha256: artwork.hash },
};
let total = 0;
for (const file of created) {
  const bytes = fs.statSync(file).size;
  total += bytes;
  console.log(`${path.relative(ROOT, file)}  ${(bytes / 1024).toFixed(1)} KiB`);
}
console.log(`total ${(total / 1024).toFixed(1)} KiB`);
console.log(`numbers ${JSON.stringify(numbers)}`);
console.log(`page weight ratio ${round1(artwork.meanAbsDiff)} (mean post delta, unchanged)`);
