import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { loadCast } from './cast.mjs';
import { summarizeUsage } from './usage.mjs';
import { validateQuality } from './quality-gate.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..');
// Finish thresholds are production truth. Usage caps are fixed here on purpose:
// this test proves the rule, so it must not move when the chapter adds panels.
const production = JSON.parse(fs.readFileSync(path.join(ROOT, 'chapter01/quality-budget.json'), 'utf8'));
const budget = {
  ...production,
  usage: {
    maxPlacementsPerPage: 2,
    scenes: {
      artwork: { maxPlacements: 2, minUniqueVariants: 2, maxVariantShare: 0.5, maxMirroredPlacements: 0, variantCaps: { 'lillith-challenge': 1, 'vannon-stand-wary': 1 } },
      action: { maxPlacements: 7, minUniqueVariants: 5, maxVariantShare: 0.5, maxMirroredPlacements: 0, variantCaps: { 'lillith-challenge': 3, 'vannon-stand-wary': 2, 'vannon-close-defensive': 1, 'lillith-close-amused': 1, 'vannon-desk-guarded': 1, 'lillith-lean-smirk': 1 } },
      dialogue: { maxPlacements: 2, minUniqueVariants: 2, maxVariantShare: 0.5, maxMirroredPlacements: 0, variantCaps: { 'lillith-close-amused': 1, 'vannon-close-defensive': 1 } },
    },
    targets: {
      artwork: { maxVariantShare: 0.5 },
      // A target the fixture misses on purpose: targets warn, they do not fail.
      action: { maxVariantShare: 0.25, variantCaps: { 'lillith-challenge': 1 } },
      dialogue: { maxVariantShare: 0.5 },
    },
  },
};
const cast = loadCast();
const lillith = 'assets/chapter01/v2/cast/cutouts/lillith-challenge.png';
const lillithClose = 'assets/chapter01/v2/cast/cutouts/lillith-close-amused.png';
const lillithLean = 'assets/chapter01/v2/cast/cutouts/lillith-lean-smirk.png';
const vannonStand = 'assets/chapter01/v2/cast/cutouts/vannon-stand-wary.png';
const vannonClose = 'assets/chapter01/v2/cast/cutouts/vannon-close-defensive.png';
const vannonDesk = 'assets/chapter01/v2/cast/cutouts/vannon-desk-guarded.png';
const cut = (src) => ({ type: 'cutout', src });

function fixture() {
  const entries = [
    { scene: 'artwork', page: 'ABN-ART-01', layers: [cut(lillith), cut(vannonStand)] },
    { scene: 'action', page: 'ABN-ACT-01', layers: [cut(lillith), cut(vannonStand)] },
    { scene: 'action', page: 'ABN-ACT-02', layers: [cut(lillith)] },
    { scene: 'action', page: 'ABN-ACT-03', layers: [cut(vannonClose)] },
    { scene: 'action', page: 'ABN-ACT-04', layers: [cut(lillithClose)] },
    { scene: 'action', page: 'ABN-ACT-05', layers: [cut(vannonDesk), cut(lillithLean)] },
    { scene: 'dialogue', page: 'ABN-DLG-01', layers: [cut(vannonClose), cut(lillithClose)] },
  ];
  return {
    pages: [
      { id: 'ABN-ART-01', scene: 'artwork', meanAbsDiff: 6.4, maxDelta: 58, changedRatio: 0.97 },
      { id: 'ABN-ACT-01', scene: 'action', meanAbsDiff: 6.9, maxDelta: 68, changedRatio: 0.96 },
      { id: 'ABN-ACT-02', scene: 'action', meanAbsDiff: 6.7, maxDelta: 68, changedRatio: 0.96 },
      { id: 'ABN-ACT-03', scene: 'action', meanAbsDiff: 6.1, maxDelta: 55, changedRatio: 0.95 },
      { id: 'ABN-ACT-04', scene: 'action', meanAbsDiff: 7.0, maxDelta: 67, changedRatio: 0.978 },
      { id: 'ABN-ACT-05', scene: 'action', meanAbsDiff: 7.0, maxDelta: 67, changedRatio: 0.965 },
      { id: 'ABN-DLG-01', scene: 'dialogue', meanAbsDiff: 6.2, maxDelta: 70, changedRatio: 0.94 },
    ],
    usage: summarizeUsage(entries, cast),
    matte: { cutouts: 6, ratioBefore: 0.2386, ratioAfter: 0.0006, alphaUnchanged: true },
  };
}

test('quality gate accepts a budgeted baseline', () => {
  const result = validateQuality(fixture(), budget);
  assert.equal(result.ok, true, result.errors.join(' | '));
  assert.equal(result.checks['post-thresholds'].ok, true);
  assert.equal(result.checks['usage-caps'].ok, true);
  assert.equal(result.checks['matte-thresholds'].ok, true);
  assert.ok(result.warnings.length > 0, 'known targets should be reported as debt');
  assert.equal(result.checks['usage-caps'].detail.includes('11'), true);
});

test('quality gate fails an under-finished page', () => {
  const report = fixture();
  report.pages[2].meanAbsDiff = 3.2;
  const result = validateQuality(report, budget);
  assert.equal(result.ok, false);
  assert.equal(result.checks['post-thresholds'].ok, false);
  assert.match(result.errors.join(' '), /ABN-ACT-02 mean/);
});

test('quality gate fails a scene variant over its cap', () => {
  const report = fixture();
  report.usage.byScene.action.variants['lillith-challenge'] = 4;
  const result = validateQuality(report, budget);
  assert.equal(result.ok, false);
  assert.equal(result.checks['usage-caps'].ok, false);
  assert.match(result.errors.join(' '), /lillith-challenge: 4 > cap 3/);
});

test('quality gate fails a weak matte result', () => {
  const report = fixture();
  report.matte.ratioAfter = 0.05;
  const result = validateQuality(report, budget);
  assert.equal(result.ok, false);
  assert.equal(result.checks['matte-thresholds'].ok, false);
  assert.match(result.errors.join(' '), /ratioAfter/);
});
