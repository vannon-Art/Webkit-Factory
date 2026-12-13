# Quality Gates

The gates exist to stop a page from shipping with a defect that is visible at full
size. Each gate is either a hard cap (fails the proof) or a target (reported as debt).
A green proof is necessary but not sufficient: a human must sign the page list.

## 1. Finish thresholds

`chapter01/quality-budget.json` sets, per scene and per page, the minimum and maximum
of three post-finish metrics: mean absolute difference, maximum channel delta and the
changed-pixel ratio. A page that was not graded, not sharpened or not grained fails.

## 2. Matte and usage

The matte metric compares the bright fringe around a cutout before and after the matte
pass. Usage counts every cutout placement per scene and per page and caps it. Both are
hard checks: a page that adds a pose without adding a beat fails.

## 3. Layout guard

`chapter01/v2/layout-guard.mjs` judges the geometry the composer reports, not the
pixels. Twelve rule IDs:

| Rule | Trigger |
|---|---|
| `duplicate-shot` | same bitmap in the same box twice in one scene |
| `upscale` | cutout over 1.25x or plate over 1.6x |
| `face-out-of-frame` | more than half a face radius outside its cell |
| `text-over-face` | a text box intersects a face circle |
| `text-out-of-frame` | a text box leaves its cell |
| `text-invalid-box` | a text box has no finite numbers |
| `slot-mismatch` | rhythm maps to a cast slot | page says `establishing`, draws an `action` pose |
| `variant-share` | one variant over 50 % of a scene |
| `rhythm-unmapped` | an unknown rhythm value |
| `actor-unmapped` | a cutout without cast variant or face anchor |
| `layout-format` | a foreign layout record |
| `layout-missing` | a page without a layout record |

Post-Finish, measured:

<!-- POST-FINISH:START -->
| Page | Mean | Max delta | Changed |
|---|---:|---:|---:|
| ABN-ART-01 | 6.412 | 61 | 97.87% |
| ABN-ACT-01 | 7.100 | 69 | 95.97% |
| ABN-ACT-02 | 7.253 | 69 | 96.15% |
| ABN-ACT-03 | 6.811 | 60 | 97.21% |
| ABN-ACT-04 | 6.778 | 67 | 95.27% |
| ABN-ACT-05 | 6.751 | 65 | 98.73% |
| ABN-DLG-01 | 7.217 | 68 | 96.47% |
<!-- POST-FINISH:END -->

Known cases live in [`chapter01/layout-baseline.json`](../chapter01/layout-baseline.json) with a
written reason. New findings fail the proof. An entry that no longer matches a finding is
stale and fails too, so a fixed defect cannot keep its permission. The ceiling
(`maxAccepted`) only goes down.

## What is not enforced

These need a composition or cast pass, not a numeric gate:

- `lillith-close-amused` identity drift against `lillith-challenge`; the `lillith-lean-smirk` hand artefact remains visible.
- Terminal and other non-text layers are not in the layout record: `text-over-face` only judges text-layer boxes, so a terminal window can cover a face unjudged (see `docs/schichtkuchen-pruefung.md`).
- Native HD: the key art is still upscaled.
- Vannon's expression mismatch.
- PDF labels below print-safe size.
- Visible plate edges and hard text plates: the data does not say whether an edge is intent or defect.

Three items that used to sit in this list are now detected and baselined by the layout
guard (section 4): repeated poses and the mirrored action 4, the upscaled key art, and
the missing text box edges. Contact shadows are drawn (floor shadow in
`drawCutoutLayer`); a light direction per figure is not modelled. Fog does not exist
as a layer.

## Why this is a ratchet

The current pages are the accepted baseline. A cap set below the current value would fail
the build immediately and force an unplanned composition rewrite. The cap is therefore
set at the current count. A higher count fails. A lower count is allowed and encouraged.
The target values show the intended direction.

## 3b. Action-slot rules

`chapter01/v2/action-layouts.mjs` adds 20 action layouts to the same registry.
Each carries slot markers. `chapter01/v2/slot-fit.mjs` judges every marker
against the alpha of the store cutout named by the slot. The alpha comes from
`vannon-Art/factory-assets`: `npm run store:sync` downloads the file, verifies
its sha256 against the store index and writes `chapter01/v2/store-alpha.json`;
`npm run store:check` compares that profile with the live index and runs in
`verify`. `npm run layouts:slots` fails on any rule break:

| Rule | Trigger |
|---|---|
| `single-bleed` | a figure leaves its panel through two edges, or through an edge it did not declare |
| `overlap-order` | two slot boxes overlap without a declared draw order that matches `z` |
| `hands-visible` | the hand band (28–82 % of the figure) is cut by the panel edge |
| `headroom-4pct` | less than 4 % of the panel height clear on an edge that does not bleed |
| `bubble-clear` | the reserved speech-bubble area leaves its cell or cuts a figure |

## 4. Human review

`chapter01/review.json` is the human sign-off. It names the reviewer, the date and
the reviewed page IDs. `abnahme:check` fails when the file is missing, when a field is
empty, or when the page list does not match the seven pages in `report.json`. The file is
a tracked input (not under `out/`), so a fresh CI clone can run the proof; a rebuild
copies it into `out/abnahme/` but never writes it.

Sign it without editing JSON by hand:

```bash
npm run review:sign -- "vannon"
```

The command writes the reviewer, the current local date and the seven page IDs from
`out/abnahme/proof.json` to `chapter01/review.json`. An existing `role` and `note`
are kept. Run `npm run abnahme:check` afterwards to refresh the proof and README.

```json
{
  "format": "agent-factory.abnahme-review/1",
  "reviewer": "vannon",
  "date": "2026-12-09",
  "pages": ["ABN-ART-01", "ABN-ACT-01", "..."]
}
```

This gate proves only that a named person looked at the listed pages. It does not make
the geometry checks true, and it does not replace them.

## 5. Golden snapshot

`chapter01/golden/abnahme01.json` is a frozen fixture, not the live chapter. It stores
the seven page hashes, `report.json` without `generatedAt`, and `proof.json`.
`npm run golden:check` fails when a hash, a report value or a proof check changes.
`npm run golden:freeze` writes a new fixture; it is a deliberate act, not a build step.
The fixture makes a refactor prove that it changed nothing before it can update its own
baseline.

`report.json` and `proof.json` get a fixed `generatedAt` from `chapter.config.mjs`.
`SOURCE_DATE_EPOCH` overrides it for reproducible-build tooling; the system clock never
does. The PDF is not part of the snapshot: pdf-lib writes its own timestamp.

## Commands

```bash
npm run golden:check
npm run layout:check
npm run repo:size:check
npm run abnahme:check
npm run verify
```
