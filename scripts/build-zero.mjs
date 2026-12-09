// Build ZERO (v0.01) from chapter01/v2/story-zero.mjs into out/zero/ — the
// new story as the standard. The frozen Abnahme 01 pipeline (CHAPTER in
// chapter.config.mjs, its contracts, golden fixture and proof) is untouched:
// this builder reuses the same composer/post modules additively.
//
//   node scripts/build-zero.mjs            build pages + post + pdf + contact
//   node scripts/build-zero.mjs --check    re-derive geometry, write proof
//
// Output (all gitignored, shipped only via GitHub Releases):
//   out/zero/pages/*.jpg, out/zero/zero.pdf, out/zero/contact-sheet.jpg
//   out/zero/report.json, out/zero/proof.json, out/zero/analysis.json
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas';
import { CHAPTER, ROOT } from '../chapter.config.mjs';
import { generatedAt } from './generated-at.mjs';
import { composePanel, layoutPanel, getMatteStats } from '../chapter01/v2/composer.mjs';
import { MATTE_VERSION } from '../chapter01/v2/matte-finish.mjs';
import { dressPanel } from '../chapter01/v2/page-dressing.mjs';
import { summarizeUsage } from '../chapter01/v2/usage.mjs';
import { loadCast, validateCast } from '../chapter01/v2/cast.mjs';
import { guardLayout } from '../chapter01/v2/layout-guard.mjs';
import { processTarget } from '../chapter01/post-production.mjs';
import { zeroScenes } from '../chapter01/v2/story-zero.mjs';

const CHECK = process.argv.includes('--check');
const OUT = path.join(ROOT, 'out/zero');
const RAW = path.join(OUT, 'raw');
const PAGES = path.join(OUT, 'pages');
const sha256 = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');

const SCENES = [
  { key: 'artwork', prefix: '00-artwork' },
  { key: 'forum', prefix: '01-forum' },
  { key: 'twin', prefix: '02-twin' },
  { key: 'ending', prefix: '03-ending' },
];

const cast = loadCast();
const castCheck = await validateCast(cast);
if (!castCheck.ok) {
  for (const error of castCheck.errors) console.error(`FAIL cast: ${error}`);
  process.exit(1);
}

if (CHECK) {
  const reportPath = path.join(OUT, 'report.json');
  if (!fs.existsSync(reportPath)) { console.error('build-zero --check: report.json fehlt. Zuerst ohne --check bauen.'); process.exit(1); }
  const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  const compiled = {};
  for (const [key, scene] of Object.entries(zeroScenes())) compiled[key] = { ...scene, panels: scene.panels.map(dressPanel) };
  const errors = [];
  const derived = new Map();
  for (const { key } of SCENES) for (const panel of compiled[key].panels) derived.set(panel.id, await layoutPanel(panel, { width: compiled[key].width || 1080 }));
  for (const page of report.pages || []) {
    const file = path.join(OUT, page.file);
    if (!fs.existsSync(file)) { errors.push(`${page.id}: Datei fehlt`); continue; }
    if (sha256(file) !== page.hash) errors.push(`${page.id}: Hash weicht ab`);
    if (JSON.stringify(page.layout || null) !== JSON.stringify(derived.get(page.id) || null)) errors.push(`${page.id}: Layout weicht von der Story ab`);
  }
  const proof = {
    format: 'agent-factory.zero-proof/1',
    generatedAt: generatedAt(),
    source: 'out/zero/report.json + page files + story-zero',
    status: errors.length ? 'FAIL' : 'PASS',
    pages: (report.pages || []).map(({ id, file, width, height, hash }) => ({ id, file, width, height, hash })),
    layout: { ok: report.guard?.ok, findings: report.guard?.findings?.length ?? 0 },
    errors,
  };
  fs.writeFileSync(path.join(OUT, 'proof.json'), `${JSON.stringify(proof, null, 2)}\n`);
  console.log(`ZERO PROOF ${proof.status}: ${proof.pages.length} pages, ${proof.layout.findings} guard findings`);
  if (errors.length) { for (const e of errors) console.error(`FAIL ${e}`); process.exit(1); }
  process.exit(0);
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(RAW, 'pages'), { recursive: true });
fs.mkdirSync(PAGES, { recursive: true });

