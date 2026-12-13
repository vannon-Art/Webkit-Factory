// Which store ids the repo reads. Pure file reads: no network, no sharp, no clock.
//
// Two callers share this one list, and that is the point:
//   - scripts/store-catalog.mjs builds chapter01/v2/store-catalog.json from it,
//   - chapter01/v2/store-resolve.test.mjs holds the committed catalog to it.
// A reader that stops naming an id (a cutout leaves the cast, a layer is
// dropped, the template canon changes) therefore fails a test, not a fetch. A
// forgotten `npm run store:catalog` shows up before the push, offline.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { CHAPTER, ROOT } from '../../chapter.config.mjs';

const { ACTION_LAYOUTS } = await import(pathToFileURL(path.join(ROOT, CHAPTER.modules.actionLayouts)).href);

export function familyOf(id) {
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

// Every store id the repo reads, in a stable order: scene contracts plus the
// cast catalog. The cast is data, not a scene, and a variant's cutout and raw
// are read by the cast gate — so they belong in the catalog too.
export function readerIds() {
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
