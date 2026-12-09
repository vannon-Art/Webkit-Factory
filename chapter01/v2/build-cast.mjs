// Validate the cast basis and render a human-readable variant contact sheet.
// Regenerate raw images outside this script; this script is the gate for the
// catalog, the alpha cutouts and the reusable variant matrix.
import fs from 'node:fs';
import path from 'node:path';
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas';
import { CHAPTER, ROOT, abs } from '../../chapter.config.mjs';
import { CAST_PATH, loadCast, validateCast } from './cast.mjs';
import { validateCastMatrix } from './cast-matrix.mjs';

// @napi-rs/canvas has no default fonts in this environment; register the
// repository fonts explicitly so labels are part of the artifact, not blank.
GlobalFonts.registerFromPath(path.join(ROOT, 'assets/fonts/Barlow-Regular.ttf'), 'Barlow');
GlobalFonts.registerFromPath(path.join(ROOT, 'assets/fonts/Barlow-SemiBold.ttf'), 'Barlow SemiBold');
GlobalFonts.registerFromPath(path.join(ROOT, 'assets/fonts/CourierPrime.ttf'), 'Courier Prime');

const checkOnly = process.argv.includes('--check');
const cast = loadCast();
const result = await validateCastMatrix(cast);
for (const warning of result.warnings) console.warn(`WARN ${warning}`);
if (!result.ok) {
  for (const error of result.errors) console.error(`FAIL ${error}`);
  process.exit(1);
}
console.log(`cast valid: ${result.metrics.characters} characters, ${result.metrics.variants} variants (${JSON.stringify(result.metrics.perCharacter)})`);
if (checkOnly) process.exit(0);

const columns = 3;
const rows = cast.characters.length;
const labelW = 150;
const cellW = 260;
const cellH = 360;
const gap = 16;
const header = 88;
const width = labelW + columns * cellW + (columns + 1) * gap;
const height = header + rows * cellH + (rows + 1) * gap;
const canvas = createCanvas(width, height);
const ctx = canvas.getContext('2d');
ctx.fillStyle = '#080d15';
ctx.fillRect(0, 0, width, height);
ctx.fillStyle = '#f4efe3';
ctx.font = '24px "Barlow SemiBold"';
ctx.fillText(`CAST BASIS / ${cast.characters.length} FIGUREN × ${cast.matrix.slots.length} SLOTS`, gap, 38);
ctx.fillStyle = '#7dd3fc';
ctx.font = '13px "Courier Prime"';
ctx.fillText('cutouts · transparent · 1080px webtoon scale', gap, 56);
for (let col = 0; col < columns; col += 1) {
  ctx.fillStyle = '#ff9d2e';
  ctx.font = '13px "Courier Prime"';
  ctx.fillText(String(cast.matrix.slots[col] || `SLOT ${col + 1}`).toUpperCase(), labelW + gap + col * (cellW + gap), 80);
}
for (const [row, character] of cast.characters.entries()) {
  const y = header + gap + row * (cellH + gap);
  ctx.fillStyle = '#101b2a';
  ctx.fillRect(gap, y, width - gap * 2, cellH);
  ctx.fillStyle = '#f4efe3';
  ctx.font = '20px "Barlow SemiBold"';
  ctx.fillText(character.name || character.id, gap + 14, y + 34);
  ctx.fillStyle = 'rgba(244,239,227,0.62)';
  ctx.font = '12px "Courier Prime"';
  ctx.fillText(character.role || '', gap + 14, y + 56, labelW - 28);
  ctx.fillText(`${character.variants.length} Slots`, gap + 14, y + 78);
  for (const [col, variant] of character.variants.entries()) {
    const x = labelW + gap + col * (cellW + gap);
    const image = await loadImage(path.join(ROOT, variant.file));
    const boxW = cellW - 28;
    const boxH = cellH - 92;
    const scale = Math.min(boxW / image.width, boxH / image.height);
    const dw = image.width * scale;
    const dh = image.height * scale;
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.fillRect(x + 8, y + 8, cellW - 16, cellH - 16);
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 18;
    ctx.drawImage(image, x + 14 + (boxW - dw) / 2, y + 18 + (boxH - dh) / 2, dw, dh);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '12px "Courier Prime"';
    ctx.fillText(variant.id, x + 14, y + cellH - 40, cellW - 28);
    ctx.fillStyle = 'rgba(244,239,227,0.75)';
    ctx.font = '11px "Courier Prime"';
    ctx.fillText(`${variant.slot} · ${variant.pose} · ${variant.emotion}`, x + 14, y + cellH - 22, cellW - 28);
  }
}
const target = abs(CHAPTER.cast.contactSheet);
fs.writeFileSync(target, canvas.toBuffer('image/jpeg', 90));
console.log(`contact sheet: ${path.relative(ROOT, target)}`);
