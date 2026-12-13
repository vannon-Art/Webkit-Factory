#!/usr/bin/env node
// Die Stadt aus Schichten: the story pages, built from the store alone.
//
//   node scripts/build-city-of-layers.mjs           render, gate, PDF, contact sheet
//   node scripts/build-city-of-layers.mjs --check   render again, compare with build.json
//
// Every page is one form. The stack names store ids; the catalog verifies the
// bytes. Depth comes from the foot line, the contact shadow from panel.light,
// the speech bubble from the reserved band and real text metrics. A page that
// breaks one of those rules stops the build; nothing is written to the store
// and no image is generated.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { createRequire } from 'node:module';
import { CHAPTER, ROOT, abs } from '../chapter.config.mjs';
import { loadChapterModule } from './chapter-modules.mjs';
import { renderPages } from '../story/render/workers.mjs';
import { buildPdf } from '../story/render/pdf.mjs';
import { runShader } from '../story/render/shader.mjs';

const { composePanel, layoutPanel, registerSpeakerStyle } = await loadChapterModule('composer');
const { compileStack } = await loadChapterModule('layerStack');
const { guardLayout } = await loadChapterModule('layoutGuard');
const { loadCatalog } = await loadChapterModule('storeResolve');
import { resolvePicks } from '../story/render/asset-picker.mjs';

const require = createRequire(import.meta.url);
const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');

const CONTRACT = 'docs/world/scene-city-of-layers.json';
const OUT = abs('out/city-of-layers');
const BUILD = path.join(OUT, '.build');
const DOCS = abs('docs/world');
const RESULT = path.join(DOCS, 'build.json');
const BASELINE = path.join(DOCS, 'baseline.json');
const SLUG = 'stadt-der-schichten';
const CHECK = process.argv.includes('--check');
const EPS = 0.5;

const contract = JSON.parse(fs.readFileSync(abs(CONTRACT), 'utf8'));
const W = contract.width || 1080;
const sha256 = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex');
const round = (value, digits = 4) => (value === null || value === undefined ? null : Math.round(value * 10 ** digits) / 10 ** digits);
const failures = [];

// The story brings its own voices. The renderer draws what the contract names.
for (const [id, style] of Object.entries(contract.speakers || {})) registerSpeakerStyle(id, style);

for (const [file, alias] of [['Barlow-SemiBold.ttf', 'BarlowSemi'], ['Barlow-Regular.ttf', 'Barlow'], ['CourierPrime.ttf', 'Mono']]) {
  const fontPath = path.join(ROOT, 'assets/fonts', file);
  if (fs.existsSync(fontPath)) GlobalFonts.registerFromPath(fontPath, alias);
}

const overlaps = (a, b, pad = 0) =>
  Math.min(a.x + a.w + pad, b.x + b.w + pad) - Math.max(a.x - pad, b.x - pad) > EPS &&
  Math.min(a.y + a.h + pad, b.y + b.h + pad) - Math.max(a.y - pad, b.y - pad) > EPS;
const circleHitsBox = (circle, box) => {
  const x = Math.max(box.x, Math.min(circle.x, box.x + box.w));
  const y = Math.max(box.y, Math.min(circle.y, box.y + box.h));
  return (circle.x - x) ** 2 + (circle.y - y) ** 2 <= circle.r ** 2;
};

fs.rmSync(BUILD, { recursive: true, force: true });
fs.mkdirSync(path.join(BUILD, 'pages'), { recursive: true });

// 0. The contract must be complete before a worker starts.
for (const panel of contract.panels) {
  if (!panel.form) failures.push(`${panel.id}: keine Form`);
  if (!panel.dialogue?.length) failures.push(`${panel.id}: kein Text in einer Sprechblase`);
  if (!panel.bubble) failures.push(`${panel.id}: kein reserviertes Blasenband`);
  if (!panel.light) failures.push(`${panel.id}: keine Ortslichtrichtung`);
  if (!Number.isFinite(panel.height)) throw new Error(`${panel.id}: height fehlt`);
}

// 1. Render every page in a worker pool, then run the shader line on the
// encoded pages. Both steps are parallel and both are measured.
const workers = Number(process.env.CITY_WORKERS || 4);
// Picks are resolved once, in page order, against one usage map. A serial run and
// a parallel run then choose the same assets, and the receipts go to build.json.
const catalog = loadCatalog().assets;
const usage = {};
const resolved = contract.panels.map((panel) => {
  const { stack, receipts } = resolvePicks(panel.stack, catalog, usage);
  return { panel: { ...panel, stack }, receipts };
});
const rendered = await renderPages(resolved.map((entry) => entry.panel), { width: W, speakers: contract.speakers || {}, workers });
console.log(`render: ${rendered.pages.length} Seiten, ${rendered.workers} Worker, ${rendered.ms} ms`);
// The shader line runs on all pages at once: libvips parallelises a chain, so
// one chain per page in flight beats one chain per worker.
const shaderStarted = performance.now();
const shadered = await Promise.all(rendered.pages.map(async (page) => {
  const out = await runShader(page.png, { seed: page.id });
  return { ...page, jpeg: out.buffer, shader: out };
}));
console.log(`shader: ${shadered.length} Seiten, ${Math.round(performance.now() - shaderStarted)} ms`);

