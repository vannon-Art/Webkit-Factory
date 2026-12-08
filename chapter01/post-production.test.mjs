import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { applyPolish, compareImages, normalizeSettings, sha256 } from './post-production.mjs';

const svg = (width, height) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
  <rect width="100%" height="100%" fill="#101820"/>
  <rect x="24" y="36" width="${width - 48}" height="18" fill="#ff9d2e"/>
  <rect x="24" y="90" width="${Math.round(width * 0.62)}" height="52" fill="#f4efe3"/>
  <rect x="24" y="180" width="${Math.round(width * 0.8)}" height="7" fill="#38bdf8"/>
</svg>`);

async function syntheticPage(width = 240, height = 360) {
  return sharp({ create: { width, height, channels: 3, background: '#101820' } })
    .composite([{ input: svg(width, height) }])
    .png()
    .toBuffer();
}

test('normalizeSettings rejects out-of-range finish values', () => {
  assert.throws(() => normalizeSettings({ vignette: 0.9 }), /vignette/);
  assert.throws(() => normalizeSettings({ grade: { contrast: 2 } }), /contrast/);
  assert.throws(() => normalizeSettings({ jpeg: { quality: 10 } }), /quality/);
});

test('applyPolish preserves dimensions and changes pixels', async () => {
  const input = await syntheticPage();
  const sourceHash = sha256(input);
  const result = await applyPolish(input, { pageId: 'T-01', sourceHash });
  const meta = await sharp(result.buffer).metadata();
  assert.equal(meta.format, 'jpeg');
  assert.equal(meta.width, 240);
  assert.equal(meta.height, 360);
  assert.notEqual(sha256(result.buffer), sourceHash);

  const metrics = await compareImages(input, result.buffer);
  assert.equal(metrics.width, 240);
  assert.equal(metrics.height, 360);
  assert.ok(metrics.changedPixels > 0);
  assert.ok(metrics.meanAbsDiff > 0);
  assert.ok(metrics.maxDelta > 0);
  assert.equal(sha256(input), sourceHash);
});

test('applyPolish is deterministic for the same source and page id', async () => {
  const input = await syntheticPage(180, 270);
  const sourceHash = sha256(input);
  const first = await applyPolish(input, { pageId: 'T-02', sourceHash });
  const second = await applyPolish(input, { pageId: 'T-02', sourceHash });
  assert.equal(sha256(first.buffer), sha256(second.buffer));
});

test('applyPolish uses a different grain seed for a different page id', async () => {
  const input = await syntheticPage(180, 270);
  const sourceHash = sha256(input);
  const first = await applyPolish(input, { pageId: 'T-03', sourceHash });
  const second = await applyPolish(input, { pageId: 'T-04', sourceHash });
  assert.notEqual(sha256(first.buffer), sha256(second.buffer));
});
