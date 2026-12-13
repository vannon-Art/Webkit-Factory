#!/usr/bin/env node
// Sync the cutout alpha from the real asset store into a committed, reproducible
// profile file. The store (vannon-Art/factory-assets) stays the source of truth:
// every profile carries the store path, the sha256 of the exact PNG, its
// licence and a 2-bit alpha mask sampled from that PNG. No image is committed.
//
//   node scripts/store-sync.mjs           download + verify + write profile
//   node scripts/store-sync.mjs --check   rebuild in memory, fail on drift
//
// The downloaded PNGs live in out/store-cache/ (gitignored). A clone without
// network can still run every gate, because the profile is committed and the
// sheet draws from its mask.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ROOT, CHAPTER } from '../chapter.config.mjs';
import { loadChapterModule } from './chapter-modules.mjs';
import sharp from 'sharp';

const OWNER = 'vannon-Art';
const REPO = 'factory-assets';
const REF = 'main';
const CHECK = process.argv.includes('--check');
const CACHE = path.join(ROOT, 'out/store-cache');
const PROFILE = path.join(ROOT, 'chapter01/v2/store-alpha.json');
const FORMAT = 'agent-factory.store-alpha/1';
const MASK_WIDTH = 96;

const { ACTION_LAYOUTS } = await loadChapterModule('actionLayouts');
const storeIds = [...new Set(ACTION_LAYOUTS.flatMap((layout) => layout.action.slots.map((slot) => slot.storeId)))].sort();

const sha256 = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex');

async function getJson(url) {
  const response = await fetch(url, { headers: { 'User-Agent': 'webkit-factory-store-sync' } });
  if (!response.ok) throw new Error(`store-sync: ${response.status} ${url}`);
  return response.json();
}

const index = await getJson(`https://api.github.com/repos/${OWNER}/${REPO}/contents/index/cutouts.json?ref=${REF}`);
const indexJson = JSON.parse(Buffer.from(index.content, 'base64').toString('utf8'));
const byPath = new Map(indexJson.map((entry) => [entry.path, entry]));

// Fallback for store ids that are not cutouts (e.g. proto/ or references/):
// resolve them through the assets index, so a migrated cutout keeps its alpha profile.
const assetsIndex = await getJson(`https://raw.githubusercontent.com/${OWNER}/${REPO}/${REF}/index/assets.json`);
const assetsByPath = new Map((assetsIndex.assets || []).map((entry) => [entry.path, entry]));
// Map a migrated store id back to its cast character, so the alpha profile
// keeps the right owner (the store index has no character for proto/reference).
let castCharByStore = new Map();
try {
  const cast = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/chapter01/v2/cast/cast.json'), 'utf8'));
  for (const ch of cast.characters || []) {
    for (const v of ch.variants || []) {
      if (typeof v.store === 'string') castCharByStore.set(v.store, ch.id);
      if (typeof v.rawStore === 'string') castCharByStore.set(v.rawStore, ch.id);
    }
    if (typeof ch.reference === 'string') castCharByStore.set(ch.reference, ch.id);
  }
} catch { /* no cast: fall back to null */ }
for (const id of storeIds) {
  if (byPath.has(id)) continue;
  const a = assetsByPath.get(id);
  if (!a) throw new Error(`store-sync: Store-ID fehlt in beiden Indizes: ${id}`);
  byPath.set(id, {
    path: a.path,
    sha256: a.sha256,
    bytes: a.bytes,
    width: a.width,
    height: a.height,
    license: a.license,
    character: a.character || castCharByStore.get(id) || null,
    pose: a.pose || null,
    emotion: a.emotion || null,
    framing: a.framing || null,
    angle: a.angle || null,
  });
}

const missing = storeIds.filter((id) => !byPath.has(id));
if (missing.length) throw new Error(`store-sync: Store-IDs fehlen im Index: ${missing.join(', ')}`);