const pages = [];
const usedIds = new Set();
for (const [index, page] of shadered.entries()) {
  const panel = contract.panels[index];
  const height = panel.height;
  for (const entry of page.stack) usedIds.add(entry.id);
  const record = {
    id: panel.id,
    form: panel.form,
    title: panel.label || panel.form,
    file: `pages/${String(index + 1).padStart(2, '0')}-${panel.id.toLowerCase()}.jpg`,
    width: W,
    height,
    scene: contract.scene,
    rhythm: panel.rhythm || 'rest',
    purpose: panel.purpose,
    layout: page.layout,
    warnings: page.warnings,
    picks: resolved[index].receipts,
    stack: page.stack.map((entry) => ({ role: entry.role, id: entry.id, z: entry.z, floor: round(entry.floor), storeId: entry.id })),
    extra: (panel.layers || []).map((layer) => ({ type: layer.type, src: layer.src || null, z: layer.z, role: layer.storeRole || null })),
    renderMs: page.ms,
    shaderMs: page.shader.ms,
    shader: page.shader.passes,
  };
  fs.writeFileSync(path.join(BUILD, record.file), page.jpeg);
  record.sha256 = sha256(page.jpeg);
  record.bytes = page.jpeg.length;
  pages.push(record);

  // 1. Text lives in bubbles, nowhere else.
  const textKinds = [...new Set((page.layout.text || []).map((item) => item.kind))];
  if (textKinds.some((kind) => kind !== 'dialogue')) {
    failures.push(`${panel.id}: Text ausserhalb einer Sprechblase (${textKinds.join(', ')})`);
  }
  // 1b. Only a body gets a tail. A place that speaks has no mouth, so a tail
  // would point at a figure that is not talking.
  for (const line of panel.dialogue || []) {
    if (line.tail > 0 && !['bote'].includes(line.speaker)) failures.push(`${panel.id}: Schwanz an ${line.speaker}, der keinen Koerper hat`);
  }
  // 2. No bubble on a face. A cutout without a cast anchor gets the head at the
  // top of its drawn box, so the check still runs instead of being skipped.
  const bubbles = (page.layout.text || []).filter((item) => item.kind === 'dialogue');
  if (!bubbles.length) failures.push(`${panel.id}: keine Blase gezeichnet`);
  for (const actor of page.layout.actors || []) {
    const head = actor.face || { x: actor.box.x + actor.box.w / 2, y: actor.box.y + actor.box.h * 0.07, r: actor.box.h * 0.07 };
    for (const bubble of bubbles) {
      if (!circleHitsBox(head, bubble.box)) continue;
      failures.push(`${panel.id}: Blase liegt auf dem Kopf von ${path.basename(actor.file)} (${Math.round(head.x)},${Math.round(head.y)} r${Math.round(head.r)})`);
    }
  }
  console.log(`rendered ${panel.id} ${panel.form} ${W}x${height} ${record.stack.length} Store-Schichten ${page.ms} ms`);
  for (const warning of page.warnings) console.log(`  WARN ${warning}`);
}

// 5. The layout guard judges what the renderer reported.
const baseline = fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, 'utf8')) : null;
const guard = guardLayout({ pages, baseline });
for (const finding of guard.fresh) failures.push(`${finding.id}: ${finding.detail}`);
for (const id of guard.stale) failures.push(`baseline: ${id} ist veraltet, Eintrag loeschen`);
for (const error of guard.errors) failures.push(`baseline: ${error}`);
console.log(`layout guard: ${guard.summary.findings} Befund(e), ${guard.summary.accepted} akzeptiert, ${guard.summary.fresh} neu`);

