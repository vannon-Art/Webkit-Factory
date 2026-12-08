// Fixed production matrix for the reusable cast.
// Every character has exactly one establishing, action and dialogue variant.
// The matrix is data-driven; no producer may add a one-off pose outside it.
import { loadCast, validateCast, variants } from './cast.mjs';

export const MATRIX_SLOTS = Object.freeze(['establishing', 'action', 'dialogue']);

export async function validateCastMatrix(cast = loadCast()) {
  const base = await validateCast(cast);
  const errors = [...base.errors];
  const characters = cast.characters || [];
  const matrixSlots = [...(cast.matrix?.slots || [])];
  if (cast.matrix?.version !== 1) errors.push('Cast-Matrix: version=1 fehlt');
  if (JSON.stringify(matrixSlots) !== JSON.stringify(MATRIX_SLOTS)) {
    errors.push(`Cast-Matrix: slots müssen ${MATRIX_SLOTS.join(', ')} sein`);
  }
  if (cast.matrix?.requiredPerCharacter !== MATRIX_SLOTS.length) {
    errors.push(`Cast-Matrix: requiredPerCharacter muss ${MATRIX_SLOTS.length} sein`);
  }
  for (const character of characters) {
    const seen = new Map();
    for (const variant of character.variants || []) {
      if (!MATRIX_SLOTS.includes(variant.slot)) errors.push(`${variant.id}: slot=${variant.slot || 'fehlt'}`);
      else if (seen.has(variant.slot)) errors.push(`${character.id}: doppelter Slot ${variant.slot}`);
      else seen.set(variant.slot, variant.id);
    }
    for (const slot of MATRIX_SLOTS) {
      if (!seen.has(slot)) errors.push(`${character.id}: Slot ${slot} fehlt`);
    }
  }
  const all = variants(cast);
  for (const variant of all) {
    for (const key of ['pose', 'emotion', 'framing', 'slot']) {
      if (!variant[key]) errors.push(`${variant.id}: Matrixfeld ${key} fehlt`);
    }
    if (!variant.anchors?.face || !variant.anchors?.leftShoulder || !variant.anchors?.rightShoulder) {
      errors.push(`${variant.id}: Matrix-Anker unvollständig`);
    }
  }
  return {
    ok: errors.length === 0,
    errors,
    warnings: base.warnings,
    metrics: {
      characters: characters.length,
      variants: all.length,
      perCharacter: Object.fromEntries(characters.map((character) => [character.id, character.variants?.length || 0])),
      slots: MATRIX_SLOTS,
    },
  };
}
