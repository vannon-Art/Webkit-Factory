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
  // A tampered or truncated catalog must fail loudly here, not render a wrong
  // image later. This is the same per-entry contract fetchAsset enforces.
  for (const [id, entry] of Object.entries(catalog.assets)) {
    if (!/^[0-9a-f]{64}$/.test(entry?.sha256 || '')) throw new Error(`Store-Katalog: ${id} sha256 ungültig (npm run store:catalog)`);
    if (!Number.isInteger(entry.bytes) || entry.bytes <= 0) throw new Error(`Store-Katalog: ${id} bytes ungültig (npm run store:catalog)`);
    if (!(entry.width > 0) || !(entry.height > 0)) throw new Error(`Store-Katalog: ${id} Maße ungültig (npm run store:catalog)`);
    if (!/^([0-9a-f]{40}|main)$/.test(entry.ref || '')) throw new Error(`Store-Katalog: ${id} ref ungültig: ${entry.ref} (npm run store:catalog)`);
  }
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

// The cache path must stay under the cache dir, even if an entry's `path`
// were `../..`. A catalog is committed input, but a renderer must never write
// outside its cache.
function cacheTarget(entry) {
  const cacheAbs = path.resolve(ROOT, STORE_CACHE);
  const target = path.resolve(cachePath(entry));
  if (target !== cacheAbs && !target.startsWith(cacheAbs + path.sep)) {
    throw new Error(`Store-Asset ${entry.id}: Cache-Pfad außerhalb von ${STORE_CACHE}: ${entry.path}`);
  }
  return target;
}

// Download hardening: a hung or oversized response fails fast instead of
// blocking the build or exhausting memory. sha256 + byte length must both
// match the catalog before anything is written, and the write is atomic
// (temp file + rename), so a killed build never leaves a poisoned cache.
// STORE_FETCH_TIMEOUT_MS / STORE_FETCH_RETRIES override only the timing; the
// integrity checks are not configurable.
const FETCH_TIMEOUT_MS = Number(process.env.STORE_FETCH_TIMEOUT_MS) || 30000;
const FETCH_RETRIES = Number.isInteger(Number(process.env.STORE_FETCH_RETRIES))
  ? Math.max(0, Math.min(3, Number(process.env.STORE_FETCH_RETRIES)))
  : 2;

async function fetchBytesOnce(entry, url, fetchImpl) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetchImpl(url, { headers: { 'User-Agent': 'webkit-factory-store-resolve' }, signal: controller.signal });
    if (!response.ok) throw new StoreAssetMissingError(entry.id, `${response.status} ${url}`);
    if (!response.body) throw new StoreAssetMissingError(entry.id, `kein Body ${url}`);
    // Stream first and cap while reading: a lying content-length (0, missing,
    // too large) must not decide the outcome. Wrong length is caught after
    // the loop by the byte-count check in fetchAsset.
    const chunks = [];
    let total = 0;
    for await (const chunk of response.body) {
      total += chunk.length;
      if (total > entry.bytes) throw new Error(`Store-Asset ${entry.id}: Download größer als Katalog (${total} > ${entry.bytes} Bytes)`);
      chunks.push(chunk);
    }
    const declared = Number(response.headers?.get?.('content-length'));
    if (Number.isFinite(declared) && declared > 0 && declared !== entry.bytes) {
      throw new Error(`Store-Asset ${entry.id}: content-length ${declared} != Katalog ${entry.bytes}`);
    }
    return Buffer.concat(chunks, total);
  } finally {
    clearTimeout(timer);
  }
}

// Read the bytes for one entry. A cache hit is verified again: a stale or
// truncated cache file is the cheapest way to render the wrong image.
export async function fetchAsset(entry, { fetchImpl = globalThis.fetch } = {}) {
  const target = cacheTarget(entry);
  if (fs.existsSync(target)) {
    const cached = fs.readFileSync(target);
    if (cached.length === entry.bytes && sha256(cached) === entry.sha256) return target;
    fs.rmSync(target, { force: true });
  }
  const url = rawUrl(entry);
  let lastError = null;
  for (let attempt = 0; attempt <= FETCH_RETRIES; attempt += 1) {
    try {
      const bytes = await fetchBytesOnce(entry, url, fetchImpl);
      if (bytes.length !== entry.bytes) {
        throw new Error(`Store-Asset ${entry.id}: Länge ${bytes.length} != Katalog ${entry.bytes}`);
      }
      const digest = sha256(bytes);
      if (digest !== entry.sha256) {
        throw new Error(`Store-Asset ${entry.id}: sha256 ${digest} != Katalog ${entry.sha256}`);
      }
      fs.mkdirSync(path.dirname(target), { recursive: true });
      const tmp = `${target}.tmp-${process.pid}-${attempt}`;
      fs.writeFileSync(tmp, bytes);
      fs.renameSync(tmp, target);
      return target;
    } catch (error) {
      lastError = error;
      // A missing asset or a hash mismatch is a fact, not a flake: retrying
      // would only repeat it. Timeouts and network errors retry.
      if (error instanceof StoreAssetMissingError) throw error;
      if (/sha256|content-length|größer als Katalog|Länge /.test(error.message)) throw error;
      if (attempt === FETCH_RETRIES) throw error;
    }
  }
  throw lastError;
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

