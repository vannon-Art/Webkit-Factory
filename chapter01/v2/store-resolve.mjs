// Resolve a renderer source from the real asset store by asset id.
//
// The store (vannon-Art/factory-assets) owns the pixels. This module owns the
// single translation from an id to a verified local file:
//
//   id  ->  chapter01/v2/store-catalog.json  ->  out/store-cache/<path>  ->  renderer
//
// The same rule as `slot-alpha.mjs`, one level lower: the catalog is committed,
// so a check can run offline; the bytes are downloaded on demand and every
// download must match the sha256 recorded in the catalog. A mismatch is a hard
// error, never a warning.
//
// Contract per asset (the whole contract, nothing more):
//   id      the store path, e.g. cutouts/vannon-stand-wary.png
//   family  cutout | background | ext | room | opening | prop
//   path    path inside the store (equal to the id today)
//   width   pixel width of the source file
//   height  pixel height of the source file
//   alpha   rgba (real alpha channel) | green (greenscreen, key at compose time) | none
//   sha256  hash of the exact store blob
//   bytes   size of the exact store blob
//   ref     store git ref the blob was pinned from
//
// A missing id throws. A layer that sets `onMissing: 'placeholder'` gets a
// documented, visibly marked placeholder instead — never a different image.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ROOT, CHAPTER } from '../../chapter.config.mjs';

export const STORE = 'vannon-Art/factory-assets';
export const CATALOG_FORMAT = 'agent-factory.store-catalog/1';
// `reference` is a family too: raw camera sources and reference sheets. A
// variant names its raw, so the cast gate reads it — it is never drawn.
// `reference` is a raw source or a reference sheet: read by the cast gate,
// never drawn. `proto` is a prototype: named in the store, never accepted by
// a stack role (ROLE_FAMILY has no entry for it).
// `fx` is a procedural effect plate (rain, glow, sparks, fog): an overlay,
// never a stack role.
export const FAMILIES = Object.freeze(['cutout', 'background', 'ext', 'room', 'opening', 'prop', 'reference', 'proto', 'fx']);
export const ALPHA_MODES = Object.freeze(['rgba', 'green', 'none']);
export const STORE_CACHE = CHAPTER.store.cache;

const CATALOG_PATH = path.join(ROOT, CHAPTER.store.catalog);
let catalogCache = null;
const used = new Map();

export class StoreAssetMissingError extends Error {
  constructor(id, reason) {
    super(`Store-Asset fehlt: ${id} — ${reason}`);
    this.name = 'StoreAssetMissingError';
    this.code = 'STORE_ASSET_MISSING';
    this.id = id;
  }
}

export function loadCatalog(file = CATALOG_PATH) {
  if (catalogCache && file === CATALOG_PATH) return catalogCache;
  if (!fs.existsSync(file)) throw new Error(`Store-Katalog fehlt: ${path.relative(ROOT, file)} (npm run store:catalog)`);
  const catalog = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (catalog.format !== CATALOG_FORMAT) throw new Error(`Store-Katalog: format ${catalog.format} != ${CATALOG_FORMAT}`);
  if (!catalog.assets || typeof catalog.assets !== 'object') throw new Error('Store-Katalog: keine assets');
  if (file === CATALOG_PATH) catalogCache = catalog;
  return catalog;
}

export function catalogEntry(id, { catalog = loadCatalog() } = {}) {
  const entry = catalog.assets[id];
  if (!entry) throw new StoreAssetMissingError(id, 'nicht im Katalog (npm run store:catalog)');
  return { id, ...entry };
}

export function listCatalog() {
  return Object.entries(loadCatalog().assets)
    .map(([id, entry]) => ({ id, ...entry }))
    .sort((a, b) => a.id.localeCompare(b.id));
}

export const sha256 = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex');

/**
 * Is this string an id the committed catalog knows? A store id is lowercase,
 * has no leading slash and appears in the catalog. A repo path never does —
 * the catalog holds store paths only. Synchronous and offline on purpose: the
 * renderer must answer this question without the network.
 */
export function isStoreId(rel) {
  if (typeof rel !== 'string' || !rel || rel.startsWith('/') || rel.startsWith('.') || rel.includes('\\')) return false;
  return Boolean(loadCatalog().assets[rel]);
}

const cachePath = (entry) => path.join(ROOT, STORE_CACHE, entry.path);
const rawUrl = (entry) => `https://raw.githubusercontent.com/${STORE}/${entry.ref}/${entry.path}`;

// Read the bytes for one entry. A cache hit is verified again: a stale or
// truncated cache file is the cheapest way to render the wrong image.
export async function fetchAsset(entry) {
  const target = cachePath(entry);
  if (fs.existsSync(target)) {
    const cached = fs.readFileSync(target);
    if (sha256(cached) === entry.sha256) return target;
    fs.rmSync(target, { force: true });
  }
  const response = await fetch(rawUrl(entry), { headers: { 'User-Agent': 'webkit-factory-store-resolve' } });
  if (!response.ok) throw new StoreAssetMissingError(entry.id, `${response.status} ${rawUrl(entry)}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const digest = sha256(bytes);
  if (digest !== entry.sha256) {
    throw new Error(`Store-Asset ${entry.id}: sha256 ${digest} != Katalog ${entry.sha256}`);
  }
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, bytes);
  return target;
}

/**
 * Resolve one id to a verified local file.
 * @returns {Promise<{id:string,family:string,path:string,width:number,height:number,
 *   alpha:string,sha256:string,ref:string,relative:string,file:string}>}
 */
export async function resolveAsset(id, { catalog = loadCatalog() } = {}) {
  const entry = catalogEntry(id, { catalog });
  const file = await fetchAsset(entry);
  used.set(id, entry);
  return { ...entry, id, file, relative: path.relative(ROOT, file) };
}

/**
 * Turn a layer that names a store id into a layer the composer can draw.
 * `src` becomes an absolute cache path; the store provenance rides along so the
 * build report can name every file that reached a page.
 *
 * Missing id -> throw, unless the layer opts into the documented placeholder.
 * A placeholder never draws a different asset: it draws a marked box.
 */
export async function resolveLayer(layer, { catalog = loadCatalog(), resolve = resolveAsset } = {}) {
  if (!layer.store) return layer;
  try {
    const asset = await resolve(layer.store, { catalog });
    return {
      ...layer,
      src: asset.file,
      storeId: asset.id,
      storeFamily: asset.family,
      storeSha256: asset.sha256,
      storeRef: asset.ref,
      storeRelative: asset.relative,
      storeSource: { width: asset.width, height: asset.height, alpha: asset.alpha },
    };
  } catch (error) {
    if (layer.onMissing !== 'placeholder') throw error;
    if (!(error instanceof StoreAssetMissingError)) throw error;
    used.set(layer.store, { id: layer.store, family: layer.family || 'unknown', missing: true, reason: error.message });
    return { ...layer, placeholder: { id: layer.store, reason: error.message } };
  }
}

export function usedStoreAssets() {
  return [...used.values()].sort((a, b) => a.id.localeCompare(b.id));
}

export function resetStoreUsage() {
  used.clear();
}

