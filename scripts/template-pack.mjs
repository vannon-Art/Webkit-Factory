// One reader for the template pack canon: assets/templates/templates.json.
//
// Since the migration the canon names no local file. An image entry carries
//
//   store   the id in vannon-Art/factory-assets (e.g. cutouts/tpl-vannon-…png)
//   pack    the path inside assets-templates.zip (e.g. templates/characters/…)
//
// Three readers depend on this one list, so the list lives here:
//   scripts/audit-templates.mjs    recomputes every slot from store bytes
//   scripts/build-asset-zips.mjs   builds the zip from store bytes
//   scripts/store-inventory.mjs    writes the receipts of the removed copies
import fs from 'node:fs';
import path from 'node:path';
import { abs } from '../chapter.config.mjs';

export const CANON = 'assets/templates/templates.json';
// The zip root. `assets/` is gone from the pack: the archive starts at
// `templates/`, exactly as it did when the tree was still tracked.
export const PACK_ROOT = 'templates/';
// Text members of the zip. They stay tracked in this repo (they are not
// pixels) and are copied into the pack.
export const PACK_TEXT = Object.freeze(['SORTIERUNG.md', 'templates.json']);

export function loadCanon(file = abs(CANON)) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

/**
 * Every image of the pack in a stable order.
 * A missing `store` or `pack` is a broken canon, not a warning.
 * @returns {{kind:string,id:string,pack:string,store:string}[]}
 */
export function packImages(canon) {
  const out = [];
  const add = (kind, item) => {
    if (!item || typeof item.pack !== 'string' || typeof item.store !== 'string') {
      throw new Error(
        `template-pack: ${kind} ${item?.id ?? '?'} nennt nicht pack+store ` +
          '(npm run templates:store)',
      );
    }
    const id = item.id ?? path.basename(item.pack, path.extname(item.pack));
    out.push({ kind, id, pack: item.pack, store: item.store });
  };
  for (const slot of canon.entries || []) add('slot', slot);
  for (const item of canon.ambiente || []) add('ambiente', item);
  for (const item of canon.effects || []) add('effect', item);
  for (const item of canon.references || []) add('reference', item);
  return out;
}

/** The repo path a retired pack image used to live at. */
export const repoPathOf = (pack) => `assets/${pack}`;
