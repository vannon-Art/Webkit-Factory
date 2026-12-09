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
| ABN-ACT-04 | 7.035 | 67 | 97.82% |
| ABN-ACT-05 | 7.011 | 66 | 96.64% |
| ABN-DLG-01 | 6.269 | 68 | 95.18% |

### 2. Cast usage tracking and caps

Every cutout or silhouette layer is counted. A mirror counts as the same variant. The report stores totals, per-scene counts, per-page counts, mirrors and page lists.

Current baseline:

- 11 placements, 6 unique variants.
- Action: 7 placements, 6 unique variants, 0 mirrors.
- Action top variant: `lillith-challenge`, 2 uses, 28.57% share.
- Action variants: `lillith-challenge` 2; `lillith-close-amused`, `lillith-lean-smirk`, `vannon-close-defensive`, `vannon-desk-guarded`, `vannon-stand-wary` 1 each.
- Artwork: 2 placements, 2 variants.
- Dialogue: 2 placements, 2 variants.

Hard caps:

- Maximum 2 cast placements per page.
- Per-scene maximum placements: artwork 2, action 7, dialogue 2.
- Per-scene minimum unique variants: artwork 2, action 3, dialogue 2.
- Per-scene maximum top-variant share: artwork 0.50, action 0.40, dialogue 0.50.
- Action maximum mirrored placements: 0.
- Per-scene variant caps: action `lillith-challenge` 2; `lillith-close-amused`, `lillith-lean-smirk`, `vannon-close-defensive`, `vannon-desk-guarded`, `vannon-stand-wary` 1 each.

Targets now match the Action baseline:

- Action top-variant share target: 0.40.
- Action `lillith-challenge` target: 2 uses.
- Action `vannon-stand-wary` target: 1 use.

The current proof reports **zero target warnings**. The Action hard caps equal the former target values, so a repeat now fails the proof instead of only adding a warning.

### 3. Matte thresholds

- At least 4 cutouts must pass the matte stage.
- Bright semi-transparent edge after the pass: at most 1%.
- Reduction from the before value: at least 10 percentage points.
- Alpha must stay unchanged.

Current: 6 cutouts, 23.86% → 0.06%; alpha unchanged.

## What is not enforced

These need a composition or cast pass, not a numeric gate:

- Action 3 crown and fist crop.
- Action 5 dialogue-box overlap and downward tails.
- Dialogue caption over Lillith's hair.
- Action 2 `KLIRR` occlusion.
- `lillith-close-amused` identity drift against `lillith-challenge`; the `lillith-lean-smirk` hand artefact remains visible.
- Missing contact shadows.
- Native HD: the key art is still upscaled.
- Vannon's expression mismatch.
- PDF labels below print-safe size.
- Text collision in general. The renderer does not expose text boxes and face masks to the gate.

## Closed in the Action pass

- `lillith-challenge`: 4 uses → 2.
- `vannon-stand-wary`: 2 uses → 1.
- Action top-variant share: 57.14% → 28.57%.
- Action mirrored placements: 1 → 0.
- Action unique variants: 3 → 6.
- Action 4 is now a `lillith-close-amused` reaction. Action 5 is a seated `vannon-desk-guarded` against `lillith-lean-smirk`.

The Action cast redundancy is no longer open debt. The proof has zero warnings and zero cap violations.

## Why the caps are a ratchet

The current pages are the accepted baseline. The Action caps are now set at the clean baseline, not above it. A higher count fails. A lower count is allowed. The target values no longer mark debt because the baseline meets them.

## Commands

```bash
npm run abnahme
npm run abnahme:check
npm run quality:test
```
