// The measurement module, tested on synthetic pixels. No store, no canvas, no
// network: a bug here would turn a wrong page into a green report.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  darkComponents, alphaBox, floorLine, mapBox, boxDelta, coverage,
  glassMaskToPage, closestToExt, bestShift, placeholderTintShare, maskOverlap,
} from './page-measure.mjs';

const buffer = (width, height, fill) => {
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i += 1) {
    data[i * 4] = fill[0];
    data[i * 4 + 1] = fill[1];
    data[i * 4 + 2] = fill[2];
    data[i * 4 + 3] = fill[3];
  }
  return data;
};
const paint = (data, width, x0, y0, x1, y1, rgba) => {
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const i = (y * width + x) * 4;
      data[i] = rgba[0]; data[i + 1] = rgba[1]; data[i + 2] = rgba[2]; data[i + 3] = rgba[3];
    }
  }
};

test('darkComponents finds the window pane and leaves the wall out', () => {
  const width = 40;
  const height = 40;
  const data = buffer(width, height, [90, 100, 90, 255]);
  paint(data, width, 10, 12, 19, 25, [20, 20, 20, 255]);
  const result = darkComponents({ data, width, height, channels: 4, threshold: 50, region: { x: 0, y: 0, w: 1, h: 1 }, minArea: 20 });
  assert.deepEqual(result.bbox, { x0: 10, y0: 12, x1: 19, y1: 25, w: 10, h: 14 });
  assert.equal(result.pixels, 140);
});

test('darkComponents drops blobs below the minimum area', () => {
  const width = 20;
  const height = 20;
  const data = buffer(width, height, [120, 120, 120, 255]);
  paint(data, width, 2, 2, 3, 3, [0, 0, 0, 255]);
  const result = darkComponents({ data, width, height, channels: 4, threshold: 50, region: { x: 0, y: 0, w: 1, h: 1 }, minArea: 100 });
  assert.equal(result.bbox, null);
  assert.deepEqual(result.components, []);
});

test('alphaBox reports the drawn pixels, not the whole canvas', () => {
  const width = 20;
  const height = 20;
  const data = buffer(width, height, [0, 0, 0, 0]);
  paint(data, width, 5, 5, 9, 17, [255, 0, 0, 255]);
  const box = alphaBox({ data, width, height, channels: 4 });
  assert.deepEqual(box.bbox, { x0: 5, y0: 5, x1: 9, y1: 17, w: 5, h: 13 });
  assert.equal(box.bottom.y, 17);
  assert.equal(box.bottom.rows, 5);
});

test('floorLine finds the strongest horizontal step, and says how weak it is', () => {
  const width = 20;
  const height = 20;
  const data = buffer(width, height, [40, 40, 40, 255]);
  paint(data, width, 0, 10, 19, 19, [200, 200, 200, 255]);
  const line = floorLine({ data, width, height, channels: 4, xFrom: 0, xTo: 19, yFrom: 4, yTo: 18, radius: 1 });
  // The step is between row 9 and row 10; either side names the edge.
  assert.ok([9, 10].includes(line.y), `edge row ${line.y}`);
  assert.ok(line.strength > 100, `strength ${line.strength}`);
  assert.ok(line.median < line.strength);
});

test('mapBox maps a source box through a rect and reports the axis scales', () => {
  const box = mapBox({ x0: 53, y0: 56, x1: 274, y1: 774, w: 222, h: 719 }, 328, 840, { x: 0.5, y: 0.25, w: 0.5, h: 0.5 }, 1000, 1000);
  const scaleX = 500 / 328;
  const scaleY = 500 / 840;
  assert.equal(box.scaleX, Math.round(scaleX * 10000) / 10000);
  assert.equal(box.scaleY, Math.round(scaleY * 10000) / 10000);
  assert.equal(box.x0, Math.round(500 + 53 * scaleX));
  assert.equal(box.y0, Math.round(250 + 56 * scaleY));
  assert.equal(box.w, Math.round(222 * scaleX));
  assert.equal(box.anisotropy, Math.round((scaleX / scaleY) * 100) / 100);
});

