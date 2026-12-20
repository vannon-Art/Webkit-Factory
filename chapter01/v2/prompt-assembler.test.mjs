import test from 'node:test'; import assert from 'node:assert';
import { assemblePrompt, TYPE_PROFILES } from './prompt-assembler.mjs';
import { ASSET_TYPES } from './asset-types.mjs';
test('jeder Asset-Typ hat Profil, Art steht zuerst', () => {
  for (const t of ASSET_TYPES) { assert.ok(TYPE_PROFILES[t], t);
    assert.ok(assemblePrompt({ assetType: t }).startsWith(`ASSET_TYPE: ${t}`)); }});
test('unbekannter Typ/Material wirft', () => {
  assert.throws(() => assemblePrompt({ assetType: 'sticker' }));
  assert.throws(() => assemblePrompt({ assetType: 'prop', material: 'plasma' }));});
test('Cutout-Lock nicht pauschal auf Platten', () => {
  assert.ok(!assemblePrompt({ assetType: 'plate-empty' }).includes('isolated'));});
