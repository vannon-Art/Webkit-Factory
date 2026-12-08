import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { createCanvas } from '@napi-rs/canvas';
import { ROOT } from './validate.mjs';

const outDir = path.resolve(ROOT, process.argv.find((a) => a.startsWith('--out='))?.slice(6) || 'out/chapter01-v2/p05');
const manifest = JSON.parse(fs.readFileSync(path.join(outDir, 'manifest.json'), 'utf8'));
const cols = 5;
const cellW = 320;
const cellH = 400;
const gap = 10;
const width = cols * cellW + (cols + 1) * gap;
const rows = Math.ceil(manifest.pages.length / cols);
const height = rows * cellH + (rows + 1) * gap;
const composites = [];
for (const [i, page] of manifest.pages.entries()) {
  const col = i % cols;
  const row = Math.floor(i / cols);
  const x = gap + col * (cellW + gap);
  const y = gap + row * (cellH + gap);
  const img = await sharp(path.join(outDir, page.file)).resize({ width: cellW, height: cellH - 28, fit: 'contain', background: '#05080f' }).jpeg({ quality: 88 }).toBuffer();
  composites.push({ input: img, left: x, top: y + 24 });
  const label = createCanvas(cellW, 24);
  const lc = label.getContext('2d');
  lc.fillStyle = '#05080f';
  lc.fillRect(0, 0, cellW, 24);
  lc.fillStyle = '#38bdf8';
  lc.font = '13px monospace';
  lc.fillText(`${page.id} · ${page.rhythm}`, 8, 17);
  composites.push({ input: label.toBuffer('image/png'), left: x, top: y });
}
const out = path.join(outDir, 'contact-sheet.jpg');
await sharp({ create: { width, height, channels: 3, background: '#05080f' } }).composite(composites).jpeg({ quality: 90 }).toFile(out);
console.log(`${path.relative(ROOT, out)} ${width}x${height}`);
