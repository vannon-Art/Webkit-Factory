// V2 scene renderer. Renders only dirty panels by default with --changed.
// Usage:
//   node chapter01/v2/render-scene.mjs
//   node chapter01/v2/render-scene.mjs --changed
//   node chapter01/v2/render-scene.mjs --only P05-03
//   node chapter01/v2/render-scene.mjs --pdf
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { PDFDocument } from 'pdf-lib';
import { composePanel, ROOT } from './composer.mjs';
import { loadScene, validateScene } from './validate.mjs';
import { RENDERER_VERSION, sceneFingerprint, panelFingerprint } from './hash.mjs';
const args = process.argv.slice(2);
const getArg = (name, fallback = null) => {
  const i = args.indexOf(name);
  return i >= 0 ? (args[i + 1] || true) : fallback;
};
const has = (name) => args.includes(name);
const contractPath = path.resolve(ROOT, String(getArg('--contract', 'chapter01/v2/scene-p05.json')));
const outDir = path.resolve(ROOT, String(getArg('--out', 'out/chapter01-v2/p05')));
const onlyRaw = getArg('--only', null);
const only = onlyRaw && onlyRaw !== true ? String(onlyRaw).split(',').map((s) => s.trim()).filter(Boolean) : null;
const changed = has('--changed');
const force = has('--force');
const makePdf = has('--pdf');
const pagesDir = path.join(outDir, 'pages');
const statePath = path.join(outDir, 'state.json');
const manifestPath = path.join(outDir, 'manifest.json');

const scene = loadScene(contractPath);
const validation = validateScene(scene);
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(pagesDir, { recursive: true });

if (!validation.ok) {
  console.error('V2 contract invalid:');
  for (const e of validation.errors) console.error(`- ${e}`);
  process.exit(1);
}

const sceneHash = sceneFingerprint(scene);

let state = { version: 1, renderer: RENDERER_VERSION, sceneHash, panels: {} };
if (fs.existsSync(statePath)) {
  try { state = JSON.parse(fs.readFileSync(statePath, 'utf8')); } catch { /* rebuild */ }
}
if (!state.panels) state.panels = {};
const stateIsStale = state.renderer !== RENDERER_VERSION || state.sceneHash !== sceneHash;

const hashes = new Map(scene.panels.map((p) => [p.id, panelFingerprint(p, sceneHash)]));
const pageName = (panel, index) => `${String(index).padStart(2, '0')}-${panel.id.toLowerCase()}.jpg`;
const pagePath = (panel, index) => path.join(pagesDir, pageName(panel, index));

let selected;
if (only) {
  const unknown = only.filter((id) => !scene.panels.some((p) => p.id === id));
  if (unknown.length) {
    console.error(`Unbekannte Panel-IDs: ${unknown.join(', ')}`);
    process.exit(1);
  }
  selected = scene.panels.filter((p) => only.includes(p.id));
} else if (changed && !force) {
  selected = scene.panels.filter((p, i) => {
    const prev = state.panels[p.id];
    return stateIsStale || !prev || prev.hash !== hashes.get(p.id) || !fs.existsSync(pagePath(p, i));
  });
} else {
  selected = scene.panels;
}

const selectedIds = new Set(selected.map((p) => p.id));
const started = Date.now();
const rendered = [];
const skipped = scene.panels.filter((p) => !selectedIds.has(p.id)).map((p) => p.id);

for (const [index, panel] of scene.panels.entries()) {
  if (!selectedIds.has(panel.id)) continue;
  const H = panel.height;
  const canvas = await composePanel(panel, { width: scene.width || 1080 });
  const file = pagePath(panel, index);
  await sharp(canvas.toBuffer('image/png')).jpeg({ quality: 92, mozjpeg: true }).toFile(file);
  state.panels[panel.id] = {
    hash: hashes.get(panel.id),
    file: `pages/${pageName(panel, index)}`,
    height: H,
    index: index + 1,
    renderedAt: new Date().toISOString(),
    renderer: RENDERER_VERSION,
  };
  rendered.push({ id: panel.id, file: `pages/${pageName(panel, index)}`, height: H, ms: Date.now() - started });
  console.log(`rendered ${panel.id} ${H}px`);
}

state.renderer = RENDERER_VERSION;
state.sceneHash = sceneHash;
fs.writeFileSync(statePath, JSON.stringify(state, null, 2));

const pages = scene.panels.map((panel, index) => {
  const s = state.panels[panel.id];
  const rel = s?.file || `pages/${pageName(panel, index)}`;
  const abs = path.join(pagesDir, path.basename(rel));
  if (!fs.existsSync(abs)) throw new Error(`Seite fehlt nach Render: ${rel}`);
  return {
    file: rel,
    index: index + 1,
    id: panel.id,
    height: panel.height,
    width: scene.width,
    purpose: panel.purpose,
    rhythm: panel.rhythm,
    emotion: panel.emotion,
    camera: panel.camera,
    composition: panel.composition,
    transition: panel.transition,
    hash: hashes.get(panel.id),
  };
});

const manifest = {
  version: 2,
  scene: scene.id,
  chapter: scene.chapter,
  title: scene.title,
  time: scene.time,
  location: scene.location,
  width: scene.width,
  pageCount: pages.length,
  renderedCount: rendered.length,
  skippedCount: skipped.length,
  selected: [...selectedIds],
  validation: validation.metrics,
  coverage: validation.coverage,
  pages,
};
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

let pdfPath = null;
if (makePdf) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Agent Factory — V2 ${scene.title}`);
  pdf.setSubject(`Scene ${scene.scene} / ${scene.location} / ${scene.time}`);
  pdf.setAuthor('Vannon / vannon-Art');
  pdf.setCreator('chapter01/v2/render-scene.mjs');
  pdf.setProducer('Agent Factory V2');
  for (const page of pages) {
    const jpg = await pdf.embedJpg(fs.readFileSync(path.join(outDir, page.file)));
    const w = 540;
    const h = Math.round((page.height / scene.width) * w * 100) / 100;
    const p = pdf.addPage([w, h]);
    p.drawImage(jpg, { x: 0, y: 0, width: w, height: h });
  }
  const bytes = await pdf.save();
  const pdfFile = scene.scene === '05' ? 'agent-factory-v2-p05.pdf' : `agent-factory-v2-${scene.scene}.pdf`;
  pdfPath = path.join(outDir, pdfFile);
  fs.writeFileSync(pdfPath, bytes);
  console.log(`PDF ${path.relative(ROOT, pdfPath)} (${pdf.getPageCount()} pages, ${bytes.length} bytes)`);
}

const report = {
  renderer: RENDERER_VERSION,
  contract: path.relative(ROOT, contractPath),
  out: path.relative(ROOT, outDir),
  changed,
  only: only || [],
  force,
  rendered,
  skipped,
  ms: Date.now() - started,
  validation: { ok: validation.ok, warnings: validation.warnings, metrics: validation.metrics, coverage: validation.coverage },
  pdf: pdfPath ? path.relative(ROOT, pdfPath) : null,
};
fs.writeFileSync(path.join(outDir, 'render-report.json'), JSON.stringify(report, null, 2));
console.log(`V2 ${scene.id}: rendered=${rendered.length} skipped=${skipped.length} total=${pages.length} in ${report.ms}ms`);
console.log(`manifest -> ${path.relative(ROOT, manifestPath)}`);
