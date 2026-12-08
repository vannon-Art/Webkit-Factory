// Cast basis checks: catalog, alpha cutouts, resolver and scene usage.
// This is deliberately a gate on reuse, not a beauty contest.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { ROOT } from './hash.mjs';
import { ANCHOR_NAMES, loadCast, validateCast, findVariant, requireVariant, variants } from './cast.mjs';

const cast = loadCast();
const validation = await validateCast(cast);
const library = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/chapter01/v2/library.json'), 'utf8'));
const scenes = {
  intro: JSON.parse(fs.readFileSync(path.join(ROOT, 'chapter01/v2/scene-intro.json'), 'utf8')),
  p05: JSON.parse(fs.readFileSync(path.join(ROOT, 'chapter01/v2/scene-p05.json'), 'utf8')),
};
const castFiles = new Set(variants(cast).map((variant) => variant.file));
const libraryIds = new Set((library.assets || []).map((asset) => asset.id));
const libraryCastIds = new Set((library.cast?.characters || []).flatMap((character) => character.variants || []));
const checks = [];
const check = (id, ok, detail) => checks.push({ id, ok: Boolean(ok), detail });

check('catalog-valid', validation.ok, validation.errors.join(' | ') || '4 Figuren / 12 Varianten');
check('catalog-four-characters', validation.metrics.characters === 4, JSON.stringify(validation.metrics.perCharacter));
check('catalog-twelve-variants', validation.metrics.variants === 12, String(validation.metrics.variants));
check('catalog-reference-lock', Object.keys(cast.referenceLock || {}).length === 4, Object.keys(cast.referenceLock || {}).join(','));
check('library-cast-ids', [...libraryCastIds].every((id) => libraryIds.has(id)), `${libraryCastIds.size} cast ids in library`);
check('library-cast-count', libraryCastIds.size === 12, String(libraryCastIds.size));
const anchorVariants = variants(cast);
const hasAnchors = (variant) => ANCHOR_NAMES.every((name) => Array.isArray(variant.anchors?.[name]) && variant.anchors[name].length === 2 && variant.anchors[name].every((v) => Number.isFinite(v) && v >= 0 && v <= 1));
check('catalog-cast-anchors', anchorVariants.every(hasAnchors), `${anchorVariants.filter(hasAnchors).length}/${anchorVariants.length} Varianten mit Face-/Shoulder-Ankern`);
const libraryCastAssets = (library.assets || []).filter((asset) => asset.cast);
check('library-cast-anchors', libraryCastAssets.length === 12 && libraryCastAssets.every(hasAnchors), `${libraryCastAssets.filter(hasAnchors).length}/${libraryCastAssets.length} library cast assets mit Ankern`);
const edgeSamples = await Promise.all(
  anchorVariants.map(async (variant) => {
    const { data, info } = await sharp(path.join(ROOT, variant.file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let partial = 0;
    let opaque = 0;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] > 0 && data[i] < 255) partial += 1;
      if (data[i] === 255) opaque += 1;
    }
    return { id: variant.id, partial, opaque, pixels: info.width * info.height };
  }),
);
check(
  'cast-alpha-feather',
  edgeSamples.every((sample) => sample.partial > 0 && sample.opaque > 0),
  edgeSamples.map((sample) => `${sample.id}:${sample.partial}`).join(' '),
);

const resolverCases = [
  ['vannon', { emotion: 'defensive', framing: 'close' }, 'vannon-close-defensive'],
  ['shinon', { pose: 'command' }, 'shinon-command'],
  ['lhytaria', { emotion: 'critical' }, 'lhytaria-arms-crossed'],
  ['lillith', { framing: 'close' }, 'lillith-close-amused'],
];
for (const [character, query, expected] of resolverCases) {
  const found = findVariant(cast, character, query);
  check(`resolver-${character}`, found?.id === expected, `${found?.id || 'null'} / ${expected}`);
}
check('resolver-missing-returns-null', findVariant(cast, 'vannon', { emotion: 'not-a-real-emotion' }) === null, 'missing variant');
let throws = false;
try {
  requireVariant(cast, 'shinon', { emotion: 'not-a-real-emotion' });
} catch {
  throws = true;
}
check('resolver-require-throws', throws, 'requireVariant must fail closed');

const castUsage = {};
for (const [sceneId, scene] of Object.entries(scenes)) {
  const used = new Set();
  const characters = new Set();
  for (const panel of scene.panels || []) {
    for (const layer of panel.layers || []) {
      if (layer.src && castFiles.has(layer.src)) {
        used.add(layer.src);
        const variant = variants(cast).find((entry) => entry.file === layer.src);
        if (variant) characters.add(variant.character);
      }
    }
  }
  castUsage[sceneId] = { distinctVariants: used.size, characters: [...characters] };
  check(`${sceneId}-uses-cast`, used.size > 0, `${used.size} distinct cast variants`);
  if (sceneId === 'intro') {
    for (const character of cast.characters) {
      check(`${sceneId}-has-${character.id}`, characters.has(character.id), character.id);
    }
  } else {
    check(`${sceneId}-has-vannon`, characters.has('vannon'), 'vannon');
  }
}
check('intro-cast-variety', castUsage.intro.distinctVariants >= 8, `${castUsage.intro.distinctVariants} distinct (min 8)`);
check('p05-cast-variety', castUsage.p05.distinctVariants >= 3, `${castUsage.p05.distinctVariants} distinct (min 3)`);
check('no-legacy-vannon-bust', !JSON.stringify(scenes).includes('vannon-desk-bust.png'), 'old repeated desk bust removed from V2 contracts');
check('all-cast-files-referenced-in-library', [...castFiles].every((file) => (library.assets || []).some((asset) => asset.file === file)), `${castFiles.size} cast files`);

const failed = checks.filter((entry) => !entry.ok);
const report = {
  format: 'agent-factory.cast-tests/1',
  generatedAt: new Date().toISOString(),
  cast: validation.metrics,
  usage: castUsage,
  checks,
  summary: { total: checks.length, passed: checks.length - failed.length, failed: failed.length },
  status: failed.length ? 'FAIL' : 'PASS',
};
const evidenceDir = path.join(ROOT, 'out/chapter01-v2/evidence');
fs.mkdirSync(evidenceDir, { recursive: true });
fs.writeFileSync(path.join(evidenceDir, 'cast-tests.json'), JSON.stringify(report, null, 2) + '\n');
for (const entry of checks) console.log(`${entry.ok ? 'PASS' : 'FAIL'} ${entry.id}: ${entry.detail}`);
console.log(`cast tests: ${report.summary.passed}/${report.summary.total} passed`);
if (failed.length) process.exit(1);
