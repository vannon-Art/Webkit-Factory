# Page recipe

The first compiler step from a story beat to a page. The output is one
`agent-factory.page-recipe/1` JSON document: layout, cast slots and light. It is
data for the comic side, not a render.

```bash
npm run story:recipe -- B01          # the page of B01
npm run story:recipe -- ABN-ACT-01   # a page with several beats
```

## Inputs

The compiler reads only the story beats and the page:

| Input | Use |
|---|---|
| `beat.id` | appears in `beats[]` |
| `beat.pages` | page membership; the beat must declare the page |
| `beat.pace` | picks the layout profile |
| `beat.pov` | first slot, colour and glow position |
| `beat.characters` | slots; the POV first, then the declared order |
| `beat.g` | picks the leading beat; `null` is unmeasured, not 0 |
| `beat.dialogue[]` | `who`, `text` and optional `g` go to the speaker's cell |
| `beat.caption[]` | captions go to the first cell |
| `beat.sfx[]` | sound effects go to the POV cell |
| `beat.emotion.intensity` | 1–5; scales key, rim and glow; `null` counts as 3; also picks the charged background view |
| `beat.kind` | picks the calm or charged background view |
| `beat.continuity.location` / `beat.continuity.place` | place id through `backgrounds/places.json`; `location` wins, `place` is the v2 spelling; an unknown or missing id throws `PLACE_UNKNOWN` |

`contract.json` is not an input. [`recipe.mjs`](recipe.mjs) imports no contract
and the recipe has no thread data (`promises`, `exit`). Those live in the story
report. The recipe also has no world state, allow list or clock.

## Output

`page`, `beats[]`, `pace`, `pov`, `background`, `layout`, `cells[]` and `light`.

Each cell has `index`, `rect` (0..1, copied from
[`page-layouts.mjs`](../chapter01/v2/page-layouts.mjs)), `slots[]` and `text`.
Each slot has `character`, `shot` (`wide`/`medium`/`close`), `anchor` and
`side`.

## Rules

- The leading beat is the highest measured `g`. A tie, or all `null`, goes to
  the first beat. It sets `pace` and `pov`.
- The POV gets the largest cell and keeps the pace's shot. Other figures follow
  in reading order. A non-POV cell under 15% of the page gets `close`, else
  `medium`.
- If the page has more figures than the pace layout has cells, the compiler
  takes `four-grid`, then `five-classic`, then `climax-six`. More than six is
  an error.
- A speaker with a slot gets that cell. A speaker without a slot goes to the
  first cell. Captions go to the first cell; SFX go to the POV cell.
- Light: the POV palette, the rim of the second figure (the POV colour if there
  is only one), intensity 1–5, glow on the POV cell, camera low.
- Background: the leading beat's location is a place id. An unknown id, or none
  at all, throws `PLACE_UNKNOWN`. There is no default place and no neighbouring
  place. `kind` and the intensity pick the view: intensity 4–5 is charged, 1–3
  and `null` are calm.

## Background

`background: { place, scene, view }` names the place and the camera angle. It
does not render anything: [`backgrounds/render.mjs`](backgrounds/render.mjs)
turns the scene into SVG, and the recipe only names it. The place comes from
[`backgrounds/places.json`](backgrounds/places.json), one id per place; `scene`
is the kit scene of that place. [`backgrounds/locations.json`](backgrounds/locations.json)
is only the alias table for old spellings and ends 2027-06-30. The view comes
from this table:

| kind | calm | charged |
|---|---|---|
| `setup` | front | left |
| `interaction` | left | right |
| `decision` | front | back |
| `reaction` | right | left |
| `reveal` | back | front |
| `rest` | front | right |
| `transition` | right | back |

An unknown `kind` uses `setup`. `emotion.intensity` 4 or 5 is charged; 1–3 and
`null` (counted as 3) are calm. `continuity.location` is the spelling used by the story text and
`chapter01/v2/story-beispiel02.mjs`; the live `story-beats/2` payload names the
same idea `place`, and the compiler reads either one. The compiler reads
[`backgrounds/rig.json`](backgrounds/rig.json) at load time and fails if the
table names a view the rig does not define. 18 of the 19 live beats name a
place; B10 is a title card and names none, so `story:recipe -- P00-10` stops with
`PLACE_UNKNOWN`. That is the intended state: a wrong background is not drawn
silently. The view still follows `kind` and intensity.

## Multi-page beats

`compileBeat(beat)` and `story:recipe -- <beat-id>` use the **first** page in
`beat.pages` (`pages[0]`). A beat without a page fails.

`compilePage(page, beats)` and `story:recipe -- <page-id>` use the page you
name: every beat passed must declare it. A beat with two pages can therefore
appear in two page recipes. The compiler does not expand a beat by itself; one
call makes one page recipe. The live 19 beats declare one page each.

## Bounds

The recipe does not write scene contracts, choose cutouts or draw layers; it
only names a scene and a view. It does not read the chapter contract. It does not touch
[`story-abnahme01.mjs`](../chapter01/v2/story-abnahme01.mjs) or the three scene
JSONs. `npm run story:recipe` validates the live story first and exits 2 on an
unknown beat or page.
