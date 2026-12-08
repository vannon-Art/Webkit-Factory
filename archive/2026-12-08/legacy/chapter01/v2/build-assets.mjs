import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { ROOT } from './hash.mjs';
import { loadCast, castAssets } from './cast.mjs';

const dir = path.join(ROOT, 'assets/chapter01/v2');
fs.mkdirSync(dir, { recursive: true });
const out = (name) => path.join(dir, name);

async function crop(input, name, left, top, width, height) {
  const meta = await sharp(path.join(ROOT, input)).metadata();
  const w = Math.min(width, meta.width - left);
  const h = Math.min(height, meta.height - top);
  await sharp(path.join(ROOT, input))
    .extract({ left, top, width: w, height: h })
    .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 8 })
    .png()
    .toFile(out(name));
  const m = await sharp(out(name)).metadata();
  console.log(`${name}: ${m.width}x${m.height} alpha=${!!m.hasAlpha}`);
}

async function feather(file, edge = 0.18) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4 + 3;
      const fx = Math.min(1, x / (w * edge), (w - 1 - x) / (w * edge));
      const fy = Math.min(1, y / (h * edge), (h - 1 - y) / (h * edge));
      data[i] = Math.round(data[i] * Math.max(0, Math.min(1, Math.min(fx, fy))));
    }
  }
  await sharp(data, { raw: { width: w, height: h, channels: 4 } }).png().toFile(file);
}

async function silhouette(input, name, color = '#05080f') {
  const { data, info } = await sharp(path.join(ROOT, input)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const rgb = color.replace('#', '');
  const r = parseInt(rgb.slice(0, 2), 16);
  const g = parseInt(rgb.slice(2, 4), 16);
  const b = parseInt(rgb.slice(4, 6), 16);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
  }
  await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toFile(out(name));
  const m = await sharp(out(name)).metadata();
  console.log(`${name}: ${m.width}x${m.height} alpha=${!!m.hasAlpha}`);
}

await crop('assets/chapter01/v2/vannon-desk-bust.png', 'vannon-face-smirk.png', 110, 0, 620, 570);
await crop('assets/chapter01/v2/vannon-street-bust.png', 'vannon-face-downcast.png', 75, 0, 620, 570);
await crop('assets/cutouts-webtoon/vannon.png', 'vannon-face-grin.png', 100, 0, 700, 650);
await crop('assets/chapter01/v2/vannon-desk-cutout.png', 'vannon-hands-desk.png', 10, 850, 440, 320);
await feather(out('vannon-hands-desk.png'), 0.2);
await silhouette('assets/chapter01/v2/vannon-desk-cutout.png', 'vannon-desk-silhouette.png');
await silhouette('assets/chapter01/v2/vannon-street-cutout.png', 'vannon-street-silhouette.png');

