// Independent gate for the acceptance folder. It does not trust the build
// summary: it re-hashes every page, re-reads image dimensions, checks the
// contracts, the cast matrix and the post-finish summary.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';
import { ROOT } from '../chapter01/v2/hash.mjs';
import { validateCastMatrix } from '../chapter01/v2/cast-matrix.mjs';
import { loadCast } from '../chapter01/v2/cast.mjs';
import { validateQuality } from '../chapter01/v2/quality-gate.mjs';
import { guardLayout } from '../chapter01/v2/layout-guard.mjs';
import { layoutPanel } from '../chapter01/v2/composer.mjs';

const OUT = path.join(ROOT, 'out/abnahme');
const REPORT = path.join(OUT, 'report.json');
const PROOF = path.join(OUT, 'proof.json');
const sha = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

if (!fs.existsSync(REPORT)) {
  console.error('acceptance-proof: out/abnahme/report.json fehlt. Zuerst npm run abnahme.');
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
assert('page-count', report.pages?.length === 7, `${report.pages?.length || 0}/7`);
assert('artwork-hd', report.pages?.[0]?.width === 1600 && report.pages?.[0]?.height === 2200, JSON.stringify(report.pages?.[0]));
assert('action-five', report.pages?.filter((page) => page.id.startsWith('ABN-ACT-')).length === 5, 'ABN-ACT pages');
assert('dialogue-four-lines', report.scenes?.find((scene) => scene.id === 'dialogue')?.dialogueLines === 4, 'dialogue count');
assert('post-source-unchanged', report.post?.checks?.sourceUnchanged === true, 'post source hash');
assert('post-dimensions', report.post?.checks?.dimensionsPreserved === true, 'post dimensions');
assert('post-changed', report.post?.checks?.allChanged === true, 'post pixels');
assert('post-page-count', report.post?.summary?.total === 7, `${report.post?.summary?.total || 0}/7`);
const matte = report.matte || {};
assert('matte-cutouts', matte.cutouts >= 4, `${matte.cutouts || 0} cutouts`);
assert('matte-clean', matte.clean === true && matte.ratioAfter < 0.01, `bright edge after=${matte.ratioAfter}, before=${matte.ratioBefore}`);
assert('matte-alpha-unchanged', matte.alphaUnchanged === true, 'alpha hash');
assert('matte-source-hashes', (matte.items || []).every((item) => {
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
assert('pdf', pdfOk, 'out/abnahme/abnahme.pdf');
assert('contact-sheet', fs.existsSync(path.join(OUT, 'contact-sheet.jpg')), 'out/abnahme/contact-sheet.jpg');

const cast = loadCast();
const matrix = await validateCastMatrix(cast);
assert('cast-matrix', matrix.ok, matrix.errors.join(' | ') || `${matrix.metrics.variants} variants`);
assert('cast-slots', JSON.stringify(matrix.metrics.slots) === JSON.stringify(['establishing', 'action', 'dialogue']), 'fixed slots');
assert('cast-count', matrix.metrics.characters === 4 && matrix.metrics.variants === 12, JSON.stringify(matrix.metrics));

const action = read(path.join(ROOT, 'chapter01/v2/scene-abnahme-action.json'));
assert('action-contract', action.panels?.length === 5, `${action.panels?.length || 0}/5`);
const dialogue = read(path.join(ROOT, 'chapter01/v2/scene-abnahme-dialogue.json'));
const lines = (panel) => (panel.dialogue?.length || 0) + (panel.cells || []).reduce((n, cell) => n + (cell.dialogue?.length || 0), 0);
assert('dialogue-contract', dialogue.panels?.reduce((n, panel) => n + lines(panel), 0) === 4, 'four dialogue lines');
const artwork = read(path.join(ROOT, 'chapter01/v2/scene-abnahme-artwork.json'));
assert('artwork-contract', artwork.width === 1600 && artwork.panels?.[0]?.height === 2200, '1600x2200');

const budget = read(path.join(ROOT, 'chapter01/quality-budget.json'));
const quality = validateQuality(report, budget);
for (const [name, check] of Object.entries(quality.checks)) {
  assert(`quality-${name}`, check.ok, check.detail);
}

// Re-derive the geometry from the contracts. The proof must not trust the
// build's own claim: a hand-edited report.json would otherwise pass.
const SCENE_FILES = {
  artwork: 'chapter01/v2/scene-abnahme-artwork.json',
  action: 'chapter01/v2/scene-abnahme-action.json',
  dialogue: 'chapter01/v2/scene-abnahme-dialogue.json',
};
const derived = new Map();
for (const file of Object.values(SCENE_FILES)) {
  const contract = read(path.join(ROOT, file));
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
assert('cells-per-page', interior.length === 6 && multiPanel === interior.length, `${multiPanel}/${interior.length} Innenseiten mit 2+ Panels oder einer vollen Seite`);

assert('layout-record-fresh',
  drifted.length === 0 && derived.size === (report.pages || []).length,
  drifted.length ? `Record weicht ab: ${drifted.map((page) => page.id).join(', ')}` : `${derived.size} Panels aus den Contracts neu berechnet`,
);

const baselineFile = path.join(ROOT, 'chapter01/layout-baseline.json');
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
  generatedAt: new Date().toISOString(),
  source: 'out/abnahme/report.json + page files + contracts',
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
