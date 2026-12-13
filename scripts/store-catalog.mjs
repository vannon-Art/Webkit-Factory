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
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { CHAPTER, ROOT } from '../chapter.config.mjs';

// The 20 action layouts are a reader too: every slot names a store cutout by
// id, so the catalog has to know those bytes.
const { ACTION_LAYOUTS } = await import(pathToFileURL(path.join(ROOT, CHAPTER.modules.actionLayouts)).href);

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

function familyOf(id) {
  const base = id.split('/').pop();
  if (base.startsWith('ext-')) return 'ext';
  if (base.startsWith('room-')) return 'room';
  if (base.startsWith('opening-')) return 'opening';
  if (base.startsWith('prop-')) return 'prop';
  // A prototype has its own family and its own status in the store index. It
  // can enter the catalog, but no stack role accepts it: a page never renders
  // a prototype as if it were an asset.
  if (base.startsWith('proto-')) return 'proto';
  if (id.startsWith('cutouts/')) return 'cutout';
  if (id.startsWith('backgrounds/')) return 'background';
  // Procedural effect plates of the template pack (rain, glow, sparks, fog).
  if (id.startsWith('fx/')) return 'fx';
  // Raw camera sources and reference sheets. They are read by the cast gate
  // (a variant names its raw) but never drawn on a page.
  if (id.startsWith('references/')) return 'reference';
  return null;
}

function alphaOf(family, indexed) {
  if (family === 'opening' || family === 'prop') return 'green';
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

// Every store id the repo reads, in a stable order: scene contracts plus the
// cast catalog. The cast is data, not a scene, and a variant's cutout and raw
// are read by the cast gate — so they belong in the catalog too.
function referencedIds() {
  const dir = path.join(ROOT, path.dirname(CHAPTER.store.contractGlob));
  const prefix = path.basename(CHAPTER.store.contractGlob);
  const files = fs.readdirSync(dir).filter((name) => name.startsWith(prefix) && name.endsWith('.json')).sort();
  const ids = new Set(CHAPTER.store.namedIds || []);
  for (const layout of ACTION_LAYOUTS) {
    for (const slot of layout.action.slots) ids.add(slot.storeId);
  }
  try {
    const cast = JSON.parse(fs.readFileSync(path.join(ROOT, CHAPTER.cast.catalog), 'utf8'));
    for (const character of cast.characters || []) {
      if (typeof character.reference === 'string' && familyOf(character.reference)) ids.add(character.reference);
      for (const variant of character.variants || []) {
        for (const key of ['store', 'rawStore', 'source', 'raw']) if (typeof variant[key] === 'string' && familyOf(variant[key])) ids.add(variant[key]);
      }
    }
  } catch {
    // No cast catalog: the scene contracts alone are still a valid set.
  }
  const collect = (value) => {
    if (Array.isArray(value)) { for (const item of value) collect(item); return; }
    if (!value || typeof value !== 'object') return;
    // A layer that opts into the documented placeholder names an id on
    // purpose that the store does not have. It must not enter the catalog:
    // the catalog holds assets, the placeholder holds the fact that one is
    // missing.
    if (typeof value.store === 'string' && value.onMissing !== 'placeholder') ids.add(value.store);
    // A layer may name the store id in `src` instead of `store`; both are read
    // by the renderer through the catalog. A repo path has no family and is
    // ignored here.
    if (typeof value.src === 'string' && familyOf(value.src)) ids.add(value.src);
    for (const item of Object.values(value)) collect(item);
  };
  for (const name of files) {
    const contract = JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
    // A panel is a layer list or a cell tree. Collect the whole panel: only
    // `store` and family-shaped `src` strings enter the set, text never does.
    for (const panel of contract.panels || []) collect(panel);
    collect(contract);
  }
  // The template pack is a reader too. Its canon names a store id per pack
  // file (assets/templates/templates.json), and the pack build downloads them
  // through this catalog. The canon is the list; this loop is the binding.
  const canon = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/templates/templates.json'), 'utf8'));
  for (const key of ['entries', 'ambiente', 'effects', 'references']) {
    for (const item of canon[key] || []) {
      if (typeof item.store === 'string') ids.add(item.store);
      if (typeof item.source === 'string' && familyOf(item.source)) ids.add(item.source);
    }
  }
  return [...ids].sort();
}

const index = await getJson(`https://raw.githubusercontent.com/${OWNER_REPO}/${INDEX_REF}/index/assets.json`);
const indexEntries = new Map((index.assets || []).map((entry) => [entry.path, entry]));

const assets = {};
for (const id of referencedIds()) {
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