// Cheap provenance gate for CI: compare the committed profile with the live
// store index. No pixel download, one API call.
if (CHECK) {
  const current = JSON.parse(fs.readFileSync(PROFILE, 'utf8'));
  const drift = [];
  for (const id of storeIds) {
    const entry = byPath.get(id);
    const profile = current.cutouts[id];
    if (!profile) { drift.push(`${id}: fehlt im Profil`); continue; }
    for (const key of ['sha256', 'bytes', 'width', 'height', 'license', 'character', 'pose', 'emotion', 'framing']) {
      if (entry[key] !== profile[key]) drift.push(`${id}.${key}: ${profile[key]} != ${entry[key]}`);
    }
  }
  if (drift.length) {
    console.error('STORE FAIL: chapter01/v2/store-alpha.json weicht vom Store-Index ab');
    for (const line of drift.slice(0, 10)) console.error(`  ${line}`);
    process.exit(1);
  }
  console.log(`STORE PASS: ${storeIds.length} Cutouts stimmen mit dem Store-Index überein`);
  process.exit(0);
}

const commit = await getJson(`https://api.github.com/repos/${OWNER}/${REPO}/commits/${REF}`);

const profiles = {};
for (const id of storeIds) {
  const entry = byPath.get(id);
  const cachePath = path.join(CACHE, id);
  fs.mkdirSync(path.dirname(cachePath), { recursive: true });
  const response = await fetch(`https://raw.githubusercontent.com/${OWNER}/${REPO}/${REF}/${id}`, {
    headers: { 'User-Agent': 'webkit-factory-store-sync' },
  });
  if (!response.ok) throw new Error(`store-sync: ${response.status} ${id}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const digest = sha256(bytes);
  if (digest !== entry.sha256) {
    throw new Error(`store-sync: ${id} sha256 ${digest} != Index ${entry.sha256}`);
  }
  fs.writeFileSync(cachePath, bytes);

  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] <= 8) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) throw new Error(`store-sync: ${id} hat keinen Alpha-Pixel`);
  const bbox = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  const from = y0 + Math.round(bbox.h * 0.28);
  const to = y0 + Math.round(bbox.h * 0.82);
  let hx0 = width, hx1 = -1, hy0 = height, hy1 = -1;
  for (let y = from; y <= to; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      if (data[(y * width + x) * 4 + 3] <= 8) continue;
      if (x < hx0) hx0 = x;
      if (x > hx1) hx1 = x;
      if (y < hy0) hy0 = y;
      if (y > hy1) hy1 = y;
    }
  }
  const hand = hx1 < 0 ? { ...bbox } : { x: hx0 - bbox.x, y: hy0 - bbox.y, w: hx1 - hx0 + 1, h: hy1 - hy0 + 1 };

  // 2-bit alpha mask, sampled from the store PNG. Four pixels per byte.
  const maskW = Math.min(MASK_WIDTH, width);
  const maskH = Math.max(1, Math.round((height * maskW) / width));
  const packed = Buffer.alloc(Math.ceil((maskW * maskH) / 4));
  for (let my = 0; my < maskH; my += 1) {
    for (let mx = 0; mx < maskW; mx += 1) {
      const sx = Math.min(width - 1, Math.floor(((mx + 0.5) * width) / maskW));
      const sy = Math.min(height - 1, Math.floor(((my + 0.5) * height) / maskH));
      const alpha = data[(sy * width + sx) * 4 + 3];
      const level = Math.max(0, Math.min(3, Math.round(alpha / 85)));
      const index = my * maskW + mx;
      packed[index >> 2] |= level << (6 - 2 * (index % 4));
    }
  }

  profiles[id] = {
    storeId: id,
    sha256: entry.sha256,
    bytes: entry.bytes,
    width,
    height,
    license: entry.license || 'unknown',
    character: entry.character || null,
    pose: entry.pose || null,
    emotion: entry.emotion || null,
    framing: entry.framing || null,
    angle: entry.angle || null,
    bbox,
    hand,
    mask: { w: maskW, h: maskH, levels: 4, data: packed.toString('base64') },
  };
}

const next = {
  format: FORMAT,
  store: `${OWNER}/${REPO}`,
  ref: REF,
  storeCommit: commit.sha,
  indexSha256: sha256(Buffer.from(JSON.stringify(indexJson))),
  cutouts: profiles,
};
const text = `${JSON.stringify(next, null, 2)}\n`;

fs.mkdirSync(path.dirname(PROFILE), { recursive: true });
fs.writeFileSync(PROFILE, text);
console.log(`store: ${storeIds.length} Cutouts von ${OWNER}/${REPO} @ ${commit.sha.slice(0, 12)}`);
for (const id of storeIds) {
  const p = profiles[id];
  console.log(`  ${id} ${p.width}x${p.height} bbox ${p.bbox.w}x${p.bbox.h} aspect ${(p.bbox.w / p.bbox.h).toFixed(3)}`);
}
