// One fresh end-to-end run from the current disk state. It deletes derived
// evidence, regenerates plans/recompose/swaps/QA/coverage, and writes a single
// proof report from the outputs of this run only.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '../..');
const OUT = path.join(ROOT, 'out');
const PROOF = path.join(OUT, 'final-proof');
const LOGS = path.join(PROOF, 'logs');
fs.rmSync(PROOF, { recursive: true, force: true });
fs.mkdirSync(LOGS, { recursive: true });

const paths = {
  v1Plans: path.join(OUT, 'chapter01/layer-plans'),
  v1Recompose: path.join(OUT, 'chapter01/recompose'),
  v1Swap: path.join(OUT, 'chapter01/layer-swap'),
  v1Reports: [
    'out/chapter01/layer-plan-report.json',
    'out/chapter01/recompose-report.json',
    'out/chapter01/layer-swap-report.json',
    'out/chapter01/layer-qa-report.json',
    'out/chapter01/coverage.md',
    'out/chapter01/asset-hashes-before.json',
    'out/chapter01/asset-hashes-after.json',
  ],
  v2: [
    {
      group: 'intro',
      dir: path.join(OUT, 'chapter01-v2/intro'),
      contract: 'chapter01/v2/scene-intro.json',
    },
    {
      group: 'p05',
      dir: path.join(OUT, 'chapter01-v2/p05'),
      contract: 'chapter01/v2/scene-p05.json',
    },
  ],
};
for (const p of [
  paths.v1Plans,
  paths.v1Recompose,
  paths.v1Swap,
  ...paths.v1Reports.map((p) => path.join(ROOT, p)),
  path.join(OUT, 'recompose-all'),
]) fs.rmSync(p, { recursive: true, force: true });
for (const v of paths.v2) {
  for (const p of ['layer-plans', 'recompose', 'layer-swap', 'repair']) fs.rmSync(path.join(v.dir, p), { recursive: true, force: true });
  for (const f of ['recompose-report.json', 'layer-swap-report.json', 'layer-qa-report.json', 'qa-report.json']) fs.rmSync(path.join(v.dir, f), { force: true });
}
for (const f of [
  'chapter01/storyboard.csv', 'chapter01/connections.mmd',
  'chapter01/v2/storyboard.csv', 'chapter01/v2/graph.json', 'chapter01/v2/connections.mmd', 'chapter01/v2/coverage.md',
  'chapter01/v2/intro/storyboard.csv', 'chapter01/v2/intro/graph.json', 'chapter01/v2/intro/connections.mmd', 'chapter01/v2/intro/coverage.md',
  'out/chapter01-v2/intro/storyboard.csv', 'out/chapter01-v2/intro/graph.json', 'out/chapter01-v2/intro/connections.mmd', 'out/chapter01-v2/intro/coverage.md',
  'out/chapter01-v2/p05/storyboard.csv', 'out/chapter01-v2/p05/graph.json', 'out/chapter01-v2/p05/connections.mmd', 'out/chapter01-v2/p05/coverage.md',
  'out/chapter01-v2/intro/evidence/cast-coupling-tests.json',
  'out/chapter01-v2/evidence/cast-tests.json',
]) fs.rmSync(path.join(ROOT, f), { force: true });

