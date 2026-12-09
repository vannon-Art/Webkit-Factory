# Quality Gates — Mechanical Safeguards

The acceptance gate now checks more than file integrity. It checks the finish amount per scene and per page, tracks cast usage and enforces hard caps. The budget is [`chapter01/quality-budget.json`](../chapter01/quality-budget.json). The proof reads the same file.

## What is enforced

### 1. Finish thresholds per scene and page

Each page must stay inside a window. A page below the minimum is under-finished. A page above the maximum is over-processed.

| Scene | Mean difference | Max delta | Changed pixels |
|---|---:|---:|---:|
| Artwork | 5.0–9.0 | 35–90 | 90–99.5% |
| Action | 4.5–9.0 | 35–90 | 90–99.5% |
| Dialogue | 5.0–9.0 | 35–90 | 90–99.5% |

`ABN-ART-01` has a 5.5 mean minimum. `ABN-ACT-01`, `-02`, `-04`, `-05` have 5.5. `ABN-ACT-03` and `ABN-DLG-01` have 5.0. These page overrides are deliberate; a scene threshold alone is too broad for a finished page.

Current values:

| Page | Mean | Max delta | Changed |
|---|---:|---:|---:|
| ABN-ART-01 | 6.410 | 58 | 97.79% |
| ABN-ACT-01 | 6.984 | 68 | 96.46% |
| ABN-ACT-02 | 6.732 | 68 | 96.28% |
| ABN-ACT-03 | 6.166 | 55 | 95.01% |
| ABN-ACT-04 | 6.813 | 65 | 96.60% |
| ABN-ACT-05 | 6.934 | 70 | 96.52% |
| ABN-DLG-01 | 6.257 | 70 | 94.90% |

### 2. Cast usage tracking and caps

Every cutout or silhouette layer is counted. A mirror counts as the same variant. The report stores totals, per-scene counts, per-page counts, mirrors and page lists.

Current baseline:

- 11 placements, 4 unique variants.
- Action: 7 placements, 3 unique variants, 1 mirror.
- Action top variant: `lillith-challenge`, 4 uses, 57.14% share.
- Artwork: 2 placements, 2 variants.
- Dialogue: 2 placements, 2 variants.

Hard caps:

- Maximum 2 cast placements per page.
- Per-scene maximum placements: artwork 2, action 7, dialogue 2.
- Per-scene minimum unique variants: artwork 2, action 3, dialogue 2.
- Per-scene maximum top-variant share: artwork 0.50, action 0.58, dialogue 0.50.
- Action maximum mirrored placements: 1.
- Per-scene variant caps: action `lillith-challenge` 4, `vannon-stand-wary` 2, `vannon-close-defensive` 1.

These caps are a ratchet. They stop a new build from making the current redundancy worse. They do not remove the existing redundancy.

Targets mark the debt without failing the build:

- Action top-variant share target: 0.40.
- Action `lillith-challenge` target: 2 uses.
- Action `vannon-stand-wary` target: 1 use.

The current proof reports three target warnings.

### 3. Matte thresholds

- At least 4 cutouts must pass the matte stage.
- Bright semi-transparent edge after the pass: at most 1%.
- Reduction from the before value: at least 10 percentage points.
- Alpha must stay unchanged.

Current: 23.25% → 0.08%; alpha unchanged.

### 4. Layout geometry

The renderer reports the boxes it draws (`layoutPanel` in `composer.mjs`);
[`layout-guard.mjs`](../chapter01/v2/layout-guard.mjs) judges that record. It never looks at
pixels, so it cannot judge beauty — but it can prove that a page repeats a shot, uses too
little source resolution or puts text where it does not belong.

| Rule | Threshold | Design that fails |
|---|---|---|
| `duplicate-shot` | same bitmap + same rect in one scene | a mirrored copy counts as a duplicate |
| `upscale` | cutout > 1.25×, plate > 1.6× | key art from an 880 px plate |
| `text-over-face` | text box touches a face circle | a bubble or caption over a head |
| `text-out-of-frame` | box leaves the canvas | caption cut by the page edge |
| `slot-mismatch` | rhythm maps to a cast slot | page says `establishing`, draws an `action` pose |
| `variant-share` | one variant > 50 % of a scene | one pose carries the action |

Known cases live in [`chapter01/layout-baseline.json`](../chapter01/layout-baseline.json) with a
written reason. New findings fail the proof. An entry that no longer matches a finding is
stale and fails too, so a fixed defect cannot keep its permission.

## What is not enforced

These need a composition or cast pass, not a numeric gate:

- Action 3 crown and fist crop.
- Action 5 dialogue-box overlap and downward tails.
- Dialogue caption over Lillith's hair.
- Action 2 `KLIRR` occlusion.
- Missing contact shadows and light direction.
- Vannon's expression mismatch.
- PDF labels below print-safe size.
- Visible plate edges and hard text plates: the data does not say whether an edge is intent or defect.

Three items that used to sit in this list are now detected and baselined by the layout
guard (section 4): repeated poses and the mirrored action 4, the upscaled key art, and
text over a face. The guard reports them; it does not fix them.

## Why this is a ratchet

The current pages are the accepted baseline. A cap set below the current value would fail the build immediately and force an unplanned composition rewrite. The cap is therefore set at the current count. A higher count fails. A lower count is allowed and encouraged. The target values show the intended direction.

## Commands

```bash
npm run abnahme
npm run abnahme:check
npm run layout:check
npm run quality:test
npm run verify
```
