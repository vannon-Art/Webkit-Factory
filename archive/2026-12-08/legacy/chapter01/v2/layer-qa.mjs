import fs from 'node:fs';
import path from 'node:path';
import { loadScene, ROOT } from './validate.mjs';
import { KNOWN_LAYER_TYPES } from './validate.mjs';

const args = process.argv.slice(2);
const argValue = (name, fallback) => {
  const direct = args.indexOf(`--${name}`);
  if (direct >= 0 && args[direct + 1] && !args[direct + 1].startsWith('--')) return args[direct + 1];
  const inline = args.find((a) => a.startsWith(`--${name}=`));
  return inline ? inline.slice(name.length + 3) : fallback;
};
const contractPath = path.resolve(ROOT, argValue('contract', 'chapter01/v2/scene-intro.json'));
const outDir = path.resolve(ROOT, argValue('out', 'out/chapter01-v2/intro'));
const scene = loadScene(contractPath);
const plansDir = path.join(outDir, 'layer-plans');
const checks = [];
const check = (id, pass, detail) => checks.push({ id, pass: Boolean(pass), detail });

const plans = [];
for (const panel of scene.panels) {
  const file = path.join(plansDir, `${panel.id}.json`);
  const exists = fs.existsSync(file);
  const plan = exists ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
  plans.push({ panel, file, exists, plan });
}
const allPlans = plans.filter((p) => p.exists).map((p) => p.plan);
check('plans-complete', plans.length === scene.panels.length && plans.every((p) => p.exists), `${plans.filter((p) => p.exists).length}/${scene.panels.length} Layer-Pläne`);
check('plans-only-layers', allPlans.every((p) => p.layers?.length && p.panelId && p.width && p.height), 'jeder Plan enthält nur Metadaten + Layer');
check('plans-carry-direction', allPlans.every((p) => p.direction?.emotion && p.direction?.acting && p.direction?.camera && p.direction?.composition), 'Regie-Felder (Emotion/Acting/Kamera/Komposition) bleiben im Layer-Plan erhalten');
check('layer-ids-unique', allPlans.every((p) => new Set(p.layers.map((l) => l.id)).size === p.layers.length), 'Layer-IDs pro Panel eindeutig');
check('known-layer-types', allPlans.every((p) => p.layers.every((l) => KNOWN_LAYER_TYPES.has(l.type))), `Typen: ${[...new Set(allPlans.flatMap((p) => p.layers.map((l) => l.type)))].join(', ')}`);

const expectedText = plans.map(({ panel, plan }) => {
  const expected = (panel.sceneLabel ? 1 : 0) + (panel.caption ? 1 : 0) + (panel.dialogue?.length ? 1 : 0) + (panel.sfx?.length || 0);
  const actual = plan?.layers.filter((l) => l.type === 'text').length;
  return { panel: panel.id, expected, actual };
});
check('text-overlays-as-layers', expectedText.every((e) => e.expected === e.actual), expectedText.map((e) => `${e.panel}:${e.actual}/${e.expected}`).join(' '));
check('text-layers-after-visual', allPlans.every((p) => p.layers.filter((l) => l.type === 'text').every((l) => l.z >= 1000)), 'Text-Layer haben z >= 1000');

const recomposePath = path.join(outDir, 'recompose-report.json');
const recompose = fs.existsSync(recomposePath) ? JSON.parse(fs.readFileSync(recomposePath, 'utf8')) : null;
check('recompose-report', Boolean(recompose), path.relative(ROOT, recomposePath));
check('recompose-identical', recompose && recompose.summary.total === scene.panels.length && recompose.summary.identical === scene.panels.length, recompose ? `${recompose.summary.identical}/${recompose.summary.total} byte-identisch` : 'fehlt');
check('recompose-hashes', recompose && recompose.panels.every((p) => p.outputHash === p.referenceHash && p.identical), 'jedes Panel SHA-256-gleich');

const swapPath = path.join(outDir, 'layer-swap-report.json');
const swap = fs.existsSync(swapPath) ? JSON.parse(fs.readFileSync(swapPath, 'utf8')) : null;
if (swap) {
  check('swap-visible', swap.summary.failed === 0 && swap.tests.every((t) => t.passed && t.ratio > 0.01 && t.beforeMatchesPage), `${swap.summary.passed}/${swap.summary.total} sichtbar, Pixelquote ${swap.tests.map((t) => `${t.name}=${(t.ratio * 100).toFixed(1)}%`).join(', ')}`);
} else {
  check('swap-visible', true, 'kein Swap-Report für diese Szene (Swap wird in Intro geführt)');
}

const composer = fs.readFileSync(path.join(ROOT, 'chapter01/v2/composer.mjs'), 'utf8');
check('no-panel-id-special-cases', !/panel\.id|P00-\d|P05-\d/.test(composer), 'keine Panel-ID-/P00-/P05-Sonderfälle im Composer');
check('regie-fields-present', scene.panels.every((p) => p.emotion && p.acting && p.camera && p.composition), `${scene.panels.length}/${scene.panels.length} Panels mit Emotion/Acting/Kamera/Komposition`);

const summary = { total: checks.length, passed: checks.filter((c) => c.pass).length, failed: checks.filter((c) => !c.pass).length };
const report = { version: 1, contract: path.relative(ROOT, contractPath), scene: scene.id, layerPlans: plans.length, checks, summary };
fs.writeFileSync(path.join(outDir, 'layer-qa-report.json'), JSON.stringify(report, null, 2));
for (const c of checks) console.log(`${c.pass ? 'PASS' : 'FAIL'} ${c.id}: ${c.detail}`);
console.log(`layer QA: ${summary.passed}/${summary.total} passed, ${summary.failed} failed`);
process.exit(summary.failed ? 1 : 0);