const compiled = {};
for (const [key, scene] of Object.entries(zeroScenes())) {
  compiled[key] = { ...scene, panels: scene.panels.map(dressPanel) };
}

const pages = [];
const usageEntries = [];
const sceneReports = [];

for (const { key, prefix } of SCENES) {
  const scene = compiled[key];
  for (const [index, panel] of scene.panels.entries()) {
    const width = scene.width || 1080;
    const canvas = await composePanel(panel, { width });
    const layout = await layoutPanel(panel, { width });
    const fileName = `${prefix}-${String(index + 1).padStart(2, '0')}.jpg`;
    const jpeg = await sharp(canvas.toBuffer('image/png')).jpeg({ quality: 92, chromaSubsampling: '4:4:4', mozjpeg: true }).toBuffer();
    fs.writeFileSync(path.join(RAW, 'pages', fileName), jpeg);
    pages.push({ id: panel.id, file: `pages/${fileName}`, index: pages.length + 1, width, height: panel.height, scene: key, purpose: panel.purpose, rhythm: panel.rhythm, emotion: panel.emotion, layoutKind: panel.layoutKind || null, layout });
    const drawnLayers = panel.cells?.length ? panel.cells.flatMap((cell) => cell.layers || []) : panel.layers || [];
    usageEntries.push({ scene: key, page: panel.id, layers: drawnLayers });
    sceneReports.push({ scene: key, page: panel.id, rhythm: panel.rhythm, layoutKind: panel.layoutKind || null });
    console.log(`rendered ${panel.id} ${width}x${panel.height}`);
  }
}

fs.writeFileSync(path.join(RAW, 'manifest.json'), JSON.stringify({
  version: 2, scene: 'ZERO', chapter: 'ZERO', title: 'ZERO — v0.01', width: null, pageCount: pages.length,
  pages: pages.map(({ file, layout, ...rest }) => ({ ...rest, file: `pages/${path.basename(file)}` })),
}, null, 2));

const usage = summarizeUsage(usageEntries, cast);
const guard = guardLayout({ pages, baseline: null });

const matteItems = getMatteStats();
const matteTotals = matteItems.reduce((sum, item) => ({
  bandPixels: sum.bandPixels + item.bandPixels, semiPixels: sum.semiPixels + item.semiPixels,
  changedPixels: sum.changedPixels + item.changedPixels,
  brightEdgeBefore: sum.brightEdgeBefore + item.brightEdgeBefore, brightEdgeAfter: sum.brightEdgeAfter + item.brightEdgeAfter,
}), { bandPixels: 0, semiPixels: 0, changedPixels: 0, brightEdgeBefore: 0, brightEdgeAfter: 0 });
const matte = {
  version: MATTE_VERSION, cutouts: matteItems.length, ...matteTotals,
  ratioBefore: matteTotals.semiPixels ? Math.round((matteTotals.brightEdgeBefore / matteTotals.semiPixels) * 10000) / 10000 : 0,
  ratioAfter: matteTotals.semiPixels ? Math.round((matteTotals.brightEdgeAfter / matteTotals.semiPixels) * 10000) / 10000 : 0,
  clean: matteItems.length > 0 && matteItems.every((item) => item.clean),
  alphaUnchanged: matteItems.every((item) => item.alphaUnchanged), items: matteItems,
};

const post = await processTarget(RAW, { pdf: true, contact: false, log: () => {} });
for (const file of fs.readdirSync(path.join(RAW, 'post', 'pages'))) fs.copyFileSync(path.join(RAW, 'post', 'pages', file), path.join(PAGES, file));
const pdfFile = fs.readdirSync(path.join(RAW, 'post')).find((f) => f.endsWith('.pdf'));
if (!pdfFile) throw new Error('build-zero: Post-PDF fehlt');
fs.copyFileSync(path.join(RAW, 'post', pdfFile), path.join(OUT, 'zero.pdf'));