const library = {
  format: 'agent-factory.webtoon.asset-library/2',
  note: 'Abgeleitete Assets, freigegebene Cast-Cutouts und die wiederverwendbare Cast-Basis. Jede Datei nennt ihre Quelle.',
  referenceLock: {
    hair: 'dunkelbraun, unordentlich',
    eyes: 'Amber',
    face: 'Stoppeln',
    headphones: 'schwarz, um den Hals',
    jacket: 'braune Techwear',
  },
  assets: [
    { id: 'vannon-desk-cutout', kind: 'cutout', pose: 'sit', file: 'assets/chapter01/v2/vannon-desk-cutout.png', source: 'assets/chapter01/vannon-desk-2.jpg', use: ['library'] },
    { id: 'vannon-street-cutout', kind: 'cutout', pose: 'stand', file: 'assets/chapter01/v2/vannon-street-cutout.png', source: 'assets/chapter01/vannon-street-2.jpg', use: ['library'] },
    { id: 'vannon-desk-bust', kind: 'cutout', pose: 'sit', file: 'assets/chapter01/v2/vannon-desk-bust.png', source: 'assets/chapter01/vannon-desk-2.jpg', use: ['P00-01', 'P00-02', 'P00-04', 'P00-05', 'P00-06', 'P05-01', 'P05-02', 'P05-03', 'P05-06'] },
    { id: 'vannon-street-bust', kind: 'cutout', pose: 'stand', file: 'assets/chapter01/v2/vannon-street-bust.png', source: 'assets/chapter01/vannon-street-2.jpg', use: ['P05-10'] },
    { id: 'vannon-face-smirk', kind: 'expression', expression: 'smirk', file: 'assets/chapter01/v2/vannon-face-smirk.png', source: 'assets/chapter01/v2/vannon-desk-bust.png', use: ['P00-07'] },
    { id: 'vannon-face-downcast', kind: 'expression', expression: 'downcast', file: 'assets/chapter01/v2/vannon-face-downcast.png', source: 'assets/chapter01/v2/vannon-street-bust.png', use: ['P05-07'] },
    { id: 'vannon-face-grin', kind: 'expression', expression: 'grin', file: 'assets/chapter01/v2/vannon-face-grin.png', source: 'assets/cutouts-webtoon/vannon.png', use: ['library'] },
    { id: 'vannon-hands-desk', kind: 'hands', pose: 'hands-on-desk', file: 'assets/chapter01/v2/vannon-hands-desk.png', source: 'assets/chapter01/v2/vannon-desk-cutout.png', use: ['P05-02'] },
    { id: 'vannon-desk-silhouette', kind: 'silhouette', pose: 'sit', file: 'assets/chapter01/v2/vannon-desk-silhouette.png', source: 'assets/chapter01/v2/vannon-desk-cutout.png', use: ['P00-03', 'P05-09'] },
    { id: 'shinon-cutout', kind: 'cutout', pose: 'stand', file: 'assets/cutouts-webtoon/shinon.png', source: 'assets/cutouts-webtoon/shinon.png', use: ['P00-02', 'P00-05'] },
    { id: 'lhytaria-cutout', kind: 'cutout', pose: 'stand', file: 'assets/cutouts-webtoon/lhytaria.png', source: 'assets/cutouts-webtoon/lhytaria.png', use: ['P00-03', 'P00-05'] },
    { id: 'lillith-cutout', kind: 'cutout', pose: 'stand', file: 'assets/cutouts-webtoon/lillith.png', source: 'assets/cutouts-webtoon/lillith.png', use: ['P00-04', 'P00-05', 'P00-06'] },
    { id: 'vannon-street-silhouette', kind: 'silhouette', pose: 'stand', file: 'assets/chapter01/v2/vannon-street-silhouette.png', source: 'assets/chapter01/v2/vannon-street-cutout.png', use: ['library'] },
    { id: 'prop-sticky-note', kind: 'prop', mode: 'procedural', prop: 'note', use: ['P05-08'] },
    { id: 'prop-mug', kind: 'prop', mode: 'procedural', prop: 'mug', use: ['library'] },
    { id: 'bg-workshop-vertical', kind: 'background', file: 'assets/chapter01/workshop-vertical.jpg', source: 'assets/chapter01/workshop-vertical.jpg', use: ['P00-01', 'P05-01', 'P05-02', 'P05-04', 'P05-05', 'P05-09'] },
    { id: 'bg-workshop-wide', kind: 'background', file: 'assets/chapter01/workshop-wide.jpg', source: 'assets/chapter01/workshop-wide.jpg', use: ['P00-02', 'P00-07', 'P00-08', 'P05-03', 'P05-06', 'P05-07', 'P05-08'] },
    { id: 'bg-stairwell', kind: 'background', file: 'assets/chapter01/stairwell.jpg', source: 'assets/chapter01/stairwell.jpg', use: ['P00-09', 'P05-10'] },
    { id: 'bg-server-room', kind: 'background', file: 'assets/chapter01/server-room.jpg', source: 'assets/chapter01/server-room.jpg', use: ['P00-03'] },
    { id: 'bg-backstreet', kind: 'background', file: 'assets/chapter01/backstreet.jpg', source: 'assets/chapter01/backstreet.jpg', use: ['P00-04', 'P00-06'] },
    { id: 'bg-city-normal', kind: 'background', file: 'assets/chapter01/city-normal.jpg', source: 'assets/chapter01/city-normal.jpg', use: ['P00-05', 'P00-10'] },
  ],
};

// The cast catalog is the reusable basis. Keep its variants in the same
// library so scene validation, QA and future scenes share one registry.
const cast = loadCast();
library.cast = {
  format: cast.format,
  catalog: 'assets/chapter01/v2/cast/cast.json',
  characters: cast.characters.map((character) => ({
    id: character.id,
    name: character.name,
    role: character.role,
    variants: character.variants.map((variant) => variant.id),
  })),
  referenceLock: cast.referenceLock,
  generation: cast.generation,
};
for (const asset of castAssets(cast)) library.assets.push(asset);

// Derive usage from the actual scene layers instead of maintaining a second,
// stale hand-written list. This keeps the cast registry honest for new scenes.
const usage = new Map();
for (const sceneName of ['scene-intro.json', 'scene-p05.json']) {
  const scene = JSON.parse(fs.readFileSync(path.join(ROOT, 'chapter01/v2', sceneName), 'utf8'));
  for (const panel of scene.panels || []) {
    for (const layer of panel.layers || []) {
      if (!layer.src) continue;
      if (!usage.has(layer.src)) usage.set(layer.src, new Set());
      usage.get(layer.src).add(panel.id);
    }
  }
}
for (const asset of library.assets) {
  if (asset.file) asset.use = [...(usage.get(asset.file) || [])].sort();
}

fs.writeFileSync(path.join(dir, 'library.json'), JSON.stringify(library, null, 2));
console.log('library.json written');