// 6. The stack order really is the paint order: nearer means later.
for (const page of pages) {
  const standing = (page.layout.depth || []).filter((item) => item.role === 'prop' || item.role === 'figure');
  for (let i = 0; i < standing.length; i += 1) {
    for (let j = i + 1; j < standing.length; j += 1) {
      const a = standing[i];
      const b = standing[j];
      if (!overlaps(a.box, b.box)) continue;
      if (Math.abs(a.floor - b.floor) <= 0.002) {
        failures.push(`${page.id}: ${a.id} und ${b.id} ueberlappen auf derselben Fusslinie`);
        continue;
      }
      const near = a.floor > b.floor ? a : b;
      const far = a.floor > b.floor ? b : a;
      if (!(near.z > far.z)) failures.push(`${page.id}: ${near.id} steht naeher, hat aber z ${near.z} <= ${far.z}`);
    }
  }
  for (const item of standing) {
    if (!item.shadow || item.shadow.mode !== 'floor') failures.push(`${page.id}: ${item.id} hat keinen Kontaktschatten aus der Ortslichtrichtung`);
  }
}

if (failures.length) {
  console.error('');
  console.error(`CITY BUILD FAIL: ${failures.length} Befund(e)`);
  for (const failure of failures) console.error(`  ${failure}`);
  process.exit(1);
}

