// Build the Beispiel 02 example chapter from chapter01/v2/story-beispiel02.mjs
// into out/beispiel02/<version>/ — a separate tree from out/abnahme, so the
// frozen acceptance cut, its proof and its budgets stay untouched.
//
//   node scripts/build-beispiel.mjs --version=v1
//   node scripts/build-beispiel.mjs --version=v2
//   node scripts/build-beispiel.mjs --version=v1 --rebuild   (determinism probe)
//
// The report (analysis.json) carries everything the comparison doc needs:
// layout-guard findings (no baseline — findings are reported, not hidden),
// cast usage, matte totals, per-page post-finish metrics, file sizes and a
// second-render determinism check.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { composePanel, layoutPanel, getMatteStats } from '../chapter01/v2/composer.mjs';
import { MATTE_VERSION } from '../chapter01/v2/matte-finish.mjs';
import { dressPanel } from '../chapter01/v2/page-dressing.mjs';
import { summarizeUsage } from '../chapter01/v2/usage.mjs';
import { loadCast, validateCast } from '../chapter01/v2/cast.mjs';
import { guardLayout } from '../chapter01/v2/layout-guard.mjs';
import { processTarget } from '../chapter01/post-production.mjs';
import { beispielScenes } from '../chapter01/v2/story-beispiel02.mjs';
import { generatedAt } from './generated-at.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const direct = args.find((a) => a.startsWith(`--${name}=`));
  return direct ? direct.slice(name.length + 3) : fallback;
};
const version = arg('version', 'v1');
if (!['v1', 'v2'].includes(version)) {
  console.error(`build-beispiel: --version muss v1 oder v2 sein (bekommen: ${version})`);
  process.exit(1);
}
const REBUILD = args.includes('--rebuild');
const OUT = path.join(ROOT, 'out/beispiel02', version);
const RAW = path.join(OUT, 'raw');
const PAGES = path.join(OUT, 'pages');

const SCENES = [
  { key: 'artwork', prefix: '00' },
  { key: 'establishing', prefix: '01' },
  { key: 'action', prefix: '02' },
  { key: 'dialogue', prefix: '03' },
];

const cast = loadCast();
const castCheck = await validateCast(cast);
if (!castCheck.ok) {
  for (const error of castCheck.errors) console.error(`FAIL cast: ${error}`);
  process.exit(1);
}

fs.mkdirSync(RAW, { recursive: true });
fs.mkdirSync(PAGES, { recursive: true });

const compiled = {};
for (const [key, scene] of Object.entries(beispielScenes(version))) {
  compiled[key] = { ...scene, panels: scene.panels.map(dressPanel) };
}

const pages = [];
const layouts = new Map();
const usageEntries = [];
const sceneReports = [];

for (const { key, prefix } of SCENES) {
  const scene = compiled[key];
  for (const [index, panel] of scene.panels.entries()) {
    const width = scene.width || 1080;
    const canvas = await composePanel(panel, { width });
    const layout = await layoutPanel(panel, { width });
    layouts.set(panel.id, layout);
    const fileName = `${prefix}-${key}-${String(index + 1).padStart(2, '0')}.jpg`;
    const jpeg = await sharp(canvas.toBuffer('image/png'))
      .jpeg({ quality: 92, chromaSubsampling: '4:4:4', mozjpeg: true })
      .toBuffer();
    fs.writeFileSync(path.join(RAW, fileName), jpeg);
    pages.push({
      id: panel.id, file: `raw/${fileName}`, index: pages.length + 1,
      width, height: panel.height, scene: key, purpose: panel.purpose,
      rhythm: panel.rhythm, emotion: panel.emotion, layoutKind: panel.layoutKind || null, layout,
    });
    const drawnLayers = panel.cells?.length
      ? panel.cells.flatMap((cell) => cell.layers || [])
      : panel.layers || [];
    usageEntries.push({ scene: key, page: panel.id, layers: drawnLayers });
    sceneReports.push({ scene: key, page: panel.id, rhythm: panel.rhythm, layoutKind: panel.layoutKind || null });
    console.log(`rendered ${panel.id} ${width}x${panel.height}`);
  }
}

