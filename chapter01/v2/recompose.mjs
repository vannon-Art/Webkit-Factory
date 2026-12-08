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
const plansDir = path.join(outDir, 'layer-plans');
const pagesDir = path.join(outDir, 'recompose/pages');
fs.mkdirSync(plansDir, { recursive: true });
fs.mkdirSync(pagesDir, { recursive: true });

const scene = loadScene(contractPath);
const manifestPath = path.join(outDir, 'manifest.json');
if (!fs.existsSync(manifestPath)) throw new Error(`Manifest fehlt: ${manifestPath}`);
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const byId = new Map(manifest.pages.map((p) => [p.id, p]));
const digest = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const results = [];

for (const panel of scene.panels) {
  const layers = compilePanelLayers(panel);
  const plan = {
    version: 1,
    group: 'v2',
    legacy: false,
    scene: scene.id,
    panelId: panel.id,
    width: scene.width || 1080,
    height: panel.height,
    direction: {
      emotion: panel.emotion,
      acting: panel.acting,
      camera: panel.camera,
      composition: panel.composition,
      continuity: panel.continuity,
      assets: panel.assets,
      cast: panel.cast || panel.assets?.characters,
      transition: panel.transition,
    },
    layers,
  };
  const planPath = path.join(plansDir, `${panel.id}.json`);
  fs.writeFileSync(planPath, JSON.stringify(plan, null, 2));
  // Deliberately reload the plan from disk. Compose receives no panel object,
  // no text fields and no panel-specific code path.
  const serialized = JSON.parse(fs.readFileSync(planPath, 'utf8'));
  const canvas = await composeLayerPlan(serialized.layers, { width: serialized.width, height: serialized.height });
  const outPath = path.join(pagesDir, path.basename(byId.get(panel.id).file));
  await sharp(canvas.toBuffer('image/png')).jpeg({ quality: 92, mozjpeg: true }).toFile(outPath);
  const reference = path.join(outDir, byId.get(panel.id).file);
  results.push({
    panel: panel.id,
    plan: path.relative(ROOT, planPath),
    output: path.relative(ROOT, outPath),
    reference: path.relative(ROOT, reference),
    liveLayers: layers.length,
    textLayers: layers.filter((l) => l.type === 'text').length,
    planHash: digest(planPath),
    outputHash: digest(outPath),
    referenceHash: digest(reference),
    identical: digest(outPath) === digest(reference),
  });
}

const report = {
  version: 1,
  contract: path.relative(ROOT, contractPath),
  scene: scene.id,
  title: scene.title,
  generatedAt: new Date().toISOString(),
  panels: results,
  summary: {
    total: results.length,
    identical: results.filter((r) => r.identical).length,
    different: results.filter((r) => !r.identical).length,
  },
};
fs.writeFileSync(path.join(outDir, 'recompose-report.json'), JSON.stringify(report, null, 2));
for (const r of results) console.log(`${r.identical ? 'SAME' : 'DIFF'} ${r.panel} layers=${r.liveLayers} text=${r.textLayers} ${r.output} == ${r.reference}`);
console.log(`recompose: ${report.summary.identical}/${report.summary.total} byte-identical`);
process.exit(report.summary.different ? 1 : 0);