const digest = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
function walk(dir, base = '') {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const rel = path.join(base, e.name);
    if (e.isDirectory()) out.push(...walk(path.join(dir, e.name), rel));
    else out.push(rel);
  }
  return out;
}
function hashManifest(label) {
  const roots = ['assets', 'out/chapter01/pages', 'out/chapter01-v2/intro/pages', 'out/chapter01-v2/p05/pages'];
  const files = [];
  for (const root of roots) {
    for (const f of walk(path.join(ROOT, root))) {
      // V3 concept sheets are not V2 production inputs and must not make the V2 proof depend on them.
      if (root === 'assets' && f.split(path.sep)[0] === 'v3') continue;
      files.push(path.join(root, f));
    }
  }
  const rows = files.map((file) => ({ path: file, hash: digest(path.join(ROOT, file)) }));
  const hash = crypto.createHash('sha256').update(rows.map((r) => `${r.path} ${r.hash}`).join('\n')).digest('hex');
  return { label, generatedAt: new Date().toISOString(), roots, count: rows.length, files: rows, hash };
}
const before = hashManifest('before-final-proof');
fs.writeFileSync(path.join(OUT, 'chapter01/asset-hashes-before.json'), JSON.stringify(before, null, 2));
const commands = [];
function run(label, script, args = []) {
  const log = path.join(LOGS, `${commands.length + 1}-${label.replaceAll(/[^a-z0-9_-]+/gi, '-')}.log`);
  const started = Date.now();
  const result = spawnSync(process.execPath, [path.join(ROOT, script), ...args], { cwd: ROOT, encoding: 'utf8', timeout: 240_000 });
  const ms = Date.now() - started;
  fs.writeFileSync(log, `${result.stdout || ''}${result.stderr || ''}`);
  const record = { label, command: `node ${script} ${args.join(' ')}`.trim(), status: result.status, signal: result.signal, ms, log: path.relative(ROOT, log), tail: `${result.stdout || ''}${result.stderr || ''}`.trim().split('\n').slice(-6) };
  commands.push(record);
  if (result.status !== 0) throw new Error(`${label} fehlgeschlagen (status=${result.status}, signal=${result.signal}): ${record.tail.join(' | ')}`);
  console.log(`OK ${label} ${ms}ms`);
  return record;
}

run('v1-layer-plans', 'chapter01/v2/build-v1-layers.mjs');
run('v1-recompose', 'chapter01/v2/recompose-v1.mjs');
run('v1-plate-swap', 'chapter01/v2/layer-swap-v1.mjs');
for (const v of paths.v2) {
  run(`v2-${v.group}-recompose`, 'chapter01/v2/recompose.mjs', ['--contract', v.contract, '--out', path.relative(ROOT, v.dir)]);
  if (v.group === 'intro') run('v2-intro-swap', 'chapter01/v2/layer-swap-tests.mjs', ['--contract', v.contract, '--out', path.relative(ROOT, v.dir)]);
}
run('all-recompose', 'chapter01/v2/recompose-all.mjs');
for (const v of paths.v2) {
  run(`v2-${v.group}-layer-qa`, 'chapter01/v2/layer-qa.mjs', ['--contract', v.contract, '--out', path.relative(ROOT, v.dir)]);
  run(`v2-${v.group}-storyboard`, 'chapter01/v2/build-storyboard.mjs', ['--contract', v.contract, '--out', path.relative(ROOT, v.dir)]);
}
run('v2-intro-storyboard-canonical', 'chapter01/v2/build-storyboard.mjs', ['--contract', paths.v2[0].contract, '--out', 'chapter01/v2/intro']);
run('v2-p05-storyboard-canonical', 'chapter01/v2/build-storyboard.mjs', ['--contract', paths.v2[1].contract, '--out', 'chapter01/v2']);
run('v1-graph', 'chapter01/build-graph.mjs');
const after = hashManifest('after-final-proof');
fs.writeFileSync(path.join(OUT, 'chapter01/asset-hashes-after.json'), JSON.stringify(after, null, 2));
run('v1-layer-qa', 'chapter01/v2/layer-qa-v1.mjs');
run('v2-repair-tests', 'chapter01/v2/repair-tests.mjs');
run('v2-cast-tests', 'chapter01/v2/cast-tests.mjs');
run('v2-p05-qa', 'chapter01/v2/qa.mjs', ['--contract', paths.v2[1].contract, '--out', path.relative(ROOT, paths.v2[1].dir)]);
run('v2-intro-qa', 'chapter01/v2/qa-intro.mjs', ['--contract', paths.v2[0].contract, '--out', path.relative(ROOT, paths.v2[0].dir)]);
run('v2-cast-negative', 'chapter01/v2/cast-coupling-tests.mjs');