fs.writeFileSync(path.join(RAW, 'manifest.json'), JSON.stringify({
  version: 2, scene: 'BEISPIEL', chapter: 'BEISPIEL', title: `Beispiel 02 (${version})`,
  width: null, pageCount: pages.length,
  pages: pages.map(({ file, layout, ...rest }) => ({ ...rest, file: path.basename(file) })),
}, null, 2));

const usage = summarizeUsage(usageEntries, cast);
const guard = guardLayout({ pages, baseline: null });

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

const post = await processTarget(RAW, { pdf: false, contact: false, log: () => {} });
for (const file of fs.readdirSync(path.join(RAW, 'post', 'pages'))) {
  fs.copyFileSync(path.join(RAW, 'post', 'pages', file), path.join(PAGES, file));
}

const postById = new Map(post.report.pages.map((page) => [page.id, page]));
const finalPages = pages.map((page) => {
  const finished = postById.get(page.id);
  const file = path.join(PAGES, path.basename(page.file));
  return {
    id: page.id, scene: page.scene, rhythm: page.rhythm, layoutKind: page.layoutKind,
    file: `pages/${path.basename(page.file)}`,
    width: page.width, height: page.height,
    bytes: fs.existsSync(file) ? fs.statSync(file).size : null,
    rawBytes: fs.statSync(path.join(RAW, path.basename(page.file))).size,
    meanAbsDiff: finished?.meanAbsDiff ?? null,
    maxDelta: finished?.maxDelta ?? null,
    changedRatio: finished?.changedRatio ?? null,
    layout: page.layout,
  };
});

const maxScale = (kind) => Math.max(0, ...finalPages.flatMap((page) =>
  (page.layout[kind] || []).map((entry) => entry.scale || 0)));

// Determinism probe: render once more and compare bytes with the raw page.
let deterministic = null;
if (REBUILD) {
  deterministic = {};
  for (const { key } of SCENES) {
    const scene = compiled[key];
    for (const panel of scene.panels) {
      const width = scene.width || 1080;
      const again = await sharp((await composePanel(panel, { width })).toBuffer('image/png'))
        .jpeg({ quality: 92, chromaSubsampling: '4:4:4', mozjpeg: true })
        .toBuffer();
      const fileName = finalPages.find((page) => page.id === panel.id).file.split('/').pop();
      deterministic[panel.id] = again.equals(fs.readFileSync(path.join(RAW, fileName)));
    }
  }
}

const byRule = {};
for (const finding of guard.findings) byRule[finding.rule] = (byRule[finding.rule] || 0) + 1;

const report = {
  format: 'agent-factory.beispiel/1',
  generatedAt: generatedAt(),
  version,
  status: REBUILD ? 'REBUILD' : 'BUILD',
  chapter: 'BEISPIEL 02 — Der dritte Stuhl',
  scenes: sceneReports,
  pages: finalPages,
  usage,
  matte,
  guard: {
    ok: guard.ok,
    findings: guard.findings,
    summary: guard.summary,
    byRule,
  },
  metrics: {
    pageCount: finalPages.length,
    totalBytes: finalPages.reduce((sum, page) => sum + (page.bytes || 0), 0),
    totalRawBytes: finalPages.reduce((sum, page) => sum + (page.rawBytes || 0), 0),
    findings: guard.findings.length,
    findingsByRule: byRule,
    maxCutoutScale: maxScale('actors'),
    maxPlateScale: maxScale('plates'),
    matteRatioBefore: matte.ratioBefore,
    matteRatioAfter: matte.ratioAfter,
    matteCutouts: matte.cutouts,
    postMeanAbsDiff: post.report.summary.meanAbsDiff,
    postMaxDelta: post.report.summary.maxDelta,
    postPagesChanged: post.report.summary.changed,
    placements: usage.totalPlacements,
    uniqueVariants: usage.uniqueVariants,
    mirroredPlacements: usage.mirroredPlacements,
    topShare: Math.max(0, ...Object.values(usage.byScene).map((scene) => scene.topShare)),
  },
  deterministic,
};

fs.writeFileSync(path.join(OUT, 'analysis.json'), `${JSON.stringify(report, null, 2)}\n`);
console.log(`BEISPIEL02 ${version}: ${report.metrics.pageCount} pages, ${report.metrics.findings} guard findings, ${report.metrics.totalBytes} bytes -> ${path.relative(ROOT, OUT)}`);
