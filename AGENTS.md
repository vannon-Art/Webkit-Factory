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

1. Do not commit new images here. Not one, not as a test.
2. Read assets by logical id (`cast/vannon-stand-wary`), never by a path inside this repo.
3. A new scene, cutout or mask is added to the store and to `index/assets.json` in the same change that references it here.
4. `assets/` in this repo is the old stock. It gets migrated to the store, not extended.
5. The sync step that fills the local cache exists: `chapter01/v2/store-catalog.json` is the committed id -> file contract, `npm run store:catalog` rebuilds it from the store index, and the renderer downloads through `chapter01/v2/store-resolve.mjs` into `out/store-cache/` (gitignored). A missing id throws; a layer may opt into the documented placeholder. See `docs/store-resolution.md`.

## Work rules

- Read before you change. No claim without a command that backs it.
- A change is done when `npm test` and `npm run verify` pass. Say the exit code.
- Determinism: no `Math.random`, no `Date`, no locale, no time zone in the pipeline.
- File names: lowercase, ASCII, hyphens.
- One job, one branch, one pull request. Merge only on green.
- Do not touch `chapter01/**` or `story/beats.json` unless the job names them.
- If a doc and the code disagree, the code wins and the doc gets fixed in the same change.
