import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ROOT } from './validate.mjs';
import { compilePanelLayers } from './composer.mjs';

const CHAPTER = path.join(ROOT, 'chapter01/chapter.json');
const OUT = path.join(ROOT, 'out/chapter01');
const PLANS = path.join(OUT, 'layer-plans');
fs.mkdirSync(PLANS, { recursive: true });
const data = JSON.parse(fs.readFileSync(CHAPTER, 'utf8'));
const manifest = JSON.parse(fs.readFileSync(path.join(OUT, 'manifest.json'), 'utf8'));
const pageById = new Map(manifest.pages.map((p) => [p.id, p]));
const digest = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const results = [];

for (const panel of data.panels) {
  const page = pageById.get(panel.id);
  if (!page) throw new Error(`Keine V1-Seite für ${panel.id}`);
  const plate = path.relative(ROOT, path.join(OUT, page.file));
  const layers = compilePanelLayers(panel, { plate });
  const plan = {
    version: 1,
    group: 'v1',
    panelId: panel.id,
    width: data.meta.width,
    height: panel.height,
    legacy: true,
    sourcePlate: plate,
    direction: {
      legacy: true,
      scene: panel.scene ?? null,
      time: panel.sceneLabel?.time || data.meta.time,
      location: panel.sceneLabel?.location || null,
      bakedOnly: true,
    },
    layers,
  };
  const file = path.join(PLANS, `${panel.id}.json`);
  fs.writeFileSync(file, JSON.stringify(plan, null, 2));
  results.push({
    panel: panel.id,
    page: path.relative(ROOT, path.join(OUT, page.file)),
    plan: path.relative(ROOT, file),
    plateLayer: layers.filter((l) => l.type === 'plate').length,
    textLayers: layers.filter((l) => l.type === 'text').length,
    overlayLayers: layers.filter((l) => l.type === 'overlay').length,
    bakedLayers: layers.filter((l) => l.render === false).length,
    sourceHash: digest(path.join(ROOT, plate)),
  });
}

const report = {
  version: 1,
  group: 'v1',
  chapter: data.meta.chapter,
  title: data.meta.title,
  generatedAt: new Date().toISOString(),
  total: results.length,
  pages: results,
  summary: {
    plans: results.length,
    plateLayers: results.reduce((n, r) => n + r.plateLayer, 0),
    textLayers: results.reduce((n, r) => n + r.textLayers, 0),
    overlayLayers: results.reduce((n, r) => n + r.overlayLayers, 0),
    bakedLayers: results.reduce((n, r) => n + r.bakedLayers, 0),
  },
};
fs.writeFileSync(path.join(OUT, 'layer-plan-report.json'), JSON.stringify(report, null, 2));
console.log(`V1 layer plans: ${results.length} pages, ${report.summary.plateLayers} plate, ${report.summary.textLayers} text, ${report.summary.overlayLayers} overlay, ${report.summary.bakedLayers} baked`);
process.exit(0);
