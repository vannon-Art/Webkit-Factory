// Reusable cast catalog and resolver for the V2 character variants.
// The catalog is data; this module only validates and looks up variants.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { ROOT } from './hash.mjs';

export const CAST_PATH = path.join(ROOT, 'assets/chapter01/v2/cast/cast.json');
export const CAST_FORMAT = 'agent-factory.cast/1';
export const CAST_FILE_PREFIX = 'assets/chapter01/v2/cast/cutouts/';
export const ANCHOR_NAMES = ['face', 'leftShoulder', 'rightShoulder'];

export function loadCast(file = CAST_PATH) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

export function variants(cast) {
  return (cast.characters || []).flatMap((character) =>
    (character.variants || []).map((variant) => ({ ...variant, character: character.id, characterName: character.name })),
  );
}

export function findVariant(cast, character, query = {}) {
  const characterEntry = (cast.characters || []).find((entry) => entry.id === character);
  if (!characterEntry) return null;
  const q = typeof query === 'string' ? { id: query } : query;
  return (
    (characterEntry.variants || []).find((variant) =>
      Object.entries(q).every(([key, value]) => {
        if (key === 'tag') return (variant.tags || []).includes(value);
        if (key === 'tags') return value.every((tag) => (variant.tags || []).includes(tag));
        return variant[key] === value;
      }),
    ) || null
  );
}

export function requireVariant(cast, character, query) {
  const variant = findVariant(cast, character, query);
  if (!variant) {
    const label = typeof query === 'string' ? query : JSON.stringify(query);
    throw new Error(`Cast: ${character} hat keine Variante für ${label}`);
  }
  return variant;
}

export function castFileMap(cast) {
  return Object.fromEntries(
    (cast.characters || []).map((character) => [character.id, (character.variants || []).map((variant) => variant.file)]),
  );
}

export function castAssets(cast) {
  return (cast.characters || []).flatMap((character) =>
    (character.variants || []).map((variant) => ({
      id: variant.id,
      kind: 'cutout',
      cast: true,
      character: character.id,
      characterName: character.name,
      pose: variant.pose,
      expression: variant.emotion,
      framing: variant.framing,
      file: variant.file,
      source: variant.source,
      raw: variant.raw,
      anchors: variant.anchors,
      use: [],
    })),
  );
}

export async function validateCast(cast, { file = CAST_PATH } = {}) {
  const errors = [];
  const warnings = [];
  const chars = cast.characters || [];
  if (cast.format !== CAST_FORMAT) errors.push(`Cast-Format falsch: ${cast.format}`);
  if (chars.length !== 4) errors.push(`Cast: ${chars.length}/4 Figuren`);
  const seenCharacters = new Set();
  const seenVariants = new Set();
  const seenFiles = new Set();
  let variantCount = 0;
  for (const character of chars) {
    if (!character.id || seenCharacters.has(character.id)) errors.push(`Cast: Figur ohne eindeutige id: ${character.id}`);
    seenCharacters.add(character.id);
    if (!cast.referenceLock?.[character.id]) errors.push(`${character.id}: referenceLock fehlt`);
    if (character.reference && !fs.existsSync(path.join(ROOT, character.reference))) {
      errors.push(`${character.id}: Referenz fehlt: ${character.reference}`);
    }
    if (!Array.isArray(character.variants) || character.variants.length < 3) {
      errors.push(`${character.id}: ${character.variants?.length || 0}/3 Varianten`);
    }
    for (const variant of character.variants || []) {
      variantCount += 1;
      if (!variant.id || seenVariants.has(variant.id)) errors.push(`Cast: Variante ohne eindeutige id: ${variant.id}`);
      seenVariants.add(variant.id);
      for (const key of ['pose', 'emotion', 'framing', 'slot', 'file', 'raw', 'source']) {
        if (!variant[key]) errors.push(`${variant.id}: ${key} fehlt`);
      }
      if (variant.framing && !['full', 'close'].includes(variant.framing)) {
        errors.push(`${variant.id}: framing=${variant.framing}`);
      }
      if (variant.slot && !['establishing', 'action', 'dialogue'].includes(variant.slot)) {
        errors.push(`${variant.id}: slot=${variant.slot}`);
      }
      for (const anchorName of ANCHOR_NAMES) {
        const point = variant.anchors?.[anchorName];
        if (!Array.isArray(point) || point.length !== 2 || point.some((value) => !Number.isFinite(value) || value < 0 || value > 1)) {
          errors.push(`${variant.id}: Anker ${anchorName} fehlt oder liegt außerhalb 0..1`);
        }
      }
      for (const key of ['file', 'raw', 'source']) {
        if (variant[key] && !fs.existsSync(path.join(ROOT, variant[key]))) errors.push(`${variant.id}: ${key} fehlt: ${variant[key]}`);
      }
      if (variant.file && !variant.file.startsWith(CAST_FILE_PREFIX)) {
        errors.push(`${variant.id}: file außerhalb ${CAST_FILE_PREFIX}: ${variant.file}`);
      }
      if (variant.file && seenFiles.has(variant.file)) errors.push(`${variant.id}: doppelte Datei: ${variant.file}`);
      seenFiles.add(variant.file);
      if (variant.file && fs.existsSync(path.join(ROOT, variant.file))) {
        const meta = await sharp(path.join(ROOT, variant.file)).metadata();
        if (!meta.hasAlpha) errors.push(`${variant.id}: Cutout ohne Alpha`);
        if (!meta.width || !meta.height) errors.push(`${variant.id}: Cutout ohne Dimensionen`);
        if (meta.width < 200 || meta.height < 600) errors.push(`${variant.id}: Cutout zu klein (${meta.width}x${meta.height})`);
      }
    }
  }
  if (variantCount !== 12) errors.push(`Cast: ${variantCount}/12 Varianten`);
  return {
    ok: errors.length === 0,
    errors,
    warnings,
    metrics: {
      characters: chars.length,
      variants: variantCount,
      perCharacter: Object.fromEntries(chars.map((character) => [character.id, character.variants?.length || 0])),
      catalog: path.relative(ROOT, file),
    },
  };
}
