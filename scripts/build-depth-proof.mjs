#!/usr/bin/env node
// Before/after proof for object depth.
//
//   node scripts/build-depth-proof.mjs
//
// One scene, two renders:
//   before  every prop z 300, every figure z 400 (the old class rule), the old
//           radial shadow, no place light;
//   after   `compileStack` with the scene's light: z from the foot line, a
//           contact shadow per object.
// The "before" is reconstructed from the old rule on purpose. It is the only
// place that rule still exists.
//
// Writes out/depth-proof/ (gitignored): before.png, after.png, compare.jpg,
// report.json. No image is generated and nothing is written to the store.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import sharp from 'sharp';
import { ROOT, abs } from '../chapter.config.mjs';
import { loadChapterModule } from './chapter-modules.mjs';

const { compileStack } = await loadChapterModule('layerStack');
const { composePanel } = await loadChapterModule('composer');
const require = createRequire(import.meta.url);
const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');

const CONTRACT = 'chapter01/v2/scene-depth-proof.json';
const OUT = abs('out/depth-proof');
const contract = JSON.parse(fs.readFileSync(abs(CONTRACT), 'utf8'));
const panel = contract.panels[0];
const width = contract.width || 1080;

for (const [file, alias] of [['Barlow-SemiBold.ttf', 'BarlowSemi'], ['Barlow-Regular.ttf', 'Barlow']]) {
  const fontPath = path.join(ROOT, 'assets/fonts', file);
  if (fs.existsSync(fontPath)) GlobalFonts.registerFromPath(fontPath, alias);
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const { layers, used } = await compileStack(panel.stack, { light: panel.light });
const zOf = (role, id) => used.find((entry) => entry.role === role && entry.id === id)?.z ?? null;
const floorOf = (id) => used.find((entry) => entry.id === id)?.floor ?? null;

// The old rule, reconstructed: fixed bands per class, no place light, so the
// old radial shadow stays.
const beforeLayers = layers.map((layer) => ({
  ...layer,
  z: layer.storeRole === 'figure' ? 400 : layer.storeRole === 'prop' ? 300 : layer.z,
  floor: null,
  light: null,
}));

const afterCanvas = await composePanel({ ...panel, layers }, { width });
const beforeCanvas = await composePanel({ ...panel, layers: beforeLayers }, { width });
const beforeFile = path.join(OUT, 'before.png');
const afterFile = path.join(OUT, 'after.png');
fs.writeFileSync(beforeFile, await beforeCanvas.encode('png'));
fs.writeFileSync(afterFile, await afterCanvas.encode('png'));

// Changed pixels between the two renders: the proof with a number.
const raw = async (file) => sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const a = await raw(beforeFile);
const b = await raw(afterFile);
let changed = 0;
let x0 = width; let y0 = panel.height; let x1 = -1; let y1 = -1;
for (let i = 0; i < a.data.length; i += 4) {
  const same = a.data[i] === b.data[i] && a.data[i + 1] === b.data[i + 1] && a.data[i + 2] === b.data[i + 2];
  if (same) continue;
  changed += 1;
  const pixel = i / 4;
  const x = pixel % width;
  const y = (pixel - x) / width;
  if (x < x0) x0 = x;
  if (x > x1) x1 = x;
  if (y < y0) y0 = y;
  if (y > y1) y1 = y;
}

const CARD = 540;
const cardH = Math.round(CARD * (panel.height / width));
const sheet = createCanvas(CARD * 2 + 36, cardH + 210);
const ctx = sheet.getContext('2d');
ctx.fillStyle = '#05080f';
ctx.fillRect(0, 0, sheet.width, sheet.height);
const card = async (file, x, title, lines) => {
  const image = await loadImage(file);
  ctx.drawImage(image, x, 16, CARD, cardH);
  ctx.strokeStyle = 'rgba(148,163,184,0.4)';
  ctx.strokeRect(x + 0.5, 16.5, CARD - 1, cardH - 1);
  ctx.fillStyle = '#f4efe3';
  ctx.font = '24px BarlowSemi';
  ctx.fillText(title, x, cardH + 46);
  ctx.font = '17px Barlow';
  ctx.fillStyle = '#9fb2c6';
  lines.forEach((text, index) => ctx.fillText(text, x, cardH + 74 + index * 24));
};
await card(beforeFile, 12, 'VORHER', [
  `Bank z 300, Figur z 400 — die Klasse entscheidet, nicht der Boden`,
  `Figur malt über die Bank (Figur zuletzt)`,
  `Schatten: harte Ellipse unter dem Bildkasten`,
]);
await card(afterFile, CARD + 24, 'NACHHER', [
  `Bank z ${zOf('prop', 'props/prop-workshop-bench.png')} (Fusslinie ${floorOf('props/prop-workshop-bench.png')}), Figur z ${zOf('figure', 'cutouts/vannon-desk-guarded.png')} (${floorOf('cutouts/vannon-desk-guarded.png')})`,
  `Bank liegt vor der Figur und deckt die Beine`,
  `Schatten: weich, an der Fusslinie, Licht von rechts oben`,
]);
fs.writeFileSync(path.join(OUT, 'compare.jpg'), await sheet.encode('jpeg', 92));

const report = {
  format: 'agent-factory.depth-proof/1',
  contract: CONTRACT,
  scene: panel.id,
  width,
  height: panel.height,
  light: panel.light,
  stack: used.map((entry) => ({ role: entry.role, storeId: entry.id, z: entry.z, floor: entry.floor })),
  before: {
    rule: 'role z bands 300 / 400, no place light',
    figureZ: beforeLayers.find((layer) => layer.storeRole === 'figure')?.z ?? null,
    propZ: beforeLayers.find((layer) => layer.storeRole === 'prop')?.z ?? null,
  },
  after: {
    rule: 'z from the foot line, contact shadow from the place light',
    figureZ: layers.find((layer) => layer.storeRole === 'figure')?.z ?? null,
    propZ: layers.find((layer) => layer.storeRole === 'prop')?.z ?? null,
  },
  changedPixels: changed,
  changedBox: changed ? { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 } : null,
  files: { before: path.relative(ROOT, beforeFile), after: path.relative(ROOT, afterFile), compare: path.relative(ROOT, path.join(OUT, 'compare.jpg')) },
};
fs.writeFileSync(path.join(OUT, 'report.json'), `${JSON.stringify(report, null, 2)}\n`);

console.log(`Vorher: Bank z 300, Figur z 400 -> Figur malt über die Bank`);
console.log(`Nachher: Bank z ${zOf('prop', 'props/prop-workshop-bench.png')} (Fusslinie ${floorOf('props/prop-workshop-bench.png')}), Figur z ${zOf('figure', 'cutouts/vannon-desk-guarded.png')} (Fusslinie ${floorOf('cutouts/vannon-desk-guarded.png')}) -> Bank deckt die Beine`);
console.log(`geänderte Pixel: ${changed} (${(changed / (width * panel.height) * 100).toFixed(1)} %), Kasten ${changed ? `${x0},${y0} ${x1 - x0 + 1}x${y1 - y0 + 1}` : '—'}`);
console.log(`Bilder: ${path.relative(ROOT, beforeFile)}, ${path.relative(ROOT, afterFile)}, ${path.relative(ROOT, path.join(OUT, 'compare.jpg'))}`);
