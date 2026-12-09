# tools/ingest — C1

Sheet slicer, matting comparison, edge finish and colour fingerprint. Python with
Pillow, numpy and rembg. This is an ingest tool, not a renderer step. It writes to
`tools/ingest/out/` by default (or the `--out` you give) and never writes into
`assets/`. The model cache in `tools/ingest/.models/` is written on first use.

## Status

| Part | State | Proof |
|---|---|---|
| Sheet slicer | implemented, tested on synthetic sheets | 9 tests, incl. the Vannon seam failure |
| Matting | u2netp vs isnet-anime on `lillith-close-amused` | contact sheet + mask diff |
| Edge finish | Python port of `chapter01/v2/matte-finish.mjs` | exact parity on all 6 production cutouts |
| Colour fingerprint | 12 cast variants vs their reference portraits | ranking JSON |
| Asset changes | none | `out/` plus the `.models/` cache only |

## Install

```bash
python3 -m venv .venv
.venv/bin/pip install -r tools/ingest/requirements.txt
```

The models go to `tools/ingest/.models/` through `U2NET_HOME`, not to your home
directory. First use downloads `u2netp` (4.6 MB) and `isnet-anime` (176 MB).

## Commands

```bash
# sheet -> strips (auto-detect, refuses to guess)
.venv/bin/python tools/ingest/run.py slice SHEET --out tools/ingest/out/slices --dry-run
.venv/bin/python tools/ingest/run.py slice SHEET --out tools/ingest/out/slices
# four-expression sheet, or a sheet type with an explicit count
.venv/bin/python tools/ingest/run.py slice SHEET --kind expression-4 --out tools/ingest/out/slices
.venv/bin/python tools/ingest/run.py slice SHEET --kind asset-sheet --expected 6 --out tools/ingest/out/slices
# fallback with measured cuts
.venv/bin/python tools/ingest/run.py slice SHEET --regions SHEET.regions.json --out tools/ingest/out/slices

# one image through rembg, trim/feather, edge finish, pad
.venv/bin/python tools/ingest/run.py matte IMAGE --model u2netp --out tools/ingest/out/matte

# both models + contact sheet + mask diff
.venv/bin/python tools/ingest/run.py compare-models IMAGE --out tools/ingest/out/compare

# colour fingerprint, with or without a reference
.venv/bin/python tools/ingest/run.py fingerprint IMAGE --reference PORTRAIT --out tools/ingest/out/fingerprints
.venv/bin/python tools/ingest/run.py cast --out tools/ingest/out

# bright fringe of an existing PNG (repo definition)
.venv/bin/python tools/ingest/run.py fringe CUTOUT.png
```

Every command accepts `--json` and then prints only the payload. A regions file:

```json
{
  "format": "agent-factory.ingest-regions/1",
  "kind": "triptych",
  "axis": "x",
  "cuts": [301, 589],
  "bleed": 2
}
```

`cuts` are absolute pixel positions. Each cut is one boundary; N strips need N-1
cuts. `bleed` trims that many pixels from both sides of a cut so the line does not
show up in a strip. `--kind` sets the count: `triptych` = 3, `expression-4` = 4.
`asset-sheet` has no fixed count, so it needs `--expected` or a regions file. The
slicer never falls back to equal thirds on its own. If the detection finds fewer
lines than expected, it stops and names the candidates.

## Results on the real material

### Matting: one raw, two models

`assets/chapter01/v2/cast/raw/lillith-close-amused.jpg` (880 × 1184). Times are
inference only, after the model was loaded.

| Model | Time | Alpha share | Bright fringe before | after | Output |
|---|---:|---:|---:|---:|---|
| `u2netp` | 0.2–0.3 s | 0.665 | 0.0000 | 0.0000 | 883 × 1208 |
| `isnet-anime` | 1.5–1.7 s | 0.650 | 0.0000 | 0.0000 | 875 × 1208 |

One run on this VM, model load excluded; not a benchmark. Mask IoU: **0.971**. The mask diff ([PNG](out/compare/lillith-close-amused.mask-diff.png))
shows where they disagree: red is u2netp only, blue is isnet-anime only. u2netp keeps
the fine outer hair strands; isnet-anime cuts them off. The bottom centre is the only
place where isnet-anime keeps more. On this art, u2netp is the better source mask. The
model is 6× faster, and its extra area is hair that is actually in the drawing.

Both models show **no bright fringe** on this raw under the repo's definition (luma >
225, chroma < 48, 4 px band). The 15–37% bright fringe in the stored cutouts is old
pipeline debt; the Node finish cleans it at compose time. The new ingest saves the
finished PNG, so the Node pass has nothing left to do.

