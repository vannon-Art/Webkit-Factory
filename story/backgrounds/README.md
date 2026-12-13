# Background kit

Ten places, each drawn once as deterministic vector data and rendered from four
camera angles. Every place is a full 360° room, not four unrelated pictures: the
same layers produce the front, left, back and right view. No image API, no
network, no font and no clock are involved.

All ten places are built: one file per id in [`scenes/`](scenes/).
`npm run bg:check` renders 10 × 4 views and 160 masks. The location map is
complete; no scene id is missing.

```bash
npm run bg:check                                  # validate, render, assert
npm run bg:render -- backstreet front             # print one SVG
npm run bg:render -- workshop left --out /tmp/bg  # write /tmp/bg/workshop/left.svg
npm run bg:masks                                  # write story/backgrounds/out
npm run bg:masks -- --out /tmp/bg --png           # also PNG copies
```

npm prints its own two-line script banner before the program. When you need
only the document on stdout, use `npm run --silent bg:render -- <scene> <view>`
or call `node story/backgrounds/cli.mjs render <scene> <view>` directly.

## Files

| File | Content |
|---|---|
| [`rig.json`](rig.json) | Exactly four views (`front`, `left`, `back`, `right`) and the shared camera |
| [`places.json`](places.json) | One id per place, with every role: scene, master plate, room, opening, props, masks, states, views |
| [`locations.json`](locations.json) | The alias table: old story spelling to place id, ends 2027-06-30 |
| [`scene.schema.mjs`](scene.schema.mjs) | Loader and validator; concrete error per field |
| [`render.mjs`](render.mjs) | The projection: one scene and one view in, one SVG out |
| [`cli.mjs`](cli.mjs) | `bg:render`, `bg:masks`, `bg:check` |
| [`scenes/*.json`](scenes/) | One place per file; the file name is the scene id |
| [`background.test.mjs`](background.test.mjs) | Contract, determinism, CLI, recipe wiring |
| [`cast-places.json`](cast-places.json) | The 18 cast places in three categories; a reference, not read by the renderer |
| [`place-masks.json`](place-masks.json) | Sky rectangles and light direction per cast place, read by `scripts/place-state.mjs` |

`rig.json` is fixed:

```json
{
  "views": [
    { "id": "front", "yaw": 0 }, { "id": "left", "yaw": 90 },
    { "id": "back", "yaw": 180 }, { "id": "right", "yaw": 270 }
  ],
  "eyeHeight": 1.6,
  "fovDeg": 60,
  "horizon": 0.42
}
```

`eyeHeight` is metres, `fovDeg` is the horizontal field of view, `horizon` is
the eye line as a fraction of the frame height. All three are used by the
renderer, not decoration.

## Scene file

Every field is required. Unknown fields are an error. The file name must equal
`id` and `locations[location]` must equal `id`.

```json
{
  "id": "backstreet",
  "label": "Backstreet, rain",
  "location": "backstreet",
  "size": { "width": 1200, "height": 1800 },
  "palette": { "sky": "#0d1826", "wall": "#26303f", "accent": "#38bdf8" },
  "layers": [
    {
      "id": "sky",
      "depth": 0.0,
      "z": 0,
      "visibleYaw": [0, 360],
      "art": [{ "type": "rect", "x": 0, "y": 0, "w": 1200, "h": 1800, "fill": "@sky" }]
    }
  ],
  "cutouts": {
    "openings": [
      {
        "id": "window-shop",
        "kind": "window",
        "depth": 0.24,
        "polygon": [[240, 880], [960, 880], [960, 1160], [240, 1160]],
        "interiorLayer": "shop-interior",
        "exteriorLayer": "facade-front",
        "glass": true
      }
    ],
    "reflective": [{ "id": "puddle-mirror", "source": "front", "opacity": 0.42 }]
  },
  "lights": [{ "id": "neon", "x": 0.5, "y": 0.352, "color": "#38bdf8", "radius": 0.34, "intensity": 4.5 }]
}
```

| Field | Rule |
|---|---|
| `id` | kebab-case, unique, same as the file name |
| `label` | non-empty text |
| `location` | a key of the `locations.json` alias table; that key must map to this scene id |
| `size.width/height` | integers 64..4096; every mask uses the same size |
| `palette` | hex colours; `sky`, `wall`, `accent` are required, other keys are allowed |
| `layers` | at least one; every view must have one layer with `depth > 0` |
| `cutouts.openings` | at least one; at least one opening with `glass: true` |
| `cutouts.reflective` | at least one |
| `lights` | a list; may be empty |

A colour is `#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`, `none` (no fill), or
`@paletteKey`. A missing palette key is an error, not a silent grey.

