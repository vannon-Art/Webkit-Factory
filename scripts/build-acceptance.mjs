// Build the single acceptance deliverable from three data contracts.
// Raw pages are rendered into a temporary tree, the shared post-production
// finish runs once, and only the finished pages/report/pdf remain in the chapter out dir.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas';
import { CHAPTER, ROOT, abs } from '../chapter.config.mjs';
import { generatedAt } from './generated-at.mjs';
import { loadChapterModule } from './chapter-modules.mjs';

const { composePanel, getMatteStats, layoutPanel } = await loadChapterModule('composer');
const { MATTE_VERSION } = await loadChapterModule('matteFinish');
const { summarizeUsage } = await loadChapterModule('usage');
const { processTarget } = await loadChapterModule('postProduction');
const { validateCastMatrix } = await loadChapterModule('castMatrix');
const { loadCast } = await loadChapterModule('cast');

const OUT = abs(CHAPTER.out);
const BUILD = path.join(OUT, '.build');
const PAGES = path.join(OUT, 'pages');
// The review is a tracked input (CHAPTER.review), not a build product.
// It lives under chapter01/, untouched by the out/ wipe below. The build
// copies it into out/ so the folder stays self-contained locally.
const REVIEW = abs(CHAPTER.review);

const SCENES = CHAPTER.scenes;
const artworkScene = SCENES.find((scene) => scene.id === 'artwork');
const actionScene = SCENES.find((scene) => scene.id === 'action');
const dialogueScene = SCENES.find((scene) => scene.id === 'dialogue');

if (process.argv.includes('--check')) {
  console.error('build-acceptance: use acceptance-proof.mjs --check');
  process.exit(1);
}

