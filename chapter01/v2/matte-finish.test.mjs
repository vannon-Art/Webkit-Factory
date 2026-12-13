import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import sharp from 'sharp';
import { CHAPTER, abs } from '../../chapter.config.mjs';
import { finishCutout, matteSha256 } from './matte-finish.mjs';

function syntheticCutout(width = 48, height = 48) {
  const data = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      if (x >= 16 && x <= 31 && y >= 16 && y <= 31) {
        data[i] = 190; data[i + 1] = 20; data[i + 2] = 20; data[i + 3] = 255;
      } else if (x >= 15 && x <= 32 && y >= 15 && y <= 32) {
        data[i] = 255; data[i + 1] = 255; data[i + 2] = 255; data[i + 3] = 160;
      }
    }
  }
  return { data, width, height };
}

test('matte finish keeps alpha and dimensions, removes the bright fringe', async () => {
  const input = syntheticCutout();
  const source = await sharp(input.data, { raw: { width: input.width, height: input.height, channels: 4 } }).png().toBuffer();
  const result = await finishCutout(source);
  const meta = await sharp(result.buffer).metadata();
  assert.equal(meta.width, input.width);
  assert.equal(meta.height, input.height);
  assert.equal(result.stats.alphaUnchanged, true);
  assert.equal(result.stats.alphaHashBefore, result.stats.alphaHashAfter);
  assert.ok(result.stats.changedPixels > 0);
  assert.ok(result.stats.ratioAfter < 0.01, `ratioAfter=${result.stats.ratioAfter}`);
  assert.ok(result.stats.ratioBefore > result.stats.ratioAfter);

  const raw = await sharp(result.buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const center = (24 * input.width + 24) * 4;
  assert.deepEqual([...raw.data.subarray(center, center + 3)], [190, 20, 20]);
  const ring = (15 * input.width + 24) * 4;
  assert.deepEqual([...raw.data.subarray(ring, ring + 3)], [190, 20, 20]);
});

test('matte finish is deterministic for the same input', async () => {
  const input = syntheticCutout(40, 40);
  const source = await sharp(input.data, { raw: { width: 40, height: 40, channels: 4 } }).png().toBuffer();
  const first = await finishCutout(source);
  const second = await finishCutout(source);
  assert.equal(first.stats.outputHash, second.stats.outputHash);
  assert.equal(matteSha256(first.buffer), first.stats.outputHash);
});

test('the cutout the repo still holds has no bright fringe and keeps alpha', async () => {
  // The migrated cutouts live in the store and are read through the catalog.
  // This test stays offline on purpose: it uses the one cutout the repo keeps.
  const file = abs(`${CHAPTER.cast.cutouts}${CHAPTER.store.localCutouts[0]}.png`);
  const source = fs.readFileSync(file);
  const before = matteSha256(source);
  const result = await finishCutout(source);
  assert.equal(result.stats.sourceHash, before);
  assert.equal(matteSha256(source), before, 'source file must stay unchanged');
  assert.equal(result.stats.alphaUnchanged, true);
  assert.ok(result.stats.width > 600 && result.stats.height > 1000);
  assert.ok(result.stats.ratioBefore > 0.1, `ratioBefore=${result.stats.ratioBefore}`);
  assert.ok(result.stats.ratioAfter < 0.01, `ratioAfter=${result.stats.ratioAfter}`);
});