### Layers and the four views

A layer has `id`, `depth` (0..1), `z` (integer 0..100), `visibleYaw` (`[from,
to]` in degrees) and `art` (at least one shape).

- `depth: 0` is at infinity (sky, void); `depth: 1` is nearest to the camera.
- `visibleYaw` filters the layer. `[0, 360]` is always in shot. `[310, 50]`
  wraps through 0. A view is at yaw 0, 90, 180 or 270. A range that contains
  none of those is an error: the layer would never be drawn.
- `z` is paint order, low to high. Ties keep file order. Cutouts paint at
  `z = 45`; lights paint at `z = 50`. A layer above `z = 45` (rain, foreground
  wires) therefore covers a window; lights paint over the cutout but under the
  rain.
- Art may draw outside the frame; it is clipped. Full-bleed walls in the live
  scenes span at least -240..1440 so the parallax shift never opens a gap.

The yaw changes horizontal placement by depth. The exact formulas, with `W` and
`H` from `size`, `d = depth`, and `y` the view yaw:

```
sweep  sx = W * (fovDeg / 360) * d * sin(y)          // px, left/right
scale  sy = 1 + 0.04 * d * cos(y)                    // about the horizon line
drop   dy = 0.064 * H * d * cos(y) / eyeHeight       // px
```

The layer transform is `translate(sx dy) translate(0 horizon*H) scale(1 sy)
translate(0 -horizon*H)`. At 60° and 1200 px, a layer at `depth: 1` moves 200 px
on the left view and -200 px on the right. Front and back share the horizontal
placement but not the art: their layers differ. Coordinates are rounded to 2
decimals (3 for the scale).

### Shape primitives

The set is closed. A shape has `type` plus the fields below. `opacity` (0..1),
`stroke`, `strokeWidth` and `dash` (for example `"8 12"`) are optional. At least
one of `fill` and `stroke` is required.

| Type | Fields |
|---|---|
| `rect` | `x`, `y`, `w`, `h`, `fill` |
| `circle` | `cx`, `cy`, `r`, `fill` |
| `polygon` | `points` (`[[x, y], ...]`, at least 3), `fill` |
| `path` | `d` (SVG path data, letters and numbers only), `fill` |
| `line` | `x1`, `y1`, `x2`, `y2`, `stroke` |

`fill` may be a gradient object instead of a colour:

```json
{ "type": "linear", "from": "@sky", "to": "#01030a", "angle": 90 }
{ "type": "radial", "from": "#38bdf8", "to": "#02040a", "cx": 0.5, "cy": 0.4, "r": 0.6 }
```

There is no text, no image, no external reference and no `<defs>` input: fonts
and files differ per machine and would break determinism. A neon sign is made
of tubes and polygons.

## Cutouts

An opening is a plate with a hole. It has `id`, `kind`, `depth`, a convex
`polygon` (3..16 points, inside the frame), `interiorLayer`, `exteriorLayer` and
`glass`.

- `kind`: `window`, `door`, `puddle`, `vent` or `hatch`.
- `depth` projects the polygon with the same formulas as a layer.
- `interiorLayer` and `exteriorLayer` must name existing layers. They say which
  plates sit on the two sides of the pane. For an exterior shot the compositor
  pastes the interior plate; for an interior shot it pastes the exterior plate.
- `glass: true` puts the polygon into the `glass` mask and draws a faint accent
  tint in the view. An unglazed opening is a solid void.

A reflective entry is `{ "id", "source", "opacity" }`. `source` is `opposite`
(front→back, left→right) or a fixed view id. Entries add their id to the scene
and, in the view, an empty `data-cutout` marker. The **first** entry in file
order defines `reflection`; further entries add no second plate, because the
view contract has exactly one `reflection`. Put the plate you need first.

An opening is drawn only where its plate belongs: at least one of its two named
layers must be in shot. A shop window on the front wall therefore does not
float on the side walls. In the other views its id is still present as an empty
`data-cutout` marker, and the `glass`, `frame` and `opening` masks still carry
the plate, so a compositor never loses a cutout. The four masks exist in every
view at the scene size. The drawing is projected by depth.

### The four masks

Each is a full-size SVG with a black background and solid white areas. White is
inside. No gradients, no partial alpha.

| Mask | Content |
|---|---|
| `glass` | Every glazed pane. The opening is inset by half the frame width, so the glass meets the inner edge of the centred frame; mullions are cut out |
| `frame` | The frame ring and the mullions (window: a cross; hatch: one bar; vent: four slats; door and puddle: none) |
| `opening` | The full hole of every opening, frame included |
| `silhouette` | Everything the camera sees except sky and void: art of layers with `depth > 0` in paint order, then the holes and frames of the cutouts drawn in this view, then the layers above `z = 45`. A puddle is a surface, not a hole; rain in front of a window stays seen |