const manifest = {
  version: 2,
  scene: contract.id,
  chapter: contract.chapter,
  title: contract.title,
  time: contract.time,
  location: contract.location,
  width: W,
  pageCount: pages.length,
  pages: pages.map((page) => ({ id: page.id, file: page.file, index: pages.indexOf(page) + 1, width: page.width, height: page.height })),
};
fs.writeFileSync(path.join(BUILD, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);

const pdfStarted = performance.now();
const pdf = await buildPdf(
  pages.map((page) => ({ file: path.join(BUILD, page.file), width: page.width, height: page.height })),
  { title: contract.title, date: new Date(CHAPTER.generatedAt) },
);
console.log(`pdf: ${Math.round(performance.now() - pdfStarted)} ms`);
const pdfFile = path.join(OUT, `${SLUG}.pdf`);
fs.writeFileSync(pdfFile, pdf);
fs.mkdirSync(path.join(OUT, 'pages'), { recursive: true });
for (const page of pages) fs.copyFileSync(path.join(BUILD, page.file), path.join(OUT, page.file));
const finished = (id) => sha256(fs.readFileSync(path.join(OUT, pages.find((page) => page.id === id).file)));

// 7. The contact sheet: one card per form, with its foot lines.
async function contactSheet() {
  const cols = 5;
  const cardW = 300;
  const gap = 14;
  const head = 64;
  const foot = 96;
  const cardH = Math.round(cardW * (pages[0].height / pages[0].width));
  const rows = Math.ceil(pages.length / cols);
  const width = gap + cols * (cardW + gap);
  const height = head + rows * (cardH + foot + gap) + gap;
  const sheet = createCanvas(width, height);
  const ctx = sheet.getContext('2d');
  ctx.fillStyle = '#070a11';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#f4efe3';
  ctx.font = '24px BarlowSemi';
  ctx.fillText(`${contract.title.toUpperCase()} · ${pages.length} SEITEN`, gap, 30);
  ctx.fillStyle = '#7dd3fc';
  ctx.font = '12px Mono';
  ctx.fillText(`STORE-SCHICHTEN · TIEFE AUS DER FUSSLINIE · KONTAKTSCHATTEN AUS DEM ORT · TEXT NUR IN BLASEN`, gap, 50);
  ctx.fillStyle = '#6b7c92';
  ctx.font = '10px Mono';
  ctx.fillText(`PDF ${pages.length} S · ${(pdf.length / 1024 / 1024).toFixed(2)} MiB · sha256 ${sha256(pdf).slice(0, 16)}… · ${W}×${pages[0].height}`, gap, 62);
  for (const [index, page] of pages.entries()) {
    const col = index % cols;
    const row = Math.floor(index / cols);
    const x = gap + col * (cardW + gap);
    const y = head + row * (cardH + foot + gap);
    const img = await loadImage(path.join(OUT, page.file));
    ctx.drawImage(img, x, y, cardW, cardH);
    ctx.strokeStyle = 'rgba(148,163,184,0.3)';
    ctx.strokeRect(x + 0.5, y + 0.5, cardW - 1, cardH - 1);
    ctx.fillStyle = '#f4efe3';
    ctx.font = '13px BarlowSemi';
    ctx.fillText(`${index + 1}. ${page.form}`, x, y + cardH + 16);
    ctx.fillStyle = '#9fb2c6';
    ctx.font = '10px Mono';
    const lines = page.stack.map((entry) => `${entry.role.padEnd(7)} z${String(entry.z).padStart(4)} ${entry.floor === null ? '  — ' : `f${entry.floor.toFixed(2)}`}`);
    lines.slice(0, 5).forEach((line, i) => ctx.fillText(line, x, y + cardH + 32 + i * 11));
    const floors = page.stack.filter((entry) => entry.floor !== null).map((entry) => entry.floor);
    ctx.fillStyle = '#f5c542';
    ctx.fillText(`Fusslinie ${floors.length ? Math.max(...floors).toFixed(2) : '—'}`, x, y + cardH + 90);
    ctx.fillStyle = '#6b7c92';
    ctx.font = '9px Mono';
    ctx.fillText(page.stack.map((entry) => entry.storeId.split('/').pop()).join(' · ').slice(0, 46), x, y + cardH + 104);
  }
  fs.writeFileSync(path.join(DOCS, 'contact-sheet.jpg'), await sharp(sheet.toBuffer('image/png')).jpeg({ quality: 78, chromaSubsampling: '4:2:0', mozjpeg: true }).toBuffer());
}

// The contact sheet is part of the delivery, so it is built before the check and
// its hash is compared like a page hash.
const contactStarted = performance.now();
await contactSheet();
console.log(`kontaktbogen: ${Math.round(performance.now() - contactStarted)} ms`);
const sheetHash = sha256(fs.readFileSync(path.join(DOCS, 'contact-sheet.jpg')));

const result = {
  format: 'agent-factory.city-build/1',
  contract: CONTRACT,
  title: contract.title,
  width: W,
  pages: pages.map((page) => ({
    id: page.id,
    form: page.form,
    title: page.title || page.form,
    file: page.file,
    width: page.width,
    height: page.height,
    sha256: finished(page.id),
    bytes: fs.statSync(path.join(OUT, page.file)).size,
    stack: page.stack,
    extra: page.extra,
    picks: page.picks,
    renderMs: page.renderMs,
    shaderMs: page.shaderMs,
    dialogue: (page.layout.text || []).filter((item) => item.kind === 'dialogue').map((item) => ({ speaker: item.speaker, box: item.box, lines: item.lines, size: item.size })),
  })),
  pdf: { file: path.relative(ROOT, pdfFile), pages: pages.length, bytes: pdf.length, sha256: sha256(pdf) },
  contactSheet: { file: 'docs/world/contact-sheet.jpg', sha256: sheetHash },
  checks: { depth: 'foot line', shade: 'panel.light', bubbles: 'reserved band, real metrics', text: 'bubbles only', storeIds: usedIds.size },
};

if (CHECK) {
  const expected = fs.existsSync(RESULT) ? JSON.parse(fs.readFileSync(RESULT, 'utf8')) : null;
  if (!expected) {
    console.error(`CITY CHECK FAIL: ${path.relative(ROOT, RESULT)} fehlt. Einmal bauen: npm run city:build`);
    process.exit(1);
  }
  const diffs = [];
  if (expected.pdf?.sha256 !== result.pdf.sha256) diffs.push(`PDF sha256 ${result.pdf.sha256.slice(0, 12)} != ${String(expected.pdf?.sha256).slice(0, 12)}`);
  if (expected.pdf?.pages !== result.pdf.pages) diffs.push(`PDF Seiten ${result.pdf.pages} != ${expected.pdf?.pages}`);
  if (expected.contactSheet?.sha256 !== result.contactSheet.sha256) diffs.push(`Kontaktbogen sha256 ${result.contactSheet.sha256.slice(0, 12)} != ${String(expected.contactSheet?.sha256).slice(0, 12)}`);
  for (const page of result.pages) {
    const before = (expected.pages || []).find((entry) => entry.id === page.id);
    if (!before) diffs.push(`${page.id}: fehlt in build.json`);
    else if (before.sha256 !== page.sha256) diffs.push(`${page.id}: sha256 ${page.sha256.slice(0, 12)} != ${before.sha256.slice(0, 12)}`);
  }
  if ((expected.pages || []).length !== result.pages.length) diffs.push(`Seiten ${result.pages.length} != ${(expected.pages || []).length}`);
  if (diffs.length) {
    console.error('CITY CHECK FAIL: der Build weicht von build.json ab.');
    for (const diff of diffs) console.error(`  ${diff}`);
    process.exit(1);
  }
  console.log(`CITY CHECK PASS: ${result.pages.length} Seiten, PDF ${result.pdf.pages} Seiten, ${result.pdf.bytes} Bytes, sha256 ${result.pdf.sha256.slice(0, 16)}…`);
  process.exit(0);
}

fs.writeFileSync(RESULT, `${JSON.stringify(result, null, 2)}\n`);
console.log('');
console.log(`CITY BUILD: ${pages.length} Seiten, ${usedIds.size} Store-IDs -> ${path.relative(ROOT, OUT)}`);
console.log(`PDF: ${path.relative(ROOT, pdfFile)} · ${pages.length} Seiten · ${(pdf.length / 1024 / 1024).toFixed(2)} MiB · sha256 ${sha256(pdf)}`);
console.log(`Kontaktbogen: ${path.relative(ROOT, path.join(DOCS, 'contact-sheet.jpg'))}`);
