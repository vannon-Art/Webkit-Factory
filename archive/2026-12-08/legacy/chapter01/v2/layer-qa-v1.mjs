import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ROOT, KNOWN_LAYER_TYPES } from './validate.mjs';

const OUT = path.join(ROOT, 'out/chapter01');
const PLANS = path.join(OUT, 'layer-plans');
const checks = [];
const add = (id, pass, detail) => checks.push({ id, pass: Boolean(pass), detail });
const files = fs.readdirSync(PLANS).filter((f) => f.endsWith('.json')).sort();
const plans = files.map((f) => JSON.parse(fs.readFileSync(path.join(PLANS, f), 'utf8')));
const digest = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');

add('plans-complete', plans.length === 53, `${plans.length}/53 V1-Pläne`);
add('plans-legacy', plans.every((p) => p.group === 'v1' && p.legacy === true), 'alle Pläne als V1-Legacy markiert');
add('one-plate-each', plans.every((p) => p.layers.filter((l) => l.type === 'plate').length === 1), 'genau ein plate-Layer pro Seite');
add('plate-source-exists', plans.every((p) => {
  const plate = p.layers.find((l) => l.type === 'plate');
  return plate && plate.src === p.sourcePlate && fs.existsSync(path.join(ROOT, plate.src));
}), 'jede plate-Quelle existiert und ist die Plan-Referenz');
add('known-layer-types', plans.every((p) => p.layers.every((l) => KNOWN_LAYER_TYPES.has(l.type))), `Typen: ${[...new Set(plans.flatMap((p) => p.layers.map((l) => l.type)))].join(', ')}`);
add('text-overlay-baked', plans.every((p) => p.layers.filter((l) => l.type === 'text' || l.type === 'overlay').every((l) => l.render === false && l.bakedIntoPlate === true)), 'Text-/Overlay-Layer sind eigenständig, aber ausdrücklich baked');
add('text-layers-present', plans.filter((p) => p.layers.some((l) => l.type === 'text')).length === 50, `${plans.filter((p) => p.layers.some((l) => l.type === 'text')).length}/50 Seiten mit Text-Layern`);
add('overlay-layers-present', plans.filter((p) => p.layers.some((l) => l.type === 'overlay')).length === 46, `${plans.filter((p) => p.layers.some((l) => l.type === 'overlay')).length}/46 Seiten mit Overlay-Layern`);

const recomposePath = path.join(OUT, 'recompose-report.json');
const recompose = fs.existsSync(recomposePath) ? JSON.parse(fs.readFileSync(recomposePath, 'utf8')) : null;
add('recompose-report', Boolean(recompose), path.relative(ROOT, recomposePath));
add('recompose-pixel-identical', recompose?.summary.total === 53 && recompose.summary.pixelEqual === 53 && recompose.summary.differentPixels === 0, recompose ? `${recompose.summary.pixelEqual}/53 pixelgleich, diff=${recompose.summary.differentPixels}` : 'fehlt');

const swapPath = path.join(OUT, 'layer-swap-report.json');
const swap = fs.existsSync(swapPath) ? JSON.parse(fs.readFileSync(swapPath, 'utf8')) : null;
add('plate-swap-visible', Boolean(swap) && swap.summary.passed === 1 && swap.summary.failed === 0 && swap.tests.every((t) => t.passed && t.beforeMatchesReference && t.ratio > 0.01), swap ? `${swap.summary.passed}/${swap.summary.total} sichtbar, ${(swap.tests[0].ratio * 100).toFixed(2)}%` : 'fehlt');

const composer = fs.readFileSync(path.join(ROOT, 'chapter01/v2/composer.mjs'), 'utf8');
add('no-panel-id-special-cases', !/panel\.id|P00-\d|P05-\d/.test(composer), 'keine Panel-ID-/P00-/P05-Sonderfälle im Composer');

const beforePath = path.join(OUT, 'asset-hashes-before.json');
const afterPath = path.join(OUT, 'asset-hashes-after.json');
const before = fs.existsSync(beforePath) ? JSON.parse(fs.readFileSync(beforePath, 'utf8')) : null;
const after = fs.existsSync(afterPath) ? JSON.parse(fs.readFileSync(afterPath, 'utf8')) : null;
add('assets-unchanged', Boolean(before && after) && before.hash === after.hash && JSON.stringify(before.files) === JSON.stringify(after.files), before && after ? `${before.files.length} Dateien, hash=${before.hash.slice(0, 16)}…` : 'Hash-Evidenz fehlt');

const summary = { total: checks.length, passed: checks.filter((c) => c.pass).length, failed: checks.filter((c) => !c.pass).length };
const report = { version: 1, group: 'v1', plans: plans.length, checks, summary };
fs.writeFileSync(path.join(OUT, 'layer-qa-report.json'), JSON.stringify(report, null, 2));
for (const c of checks) console.log(`${c.pass ? 'PASS' : 'FAIL'} ${c.id}: ${c.detail}`);
console.log(`V1 layer QA: ${summary.passed}/${summary.total} passed, ${summary.failed} failed`);
process.exit(summary.failed ? 1 : 0);