function readJson(rel) { return JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8')); }
function planStats(dir) {
  const files = fs.readdirSync(path.join(ROOT, dir)).filter((f) => f.endsWith('.json'));
  const plans = files.map((f) => readJson(path.join(dir, f)));
  const types = {};
  for (const p of plans) for (const l of p.layers) types[l.type] = (types[l.type] || 0) + 1;
  return {
    plans: plans.length,
    layers: plans.reduce((n, p) => n + p.layers.length, 0),
    types,
    plateLayers: plans.reduce((n, p) => n + p.layers.filter((l) => l.type === 'plate').length, 0),
    textLayers: plans.reduce((n, p) => n + p.layers.filter((l) => l.type === 'text').length, 0),
    overlayLayers: plans.reduce((n, p) => n + p.layers.filter((l) => l.type === 'overlay').length, 0),
    bakedLayers: plans.reduce((n, p) => n + p.layers.filter((l) => l.render === false).length, 0),
  };
}
const v1Stats = planStats('out/chapter01/layer-plans');
const v2Stats = paths.v2.map((v) => ({ group: v.group, ...planStats(path.relative(ROOT, path.join(v.dir, 'layer-plans'))) }));
const v1Plans = fs.readdirSync(path.join(ROOT, 'out/chapter01/layer-plans')).filter((f) => f.endsWith('.json')).map((f) => readJson(`out/chapter01/layer-plans/${f}`));
const platePerV1 = v1Plans.map((p) => p.layers.filter((l) => l.type === 'plate').length);
const v1BakedOk = v1Plans.every((p) => p.layers.filter((l) => l.type === 'text' || l.type === 'overlay').every((l) => l.render === false && l.bakedIntoPlate === true));

const composer = fs.readFileSync(path.join(ROOT, 'chapter01/v2/composer.mjs'), 'utf8');
const forbidden = { panelId: /panel\.id/g, p00: /P00-\d/g, p05: /P05-\d/g, v1Branch: /\b(v1|legacy)\b\s*(===|==)|case\s+['"]v1['"]/gi, kindBranch: /panel\.kind/g };
const composerMatches = Object.fromEntries(Object.entries(forbidden).map(([k, re]) => [k, [...composer.matchAll(re)].map((m) => m[0])]));

const all = readJson('out/recompose-all/recompose-all-report.json');
const v1Rec = readJson('out/chapter01/recompose-report.json');
const v1Swap = readJson('out/chapter01/layer-swap-report.json');
const v2Swap = { intro: readJson('out/chapter01-v2/intro/layer-swap-report.json') };
const v1Qa = readJson('out/chapter01/layer-qa-report.json');
const v2LayerQa = Object.fromEntries(paths.v2.map((v) => [v.group, readJson(path.relative(ROOT, path.join(v.dir, 'layer-qa-report.json')))]));
const introQa = readJson('out/chapter01-v2/intro/qa-report.json');
const p05Qa = readJson('out/chapter01-v2/p05/qa-report.json');
const repair = readJson('out/chapter01-v2/p05/repair/repair-tests.json');
const cast = readJson('out/chapter01-v2/intro/evidence/cast-coupling-tests.json');
const castTests = readJson('out/chapter01-v2/evidence/cast-tests.json');
const v1Graph = readJson('chapter01/graph.json');
const v1Storyboard = fs.readFileSync(path.join(ROOT, 'chapter01/storyboard.csv'), 'utf8');
const v1Coverage = fs.readFileSync(path.join(ROOT, 'out/chapter01/coverage.md'), 'utf8');
const v2Coverage = Object.fromEntries(paths.v2.map((v) => [v.group, fs.readFileSync(path.join(v.dir, 'coverage.md'), 'utf8')]));
const assetsOk = before.hash === after.hash && before.count === after.count && JSON.stringify(before.files) === JSON.stringify(after.files);
const checks = {
  composerNoSpecialBranches: Object.values(composerMatches).every((m) => m.length === 0),
  v1Plans53: v1Stats.plans === 53,
  v1ExactlyOnePlateEach: platePerV1.length === 53 && platePerV1.every((n) => n === 1),
  v1BakedTextOverlayIndependent: v1BakedOk && v1Stats.textLayers > 0 && v1Stats.overlayLayers > 0,
  v2Plans20: v2Stats.reduce((n, s) => n + s.plans, 0) === 20,
  all73: all.summary.total === 73 && all.summary.passed === 73,
  v1Pixel53: all.groups.find((g) => g.group === 'v1')?.summary.passed === 53 && v1Rec.summary.differentPixels === 0,
  v2Hash20: all.groups.filter((g) => g.group !== 'v1').every((g) => g.summary.passed === 20 / 2) && paths.v2.every((v) => readJson(path.relative(ROOT, path.join(v.dir, 'recompose-report.json'))).summary.identical === 10),
  swaps: v1Swap.summary.passed === 1 && v2Swap.intro.summary.passed === 2,
  assetsUnchanged: assetsOk && before.count === 171,
  qaGreen: v1Qa.summary.passed === 13 && Object.values(v2LayerQa).every((r) => r.summary.passed === 13) && String(introQa.status).toLowerCase() === 'pass' && introQa.checks.length === 47 && introQa.checks.every((c) => c.ok) && String(p05Qa.status).toLowerCase() === 'pass' && p05Qa.checks.length === 35 && p05Qa.checks.every((c) => c.ok) && repair.summary.failed === 0 && cast.summary.failed === 0,
  castVariants: castTests.status === 'PASS' && castTests.summary.failed === 0 && castTests.summary.total >= 20,
  v1Coverage: v1Graph.layerCoverage.plans === 53 && v1Graph.layerCoverage.plateLayers === 53 && v1Storyboard.includes('"plate_layer"') && v1Coverage.includes('plate-Layer'),
  v2Coverage: Object.values(v2Coverage).every((t) => /Text-Layer/.test(t)),
};
const failed = Object.entries(checks).filter(([, ok]) => !ok).map(([k]) => k);
const report = {
  version: 1,
  generatedAt: new Date().toISOString(),
  source: 'current on-disk code/data; one orchestrated run; derived evidence deleted first',
  commands,
  plans: { v1: v1Stats, v2: v2Stats, total: v1Stats.plans + v2Stats.reduce((n, s) => n + s.plans, 0) },
  recompose: { all: all.summary, v1: v1Rec.summary, v2: Object.fromEntries(paths.v2.map((v) => [v.group, readJson(path.relative(ROOT, path.join(v.dir, 'recompose-report.json'))).summary])) },
  swaps: { v1: v1Swap.summary, v2: Object.fromEntries(Object.entries(v2Swap).map(([k, v]) => [k, v.summary])) },
  qa: { v1: v1Qa.summary, v2: Object.fromEntries(Object.entries(v2LayerQa).map(([k, v]) => [k, v.summary])), intro: introQa.summary, p05: p05Qa.summary, repair: repair.summary, cast: cast.summary, castVariants: castTests.summary },
  composerInspection: { path: 'chapter01/v2/composer.mjs', patterns: Object.keys(forbidden), matches: composerMatches },
  layers: { v1: v1Stats, v2: v2Stats },
  assets: { before: { count: before.count, hash: before.hash }, after: { count: after.count, hash: after.hash }, unchanged: assetsOk },
  coverage: { v1: v1Graph.layerCoverage, v2: Object.keys(v2Coverage) },
  checks,
  failed,
  status: failed.length ? 'FAIL' : 'PASS',
};
fs.writeFileSync(path.join(PROOF, 'final-proof-report.json'), JSON.stringify(report, null, 2));
console.log(`FINAL PROOF ${report.status}: ${Object.keys(checks).length - failed.length}/${Object.keys(checks).length} checks`);
if (failed.length) { console.error(`failed: ${failed.join(', ')}`); process.exit(1); }
const readmeUpdate = spawnSync(process.execPath, [path.join(ROOT, 'scripts/update-readme-results.mjs')], { cwd: ROOT, encoding: 'utf8' });
if (readmeUpdate.status !== 0) {
  console.error(`README update failed: ${(readmeUpdate.stdout || readmeUpdate.stderr || '').trim()}`);
  process.exit(1);
}
console.log((readmeUpdate.stdout || 'README latest-results block updated.').trim());
process.exit(0);