test('boxDelta and coverage count in pixels, not in adjectives', () => {
  const aperture = { x0: 100, y0: 100, x1: 199, y1: 199, w: 100, h: 100 };
  const hole = { x0: 110, y0: 100, x1: 209, y1: 199, w: 100, h: 100 };
  assert.deepEqual(boxDelta(aperture, hole), {
    left: 10, top: 0, right: 10, bottom: 0, centerX: 10, centerY: 0, width: 0, height: 0,
  });
  assert.deepEqual(coverage(aperture, hole), { share: 0.9, overlapPx: 9000 });
  assert.deepEqual(coverage(aperture, { x0: 0, y0: 0, x1: 0, y1: 0, w: 1, h: 1 }).share, 0);
});

test('glassMaskToPage puts a glass pixel where the draw call puts it', () => {
  const mask = new Uint8Array(4);
  mask[0] = 1;
  const page = glassMaskToPage({ mask, srcW: 2, srcH: 2, rect: { x: 0.5, y: 0.5, w: 0.5, h: 0.5 }, pageW: 100, pageH: 100 });
  assert.equal(page[50 * 100 + 50], 1);
  assert.equal(page.reduce((sum, value) => sum + value, 0), 1);
});

test('closestToExt says which plate the hole shows', () => {
  const width = 4;
  const height = 1;
  const page = buffer(width, height, [10, 20, 30, 255]);
  const ext = buffer(width, height, [11, 21, 31, 255]);
  const room = buffer(width, height, [200, 20, 30, 255]);
  const mask = new Uint8Array([1, 1, 1, 1]);
  const result = closestToExt({ page, ext, room, mask, width, height, channels: 4 });
  assert.equal(result.pixels, 4);
  assert.equal(result.shareToExt, 1);
  assert.equal(result.meanAbsToExt, 1);
  assert.ok(result.meanAbsToRoom > 60, `room distance ${result.meanAbsToRoom}`);
});

test('bestShift names the shift that makes the hole match the plate', () => {
  const width = 12;
  const height = 12;
  const ext = buffer(width, height, [0, 0, 0, 255]);
  const page = buffer(width, height, [0, 0, 0, 255]);
  // ext(x,y) is a gradient in both axes; page(x,y) == ext(x+1, y-1), so the
  // only shift that matches is dx +1, dy -1.
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      ext[i] = x * 18; ext[i + 1] = y * 18; ext[i + 2] = 0; ext[i + 3] = 255;
      page[i] = (x + 1) * 18; page[i + 1] = (y - 1) * 18; page[i + 2] = 0; page[i + 3] = 255;
    }
  }
  const mask = new Uint8Array(width * height).fill(1);
  const result = bestShift({ page, ext, mask, width, height, channels: 4, maxShift: 3 });
  assert.deepEqual([result.best.dx, result.best.dy], [1, -1]);
  assert.equal(result.best.error, 0);
  assert.ok(result.zero.error > 0);
});

test('placeholderTintShare sees a dark magenta wash, not only a bright one', () => {
  const width = 4;
  const height = 1;
  const page = buffer(width, height, [40, 2, 32, 255]);
  paint(page, width, 0, 0, 1, 0, [120, 120, 120, 255]);
  const mask = new Uint8Array([1, 1, 1, 1]);
  const result = placeholderTintShare({ data: page, mask, width, height, channels: 4 });
  assert.equal(result.pixels, 4);
  assert.equal(result.hits, 2);
  assert.equal(result.share, 0.5);
});

test('maskOverlap counts shared pixels only', () => {
  assert.equal(maskOverlap(new Uint8Array([1, 1, 0, 0]), new Uint8Array([1, 0, 1, 0])), 1);
});
