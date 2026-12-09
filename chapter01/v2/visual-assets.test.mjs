// Tests for the visual-asset contract and the resolvers. No image files are
// read here: the catalog is data, and every assertion is about data.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeGaze, gazeLabel, validateVisualAsset, castVariantToAsset,
  templateEntryToAsset, resolveVisualState, resolveAsset, scoreAsset,
} from './visual-assets.mjs';

const CHARACTERS = ['vannon', 'shinon', 'lhytaria', 'lillith'];
const CAST_VARIANT = {
  id: 'lillith-challenge', pose: 'lean', emotion: 'aggressive', framing: 'full', slot: 'action',
  anchors: { face: [0.5, 0.14], leftShoulder: [0.35, 0.29], rightShoulder: [0.65, 0.29] },
  tags: ['smug'], file: 'assets/chapter01/v2/cast/cutouts/lillith-challenge.png',
};
const TEMPLATE_ENTRY = {
  id: 'lillith-aggressive-strong-close-a', character: 'lillith', emotion: 'aggressive',
  emotionLabel: 'aggressive', official: false, state: 'strong', framing: 'close', angle: 'a',
  file: 'assets/templates/characters/lillith-aggressive-strong-close-a.png', sourceVariant: 'lillith-challenge',
  anchors: { face: [0.5, 0.32], leftShoulder: [0.1, 0.66], rightShoulder: [0.9, 0.66] }, width: 325, height: 520,
};

test('gaze: string, degrees and object forms all normalise to a target', () => {
  assert.deepEqual(normalizeGaze('direkt', { characterIds: CHARACTERS }), { kind: 'camera' });
  assert.deepEqual(normalizeGaze(-15, { characterIds: CHARACTERS }), { kind: 'camera', angle: -15 });
  assert.deepEqual(normalizeGaze('Shinon', { characterIds: CHARACTERS }), { kind: 'character', id: 'shinon' });
  assert.deepEqual(normalizeGaze('back at Vannon', { characterIds: CHARACTERS }), { kind: 'character', id: 'vannon' });
  assert.deepEqual(normalizeGaze('nicht im Bild', { characterIds: CHARACTERS }), { kind: 'off_frame' });
  assert.deepEqual(normalizeGaze('Monitor', { characterIds: CHARACTERS }), { kind: 'object', id: 'Monitor' });
  assert.deepEqual(normalizeGaze({ kind: 'character' }), { kind: 'off_frame' });
  assert.equal(gazeLabel({ kind: 'character', id: 'shinon' }), 'character:shinon');
});

test('cast mapping never invents view, gaze or intensity', () => {
  const asset = castVariantToAsset(CAST_VARIANT, { id: 'lillith', name: 'Lillith' });
  assert.equal(asset.view, null);
  assert.equal(asset.gaze, null);
  assert.equal(asset.intensity, null);
  assert.equal(asset.official, true);
  assert.deepEqual(asset.landmarks.face, [0.5, 0.14]);
  assert.equal(validateVisualAsset(asset).ok, true);
});

test('template mapping: mirror stays a derivation, state becomes intensity', () => {
  const a = templateEntryToAsset(TEMPLATE_ENTRY);
  assert.equal(a.intensity, 5);
  assert.equal(a.view, null);
  const b = templateEntryToAsset({ ...TEMPLATE_ENTRY, id: 'x-b', angle: 'b' });
  assert.equal(b.view, 'mirror');
  assert.equal(b.facing, 'left');
  assert.equal(validateVisualAsset(b).ok, true);
  assert.equal(validateVisualAsset({ ...b, intensity: 9 }).ok, false);
  assert.equal(validateVisualAsset({ ...b, framing: 'wide' }).ok, false);
  assert.equal(validateVisualAsset({ ...b, landmarks: { face: [2, 0] } }).ok, false);
});

test('visual state: meaning dimensions become scored query fields', () => {
  const { query, applied } = resolveVisualState({
    character: 'lillith', emotion: { from: 'ruhig', to: 'wütend' },
    powerBalance: 'dominant', tension: 0.9, gaze: 'back at Vannon',
  }, { characterIds: CHARACTERS });
  assert.equal(query.character, 'lillith');
  assert.equal(query.emotion, 'angry');
  assert.equal(query.framing, 'close');
  assert.equal(query.intensityMin, 4);
  assert.deepEqual(query.gaze, { kind: 'character', id: 'vannon' });
  assert.ok(applied.length >= 4);
  const empty = resolveVisualState({}, { characterIds: CHARACTERS });
  assert.deepEqual(empty.query, {});
});

const CATALOG = [
  castVariantToAsset(CAST_VARIANT, { id: 'lillith', name: 'Lillith' }),
  templateEntryToAsset(TEMPLATE_ENTRY),
  templateEntryToAsset({ ...TEMPLATE_ENTRY, id: 'lillith-amused-standard-close-a', emotion: 'amused', emotionLabel: 'amused', state: 'standard' }),
  castVariantToAsset({ ...CAST_VARIANT, id: 'vannon-wary', emotion: 'wary' }, { id: 'vannon', name: 'Vannon' }),
];

test('resolver ranks by meaning, explains itself, and reports gaps honestly', () => {
  const r = resolveAsset(CATALOG, { character: 'lillith', emotion: 'aggressive', framing: 'close', intensity: 5 });
  assert.equal(r.best.id, 'lillith-aggressive-strong-close-a');
  assert.ok(r.candidates[0].reasons.some((x) => x.includes('emotion match')));
  assert.ok(r.candidates.every((c) => c.id !== 'vannon-wary'), 'other characters excluded');
  const noView = resolveAsset(CATALOG, { character: 'lillith', view: 'three-quarter-left' });
  assert.ok(noView.gaps.some((g) => g.includes('view unknown') || g.includes('mirror')), 'missing view is reported, not hidden');
});

test('resolver is deterministic and seeds only reshuffle equal scores', () => {
  const intent = { character: 'lillith', emotion: 'aggressive' };
  const a = resolveAsset(CATALOG, intent).candidates.map((c) => c.id);
  const b = resolveAsset(CATALOG, intent).candidates.map((c) => c.id);
  assert.deepEqual(a, b);
  const seeded = resolveAsset(CATALOG, intent, { seed: 42 });
  assert.equal(seeded.candidates[0].id, a[0], 'seed never promotes a worse score');
  const s = scoreAsset(CATALOG[0], { character: 'vannon' });
  assert.equal(s.excluded, 'character lillith != vannon');
});
