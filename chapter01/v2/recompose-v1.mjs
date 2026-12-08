import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { ROOT } from './validate.mjs';
import { composeLayerPlan } from './composer.mjs';

const OUT = path.join(ROOT, 'out/chapter01');
const PLANS = path.join(OUT, 'layer-plans');
const PAGES = path.join(OUT, 'recompose/pages');
fs.mkdirSync(PAGES, { recursive: true });
const digest = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const files = fs.readdirSync(PLANS).filter((f) => f.endsWith('.json')).sort();
const results = [];

for (const file of files) {
  const planPath = path.join(PLANS, file);
  const plan = JSON.parse(fs.readFileSync(planPath, 'utf8'));
  if (plan.group !== 'v1') continue;
  const canvas = await composeLayerPlan(plan.layers, { width: plan.width, height: plan.height });
  const outPath = path.join(PAGES, path.basename(plan.sourcePlate).replace(/\.jpe?g$/i, '.png'));
  const png = await sharp(canvas.toBuffer('image/png')).png({ compressionLevel: 9 }).toFile(outPath);
  const composed = await sharp(outPath).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const source = await sharp(path.join(ROOT, plan.sourcePlate)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  if (composed.info.width !== source.info.width || composed.info.height !== source.info.height) throw new Error(`${plan.panelId}: Größe weicht ab`);
  let differentPixels = 0;
  let maxDelta = 0;
  for (let i = 0; i < composed.data.length; i += 3) {
    const d = Math.max(
      Math.abs(composed.data[i] - source.data[i]),
      Math.abs(composed.data[i + 1] - source.data[i + 1]),
      Math.abs(composed.data[i + 2] - source.data[i + 2]),
    );
    if (d > 0) differentPixels += 1;
    maxDelta = Math.max(maxDelta, d);
  }
  results.push({
    group: 'v1',
    panel: plan.panelId,
    plan: path.relative(ROOT, planPath),
    output: path.relative(ROOT, outPath),
    reference: plan.sourcePlate,
    layers: plan.layers.length,
    bakedLayers: plan.layers.filter((l) => l.render === false).length,
    width: composed.info.width,
    height: composed.info.height,
    differentPixels,
    totalPixels: composed.info.width * composed.info.height,
    maxDelta,
    pixelEqual: differentPixels === 0,
    outputHash: digest(outPath),
    referenceHash: digest(path.join(ROOT, plan.sourcePlate)),
    bytesEqual: digest(outPath) === digest(path.join(ROOT, plan.sourcePlate)),
  });
  console.log(`${differentPixels === 0 ? 'PIXEL-SAME' : 'PIXEL-DIFF'} ${plan.panelId} ${composed.info.width}x${composed.info.height} layers=${plan.layers.length}`);
}

const report = {
  version: 1,
  group: 'v1',
  contract: 'chapter01/chapter.json',
  generatedAt: new Date().toISOString(),
  panels: results,
  summary: {
    total: results.length,
    pixelEqual: results.filter((r) => r.pixelEqual).length,
    different: results.filter((r) => !r.pixelEqual).length,
    differentPixels: results.reduce((n, r) => n + r.differentPixels, 0),
  },
};
fs.writeFileSync(path.join(OUT, 'recompose-report.json'), JSON.stringify(report, null, 2));
console.log(`V1 recompose: ${report.summary.pixelEqual}/${report.summary.total} pixel-identical, differingPixels=${report.summary.differentPixels}`);
process.exit(report.summary.different ? 1 : 0);
