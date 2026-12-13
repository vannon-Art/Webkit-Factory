# AGENTS.md

Rules for this repo. Read them before you touch a file.

## What this repo is

Code, story data and build tooling for the manhwa pipeline. No binary art. The pipeline must stay cloneable and its diffs must stay readable.

## Assets live somewhere else

All cutouts, background plates, view masks, props, effects, fonts and reference sheets live in the private repo `vannon-Art/factory-assets`:

```
cast/<character>/<character>-<pose>.png
backgrounds/<scene>/scene.json
backgrounds/<scene>/<view>/{plate,glass,frame,opening,silhouette,reflection}.svg
props/  fx/  palettes/  fonts/  references/
index/assets.json   <- the one sorted list, with sha256 and licence
```

Rules that follow from this:

1. Do not commit new images here. Not one, not as a test. The only images tracked in `assets/` are the stock that `docs/store-gaps.md` lists as candidates; frozen, not extended. The template pack has no images here: its canon `assets/templates/templates.json` names a store id and the pack path per file, and the pack is built from the store (see `docs/template-pack.md`).
2. Read assets by logical id (`cutouts/vannon-stand-wary.png`), never by a path inside this repo. A layer names the id in `store` or in `src`; `chapter01/v2/composer-layers.mjs` resolves it through the catalog. The two remaining repo paths in the Abnahme contracts (`workshop-wide.jpg`, `door.jpg`) are declared gaps, not a pattern.
3. A new scene, cutout or mask is added to the store and to `index/assets.json` in the same change that references it here.
4. `assets/` in this repo is the old stock. It gets migrated to the store, not extended. `CHAPTER.store.plates` names the plates the store already holds; `CHAPTER.store.localCutouts` is the closed list of cutouts the store lacks.
5. The sync step that fills the local cache exists: `chapter01/v2/store-catalog.json` is the committed id -> file contract, `npm run store:catalog` rebuilds it from the store index, and the renderer downloads through `chapter01/v2/store-resolve.mjs` into `out/store-cache/` (gitignored). A missing id throws; a layer may opt into the documented placeholder. See `docs/store-resolution.md`.
6. `npm run store:inventory` measures the state of the migration by sha256: tracked repo images that are byte-identical to a store file (duplicates), repo images without a store copy (gaps, listed in `docs/store-gaps.md` with a reason), and the `migrated` receipt in `docs/store-inventory.json`. `npm run store:inventory:check` fails when a duplicate reappears, when a receipt no longer matches the store, or when a migrated file comes back. Do not delete a repo image without a store copy: that loses the only bytes.

## Prototypes live in the store, not here

A prototype, an experiment or a one-off try belongs in the store. This repo keeps the name and the status, never the pixels.

- **Name:** `proto-<area>-<slug>[-<variant>].<ext>`, lowercase ASCII, hyphen-separated. `<area>` is one of `cast`, `bg`, `fx`, `ui`, `study`; `<slug>` says what is tried, not who tried it. Examples: `proto-cast-vannon-hood-test.png`, `proto-bg-workshop-wetfloor-v2.jpg`.
- **Family:** its own family, `proto`. It is not `ext-`, `room-`, `opening-`, `prop-` or a cutout. No stack role maps to `proto`, so a page contract that names a prototype fails validation instead of rendering it as an asset.
- **Status:** the store index entry carries `"status": "prototype"` next to the sha256. A prototype is not `keep` and not `reject`; it is a candidate. Promoting it means a new entry under the real family (new file, new sha256), and the prototype entry is deleted, not renamed.
- **Local work:** scratch files go to `Prototypen/` (gitignored) and stay there. If a prototype must survive or be shared, it goes to the store. It never moves into `assets/`.
- **Reference:** a story may point at a prototype for a test page, but the page is then a prototype page, not an acceptance page. Acceptance pages only read non-prototype families.

## Work rules

- Read before you change. No claim without a command that backs it.
- A change is done when `npm test` and `npm run verify` pass. Say the exit code.
- Determinism: no `Math.random`, no `Date`, no locale, no time zone in the pipeline.
- File names: lowercase, ASCII, hyphens.
- One job, one branch, one pull request. Merge only on green.
- Do not touch `chapter01/**` or `story/beats.json` unless the job names them.
- If a doc and the code disagree, the code wins and the doc gets fixed in the same change.
