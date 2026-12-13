// Independent gate for the acceptance folder. It does not trust the build
// summary: it re-hashes every page, re-reads image dimensions, checks the
// contracts, the cast matrix and the post-finish summary.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';
import { CHAPTER, ROOT, abs } from '../chapter.config.mjs';
import { generatedAt } from './generated-at.mjs';
import { loadChapterModule } from './chapter-modules.mjs';
import { loadCatalog } from '../chapter01/v2/store-resolve.mjs';

const { validateCastMatrix } = await loadChapterModule('castMatrix');
const { loadCast } = await loadChapterModule('cast');
const { validateQuality } = await loadChapterModule('qualityGate');
const { guardLayout } = await loadChapterModule('layoutGuard');
const { layoutPanel } = await loadChapterModule('composer');

const OUT = abs(CHAPTER.out);
const artworkScene = CHAPTER.scenes.find((scene) => scene.id === 'artwork');
const actionScene = CHAPTER.scenes.find((scene) => scene.id === 'action');
const dialogueScene = CHAPTER.scenes.find((scene) => scene.id === 'dialogue');
const expectedActionPages = actionScene.panels;
const REPORT = path.join(OUT, 'report.json');
const PROOF = path.join(OUT, 'proof.json');
const sha = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

if (!fs.existsSync(REPORT)) {
  console.error(`acceptance-proof: ${CHAPTER.out}/report.json fehlt. Zuerst npm run abnahme.`);
  process.exit(1);
}
const report = read(REPORT);
const errors = [];
const checks = {};
const assert = (name, ok, detail) => {
  checks[name] = { ok: Boolean(ok), detail };
  if (!ok) errors.push(`${name}: ${detail}`);
};

assert('report-format', report.format === 'agent-factory.abnahme/1', report.format);
assert('report-pass', report.status === 'PASS', report.status);
assert('page-count', report.pages?.length === CHAPTER.pages, `${report.pages?.length || 0}/${CHAPTER.pages}`);
const artworkPage = report.pages?.find((page) => page.scene === artworkScene.id);
assert('artwork-hd', artworkPage?.width === artworkScene.width && artworkPage?.height === artworkScene.height, JSON.stringify(artworkPage));
assert('action-five', report.pages?.filter((page) => page.scene === actionScene.id).length === expectedActionPages, 'ABN-ACT pages');
assert('dialogue-four-lines', report.scenes?.find((scene) => scene.id === dialogueScene.id)?.dialogueLines === dialogueScene.dialogueLines, 'dialogue count');
assert('post-source-unchanged', report.post?.checks?.sourceUnchanged === true, 'post source hash');
assert('post-dimensions', report.post?.checks?.dimensionsPreserved === true, 'post dimensions');
assert('post-changed', report.post?.checks?.allChanged === true, 'post pixels');
assert('post-page-count', report.post?.summary?.total === CHAPTER.pages, `${report.post?.summary?.total || 0}/${CHAPTER.pages}`);
const matte = report.matte || {};
assert('matte-cutouts', matte.cutouts >= 4, `${matte.cutouts || 0} cutouts`);
assert('matte-clean', matte.clean === true && matte.ratioAfter < 0.01, `bright edge after=${matte.ratioAfter}, before=${matte.ratioBefore}`);
assert('matte-alpha-unchanged', matte.alphaUnchanged === true, 'alpha hash');
// A matte source is either a repo file or a store id. The store case is
// verified against the committed catalog: the bytes the renderer read must be
// the bytes the catalog pinned. Same rule, no second hash source.
const matteCatalog = loadCatalog();
assert('matte-source-hashes', (matte.items || []).every((item) => {
  const stored = matteCatalog.assets[item.source];
  if (stored) return stored.sha256 === item.sourceHash;
  const file = path.join(ROOT, item.source);
  return fs.existsSync(file) && sha(file) === item.sourceHash;
}), 'source files');

for (const page of report.pages || []) {
  const file = path.join(OUT, page.file);
  if (!fs.existsSync(file)) {
    assert(`page-${page.id}`, false, 'file missing');
    continue;
  }
  const meta = await sharp(file).metadata();
  const sized = meta.width === page.width && meta.height === page.height;
  assert(`page-${page.id}-dimensions`, sized, sized ? `${meta.width}x${meta.height}` : `${meta.width}x${meta.height} != ${page.width}x${page.height}`);
  assert(`page-${page.id}-hash`, sha(file) === page.hash, 'sha256');
}

const pdf = path.join(OUT, 'abnahme.pdf');
const pdfOk = fs.existsSync(pdf) && fs.readFileSync(pdf).subarray(0, 4).toString() === '%PDF';
assert('pdf', pdfOk, `${CHAPTER.out}/abnahme.pdf`);
assert('contact-sheet', fs.existsSync(path.join(OUT, 'contact-sheet.jpg')), `${CHAPTER.out}/contact-sheet.jpg`);

const cast = loadCast();
const matrix = await validateCastMatrix(cast);
assert('cast-matrix', matrix.ok, matrix.errors.join(' | ') || `${matrix.metrics.variants} variants`);
assert('cast-slots', JSON.stringify(matrix.metrics.slots) === JSON.stringify(['establishing', 'action', 'dialogue']), 'fixed slots');
const castCharacters = cast.characters?.length || 0;
const castVariants = (cast.characters || []).reduce((n, character) => n + (character.variants?.length || 0), 0);
assert('cast-count', matrix.metrics.characters === castCharacters && matrix.metrics.variants === castVariants, JSON.stringify(matrix.metrics));

