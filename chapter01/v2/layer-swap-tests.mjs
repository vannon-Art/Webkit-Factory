import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { loadScene, ROOT } from './validate.mjs';
import { compilePanelLayers, composeLayerPlan } from './composer.mjs';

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
const manifest = JSON.parse(fs.readFileSync(path.join(outDir, 'manifest.json'), 'utf8'));
const byId = new Map(manifest.pages.map((p) => [p.id, p]));
const swapDir = path.join(outDir, 'layer-swap');
fs.mkdirSync(swapDir, { recursive: true });
const digest = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');

async function writeJpeg(layers, height, file) {
  const canvas = await composeLayerPlan(layers, { width: scene.width, height });
  await sharp(canvas.toBuffer('image/png')).jpeg({ quality: 92, mozjpeg: true }).toFile(file);
}

async function diff(beforeFile, afterFile) {
  const a = await sharp(beforeFile).raw().toBuffer({ resolveWithObject: true });
  const b = await sharp(afterFile).raw().toBuffer({ resolveWithObject: true });
  let differentPixels = 0;
  let totalDelta = 0;
  let maxDelta = 0;
  for (let i = 0; i < a.data.length; i += 3) {
    const d = Math.max(Math.abs(a.data[i] - b.data[i]), Math.abs(a.data[i + 1] - b.data[i + 1]), Math.abs(a.data[i + 2] - b.data[i + 2]));
    if (d > 8) differentPixels += 1;
    totalDelta += d;
    maxDelta = Math.max(maxDelta, d);
  }
  const totalPixels = a.info.width * a.info.height;
  return { width: a.info.width, height: a.info.height, differentPixels, totalPixels, ratio: differentPixels / totalPixels, meanDelta: totalDelta / totalPixels, maxDelta };
}

const cases = [
  { name: 'expression-swap', panel: 'P00-07', layerId: 'vannon', src: 'assets/chapter01/v2/vannon-face-downcast.png' },
  { name: 'background-swap', panel: 'P00-04', layerId: 'bg', src: 'assets/chapter01/server-room.jpg' },
];
const results = [];
for (const test of cases) {
  const panel = scene.panels.find((p) => p.id === test.panel);
  const page = byId.get(test.panel);
  const beforeLayers = compilePanelLayers(panel);
  const beforeFile = path.join(swapDir, `${test.name}-before.jpg`);
  const afterFile = path.join(swapDir, `${test.name}-after.jpg`);
  await writeJpeg(beforeLayers, panel.height, beforeFile);
  const referencePath = path.join(outDir, page.file);
  const beforeMatchesPage = digest(beforeFile) === digest(referencePath);
  const afterLayers = JSON.parse(JSON.stringify(beforeLayers));
  const target = afterLayers.find((l) => l.id === test.layerId);
  if (!target) throw new Error(`${test.panel}: Layer ${test.layerId} nicht gefunden`);
  const beforeSrc = target.src;
  target.src = test.src;
  await writeJpeg(afterLayers, panel.height, afterFile);
  const pixels = await diff(beforeFile, afterFile);
  const changed = digest(beforeFile) !== digest(afterFile);
  results.push({
    name: test.name,
    panel: test.panel,
    layerId: test.layerId,
    beforeLayer: { id: target.id, type: target.type, src: beforeSrc },
    afterLayer: { id: target.id, type: target.type, src: target.src },
    before: path.relative(ROOT, beforeFile),
    after: path.relative(ROOT, afterFile),
    reference: path.relative(ROOT, referencePath),
    beforeMatchesPage,
    changed,
    ...pixels,
    passed: beforeMatchesPage && changed && pixels.ratio > 0.01,
  });
}

const report = {
  version: 1,
  contract: path.relative(ROOT, contractPath),
  scene: scene.id,
  tests: results,
  summary: { total: results.length, passed: results.filter((r) => r.passed).length, failed: results.filter((r) => !r.passed).length },
};
fs.writeFileSync(path.join(outDir, 'layer-swap-report.json'), JSON.stringify(report, null, 2));
for (const r of results) console.log(`${r.passed ? 'PASS' : 'FAIL'} ${r.name}: ${r.panel}/${r.layerId} changed=${r.changed} pixels=${r.differentPixels}/${r.totalPixels} (${(r.ratio * 100).toFixed(2)}%) beforeMatchesPage=${r.beforeMatchesPage}`);
console.log(`layer swap: ${report.summary.passed}/${report.summary.total} passed`);
process.exit(report.summary.failed ? 1 : 0);
