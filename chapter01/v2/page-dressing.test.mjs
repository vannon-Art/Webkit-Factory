import test from 'node:test';
import assert from 'node:assert/strict';
import { drawShade, drawTornDivider, tearBand, tearPoints } from './page-dressing.mjs';
import { pageLayoutSpec } from './page-layouts.mjs';

const near = (a, b, eps = 0.0001) => Math.abs(a - b) <= eps;

test('the same seed draws the same tear, a different seed does not', () => {
  const a = tearPoints({ x: 10, y: 50, w: 400, seed: 11 });
  const b = tearPoints({ x: 10, y: 50, w: 400, seed: 11 });
  const c = tearPoints({ x: 10, y: 50, w: 400, seed: 12 });
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
});

test('a tear spans its width and stays inside its band', () => {
  const points = tearPoints({ x: 0, y: 100, w: 1080, seed: 7, jitter: 10 });
  assert.equal(points[0].x, 0);
  assert.equal(points.at(-1).x, 1080);
  for (const point of points) {
    assert.ok(point.y >= 90 && point.y <= 110, `Punkt ${point.y} verlässt das Band`);
  }
});

test('the torn layout leaves a 0.03 gap and the tear sits in it', () => {
  const spec = pageLayoutSpec('split-torn');
  const band = tearBand(spec.cells, spec.break);
  assert.ok(band, 'Band gefunden');
  assert.ok(near(band.h, 0.03, 0.001), `Bandhöhe ${band.h}`);
  assert.ok(near(band.y + band.h / 2, spec.break.at, 0.02), 'Band liegt am Riss');
  for (const cell of spec.cells) {
    const intersects = cell.y < band.y + band.h && cell.y + cell.h > band.y;
    assert.equal(intersects, false, `Zelle ${JSON.stringify(cell)} liegt im Riss`);
  }
});

test('a splash tear falls back to the named line', () => {
  const spec = pageLayoutSpec('splash-torn');
  const band = tearBand(spec.cells, spec.break);
  assert.ok(band, 'Band vorhanden');
  assert.equal(band.y + band.h / 2, spec.break.at);
  assert.ok(near(band.h, 0.03, 0.0001));
});

test('a corner tear has no band', () => {
  assert.equal(tearBand(pageLayoutSpec('torn-corner').cells, { axis: 'corner', at: 0.18 }), null);
});

test('drawTornDivider paints only inside the band', () => {
  const calls = [];
  const ctx = {
    save() {}, restore() {},
    fillRect(x, y, w, h) { calls.push({ x, y, w, h }); },
    createLinearGradient() { return { addColorStop() {} }; },
    beginPath() {}, moveTo() {}, lineTo() {}, stroke() {},
    set fillStyle(v) {}, set strokeStyle(v) {}, set lineWidth(v) {},
  };
  drawTornDivider(ctx, { x: 0, y: 200, w: 1080, h: 48, seed: 5, width: 1080 });
  assert.ok(calls.length >= 2);
  for (const rect of calls) {
    assert.equal(rect.x, 0);
    assert.equal(rect.y, 200);
    assert.equal(rect.w, 1080);
    assert.equal(rect.h, 48);
  }
});

test('the shade stays between clear and black', () => {
  const alphas = [];
  const ctx = {
    save() {}, restore() {},
    set fillStyle(v) { alphas.push(v); },
    fillRect() {},
  };
  drawShade(ctx, { x: 0, y: 0, w: 10, h: 10 }, 0.45);
  drawShade(ctx, { x: 0, y: 0, w: 10, h: 10 }, 9);
  drawShade(ctx, { x: 0, y: 0, w: 10, h: 10 }, -3);
  assert.equal(alphas[0], 'rgba(4,6,12,0.45)');
  assert.equal(alphas[1], 'rgba(4,6,12,0.92)');
  assert.equal(alphas.length, 2, 'Alpha 0 malt nichts');
});
