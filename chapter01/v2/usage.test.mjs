import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTER } from '../../chapter.config.mjs';
import { loadCast, cutoutSource } from './cast.mjs';
import { summarizeUsage } from './usage.mjs';

const cast = loadCast();
// The name a contract uses: the store id for a migrated cutout, the repo file
// for the exception the store does not hold yet.
const cutout = (name) => cutoutSource(name);
const lillith = cutout('lillith-challenge');
const vannonStand = cutout('vannon-stand-wary');
const vannonClose = cutout('vannon-close-defensive');

const cut = (src, mirror = false) => ({ type: 'cutout', src, mirror });

test('usage counts each placement, mirrored use and scene', () => {
  const usage = summarizeUsage([
    { scene: 'artwork', page: 'A-01', layers: [cut(lillith), cut(vannonStand)] },
    { scene: 'action', page: 'B-01', layers: [cut(lillith), cut(vannonStand)] },
    { scene: 'action', page: 'B-02', layers: [cut(lillith, true)] },
    { scene: 'action', page: 'B-03', layers: [cut(vannonClose)] },
  ], cast);
  assert.equal(usage.totalPlacements, 6);
  assert.equal(usage.uniqueVariants, 3);
  assert.equal(usage.mirroredPlacements, 1);
  assert.equal(usage.byScene.action.placements, 4);
  assert.equal(usage.byScene.action.mirroredPlacements, 1);
  assert.equal(usage.byScene.action.topVariant, 'lillith-challenge');
  assert.equal(usage.byScene.action.topUses, 2);
  assert.equal(usage.byScene.action.topShare, 0.5);
  assert.equal(usage.byVariant['lillith-challenge'].mirrored, 1);
  assert.deepEqual(usage.pages['B-01'].variants, { 'lillith-challenge': 1, 'vannon-stand-wary': 1 });
});

test('usage rejects an unknown cutout', () => {
  assert.throws(() => summarizeUsage([
    { scene: 'action', page: 'X-01', layers: [cut('assets/not-a-cast.png')] },
  ], cast), /unbekanntes Cast-Cutout/);
});
