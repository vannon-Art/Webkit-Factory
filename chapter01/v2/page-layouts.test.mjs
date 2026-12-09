import test from 'node:test';
import assert from 'node:assert/strict';
import { PAGE_LAYOUTS, PAGE_LAYOUT_IDS, pageLayout, LAYOUT_LIMITS } from './page-layouts.mjs';

const EPS = 0.0002;
const inside = (cell) => cell.x >= -EPS && cell.y >= -EPS && cell.x + cell.w <= 1 + EPS && cell.y + cell.h <= 1 + EPS;

// Normalized overlap and gaps on the real axes. A pair that shares a vertical
// band is side by side; a pair that shares a horizontal band is stacked.
const xOverlap = (a, b) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
const yOverlap = (a, b) => Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
const gap = (a, b) => Math.max(a.x + a.w, b.x + b.w) - Math.min(a.x, b.x) - 0 - (Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));

const horizontalGap = (a, b) => (a.x + a.w <= b.x ? b.x - (a.x + a.w) : b.x + b.w <= a.x ? a.x - (b.x + b.w) : -1);
const verticalGap = (a, b) => (a.y + a.h <= b.y ? b.y - (a.y + a.h) : b.y + b.h <= a.y ? a.y - (b.y + b.h) : -1);

test('there are exactly 20 layouts with unique ids', () => {
  assert.equal(PAGE_LAYOUTS.length, 20);
  assert.equal(new Set(PAGE_LAYOUT_IDS).size, 20);
});

test('every layout is a legal page: 1 splash or 3–6 panels inside the margins', () => {
  const m = LAYOUT_LIMITS.margin;
  for (const layout of PAGE_LAYOUTS) {
    if (layout.kind === 'splash') {
      assert.equal(layout.cells.length, 1, `${layout.id}: splash braucht eine Zelle`);
      assert.deepEqual(layout.cells[0], { x: 0, y: 0, w: 1, h: 1 }, `${layout.id}: splash muss die Seite füllen`);
      continue;
    }
    assert.ok(layout.cells.length >= LAYOUT_LIMITS.minCells, `${layout.id}: zu wenige Panels`);
    assert.ok(layout.cells.length <= LAYOUT_LIMITS.maxCells, `${layout.id}: zu viele Panels`);
    for (const cell of layout.cells) {
      assert.ok(inside(cell), `${layout.id}: Zelle ${JSON.stringify(cell)} verlässt die Seite`);
      assert.ok(cell.x >= m - EPS && cell.y >= m - EPS, `${layout.id}: Zelle ${JSON.stringify(cell)} liegt im Beschnitt`);
      assert.ok(cell.x + cell.w <= 1 - m + EPS && cell.y + cell.h <= 1 - m + EPS, `${layout.id}: Zelle ${JSON.stringify(cell)} verlässt den Satzspiegel`);
      assert.ok(cell.w > 0.1 && cell.h > 0.06, `${layout.id}: Zelle zu klein ${JSON.stringify(cell)}`);
    }
  }
});

test('no two panels of a layout overlap', () => {
  for (const layout of PAGE_LAYOUTS.filter((entry) => entry.kind === 'strip')) {
    for (let i = 0; i < layout.cells.length; i += 1) {
      for (let j = i + 1; j < layout.cells.length; j += 1) {
        assert.ok(xOverlap(layout.cells[i], layout.cells[j]) <= EPS || yOverlap(layout.cells[i], layout.cells[j]) <= EPS,
          `${layout.id}: Panel ${i + 1} und ${j + 1} überlappen`);
      }
    }
  }
});

test('neighbours keep the real gutter on the axis that separates them', () => {
  const g = LAYOUT_LIMITS.gutter;
  for (const layout of PAGE_LAYOUTS.filter((entry) => entry.kind === 'strip')) {
    for (let i = 0; i < layout.cells.length; i += 1) {
      for (let j = i + 1; j < layout.cells.length; j += 1) {
        const a = layout.cells[i];
        const b = layout.cells[j];
        const sharesRow = yOverlap(a, b) > EPS; // side by side
        const sharesColumn = xOverlap(a, b) > EPS; // stacked
        if (sharesRow && !sharesColumn) {
          const d = horizontalGap(a, b);
          assert.ok(d >= g - EPS, `${layout.id}: Abstand ${i + 1}/${j + 1} ist ${d.toFixed(4)}, erwartet ${g}`);
        }
        if (sharesColumn && !sharesRow) {
          const d = verticalGap(a, b);
          assert.ok(d >= g - EPS, `${layout.id}: Abstand ${i + 1}/${j + 1} ist ${d.toFixed(4)}, erwartet ${g}`);
        }
      }
    }
  }
});

test('a page is made of inside cells only: no cell touches the page edge', () => {
  for (const layout of PAGE_LAYOUTS.filter((entry) => entry.kind === 'strip')) {
    for (const cell of layout.cells) {
      assert.ok(cell.x > 0 && cell.y > 0, `${layout.id}: Zelle am Rand ${JSON.stringify(cell)}`);
      assert.ok(cell.x + cell.w < 1 && cell.y + cell.h < 1, `${layout.id}: Zelle am Rand ${JSON.stringify(cell)}`);
    }
  }
});

test('weights reshape a layout without changing its panel count', () => {
  const base = pageLayout('three-stack');
  const shaped = pageLayout('three-stack', { weights: [0.4, 0.4, 0.2] });
  assert.equal(shaped.length, base.length);
  assert.ok(shaped[2].h < shaped[0].h);
  assert.equal(shaped[0].w, base[0].w);
  assert.ok(Math.abs(shaped[2].y + shaped[2].h - (base[2].y + base[2].h)) < 0.0002, 'die Seite endet an derselben Kante');
});

test('a fixed grid refuses weights and an unknown id throws', () => {
  assert.equal(pageLayout('splash-silhouette').length, 1);
  assert.throws(() => pageLayout('splash-silhouette', { weights: [1, 1] }), /nimmt keine Gewichte/);
  assert.throws(() => pageLayout('staircase', { weights: [1, 2] }), /nimmt keine Gewichte/);
  assert.throws(() => pageLayout('nope'), /unbekanntes Layout/);
  assert.throws(() => pageLayout('four-grid', { weights: [1] }), /braucht 2/);
});

test('margin and gutter come from the library, not from the caller', () => {
  assert.throws(() => pageLayout('three-stack', { margin: 0.1 }), /nimmt keine Optionen/);
});

test('the torn layouts name a break with a seed, so the tear is reproducible', () => {
  const torn = PAGE_LAYOUTS.filter((layout) => layout.break);
  assert.ok(torn.length >= 3);
  for (const layout of torn) {
    assert.ok(['y', 'x', 'corner'].includes(layout.break.axis), `${layout.id}: unbekannte Riss-Achse`);
    assert.ok(Number.isInteger(layout.break.seed), `${layout.id}: Riss ohne Seed`);
  }
});

test('every layout states what it is for', () => {
  for (const layout of PAGE_LAYOUTS) {
    assert.ok(layout.name.length > 2, `${layout.id}: kein Name`);
    assert.ok(layout.intent.length > 20, `${layout.id}: kein Zweck`);
  }
});
