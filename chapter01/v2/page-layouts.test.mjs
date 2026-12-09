import test from 'node:test';
import assert from 'node:assert/strict';
import { PAGE_LAYOUTS, PAGE_LAYOUT_IDS, pageLayout, LAYOUT_LIMITS } from './page-layouts.mjs';

const inside = (cell) => cell.x >= 0 && cell.y >= 0 && cell.x + cell.w <= 1.0001 && cell.y + cell.h <= 1.0001;
const overlap = (a, b) => {
  const x = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const y = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return x > 0.0002 && y > 0.0002;
};

test('there are exactly 20 layouts with unique ids', () => {
  assert.equal(PAGE_LAYOUTS.length, 20);
  assert.equal(new Set(PAGE_LAYOUT_IDS).size, 20);
});

test('every layout is a legal page: 1 splash or 3–6 panels inside the margins', () => {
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
      assert.ok(cell.w > 0.1 && cell.h > 0.06, `${layout.id}: Zelle zu klein ${JSON.stringify(cell)}`);
    }
  }
});

test('no two panels of a layout overlap', () => {
  for (const layout of PAGE_LAYOUTS.filter((entry) => entry.kind === 'strip')) {
    for (let i = 0; i < layout.cells.length; i += 1) {
      for (let j = i + 1; j < layout.cells.length; j += 1) {
        assert.equal(overlap(layout.cells[i], layout.cells[j]), false, `${layout.id}: Panel ${i + 1} und ${j + 1} überlappen`);
      }
    }
  }
});

test('a layout keeps a real gutter between neighbours', () => {
  for (const layout of PAGE_LAYOUTS.filter((entry) => entry.kind === 'strip')) {
    for (let i = 0; i < layout.cells.length; i += 1) {
      for (let j = i + 1; j < layout.cells.length; j += 1) {
        const a = layout.cells[i];
        const b = layout.cells[j];
        const gapX = Math.min(Math.abs(a.x + a.w - b.x), Math.abs(b.x + b.w - a.x));
        const gapY = Math.min(Math.abs(a.y + a.h - b.y), Math.abs(b.y + b.h - a.y));
        const touchesX = gapX < 0.0002;
        const touchesY = gapY < 0.0002;
        if (!touchesX && !touchesY) continue;
        if (touchesX) assert.ok(gapY >= LAYOUT_LIMITS.gutter - 0.0002, `${layout.id}: horizontaler Spalt zu klein`);
        if (touchesY) assert.ok(gapX >= LAYOUT_LIMITS.gutter - 0.0002, `${layout.id}: vertikaler Spalt zu klein`);
      }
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

test('a splash ignores weights and an unknown id throws', () => {
  assert.equal(pageLayout('splash-silhouette').length, 1);
  assert.throws(() => pageLayout('splash-silhouette', { weights: [1, 1] }), /volle Seite/);
  assert.throws(() => pageLayout('nope'), /unbekanntes Layout/);
  assert.throws(() => pageLayout('four-grid', { weights: [1] }), /braucht 2/);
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
