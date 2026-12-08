import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { ROOT } from './validate.mjs';
import { composeLayerPlan } from './composer.mjs';

const OUT = path.join(ROOT, 'out/chapter01');
const PLANS = path.join(OUT, 'layer-plans');
const SWAP = path.join(OUT, 'layer-swap');
fs.mkdirSync(SWAP, { recursive: true });
const digest = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const cases = [
  { name: 'plate-swap', panel: 'P01-01', afterPanel: 'P08-04', afterPlate: 'out/chapter01/pages/47-p08-04.jpg' },
];
const results = [];

async function render(layers, height, file) {
  const canvas = await composeLayerPlan(layers, { width: 1080, height });
  await sharp(canvas.toBuffer('image/png')).png({ compressionLevel: 9 }).toFile(file);
}

async function diff(aFile, bFile) {
  const a = await sharp(aFile).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const b = await sharp(bFile).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  if (a.info.width !== b.info.width || a.info.height !== b.info.height) throw new Error('Swap-Größe weicht ab');
  let differentPixels = 0;
  let maxDelta = 0;
  for (let i = 0; i < a.data.length; i += 3) {
    const d = Math.max(Math.abs(a.data[i] - b.data[i]), Math.abs(a.data[i + 1] - b.data[i + 1]), Math.abs(a.data[i + 2] - b.data[i + 2]));
    if (d > 8) differentPixels += 1;
    maxDelta = Math.max(maxDelta, d);
  }
  return { differentPixels, totalPixels: a.info.width * a.info.height, ratio: differentPixels / (a.info.width * a.info.height), maxDelta };
}

for (const test of cases) {
  const planPath = path.join(PLANS, `${test.panel}.json`);
  const plan = JSON.parse(fs.readFileSync(planPath, 'utf8'));
  const beforeFile = path.join(SWAP, `${test.name}-before.png`);
  const afterFile = path.join(SWAP, `${test.name}-after.png`);
  await render(plan.layers, plan.height, beforeFile);
  const beforePixels = await diff(beforeFile, path.join(ROOT, plan.sourcePlate));
  const afterLayers = JSON.parse(JSON.stringify(plan.layers));
  const plate = afterLayers.find((l) => l.type === 'plate');
  if (!plate) throw new Error(`${test.panel}: plate fehlt`);
  const beforeSrc = plate.src;
  plate.src = test.afterPlate;
  await render(afterLayers, plan.height, afterFile);
  const pixels = await diff(beforeFile, afterFile);
  results.push({
    name: test.name,
    group: 'v1',
    panel: test.panel,
    afterPanel: test.afterPanel,
    layerId: plate.id,
    beforeLayer: { type: plate.type, src: beforeSrc },
    afterLayer: { type: plate.type, src: plate.src },
    before: path.relative(ROOT, beforeFile),
    after: path.relative(ROOT, afterFile),
    beforeReference: plan.sourcePlate,
    beforePixels,
    beforeMatchesReference: beforePixels.differentPixels === 0,
    ...pixels,
    passed: beforePixels.differentPixels === 0 && pixels.ratio > 0.01,
  });
  console.log(`${results.at(-1).passed ? 'PASS' : 'FAIL'} ${test.name}: ${test.panel} -> ${test.afterPanel} pixels=${pixels.differentPixels}/${pixels.totalPixels} (${(pixels.ratio * 100).toFixed(2)}%) beforeMatches=${beforePixels.differentPixels === 0}`);
}

const report = {
  version: 1,
  group: 'v1',
  tests: results,
  summary: { total: results.length, passed: results.filter((r) => r.passed).length, failed: results.filter((r) => !r.passed).length },
};
fs.writeFileSync(path.join(OUT, 'layer-swap-report.json'), JSON.stringify(report, null, 2));
console.log(`V1 layer swap: ${report.summary.passed}/${report.summary.total} passed`);
process.exit(report.summary.failed ? 1 : 0);
