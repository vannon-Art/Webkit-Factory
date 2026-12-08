# Post-Production Perspectives — 2026-12-08

Five independent probes of the current Abnahme 01 image set, followed by the sixth connector decision. These are analysis notes, not production claims.

## Scope

All seven pages in `out/abnahme/pages/`, `out/abnahme/contact-sheet.jpg`, the cast contact sheet, the 12 cast cutouts, and the current finish stage.

## 1. Technical possibilities

- The finish point is `applyPolish` in `chapter01/post-production.mjs`: grade, sharpen, vignette, grain, JPEG.
- A new stage belongs between grade and sharpen. Settings and report data belong in `normalizeSettings` and `processTarget`.
- Source hashes, output hashes, dimensions, paths, `settingsHash` and the acceptance proof are invariants. The proof had 32 checks at review time, 36 after the matte extension and 40 after the quality budget.
- Recommended: scale-aware sharpen plus a tone audit.
- Formula: `sigma * (1 + scale * max(0, min(width,height) / referenceMinEdge - 1))`.
- Proposed values: `referenceMinEdge: 1080`, `scale: 0.45`. At 1080 nothing changes. At 1600 × 2200 sigma rises from 0.65 to about 0.79.
- Tone audit: black clip, white clip, mean luma, luma standard deviation.
- Rejected after a real test: global CLAHE at 64 × 64 tiles and `maxSlope: 2`. It hardened text edges and flat areas. Post has no text mask.
- Rejected: global bloom, more vignette, more grain, AI upscale, runtime generation.

## 2. Generative possibilities

- **Do not generate for this polish extension.**
- Two gaps exist: no physical turn pose for action 4, and no native high-resolution cast or plates.
- A new image is justified only by a missing slot or a situation no template can show. Convenience does not qualify.
- The action 4 mirror is not a new angle. If a turn is required, add a fixed `action-turn` slot to the matrix for **all four characters** (4 × 4 = 16 variants), not a Lillith-only image.
- Native HD needs a systematic high-resolution cast and plate pass, not one generated cover.
- Post-production should first fix the matte fringe, crops, text collisions and mirrored composition.
- Any generated asset must be checked in as raw + cutout + metadata, and validated by the matrix. No runtime generation.

## 3. Composition audit

- **High:** Lillith reuses the same `challenge` pose on four pages. Action 2 and action 4 are near-duplicates. Vannon repeats one pose on three pages. The action is a pose loop, not a progression.
- **High:** Text covers faces or heads. Dialogue narration covers Lillith's upper forehead. Action 5 dialogue boxes cover her boots.
- **High:** White matte edges read as stickers.
- **High:** No transition between alley and workshop. Vannon disappears for three panels.
- **Medium:** Headroom is inconsistent. Action 3 cuts Vannon's crown and left fist. Action 2 has about 10 px above the hair.
- **Medium:** Empty lower bands on dialogue and action 5.
- **Medium:** Artwork hand touches a white pipe and merges with the matte edge.
- **Medium:** Dialogue gaze points at the camera, not at the other character.
- **Low:** Contact sheet leaves one empty cell; mug does not read as held.

## 4. Cast consistency audit

- **High:** Lillith's `challenge` pose repeats in artwork, action 1, action 2 and action 4. The mirrored action 4 is the same silhouette.
- **High:** Vannon smiles in action 1, action 3 and dialogue. Action 3 says “No smile”; the dialogue text is accusation. The expression does not match.
- **High:** Every cutout has a pale fringe. Lillith's hair, hand, coat and boots show it strongest.
- **High:** No reliable ground contact. Boots float, or the floor shadow sits at the cutout-box bottom.
- **High:** Key art is upscaled. Plate 880 × 1184 → 1600 × 2200; Lillith 681 × 1142 → about 1024 × 1716.
- **Medium:** Lillith identity drift between `close-amused` and `challenge`: jaw, earrings, coat closure.
- **Medium:** Lillith's hair composites over Vannon's shoulder and reads as if it grows from him.
- **Medium:** Terminal is a flat rectangle over the workshop window.
- **Low:** `lillith-lean-smirk` has a malformed visible hand under crossed arms.

## 5. Finish audit

- **High:** White edge is baked into the cutouts, then amplified by sharpening. In `lillith-challenge.png`, 24.5% of semi-transparent edge pixels are brighter than RGB 225.
- **High:** “HD” is nominal. Key art is 1.86× upscaled; dialogue background is 2.13×.
- **High:** No contact shadow on full-body figures.
- **High:** Action 5 bubbles overlap by 24 px. Both tails point down, away from the speakers.
- **High:** Action 3 clips Vannon's crown.
- **Medium:** Action 1 caption covers boots.
- **Medium:** “KLIRR” is partly behind Lillith's coat.
- **Medium:** Speaker labels are 5.5 pt in the PDF and have 1.87:1 and 2.18:1 contrast.
- **Medium:** Grain is generated at half resolution with nearest scaling. Composer and post add two grain passes and two vignettes.
- **Medium:** Dialogue has a heavy dark scrim from about y1240 down.
- **Low:** Contact sheet labels are not readable. PDF page sizes vary.
- **Good:** JPEG quality 94 / 4:4:4; no blocking at 2×; no visible banding; no highlight clipping; no global color cast; body text is crisp.

## 6. Connector decision

**Add one extension: Matte Edge Finish before compositing. Do not generate images.**

The white fringe is baked into the RGBA edge and is amplified by sharpening. A post-only stage receives flattened JPEGs and cannot remove it. The fix belongs in `chapter01/v2/matte-finish.mjs`, called from the cutout loading path in `composer.mjs`.

### In scope

- Find the 4 px boundary band around transparency.
- Replace bright, low-chroma edge RGB with the nearest deep-interior colour.
- Keep every alpha byte and every dimension unchanged.
- Cache the cleaned canvas and record before/after bright-edge statistics.
- Add synthetic and real-cutout tests.

### Out of scope

- No new images, slots or high-resolution pass.
- No pose, expression, crop, gaze or composition fix.
- No contact shadows without a real foot anchor.
- No global CLAHE, bloom, stronger vignette, extra grain or stronger sharpening.

### Honest claim limit

After the build, the honest claim is: the bright cutout fringe is reduced and measured. The artwork is still upscaled. The action is still a pose loop. Action 3, the bubble overlap and the text collisions remain. The 40 checks prove file integrity, usage caps, finish thresholds and the matte metric, not beauty.

## Shared conclusion

The dominant fixable defect is the matte fringe. The dominant unfixable defects are pose reuse, expression mismatch and source upscaling. This extension fixes the first defect and does not hide the second group with more grain or vignette.
