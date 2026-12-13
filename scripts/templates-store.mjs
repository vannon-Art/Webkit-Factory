#!/usr/bin/env node
// Bind the template pack canon to the store.
//
// Before: assets/templates/templates.json named a local `file` per slot and the
// pack was zipped from the repo tree — 379 images, 24.04 MiB, every one of them
// byte-identical to a file in vannon-Art/factory-assets. After: the canon names
// `store` (the store id) and `pack` (the path inside assets-templates.zip). No
// local path is left, and the slot's `sourceFile` becomes `sourceStore`.
//
//   node scripts/templates-store.mjs                  bind/rewrite the canon
//   node scripts/templates-store.mjs --check          verify the canon, read no image
//   node scripts/templates-store.mjs --canon <file>   bind a candidate canon
//
// Assignment is by content, not by name: the local file is hashed and the store
// index entry with the same sha256 wins. Two matches are ambiguous and stop the
// run. No match is a blocker, never a guess — the file must reach the store
// first, because deleting the only copy loses the bytes.
//
// Network: one read of the store index (`index/assets.json` on main), the same
// read `store:catalog` and `store:inventory` do. No token: the store is public.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { CHAPTER, abs } from '../chapter.config.mjs';
import { CANON, loadCanon, packImages } from './template-pack.mjs';

const CHECK = process.argv.includes('--check');
const canonFlag = process.argv.indexOf('--canon');
const CANON_PATH = canonFlag > -1 ? path.resolve(process.argv[canonFlag + 1]) : abs(CANON);
const REF = 'main';
const INDEX_URL = `https://raw.githubusercontent.com/${CHAPTER.store.repo}/${REF}/index/assets.json`;
const sha256 = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex');

const response = await fetch(INDEX_URL, { headers: { 'User-Agent': 'webkit-factory-templates-store' } });
if (!response.ok) throw new Error(`templates-store: ${response.status} ${INDEX_URL}`);
const index = await response.json();
const indexByPath = new Map((index.assets || []).map((entry) => [entry.path, entry]));
const indexBySha = new Map();
for (const entry of index.assets || []) {
  if (!indexBySha.has(entry.sha256)) indexBySha.set(entry.sha256, []);
  indexBySha.get(entry.sha256).push(entry.path);
}

const canon = loadCanon(CANON_PATH);
const groups = [
  ['slot', canon.entries || []],
  ['ambiente', canon.ambiente || []],
  ['effect', canon.effects || []],
  ['reference', canon.references || []],
];

const problems = [];
const fail = (id, message) => problems.push(`${id}: ${message}`);
const packPathOf = (file) => {
  const rel = file.split(path.sep).join('/');
  if (!rel.startsWith('assets/templates/')) throw new Error(`templates-store: ${file} liegt nicht unter assets/templates/`);
  return rel.slice('assets/'.length);
};

for (const [kind, items] of groups) {
  for (const item of items) {
    const label = item.id ?? item.file ?? item.pack ?? '?';
    // Text/derived records name their plate in `source`; that plate stays a
    // repo file and is not a member of the pack.
    if (item.file && !item.store) {
      if (CHECK) {
        fail(label, `nennt noch einen lokalen Pfad ${item.file} (npm run templates:store)`);
        continue;
      }
      const fileAbs = abs(item.file);
      if (!fs.existsSync(fileAbs)) {
        fail(label, `${item.file} fehlt lokal und hat keine Store-ID`);
        continue;
      }
      const hits = indexBySha.get(sha256(fs.readFileSync(fileAbs))) || [];
      if (hits.length !== 1) {
        fail(label, `${item.file} -> ${hits.length} Store-Treffer (${hits.sort().join(', ') || 'keiner'})`);
        continue;
      }
      item.pack = item.pack || packPathOf(item.file);
      item.store = hits[0];
      delete item.file;
    }
    if (!item.store) {
      fail(label, `kein Store-ID (${kind})`);
      continue;
    }
    const hit = indexByPath.get(item.store);
    if (!hit) {
      fail(label, `Store-ID ${item.store} fehlt im Store-Index`);
      continue;
    }
    if (!item.pack) item.pack = packPathOf(item.file ?? `assets/templates/${path.basename(item.store)}`);
    if (!item.pack.startsWith('templates/')) fail(label, `pack ${item.pack} liegt nicht unter templates/`);
  }
}

// The 192 slots name their pixel source. That source is a store cutout now, so
// the canon must name the store id, not the retired repo path.
const cast = JSON.parse(fs.readFileSync(abs(CHAPTER.cast.catalog), 'utf8'));
const variantStore = new Map();
for (const character of cast.characters || []) {
  for (const variant of character.variants || []) {
    if (typeof variant.store === 'string') variantStore.set(variant.id, variant.store);
  }
}
const localSources = new Set();
for (const slot of canon.entries || []) {
  const store = variantStore.get(slot.sourceVariant);
  if (!store) {
    // One cast cutout is local-only (CHAPTER.store.localCutouts): the store has
    // the raw photo, not the cutout. The slot pixels are in the store; the
    // declared source stays a repo file and is listed in docs/store-gaps.md —
    // named, not guessed away.
    if (slot.sourceStore) fail(slot.id, `sourceStore ${slot.sourceStore}, aber ${slot.sourceVariant} hat keine Store-ID`);
    localSources.add(slot.sourceVariant);
    continue;
  }
  if (slot.sourceStore && slot.sourceStore !== store) fail(slot.id, `sourceStore ${slot.sourceStore} != ${store}`);
  if (slot.sourceFile && CHECK) fail(slot.id, `nennt noch sourceFile ${slot.sourceFile}`);
  if (!CHECK) {
    slot.sourceStore = store;
    delete slot.sourceFile;
  }
}

// A pack path may appear once. A store id may back several pack paths: the
// pack still holds byte-identical copies (128 files in 64 groups), and those
// copies share one store file. That is content, not a wrong match.
const packs = new Map();
const stores = new Map();
try {
  for (const image of packImages(canon)) {
    if (packs.has(image.pack)) fail(image.id, `pack ${image.pack} doppelt`);
    packs.set(image.pack, image.store);
    stores.set(image.store, packs.get(image.pack));
  }
} catch (error) {
  problems.push(error.message);
}

const totalBytes = [...stores.keys()].reduce((sum, id) => sum + (indexByPath.get(id)?.bytes ?? 0), 0);
const counts = groups.map(([kind, items]) => `${items.length} ${kind}`).join(', ');

if (problems.length) {
  console.error(`TEMPLATES STORE FAIL — ${problems.length} Problem(e):`);
  for (const problem of problems.slice(0, 40)) console.error(`  - ${problem}`);
  if (problems.length > 40) console.error(`  ... und ${problems.length - 40} weitere`);
  process.exit(1);
}

const localNote = localSources.size
  ? `; ${localSources.size} Cast-Quelle bleibt repo-lokal (${[...localSources].join(', ')}, in docs/store-gaps.md)`
  : '';

if (CHECK) {
  console.log(`TEMPLATES STORE PASS: ${counts}; ${stores.size} Store-IDs, ${(totalBytes / 1048576).toFixed(2)} MiB im Store; kein lokaler Pfad in den Pack-Bildern${localNote}`);
  process.exit(0);
}

fs.writeFileSync(CANON_PATH, `${JSON.stringify(canon, null, 2)}\n`);
console.log(`templates-store: ${counts}; ${stores.size} Store-IDs, ${(totalBytes / 1048576).toFixed(2)} MiB`);
console.log(`geschrieben: ${path.relative(process.cwd(), CANON_PATH)}`);