### The dark-rim trap

rembg 2.0.90 writes RGB = 0 where alpha is 0. A later alpha feather blends that black
into the silhouette and makes a dark rim. `fill_transparent_rgb()` fills the fully
transparent pixels from the nearest visible colour **before** the feather. This is why
the new outputs have a neutral edge. It changes only invisible RGB; alpha stays exact.

### Edge finish parity

The Python port of `matte-finish.mjs` reproduces the production numbers on the six
cutouts in `out/abnahme/report.json`:

| Cutout | Semi pixels | Bright before | Ratio before |
|---|---:|---:|---:|
| lillith-challenge | 12,906 | 3,580 | 0.2774 |
| lillith-close-amused | 14,531 | 4,154 | 0.2859 |
| lillith-lean-smirk | 8,546 | 1,751 | 0.2049 |
| vannon-close-defensive | 10,386 | 1,593 | 0.1534 |
| vannon-desk-guarded | 14,121 | 3,948 | 0.2796 |
| vannon-stand-wary | 9,415 | 1,654 | 0.1757 |

For all six, the Python pass matches the report exactly: `changedPixels`, `ratioAfter`
(including 0.0039 for `vannon-close-defensive`) and both alpha SHA-256 values. The
test reads `out/abnahme/report.json`; it does not keep a second copy. That is a real
parity test, not a screenshot.

### Colour fingerprint

All 12 variants against their reference portrait. The composite is 0–1; lower is
closer. Hair, face and outfit are coarse bands, not landmarks.

| Composite | Variant | Hair | Face | Outfit |
|---:|---|---:|---:|---:|
| 0.272 | lillith-close-amused | 0.339 | 0.292 | 0.185 |
| 0.231 | vannon-stand-wary | 0.180 | 0.229 | 0.285 |
| 0.220 | lillith-lean-smirk | 0.252 | 0.210 | 0.197 |
| 0.196 | shinon-terminal-neutral | 0.186 | 0.143 | 0.213 |
| 0.193 | vannon-desk-guarded | 0.140 | 0.254 | 0.186 |

Lowest: `lhytaria-close-skeptical` at 0.127. The top entry is the same
`lillith-close-amused` that the earlier audit called an identity-drift candidate, with
the hair band as the largest gap. That is a useful indication, not proof: the cutout is
a close-up and the reference is a portrait, so framing alone moves the bands. The
reference portraits are full-bleed and include their background grid, so the full-width
bands measure some background too. Compare ranks, not absolute values.

The stored cutouts still carry 0.1534–0.3722 bright fringe. `shinon-close-concerned`
is the highest at 0.3722; it is not in the six-cutout production report because it is
not used on a page.

### Slicer

There are **no template sheets in this repository**. The two triptychs from the report
are not in `assets/`, so their measured seams (roughly x = 301–305 and 590–595) cannot
be reproduced here. The slicer was tested on synthetic sheets that reproduce these
cases:

* clean triptych, 300/285/285 + 3 px white lines → cuts at 301 and 589, three strips;
* Vannon case, one invisible seam → only one candidate, `slice` stops and asks for a
  regions file, it does not cut at equal thirds;
* four-expression sheet with `--kind expression-4` → four strips;
* `asset-sheet` without `--expected` or a regions file → error;
* regions file with the wrong number of cuts → error.

## Tests

```bash
.venv/bin/python -m unittest discover -s tools/ingest/tests -t tools/ingest
```

26 tests: slicer (including the failure case and `--kind` counts), fringe measure,
edge finish, the six production cutouts against `report.json` (exact ratios, changed
pixels and alpha hashes), the full trim/fill/feather/finish/pad chain, LAB roundtrip,
palette distance and determinism.

## Boundaries

* **No sheets, no real slice.** Put the two sheets in the repo, run `slice --dry-run`,
  then write the regions file from the printed cuts.
* **Fingerprint is colour, not identity.** It cannot see a changed face. Eye colour is
  not measured; the `face` band includes skin, brows and eyes.
* **One raw for the model comparison.** `isnet-anime` can win on other art. The decision
  is visual, this tool gives you the diff.
* **Dark line art is not a fringe.** Only bright, almost neutral pixels in the 4 px band
  are corrected. Dark contours are part of the drawing and stay.
* **No renderer integration.** The outputs are candidates for curation. Nothing is
  copied into `assets/chapter01/v2/cast/` and no contract points at them.
* **No curation ledger yet.** Reference choice, prompt, date and source still live in
  `cast.json` / `sources.json` by hand.