async function buildContactSheet(finalPages) {
  GlobalFonts.registerFromPath(path.join(ROOT, 'assets/fonts/Barlow-Regular.ttf'), 'Barlow');
  GlobalFonts.registerFromPath(path.join(ROOT, 'assets/fonts/Barlow-SemiBold.ttf'), 'BarlowSemi');
  GlobalFonts.registerFromPath(path.join(ROOT, 'assets/fonts/CourierPrime.ttf'), 'Mono');
  const cols = 4, cellW = 320, cellH = 440, gap = 24, header = 90;
  const rows = Math.ceil(finalPages.length / cols);
  const width = gap + cols * (cellW + gap);
  const height = header + rows * (cellH + gap) + gap;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#05080f'; ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#f4efe3'; ctx.font = '26px BarlowSemi';
  ctx.fillText(`ZERO / V0.01 — ${finalPages.length} FINISHED PAGES`, gap, 38);
  ctx.fillStyle = '#7dd3fc'; ctx.font = '12px Mono';
  ctx.fillText('FORUM · EVIL TWIN · OFFENES ENDE · HARTE CUTS', gap, 60);
  ctx.fillStyle = '#ff9d2e'; ctx.fillRect(gap, 72, 64, 3);
  for (const [index, page] of finalPages.entries()) {
    const col = index % cols, row = Math.floor(index / cols);
    const x = gap + col * (cellW + gap), y = header + row * (cellH + gap);
    ctx.fillStyle = '#0b1624'; ctx.fillRect(x, y, cellW, cellH);
    ctx.strokeStyle = 'rgba(56,189,248,0.22)'; ctx.strokeRect(x + 0.5, y + 0.5, cellW - 1, cellH - 1);
    const img = await loadImage(path.join(OUT, page.file));
    const boxW = cellW - 24, boxH = cellH - 70;
    const scale = Math.min(boxW / img.width, boxH / img.height);
    ctx.drawImage(img, x + 12 + (boxW - img.width * scale) / 2, y + 12 + (boxH - img.height * scale) / 2, img.width * scale, img.height * scale);
    ctx.fillStyle = '#7dd3fc'; ctx.font = '12px Mono'; ctx.fillText(page.id, x + 12, y + cellH - 38);
    ctx.fillStyle = 'rgba(244,239,227,0.7)'; ctx.font = '11px Mono'; ctx.fillText(`${page.width}×${page.height} · Δ${page.meanAbsDiff ?? '-'}`, x + 12, y + cellH - 20);
  }
  fs.writeFileSync(path.join(OUT, 'contact-sheet.jpg'), canvas.toBuffer('image/jpeg', 90));
}

const postById = new Map(post.report.pages.map((p) => [p.id, p]));
const finalPages = pages.map((page) => {
  const finished = postById.get(page.id);
  const file = path.join(PAGES, path.basename(page.file));
  return {
    id: page.id, scene: page.scene, rhythm: page.rhythm, layoutKind: page.layoutKind,
    file: page.file, width: page.width, height: page.height,
    hash: fs.existsSync(file) ? sha256(file) : null,
    bytes: fs.existsSync(file) ? fs.statSync(file).size : null,
    meanAbsDiff: finished?.meanAbsDiff ?? null, maxDelta: finished?.maxDelta ?? null,
    changedRatio: finished?.changedRatio ?? null, layout: page.layout,
  };
});

await buildContactSheet(finalPages);

const byRule = {};
for (const finding of guard.findings) byRule[finding.rule] = (byRule[finding.rule] || 0) + 1;

const report = {
  format: 'agent-factory.zero/1',
  generatedAt: generatedAt(),
  status: 'PASS',
  chapter: 'ZERO — v0.01',
  title: 'ZERO',
  version: '0.01',
  scenes: sceneReports,
  pages: finalPages,
  usage, matte,
  guard: { ok: guard.ok, findings: guard.findings, summary: guard.summary, byRule },
  pdf: 'out/zero/zero.pdf',
  contactSheet: 'out/zero/contact-sheet.jpg',
  checks: {
    pageCount: finalPages.length === 4,
    postSourceUnchanged: post.report.checks.sourceUnchanged,
    postDimensionsPreserved: post.report.checks.dimensionsPreserved,
    postChanged: post.report.checks.allChanged,
    matteClean: matte.clean,
  },
};
fs.writeFileSync(path.join(OUT, 'report.json'), `${JSON.stringify(report, null, 2)}\n`);
fs.writeFileSync(path.join(OUT, 'analysis.json'), `${JSON.stringify(report, null, 2)}\n`);
fs.rmSync(RAW, { recursive: true, force: true });
console.log(`ZERO v0.01: ${report.pages.length} pages, ${report.guard.findings.length} guard findings -> out/zero`);
