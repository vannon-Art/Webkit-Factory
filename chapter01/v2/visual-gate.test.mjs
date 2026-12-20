import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VISUAL_CHECKS, visualGateReport, assertVisualGate } from './visual-gate.mjs';
import { validateStack } from './layer-stack.mjs';
const alle = Object.fromEntries(VISUAL_CHECKS.map((c) => [c, true]));
test('gate gruen nur wenn alles geprueft und true', () => {
  assert.equal(visualGateReport('p01', alle).ok, true);
  assert.equal(visualGateReport('p01', { ...alle, kanten: false }).ok, false);
  assert.throws(() => assertVisualGate('p01', {}), /nicht geprueft/);
});
test('neue rollen glass/screen/extra in reihenfolge erlaubt', () => {
  assert.equal(validateStack([
    { role: 'ext', store: 'ext/a.jpg' }, { role: 'room', store: 'room/a.jpg' },
    { role: 'glass', store: 'glass/a.png', assetType: 'window-outside' },
    { role: 'screen', store: 'screen/a.png', assetType: 'screen-content' },
    { role: 'extra', store: 'extra/a.png', assetType: 'extra' },
    { role: 'figure', store: 'cutouts/a.png', assetType: 'cutout-bust' },
  ]), true);
  assert.throws(() => validateStack([
    { role: 'figure', store: 'cutouts/a.png' }, { role: 'glass', store: 'glass/a.png' },
  ]), /Schichtfolge/);
});
