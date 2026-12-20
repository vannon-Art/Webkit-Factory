import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ASSET_TYPES, assertAssetType, materialProfile } from './asset-types.mjs';

test('alle Typen bekannt, Referenz nie als Rolle', () => {
  assert.equal(ASSET_TYPES.length, 11);
  assert.throws(() => assertAssetType('scene-reference', 'room'), /darf nicht/);
});
test('falscher Typ in falscher Rolle wirft', () => {
  assert.throws(() => assertAssetType('prop', 'figure'), /darf nicht/);
  assert.throws(() => assertAssetType('gibts-nicht', 'room'), /unbekannter Typ/);
  assert.equal(assertAssetType('extra', 'extra'), true);
  assert.equal(assertAssetType('screen-content', 'screen'), true);
});
test('Materialprofile deterministisch und fail-closed', () => {
  assert.equal(materialProfile('figur').lightWrap, 0.38);
  assert.equal(materialProfile('prop').floorRequired, true);
  assert.throws(() => materialProfile('neon'), /unbekanntes/);
});
