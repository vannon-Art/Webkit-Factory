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
| `beat.emotion.intensity` | 1–5; scales key, rim and glow; `null` counts as 3 |

`contract.json` is not an input. [`recipe.mjs`](recipe.mjs) imports no contract
and the recipe has no thread data (`promises`, `exit`). Those live in the story
report. The recipe also has no world state, allow list or clock.

## Output

`page`, `beats[]`, `pace`, `pov`, `layout`, `cells[]` and `light`.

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

## Multi-page beats

`compileBeat(beat)` and `story:recipe -- <beat-id>` use the **first** page in
`beat.pages` (`pages[0]`). A beat without a page fails.

`compilePage(page, beats)` and `story:recipe -- <page-id>` use the page you
name: every beat passed must declare it. A beat with two pages can therefore
appear in two page recipes. The compiler does not expand a beat by itself; one
call makes one page recipe. The live 19 beats declare one page each.

## Bounds

The recipe does not write scene contracts, choose cutouts, draw layers or read
the chapter contract. It does not touch
[`story-abnahme01.mjs`](../chapter01/v2/story-abnahme01.mjs) or the three scene
JSONs. `npm run story:recipe` validates the live story first and exits 2 on an
unknown beat or page.