Frame widths are fixed: window 14 px, door 16, vent 8, hatch 10, puddle 0. The
inset is computed from the polygon edges, not by scaling toward a guessed
centre. `glass`, `frame` and `opening` are plates for every opening in every
view, even where the opening is not drawn; `silhouette` follows the drawn view.

## Output

`renderView(scene, viewId)` returns exactly:

```
{
  svg: "<svg …>…</svg>",
  width: 1200,
  height: 1800,
  view: "front",
  masks: { glass, frame, opening, silhouette },   // four SVG strings
  reflection: { sourceView: "back", svg: "<svg …>…</svg>" }
}
```

`reflection.svg` is the body of the source view, wrapped in one group with the
entry's opacity. It does not render its own reflection, so a mirror cannot
recurse. `sourceView` is the first entry's resolved view.

## CLI and index

| Command | Effect |
|---|---|
| `npm run bg:render -- <scene> <view>` | Prints one SVG on stdout after npm's banner |
| `npm run bg:render -- <scene> <view> --out <dir>` | Writes `<dir>/<scene>/<view>.svg` |
| `npm run bg:masks -- [--out <dir>]` | Writes every view, reflection and mask plus `index.json`; default `story/backgrounds/out` |
| `npm run bg:check` | Validates, renders all scenes × 4 views and asserts; writes nothing |

`index.json` has `format`, `rig`, `locations`, `scenes[]` and `files[]`. Every
file entry has `path`, `scene`, `view`, `kind` (`view`, `reflection` or `mask`),
optional `mask`, `width`, `height` and `sha256` over the exact bytes on disk.
`bg:masks` does not delete older files; the index lists what the run wrote.

`bg:check` exits 0 only if every scene validates, every view and mask is one SVG
of the right size, every view contains every cutout id, every mask exists and
the four view hashes of a scene differ. Bad usage and invalid data exit 2; a
failed assertion exits 1.

## Rasterisation

The repo already rasterises with `sharp` (and `@napi-rs/canvas` in the page
builder), so no native dependency is added. SVG is the canonical output: masks
must stay resolution-independent. `bg:masks -- --png` and `bg:render … --png`
use the existing `sharp` to write PNG copies; the same SVG gives byte-identical
PNG bytes. The default writes SVG only.

No generated image is committed. The tracked source is the scene JSON and the
code; `story/backgrounds/out/` is ignored by git, so SVG and PNG output is a
local build product, not a binary addition to the repo.

## Recipe wiring

`story/recipe.mjs` adds `background: { scene, view }` to every page recipe. The
rule is deterministic:

1. Take the leading beat of the page (the same beat that picks the pace).
2. Read `continuity.location`; if that key is absent, read `continuity.place`
   (the `story-beats/2` payload names the field `place`). An unknown or missing
   place throws `PLACE_UNKNOWN`. There is no default place.
3. Translate the spelling through [`locations.json`](locations.json) to a place
   id and read the place from [`places.json`](places.json).
4. Intensity 4 or 5 is **charged**; 1–3 and `null` (treated as 3) are **calm**.
   `kind` and intensity pick the view:

| kind | calm | charged |
|---|---|---|
| `setup` | front | left |
| `interaction` | left | right |
| `decision` | front | back |
| `reaction` | right | left |
| `reveal` | back | front |
| `rest` | front | right |
| `transition` | right | back |

An unknown kind uses `setup`. 18 of the 19 live beats name a place; B10 is a
title card and names none, so `story:recipe -- P00-10` stops with
`PLACE_UNKNOWN`. The view still follows `kind` and intensity. No default place
is ever used: a page with a wrong background must not render.

## Adding a scene

All ten ids in `locations.json` already have a file. A new place needs one more
file and one more `locations.json` key:

```json
{ "server-room": "server-room", "stairwell": "stairwell", "door": "door-alley",
  "robot-rain": "robot-rain", "rooftop": "rooftop-night",
  "lobby": "corridor-lobby", "apartment": "window-apartment" }
```

Do not edit a scene file you do not own. Do not change `rig.json`, this
contract, the mask slots or the primitives: seven scenes and the recipe depend
on them. Add the file under `scenes/`, set `location` to its key, run
`npm run bg:check`, then `npm test` and `npm run verify`.

## Bounds

This kit does not write beats, pages, layouts or the chapter contract. It does
not read `story/beats.json` and does not touch `chapter01/`, `assets/templates/`
or `assets/chapter01/`. It has no camera perspective beyond the projection
above, no occlusion, no texture sampling, no text and no similarity search.