const sceneContract = (id) => read(abs(CHAPTER.scenes.find((scene) => scene.id === id).contract));
const action = sceneContract(actionScene.id);
assert('action-contract', action.panels?.length === expectedActionPages, `${action.panels?.length || 0}/${expectedActionPages}`);
const dialogue = sceneContract(dialogueScene.id);
const lines = (panel) => (panel.dialogue?.length || 0) + (panel.cells || []).reduce((n, cell) => n + (cell.dialogue?.length || 0), 0);
assert('dialogue-contract', dialogue.panels?.reduce((n, panel) => n + lines(panel), 0) === dialogueScene.dialogueLines, 'four dialogue lines');
const artwork = sceneContract(artworkScene.id);
assert('artwork-contract', artwork.width === artworkScene.width && artwork.panels?.[0]?.height === artworkScene.height, `${artworkScene.width}x${artworkScene.height}`);

const budget = read(abs(CHAPTER.qualityBudget));
const quality = validateQuality(report, budget);
for (const [name, check] of Object.entries(quality.checks)) {
  assert(`quality-${name}`, check.ok, check.detail);
}

// Re-derive the geometry from the contracts. The proof must not trust the
// build's own claim: a hand-edited report.json would otherwise pass.
const derived = new Map();
for (const scene of CHAPTER.scenes) {
  const contract = read(abs(scene.contract));
  for (const panel of contract.panels || []) {
    derived.set(panel.id, await layoutPanel(panel, { width: contract.width || 1080 }));
  }
}
const drifted = (report.pages || []).filter(
  (page) => JSON.stringify(page.layout || null) !== JSON.stringify(derived.get(page.id) || null),
);
const interior = (report.pages || []).filter((page) => page.scene !== 'artwork');
// A full page is a declared layout, not an accident: splash pages are exempt.
const multiPanel = interior.filter((page) => page.layoutKind === 'splash' || (page.layout?.cells || []).length >= 2).length;
const expectedInterior = CHAPTER.pages - artworkScene.panels;
assert('cells-per-page', interior.length === expectedInterior && multiPanel === interior.length, `${multiPanel}/${interior.length} Innenseiten mit 2+ Panels oder einer vollen Seite`);

assert('layout-record-fresh',
  drifted.length === 0 && derived.size === (report.pages || []).length,
  drifted.length ? `Record weicht ab: ${drifted.map((page) => page.id).join(', ')}` : `${derived.size} Panels aus den Contracts neu berechnet`,
);

// The review is a tracked input (CHAPTER.review), not a build product in out/.
const REVIEW = abs(CHAPTER.review);
const review = fs.existsSync(REVIEW) ? read(REVIEW) : null;
const reviewPages = report.pages?.map((page) => page.id) || [];
const reviewOk = Boolean(
  review
  && review.format === 'agent-factory.abnahme-review/1'
  && typeof review.reviewer === 'string'
  && review.reviewer.trim().length > 0
  && typeof review.date === 'string'
  && /^\d{4}-\d{2}-\d{2}$/.test(review.date)
  && !Number.isNaN(Date.parse(review.date))
  && Array.isArray(review.pages)
  && review.pages.length === reviewPages.length
  && reviewPages.every((id) => review.pages.includes(id)),
);
assert('review', reviewOk, reviewOk ? `${review.reviewer} / ${review.date} / ${review.pages.length} Seiten` : `${CHAPTER.review} fehlt oder ist unvollständig`);

const baselineFile = abs(CHAPTER.baseline);
const guard = guardLayout({
  pages: (report.pages || []).map((page) => ({ ...page, layout: derived.get(page.id) || null })),
  baseline: fs.existsSync(baselineFile) ? read(baselineFile) : null,
});
assert(
  'layout-no-new-findings',
  guard.fresh.length === 0,
  guard.fresh.length ? guard.fresh.map((finding) => finding.id).join(' | ') : `${guard.findings.length} Findings, alle im Baseline`,
);
assert(
  'layout-baseline-sound',
  guard.errors.length === 0 && guard.stale.length === 0,
  [...guard.errors, ...guard.stale.map((id) => `stale ${id}`)].join(' | ') || 'Baseline aktuell',
);

const proof = {
  format: 'agent-factory.abnahme-proof/1',
  generatedAt: generatedAt(),
  source: `${CHAPTER.out}/report.json + page files + contracts`,
  report: path.relative(ROOT, REPORT),
  status: errors.length ? 'FAIL' : 'PASS',
  checks,
  quality: { ok: quality.ok, metrics: quality.metrics, warnings: quality.warnings },
  layout: {
    ok: guard.ok,
    summary: guard.summary,
    fresh: guard.fresh.map((finding) => finding.id),
    accepted: guard.accepted,
    stale: guard.stale,
    errors: guard.errors,
  },
  errors,
  pages: (report.pages || []).map(({ id, file, width, height, hash }) => ({ id, file, width, height, hash })),
};
fs.writeFileSync(PROOF, JSON.stringify(proof, null, 2));
console.log(`ABNAHME PROOF ${proof.status}: ${Object.keys(checks).length - errors.length}/${Object.keys(checks).length} checks`);
if (errors.length) {
  for (const error of errors) console.error(`FAIL ${error}`);
  process.exit(1);
}
const readme = spawnSync(process.execPath, [path.join(ROOT, 'scripts/update-readme-results.mjs')], { cwd: ROOT, encoding: 'utf8' });
if (readme.status !== 0) {
  console.error(`README update failed: ${(readme.stdout || readme.stderr || '').trim()}`);
  process.exit(1);
}
console.log((readme.stdout || 'README result block updated.').trim());
