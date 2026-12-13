#!/usr/bin/env node
// Build the committed store catalog: chapter01/v2/store-catalog.json.
//
// The catalog is the contract between the store and the renderer. It answers
// one question per asset id — "what are these bytes, in what shape, with what
// matte?" — and it never draws anything.
//
//   node scripts/store-catalog.mjs           build from the live store index
//   node scripts/store-catalog.mjs --check   rebuild in memory, fail on drift
//
// Every id named in a scene contract (chapter01/v2/scene-*.json) must resolve.
// An id that is not in the store index on `main` must be pinned to a commit;
// a pinned id is verified by sha256 on download, not by the index.
//
// No image is committed, no image is generated. This script only reads.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { CHAPTER, ROOT } from '../chapter.config.mjs';
// The id list lives in one module, because the test that guards the committed
// catalog reads it too (chapter01/v2/store-refs.mjs).
import { familyOf, readerIds } from '../chapter01/v2/store-refs.mjs';

const OWNER_REPO = CHAPTER.store.repo;
const INDEX_REF = 'main';
const CHECK = process.argv.includes('--check');

// Store files that exist only on a feature branch are pinned by commit, never
// by branch name: a branch moves, a commit does not.
const PINS = Object.freeze({
  'inbox/': '978df419e88b716b664117298a745263776dceb0',
});

const CATALOG = path.join(ROOT, CHAPTER.store.catalog);
const FORMAT = 'agent-factory.store-catalog/1';
const sha256 = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex');

function alphaOf(family, indexed) {
  // Openings are keyed green by construction. Props are mixed in the store:
  // the workshop/desk plates ship on green, badge/data-drive/door-handle ship
  // with a real alpha channel. Keying a real-alpha prop would eat every green
  // pixel of the object, so the index decides per file.
  if (family === 'opening') return 'green';
  if (family === 'prop') return indexed?.alpha?.hasAlpha ? 'rgba' : 'green';
  if (family === 'cutout' || family === 'fx') return indexed?.alpha?.hasAlpha ? 'rgba' : 'none';
  return 'none';
}

function pinFor(id) {
  const prefix = Object.keys(PINS).find((key) => id.startsWith(key));
  return prefix ? PINS[prefix] : null;
}

async function getJson(url) {
  const response = await fetch(url, { headers: { 'User-Agent': 'webkit-factory-store-catalog' } });
  if (!response.ok) throw new Error(`store-catalog: ${response.status} ${url}`);
  return response.json();
}

async function getBytes(url) {
  const response = await fetch(url, { headers: { 'User-Agent': 'webkit-factory-store-catalog' } });
  if (!response.ok) throw new Error(`store-catalog: ${response.status} ${url}`);
  return Buffer.from(await response.arrayBuffer());
}

const index = await getJson(`https://raw.githubusercontent.com/${OWNER_REPO}/${INDEX_REF}/index/assets.json`);
const indexEntries = new Map((index.assets || []).map((entry) => [entry.path, entry]));

const assets = {};
for (const id of readerIds()) {
  const family = familyOf(id);
  if (!family) throw new Error(`store-catalog: ${id} passt zu keiner Familie`);
  const entry = indexEntries.get(id);
  if (entry) {
    // The index leaves the WebP banners unmeasured (width/height null). The
    // catalog promises dimensions for every id it names, so measure the bytes
    // and verify the hash while it is here. No guessing, no second hash source.
    let { width, height } = entry;
    if (!width || !height) {
      const bytes = await getBytes(`https://raw.githubusercontent.com/${OWNER_REPO}/${INDEX_REF}/${id}`);
      const digest = sha256(bytes);
      if (digest !== entry.sha256) throw new Error(`store-catalog: ${id} sha256 ${digest} != Index ${entry.sha256}`);
      const meta = await sharp(bytes).metadata();
      width = meta.width;
      height = meta.height;
    }
    assets[id] = {
      id,
      family,
      path: id,
      width,
      height,
      alpha: alphaOf(family, entry),
      sha256: entry.sha256,
      bytes: entry.bytes,
      license: entry.license || 'unknown',
      ref: INDEX_REF,
      indexed: true,
    };
    continue;
  }
  const ref = pinFor(id);
  if (!ref) throw new Error(`store-catalog: ${id} ist nicht im Store-Index und nicht angepinnt (siehe PINS)`);
  const bytes = await getBytes(`https://raw.githubusercontent.com/${OWNER_REPO}/${ref}/${id}`);
  const meta = await sharp(bytes).metadata();
  assets[id] = {
    id,
    family,
    path: id,
    width: meta.width,
    height: meta.height,
    alpha: alphaOf(family, null),
    sha256: sha256(bytes),
    bytes: bytes.length,
    license: 'CC-BY-4.0',
    ref,
    indexed: false,
  };
}

// No global store commit on purpose. A commit field makes the check red on
// every unrelated store push, which teaches people to ignore it. Each asset
// carries its own sha256 and ref; that is the drift that matters.
const catalog = { format: FORMAT, store: OWNER_REPO, ref: INDEX_REF, assets };
const text = `${JSON.stringify(catalog, null, 2)}\n`;

const ids = Object.keys(assets);
const indexed = ids.filter((id) => assets[id].indexed).length;
const pinned = ids.length - indexed;
console.log(`store-catalog: ${ids.length} Assets (${indexed} indiziert auf ${INDEX_REF}, ${pinned} per Commit gepinnt)`);
for (const id of ids) {
  const asset = assets[id];
  const suffix = asset.indexed ? '' : ` ref ${asset.ref.slice(0, 8)}`;
  console.log(`  ${asset.family.padEnd(10)} ${asset.alpha.padEnd(5)} ${`${asset.width}x${asset.height}`.padEnd(9)} ${id}${suffix}`);
}

if (CHECK) {
  const current = fs.existsSync(CATALOG) ? fs.readFileSync(CATALOG, 'utf8') : '';
  if (current !== text) {
    console.error('STORE CATALOG FAIL: chapter01/v2/store-catalog.json weicht vom Store ab (npm run store:catalog)');
    process.exit(1);
  }
  console.log('STORE CATALOG PASS');
  process.exit(0);
}

fs.mkdirSync(path.dirname(CATALOG), { recursive: true });
fs.writeFileSync(CATALOG, text);
console.log(`geschrieben: ${path.relative(ROOT, CATALOG)}`);
