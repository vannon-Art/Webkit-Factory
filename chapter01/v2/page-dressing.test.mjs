import test from 'node:test';
import assert from 'node:assert/strict';
import { dressPanel, drawShade, drawTornDivider, pageDressing, tearPoints } from './page-dressing.mjs';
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
  const band = pageDressing({ cells: spec.cells, break: spec.break }, { width: 1080, height: 1600 }).band;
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
  const band = pageDressing({ cells: spec.cells, break: spec.break }, { width: 1080, height: 1600 }).band;
  assert.ok(band, 'Band vorhanden');
  assert.equal(band.y + band.h / 2, spec.break.at);
  assert.ok(near(band.h, 0.03, 0.0001));
});

test('the band matches the declared gap on every torn layout', () => {
  for (const id of ['split-torn', 'splash-torn']) {
    const spec = pageLayoutSpec(id);
    const band = pageDressing({ cells: spec.cells, break: spec.break }, { width: 1080, height: 1600 }).band;
    assert.ok(near(band.h, spec.break.gap, 1e-9), `${id}: Band ${band.h} statt ${spec.break.gap}`);
  }
});

test('dressPanel injects shade below and silhouette above a plate', () => {
  const panel = dressPanel({
    id: 'T', overlay: 'silhouette', shade: 0.4, overlayVariant: 'x',
    overlayRect: { x: 0.4, y: 0.1, w: 0.4, h: 0.8 }, overlayAnchor: 'top',
    cells: [{ rect: { x: 0, y: 0, w: 1, h: 1 }, layers: [{ id: 'plate', type: 'cutout', z: 10 }] }],
  });
  const layers = panel.cells[0].layers;
  assert.equal(layers.length, 3);
  assert.equal(layers[1].type, 'shade');
  assert.equal(layers[1].alpha, 0.4);
  assert.equal(layers[2].type, 'silhouette');
  assert.ok(layers[2].z > 10, 'Silhouette liegt über der Platte');
  assert.equal(layers[2].opacity, 0.94);
});

test('dressPanel refuses an unknown overlay and a multi-cell page', () => {
  assert.throws(() => dressPanel({ overlay: 'bloom' }), /unbekanntes Overlay/);
  const rect = { x: 0.4, y: 0.1, w: 0.4, h: 0.8 };
  assert.throws(
    () => dressPanel({ overlay: 'silhouette', shade: 0.3, overlayVariant: 'x', overlayRect: rect, cells: [{}, {}] }),
    /einer vollen Seite/,
  );
  assert.throws(
    () => dressPanel({ overlay: 'silhouette', overlayVariant: 'x', cells: [{}] }),
    /overlayRect fehlt/,
  );
});

test('every stroke of the tear stays inside the band', () => {
  const path = [];
  const rects = [];
  const ctx = {
    save() {}, restore() {}, beginPath() {}, closePath() {}, fill() {}, stroke() {},
    rect() {}, clip() {},
    moveTo(x, y) { path.push([x, y]); },
    lineTo(x, y) { path.push([x, y]); },
    fillRect(x, y, w, h) { rects.push([x, y, w, h]); },
    createLinearGradient() { return { addColorStop() {} }; },
    set fillStyle(v) {}, set strokeStyle(v) {}, set lineWidth(v) {},
  };
  for (const seed of [5, 41, 'A2']) {
    path.length = 0;
    drawTornDivider(ctx, { x: 0, y: 200, w: 1080, h: 48, seed });
    assert.ok(path.length > 40, `Seed ${seed}: Pfade gezeichnet`);
    for (const [px, py] of path) {
      assert.ok(px >= 0 && px <= 1080, `x ${px} verlässt das Band`);
      assert.ok(py >= 200 && py <= 248, `y ${py} verlässt das Band`);
    }
  }
  assert.equal(rects.length, 3, 'ein Void-Fill pro Seed');
  for (const rect of rects) assert.deepEqual(rect, [0, 200, 1080, 48]);
});

test('pageDressing turns a parsed break into band and pixels', () => {
  const spec = pageLayoutSpec('split-torn');
  const dressing = pageDressing({ cells: spec.cells, break: spec.break }, { width: 1080, height: 1600 });
  assert.equal(dressing.axis, 'y');
  assert.equal(dressing.seed, spec.break.seed);
  assert.ok(near(dressing.band.h, 0.03, 1e-9));
  assert.ok(near(dressing.rect.y, dressing.band.y * 1600, 1e-9));
  assert.ok(near(dressing.rect.h, 48, 1e-9));
  assert.ok(near(dressing.rect.w, 1080, 1e-9));
});

test('a gap the cells do not hold is an error, not a silent move', () => {
  const cells = [{ x: 0, y: 0, w: 1, h: 0.4 }, { x: 0, y: 0.412, w: 1, h: 0.588 }];
  assert.throws(
    () => pageDressing({ cells, break: { axis: 'y', at: 0.406, gap: 0.03, seed: 1 } }, { width: 1080, height: 1600 }),
    /Gap/,
  );
});

test('a gap below the old floor is still a mismatch', () => {
  const cells = [{ x: 0, y: 0, w: 1, h: 0.4 }, { x: 0, y: 0.404, w: 1, h: 0.596 }];
  assert.throws(
    () => pageDressing({ cells, break: { axis: 'y', at: 0.402, gap: 0.03, seed: 1 } }, { width: 1080, height: 1600 }),
    /Gap/,
  );
  const thin = pageDressing({ cells, break: { axis: 'y', at: 0.402, gap: 0.004, seed: 1 } }, { width: 1080, height: 1600 });
  assert.ok(near(thin.band.h, 0.004, 1e-9), 'ein passender dünner Gap wird gezeichnet');
});

test('a page without a break has no dressing', () => {
  assert.equal(pageDressing({ cells: [] }, { width: 1080, height: 1600 }), null);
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
