# Quality Gates

The gates exist to stop a page from shipping with a defect that is visible at full
size. Each gate is either a hard cap (fails the proof) or a target (reported as debt).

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

| Page | Mean | Max delta | Changed |
|---|---:|---:|---:|
| ABN-ART-01 | 6.410 | 58 | 97.79% |
| ABN-ACT-01 | 6.984 | 68 | 96.46% |
| ABN-ACT-02 | 6.732 | 68 | 96.28% |
| ABN-ACT-03 | 6.166 | 55 | 95.01% |
| ABN-ACT-04 | 7.035 | 67 | 97.82% |
| ABN-ACT-05 | 7.011 | 65 | 96.65% |
| ABN-DLG-01 | 6.268 | 66 | 95.17% |

Known cases live in [`chapter01/layout-baseline.json`](../chapter01/layout-baseline.json) with a
written reason. New findings fail the proof. An entry that no longer matches a finding is
stale and fails too, so a fixed defect cannot keep its permission. The ceiling
(`maxAccepted`) only goes down.

## What is not enforced

These need a composition or cast pass, not a numeric gate:

- `lillith-close-amused` identity drift against `lillith-challenge`; the `lillith-lean-smirk` hand artefact remains visible.
- Missing contact shadows and light direction.
- Native HD: the key art is still upscaled.
- Vannon's expression mismatch.
- PDF labels below print-safe size.
- Visible plate edges and hard text plates: the data does not say whether an edge is intent or defect.

Three items that used to sit in this list are now detected and baselined by the layout
guard (section 4): repeated poses and the mirrored action 4, the upscaled key art, and
the missing text box edges.

## Why this is a ratchet

The current pages are the accepted baseline. A cap set below the current value would fail
the build immediately and force an unplanned composition rewrite. The cap is therefore
set at the current count. A higher count fails. A lower count is allowed and encouraged.
The target values show the intended direction.

## Commands

```bash
npm run layout:check
npm run repo:size:check
npm run abnahme:check
npm run verify
```