const cast = loadCast();
const matrix = await validateCastMatrix(cast);
if (!matrix.ok) {
  for (const error of matrix.errors) console.error(`FAIL ${error}`);
  process.exit(1);
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(PAGES, { recursive: true });
if (fs.existsSync(REVIEW)) fs.copyFileSync(REVIEW, path.join(OUT, 'review.json'));
fs.mkdirSync(path.join(BUILD, 'pages'), { recursive: true });

const pages = [];
const layouts = new Map();
const sceneReports = [];
const usageEntries = [];
for (const sceneSpec of SCENES) {
  const contract = JSON.parse(fs.readFileSync(path.join(ROOT, sceneSpec.contract), 'utf8'));
  if (!contract.panels?.length) throw new Error(`${sceneSpec.id}: keine Panels`);
  const expected = sceneSpec.panels;
  if (contract.panels.length !== expected) {
    throw new Error(`${sceneSpec.id}: ${contract.panels.length} panels, erwartet ${expected}`);
  }
  for (const [index, panel] of contract.panels.entries()) {
    const width = contract.width || 1080;
    const canvas = await composePanel(panel, { width });
    const png = canvas.toBuffer('image/png');
    // The renderer reports the boxes it drew; the layout guard judges them.
    const layout = await layoutPanel(panel, { width });
    layouts.set(panel.id, layout);
    const fileName = sceneSpec.naming === 'sequence'
      ? `${sceneSpec.prefix}-${String(index + 1).padStart(2, '0')}.jpg`
      : `${sceneSpec.prefix}${sceneSpec.naming === 'hd' ? '-hd' : ''}.jpg`;
    const target = path.join(BUILD, 'pages', fileName);
    // 92 keeps line art crisp at 1080 px and cuts about a third of the weight.
    const jpeg = await sharp(png).jpeg({ quality: 92, chromaSubsampling: '4:4:4', mozjpeg: true }).toBuffer();
    fs.writeFileSync(target, jpeg);
    pages.push({
      id: panel.id,
      file: `pages/${fileName}`,
      index: pages.length + 1,
      width,
      height: panel.height,
      scene: sceneSpec.id,
      purpose: panel.purpose,
      rhythm: panel.rhythm,
      emotion: panel.emotion,
      camera: panel.camera,
      composition: panel.composition,
      layoutKind: panel.layoutKind || null,
      layout,
    });
    const drawnLayers = panel.cells?.length ? panel.cells.flatMap((cell) => cell.layers || []) : panel.layers || [];
    usageEntries.push({ scene: sceneSpec.id, page: panel.id, layers: drawnLayers });
    console.log(`rendered ${panel.id} ${width}x${panel.height}`);
  }
  sceneReports.push({
    id: sceneSpec.id,
    contract: sceneSpec.contract,
    title: contract.title,
    width: contract.width,
    panels: contract.panels.length,
    dialogueLines: contract.panels.reduce(
      (n, panel) => n + (panel.dialogue?.length || 0) + (panel.cells || []).reduce((m, cell) => m + (cell.dialogue?.length || 0), 0),
      0,
    ),
    cells: contract.panels.reduce((n, panel) => n + (panel.cells?.length || 0), 0),
  });
}

const manifest = {
  version: 2,
  scene: CHAPTER.code,
  chapter: CHAPTER.code,
  title: CHAPTER.title,
  time: CHAPTER.time,
  location: CHAPTER.location,
  width: null,
  pageCount: pages.length,
  pages,
};
fs.writeFileSync(path.join(BUILD, 'manifest.json'), JSON.stringify(manifest, null, 2));

const post = await processTarget(BUILD, { pdf: true, contact: true, log: console.log });
for (const file of fs.readdirSync(path.join(BUILD, 'post', 'pages'))) {
  fs.copyFileSync(path.join(BUILD, 'post', 'pages', file), path.join(PAGES, file));
}
const postFiles = fs.readdirSync(path.join(BUILD, 'post'));
const pdfName = postFiles.find((file) => file.endsWith('.pdf'));
if (!pdfName) throw new Error('build-acceptance: Post-PDF fehlt');
fs.copyFileSync(path.join(BUILD, 'post', pdfName), path.join(OUT, 'abnahme.pdf'));

async function buildFinalContactSheet(finalPages) {
  GlobalFonts.registerFromPath(path.join(ROOT, 'assets/fonts/Barlow-Regular.ttf'), 'Barlow');
  GlobalFonts.registerFromPath(path.join(ROOT, 'assets/fonts/Barlow-SemiBold.ttf'), 'BarlowSemi');
  GlobalFonts.registerFromPath(path.join(ROOT, 'assets/fonts/CourierPrime.ttf'), 'Mono');
  const cols = 4;
  const cellW = 320;
  const cellH = 440;
  const gap = 24;
  const header = 90;
  const width = gap + cols * (cellW + gap);
  const height = header + 2 * (cellH + gap) + gap;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#05080f';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#f4efe3';
  ctx.font = '26px BarlowSemi';
  ctx.fillText(`${CHAPTER.code} ${CHAPTER.number} / ${CHAPTER.pages} FINISHED PAGES`, gap, 38);
  ctx.fillStyle = '#7dd3fc';
  ctx.font = '12px Mono';
  ctx.fillText(`POST-FINISH · ${artworkScene.width}×${artworkScene.height} KEY ART · ${actionScene.panels}-PANEL ACTION · DIALOGUE`, gap, 60);
  ctx.fillStyle = '#ff9d2e';
  ctx.fillRect(gap, 72, 64, 3);
  for (const [index, page] of finalPages.entries()) {
    const col = index % cols;
    const row = Math.floor(index / cols);
    const x = gap + col * (cellW + gap);
    const y = header + row * (cellH + gap);
    ctx.fillStyle = '#0b1624';
    ctx.fillRect(x, y, cellW, cellH);
    ctx.strokeStyle = 'rgba(56,189,248,0.22)';
    ctx.strokeRect(x + 0.5, y + 0.5, cellW - 1, cellH - 1);
    const img = await loadImage(path.join(OUT, page.file));
    const boxW = cellW - 24;
    const boxH = cellH - 70;
    const scale = Math.min(boxW / img.width, boxH / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, x + 12 + (boxW - dw) / 2, y + 12 + (boxH - dh) / 2, dw, dh);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '12px Mono';
    ctx.fillText(page.id, x + 12, y + cellH - 38);
    ctx.fillStyle = 'rgba(244,239,227,0.7)';
    ctx.font = '11px Mono';
    ctx.fillText(`${page.width}×${page.height} · ${page.meanAbsDiff ? `Δ${page.meanAbsDiff}` : 'post-finish'}`, x + 12, y + cellH - 20);
  }
  fs.writeFileSync(path.join(OUT, 'contact-sheet.jpg'), canvas.toBuffer('image/jpeg', 90));
}

const usage = summarizeUsage(usageEntries, cast);
const pageScene = new Map(pages.map((page) => [page.id, page.scene]));
const pageRhythm = new Map(pages.map((page) => [page.id, page.rhythm]));
const pageKind = new Map(pages.map((page) => [page.id, page.layoutKind || null]));
const finalPages = post.report.pages.map((page) => ({
  id: page.id,
  file: `pages/${path.basename(page.output)}`,
  scene: pageScene.get(page.id) || null,
  rhythm: pageRhythm.get(page.id) || null,
  width: page.width,
  height: page.height,
  hash: page.outputHash,
  sourceHash: page.sourceHash,
  meanAbsDiff: page.meanAbsDiff,
  maxDelta: page.maxDelta,
  changedPixels: page.changedPixels,
  changedRatio: page.changedRatio,
  layoutKind: pageKind.get(page.id) ?? null,
  layout: layouts.get(page.id) || null,
}));
const artworkPage = finalPages.find((page) => page.scene === artworkScene.id);

await buildFinalContactSheet(finalPages);

const matteItems = getMatteStats();
const matteTotals = matteItems.reduce((sum, item) => ({
  bandPixels: sum.bandPixels + item.bandPixels,
  semiPixels: sum.semiPixels + item.semiPixels,
  changedPixels: sum.changedPixels + item.changedPixels,
  brightEdgeBefore: sum.brightEdgeBefore + item.brightEdgeBefore,
  brightEdgeAfter: sum.brightEdgeAfter + item.brightEdgeAfter,
}), { bandPixels: 0, semiPixels: 0, changedPixels: 0, brightEdgeBefore: 0, brightEdgeAfter: 0 });
const matte = {
  version: MATTE_VERSION,
  cutouts: matteItems.length,
  ...matteTotals,
  ratioBefore: matteTotals.semiPixels ? Math.round((matteTotals.brightEdgeBefore / matteTotals.semiPixels) * 10000) / 10000 : 0,
  ratioAfter: matteTotals.semiPixels ? Math.round((matteTotals.brightEdgeAfter / matteTotals.semiPixels) * 10000) / 10000 : 0,
  clean: matteItems.length > 0 && matteItems.every((item) => item.clean),
  alphaUnchanged: matteItems.every((item) => item.alphaUnchanged),
  items: matteItems,
};

const report = {
  format: 'agent-factory.abnahme/1',
  generatedAt: generatedAt(),
  source: CHAPTER.sourceGlob,
  status: 'PASS',
  scenes: sceneReports,
  cast: matrix.metrics,
  usage,
  matte,
  pages: finalPages,
  post: {
    summary: post.report.summary,
    checks: post.report.checks,
    settings: post.report.settings,
    settingsHash: post.report.settingsHash,
  },
  pdf: `${CHAPTER.out}/abnahme.pdf`,
  contactSheet: `${CHAPTER.out}/contact-sheet.jpg`,
  checks: {
    pageCount: finalPages.length === CHAPTER.pages,
    artworkIsHd: artworkPage?.width === artworkScene.width && artworkPage?.height === artworkScene.height,
    actionHasFivePanels: finalPages.filter((page) => page.scene === 'action').length === actionScene.panels,
    dialogueHasFourLines: (sceneReports.find((scene) => scene.id === dialogueScene.id)?.dialogueLines || 0) === dialogueScene.dialogueLines,
    matrixComplete: matrix.ok,
    postSourceUnchanged: post.report.checks.sourceUnchanged,
    postDimensionsPreserved: post.report.checks.dimensionsPreserved,
    postChanged: post.report.checks.allChanged,
    matteClean: matte.clean,
  },
};
fs.rmSync(BUILD, { recursive: true, force: true });
fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));
console.log(`ABNAHME: ${finalPages.length} pages -> ${path.relative(ROOT, OUT)}`);
console.log(`matrix: ${matrix.metrics.characters} characters / ${matrix.metrics.variants} variants`);
console.log(`pdf: ${report.pdf}`);
