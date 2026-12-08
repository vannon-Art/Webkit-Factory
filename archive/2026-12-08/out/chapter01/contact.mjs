import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
const dir = 'out/chapter01/pages';
const files = fs.readdirSync(dir).filter(f => f.endsWith('.jpg')).sort();
const cols = 6, cellW = 178, cellH = 300, gap = 8, labelH = 24;
const rows = Math.ceil(files.length / cols);
const composites = [];
for (let i = 0; i < files.length; i++) {
  const f = files[i];
  const fit = await sharp(path.join(dir, f)).resize(cellW, cellH, { fit: 'contain', background: '#10151d' }).jpeg().toBuffer();
  const x = (i % cols) * (cellW + gap), y = Math.floor(i / cols) * (cellH + labelH + gap);
  composites.push({ input: fit, left: x, top: y });
  const label = f.replace(/^\d+-/, '').replace('.jpg','').toUpperCase();
  const svg = Buffer.from(`<svg width="${cellW}" height="${labelH}"><rect width="100%" height="100%" fill="#0a0e14"/><text x="4" y="16" font-family="monospace" font-size="13" fill="#9fb0c8">${label}</text></svg>`);
  composites.push({ input: svg, left: x, top: y + cellH });
}
const width = cols * cellW + (cols - 1) * gap;
const height = rows * (cellH + labelH + gap);
await sharp({ create: { width, height, channels: 3, background: '#05080d' } }).composite(composites).jpeg({ quality: 88 }).toFile('out/chapter01/contact-sheet.jpg');
console.log('contact sheet', width, height, files.length);
console.log(await sharp('out/chapter01/pages/00-c01.jpg').metadata());
