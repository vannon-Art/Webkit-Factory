import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { ROOT } from './validate.mjs';
import { composeLayerPlan } from './composer.mjs';

const OUT = path.join(ROOT, 'out/recompose-all');
const digest = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const jobs = [
  {
    group: 'v1',
    plans: path.join(ROOT, 'out/chapter01/layer-plans'),
    out: path.join(OUT, 'v1'),
    format: 'png',
    reference: null,
  },
  {
    group: 'v2-intro',
    plans: path.join(ROOT, 'out/chapter01-v2/intro/layer-plans'),
    out: path.join(OUT, 'v2-intro'),
    format: 'jpeg',
    reference: path.join(ROOT, 'out/chapter01-v2/intro'),
    manifest: path.join(ROOT, 'out/chapter01-v2/intro/manifest.json'),
  },
  {
    group: 'v2-p05',
    plans: path.join(ROOT, 'out/chapter01-v2/p05/layer-plans'),
    out: path.join(OUT, 'v2-p05'),
    format: 'jpeg',
    reference: path.join(ROOT, 'out/chapter01-v2/p05'),
    manifest: path.join(ROOT, 'out/chapter01-v2/p05/manifest.json'),
  },
];
const groups = [];
const all = [];

for (const job of jobs) {
  fs.mkdirSync(job.out, { recursive: true });
  const manifest = job.manifest ? JSON.parse(fs.readFileSync(job.manifest, 'utf8')) : null;
  const pageById = manifest ? new Map(manifest.pages.map((p) => [p.id, p])) : null;
  const plans = fs.readdirSync(job.plans).filter((f) => f.endsWith('.json')).sort();
  const results = [];
  for (const file of plans) {
    const planPath = path.join(job.plans, file);
    const plan = JSON.parse(fs.readFileSync(planPath, 'utf8'));
    const canvas = await composeLayerPlan(plan.layers, { width: plan.width, height: plan.height });
    let outFile;
    let referenceFile;
    if (job.group === 'v1') {
      outFile = path.join(job.out, path.basename(plan.sourcePlate).replace(/\.jpe?g$/i, '.png'));
      referenceFile = path.join(ROOT, plan.sourcePlate);
      await sharp(canvas.toBuffer('image/png')).png({ compressionLevel: 9 }).toFile(outFile);
    } else {
      const page = pageById.get(plan.panelId);
      if (!page) throw new Error(`${job.group}: Manifest-Seite fehlt für ${plan.panelId}`);
      outFile = path.join(job.out, path.basename(page.file));
      referenceFile = path.join(job.reference, page.file);
      await sharp(canvas.toBuffer('image/png')).jpeg({ quality: 92, mozjpeg: true }).toFile(outFile);
    }
    let pixelEqual = null;
    let differentPixels = null;
    if (job.group === 'v1') {
      const a = await sharp(outFile).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      const b = await sharp(referenceFile).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      differentPixels = 0;
      for (let i = 0; i < a.data.length; i += 3) {
        if (a.data[i] !== b.data[i] || a.data[i + 1] !== b.data[i + 1] || a.data[i + 2] !== b.data[i + 2]) differentPixels += 1;
      }
      pixelEqual = differentPixels === 0;
    }
    const bytesEqual = digest(outFile) === digest(referenceFile);
    const record = {
      group: job.group,
      panel: plan.panelId,
      plan: path.relative(ROOT, planPath),
      output: path.relative(ROOT, outFile),
      reference: path.relative(ROOT, referenceFile),
      layers: plan.layers.length,
      format: job.format,
      bytesEqual,
      pixelEqual,
      differentPixels,
      passed: job.group === 'v1' ? pixelEqual : bytesEqual,
    };
    results.push(record);
    all.push(record);
  }
  const summary = {
    total: results.length,
    passed: results.filter((r) => r.passed).length,
    failed: results.filter((r) => !r.passed).length,
    bytesEqual: results.filter((r) => r.bytesEqual).length,
    pixelEqual: results.filter((r) => r.pixelEqual).length,
  };
  groups.push({ group: job.group, summary, panels: results });
  console.log(`${job.group}: ${summary.passed}/${summary.total} passed (bytes=${summary.bytesEqual}, pixels=${summary.pixelEqual})`);
}

const report = {
  version: 1,
  generatedAt: new Date().toISOString(),
  source: 'serialized Layer-Pläne on disk; recompose receives no scene/panel object',
  groups,
  summary: {
    total: all.length,
    v1: all.filter((r) => r.group === 'v1').length,
    v2: all.filter((r) => r.group !== 'v1').length,
    passed: all.filter((r) => r.passed).length,
    failed: all.filter((r) => !r.passed).length,
  },
};
fs.writeFileSync(path.join(OUT, 'recompose-all-report.json'), JSON.stringify(report, null, 2));
console.log(`ALL: ${report.summary.passed}/${report.summary.total} (V1 ${report.summary.v1}, V2 ${report.summary.v2})`);
process.exit(report.summary.failed ? 1 : 0);
