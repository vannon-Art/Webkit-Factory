// Alpha profiles for layout slots. The data comes from the real asset store:
// `scripts/store-sync.mjs` downloads each cutout from vannon-Art/factory-assets,
// verifies its sha256 against the store index and writes the profile here
// (bbox, hand band, 2-bit alpha mask). No image is committed and no shape is
// drawn by hand.
//
// The profile is committed, so every gate and the sheet work on a fresh clone
// without network. `npm run store:sync` refreshes it from the store.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../../chapter.config.mjs';

export const STORE_PROFILE = 'chapter01/v2/store-alpha.json';
export const STORE = 'vannon-Art/factory-assets';
const CACHE = new Map();

function loadStore() {
  if (!CACHE.has('store')) {
    const file = path.join(ROOT, STORE_PROFILE);
    if (!fs.existsSync(file)) throw new Error(`slot-alpha: ${STORE_PROFILE} fehlt (npm run store:sync)`);
    CACHE.set('store', JSON.parse(fs.readFileSync(file, 'utf8')));
  }
  return CACHE.get('store');
}

export function storeProfile() {
  return loadStore();
}

// `storeId` is the path inside the store, e.g. cutouts/vannon-stand-wary.png.
export async function alphaProfile(storeId) {
  const entry = loadStore().cutouts[storeId];
  if (!entry) throw new Error(`slot-alpha: ${storeId} fehlt im Store-Profil (npm run store:sync)`);
  return entry;
}

export async function profilesFor(layouts) {
  const map = new Map();
  for (const layout of layouts) {
    for (const slot of layout.action.slots) {
      if (!map.has(slot.storeId)) map.set(slot.storeId, await alphaProfile(slot.storeId));
    }
  }
  return map;
}

// Unpack the 2-bit mask from the store profile: one level (0..3) per pixel.
export function maskPixels(profile) {
  const { w, h, data } = profile.mask;
  const packed = Buffer.from(data, 'base64');
  const levels = new Uint8Array(w * h);
  for (let i = 0; i < levels.length; i += 1) {
    levels[i] = (packed[i >> 2] >> (6 - 2 * (i % 4))) & 3;
  }
  return { w, h, levels };
}
