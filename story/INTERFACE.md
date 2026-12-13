# Story ↔ Comic: interface

## Versionen

| Layer | Path | Version |
|---|---|---|
| Story wrapper | [`schema.mjs`](schema.mjs) | `agent-factory.story/1` |
| Beat payload | [`schema.mjs`](schema.mjs) | `agent-factory.story-beats/2` |
| Markup input | [`parser.mjs`](parser.mjs) | writes `agent-factory.story-beats/2` |
| Report | [`schema.mjs`](schema.mjs) | `agent-factory.story-report/2` |
| Registry | [`registry.mjs`](registry.mjs) | `agent-factory.story-registry/1` |
| Sweet-spot bands | [`bands.json`](bands.json) | `agent-factory.story-bands/1` |
| Chapter contract | [`contract.json`](contract.json) | `agent-factory.story-contract/1` |
| Page recipe | [`recipe.mjs`](recipe.mjs) | `agent-factory.page-recipe/1` |

The live [`beats.json`](beats.json) is `agent-factory.story-beats/2`.
`npm run story:status -- --json` reports it directly; `beatFormat` and
`sourceBeatFormat` are both `/2`. The loader still accepts `/1` for old data and
tests. The complete example is [`fixtures/story-v2.json`](fixtures/story-v2.json);
it is frozen and is not the live chapter.

## Beat v2

Every field is present. `null` and `[]` mean "not in the source". Do not infer a
value from a null. The 19 live beats have `g: null`, `characters: [pov]` and empty optional arrays
because the source does not contain them. The frozen fixture has complete values.
Do not read a null as a default.

| Field | Type | Meaning |
|---|---|---|
| `id` | string `B01` | Beat ID |
| `kind` | enum | setup, interaction, decision, reaction, reveal, rest, transition |
| `pace` | enum | establishing, interaction, reaction, action, peak, rest, transition |
| `pov` | cast ID | Point-of-view character |
| `characters` | cast ID[] | Visible figures; must include `pov`. The live migration uses `[pov]` where the source names no other figure. |
| `continuity` | object | `{ time, place, weather }`, each string or null |
| `emotion` | object | `{ from, to, intensity }`; from/to string or null; intensity 1–5 or null |
| `g` | 1–6 or null | Beat weight |
| `dialogue` | object[] | `{ who, text, g }`; `who` is a cast ID and must be in `characters` |
| `caption` | string[] | Caption text |
| `sfx` | string[] | Sound effects |
| `wall` | object[] | `{ kind, ref?, style, g }`; kind `meta`/`fourth-wall`; style `eye-contact`, `bubble-over-border` or `torn-page` |
| `state` | object[] | `{ character, axis, from, to, reason? }`; axis `outfit` or `eyes` |
| `expression` | object[] | `{ character, from, to }`; separate from `state` |

The core causal fields stay: `status`, `title`, `pages`, `requires`, `because`,
`opens`, `closes`, `changes`, optional `note`.

A v2 beat rejects unknown fields, including unknown nested fields. A missing
required field fails validation. A v1 beat still validates under the old
permissive contract; do not author new v1 data.

## Authoring markup

`npm run story:parse -- <file>` reads chapter text with markers and writes a
`story-beats/2` document. The output is the same payload `story:status` reads.
The parser rejects unknown markers, unknown attributes, missing required fields
and plain text inside a beat. Errors carry a line number. A missing optional
field becomes `null` or `[]`; `payloadStatus` stays `partial`.

```text
{{beat id=B01 kind=setup pace=establishing pov=vannon title="Das ist nicht dasselbe." pages=FIX-01 g=4}}
{{characters vannon, lillith}}
{{continuity time=02:17 place=werkstatt weather=Regen}}
{{emotion from=ruhig to=misstrauisch intensity=2}}
{{line who=vannon g=4}}Das ist nicht dasselbe.
{{wall kind=meta ref=joke:drei-becher style=eye-contact g=2}}
{{state character=vannon axis=outfit from="Jacke geschlossen" to="Jacke offen"}}
{{/beat}}
```

`--check` validates the parsed beats against the live world, the threads they
reference and the live registry. A partial file must not carry every open thread
of the chapter, so the check filters the thread list to the referenced IDs. It does not check the sweet-spot bands or the chapter contract: a slice has no
section and no chapter size, and the CLI says `Bänder und Vertrag nicht geprüft
(Teilkapitel)`. The full causal, band and contract check stays
`npm run story:status`.

The complete marker list is in [`README.md`](README.md). The frozen proof is
[`fixtures/markup-v2.md`](fixtures/markup-v2.md): it parses to the two beats in
[`fixtures/story-v2.json`](fixtures/story-v2.json).

## Sweet-spot bands

[`bands.json`](bands.json) defines the target range for each section of the
chapter. A band has two axes: `g` (1–6) and `density` (`low`, `mid`, `high`).
The sections cover the chapter in reading order. A gap, an overlap, a reversed
range or a beat outside the file is a schema error, not a finding.

A beat outside its section is a soft finding `band-weight:<beat>` or
`band-density:<beat>`. The report carries:

- `bands.sections[]`: `id`, `title`, `from`, `to`, `beats[]`, `g`, `density`,
  `measured`, `unknown`, `outside`
- `bands.coverage`: `beats`, `measured`, `unknown`, `outside`

`g: null` is unmeasured: it counts in `unknown`, never in `outside`. Do not
read it as 0 and do not read it as inside the band. The live 19 beats declare
no `g`, so their weight bands are open; the density check is complete.

A band is not a page band. `page-dressing.mjs` uses "band" for the tear
between two cells. This band is the target range of a chapter section.

## Chapter contract

[`contract.json`](contract.json) is the chapter contract. It is **not** an
input of the page compiler: [`recipe.mjs`](recipe.mjs) imports no contract and
the recipe has no thread data. The contract fixes the premise (one sentence),
the size (`budget.beats`, `budget.pages`), one decision per thread (`answered`,
`carried`, `open`) and the state that the chapter must earn before the last
beat (`exit`, a list of `fact:`/`knows:` keys).

The report carries `contract`: `premise`, `budget`, `promises[]` (`thread`,
`status`, `by`, `to`), `counts` (`promises`, `answered`, `carried`, `open`) and
`exit` (`required`, `unmet`, `inherited`).

A false decision is a hard finding `contract-promise-false:<thread>`. A missing
exit state is a hard finding `contract-exit-unmet:<key>`. An exit that already
held before B01 and that no beat sets is a hard finding
`contract-exit-inherited:<key>`: it is a condition, not an outcome. A size
outside the budget is a soft finding `contract-budget:beats` or
`contract-budget:pages`. Every thread must appear exactly once; a missing
decision is a schema error.

The page compiler reads only the beats and the page: `id`, `pages`, `pace`,
`pov`, `characters`, `g`, `kind`, `continuity.location`/`continuity.place`,
`dialogue[].who/text/g`, `caption[]`, `sfx[]` and `emotion.intensity`. It
returns `page`, `beats[]`, `pace`, `pov`, `background`, `layout`, `cells[]` and
`light`. No world, no threads, no allow list, no clock. The full contract is
[`RECIPE.md`](RECIPE.md).

## Page recipe

`npm run story:recipe -- <beat|page>` prints one `agent-factory.page-recipe/1`
document. It is the first compiler step: layout, slots and light. No renderer,
no asset, no clock. A page can carry several beats; the recipe merges them.

```json
{
  "format": "agent-factory.page-recipe/1",
  "page": "P00-01",
  "beats": ["B01"],
  "pace": "establishing",
  "pov": "vannon",
  "background": { "place": "workshop", "scene": "workshop", "view": "front" },
  "layout": { "id": "wide-open", "kind": "strip" },
  "cells": [
    {
      "index": 0,
      "rect": { "x": 0.028, "y": 0.028, "w": 0.944, "h": 0.5868 },
      "slots": [{ "character": "vannon", "shot": "wide", "anchor": "bottom", "side": "left" }],
      "text": { "dialogue": [], "caption": [], "sfx": [] }
    }
  ],
  "light": {
    "key": { "color": "#38bdf8", "strength": 0.34, "side": "left" },
    "fill": { "color": "#02070d", "strength": 0.18 },
    "rim": { "color": "#38bdf8", "strength": 0.4 },
    "glow": { "x": 0.5, "y": 0.321, "radius": 0.32, "color": "#38bdf8", "alpha": 0.16 },
    "camera": { "mode": "low", "strength": 0.26 }
  }
}
```

One cell of four shown.

- `beats[]` is the reading order on the page. The heaviest **measured** `g`
  picks `pace` and `pov`; `null` is unmeasured, not 0. A tie, or all null, goes
  to the first beat.
- `background` is `{ place, scene, view }`: the place from
  `continuity.location` (or `continuity.place`) through
  `backgrounds/places.json`, `scene` is the kit scene of that place; the view
  from `kind` and `emotion.intensity` (4–5 charged, 1–3 and null calm). An
  unknown place, or none, throws `PLACE_UNKNOWN`; there is no default place. The table is in `RECIPE.md` and
  [`backgrounds/README.md`](backgrounds/README.md). The recipe names the
  background; it does not render it.
- A multi-page beat compiles on `pages[0]` through `compileBeat` and
  `story:recipe -- <beat-id>`. The page form (`-- <page-id>` / `compilePage`)
  uses the page you name. One call makes one page recipe; the live beats
  declare one page each.
- `layout.id` comes from `page-layouts.mjs`; `layout` also carries `break`,
  `overlay` or `shade` when the chosen layout has them. `cells[].rect` is
  normalized 0..1 and is copied from that library.
- `slots[]` holds one figure: `character`, `shot` (`wide`/`medium`/`close`),
  `anchor` (`top` for close, else `bottom`) and `side`. The POV owns the
  largest cell and keeps the pace's shot; other figures follow in reading
  order. A non-POV cell under 15% of the page gets `close`, else `medium`.
- `text.dialogue[]` uses the beat's `{ who, text, g }`. A speaker with a slot
  gets that cell; an off-page speaker goes to the first cell. Captions go to
  the first cell; SFX go to the POV cell.
- `light.key.color` is the POV palette (`vannon` blue, `shinon` green,
  `lhytaria` amber, `lillith` magenta, unknown slate). The rim takes the second
  figure's colour. Intensity 1–5 scales key, rim and glow; `null` counts as 3.
- If the page has more figures than the pace layout has cells, the compiler
  takes `four-grid`, then `five-classic`, then `climax-six`; more than six is an
  error.

The CLI validates the live story first and exits 2 on an unknown beat or page.
`recipe.test.mjs` compiles all 16 live pages and checks that every beat is used
exactly once. The hand-written `story-abnahme01.mjs` and the three scene JSONs
stay untouched.

## Registry

[`registry.json`](registry.json) is the entity registry. Its version is
`agent-factory.story-registry/1`.

- `canon` is the chosen reference image. It is not the text in `cast.json`'s
  `referenceLock`. The test compares `canon` with `cast.json.reference`.
- `features` are searchable tags. An unknown name with the same features can be
  matched without trusting the name.
- `formerNames` records old display names. Each entry needs a `renames` record
  with `character`, `from`, `to`, `chapter`, `reason` and `at`. A missing record
  is a hard `rename-unlogged` finding.
- `renames` is the ledger. A rename is an event, not a silent edit.
- `pronouns` and `gender` are optional. `perChapter` can set them per chapter.
- `world.cast` must use registry IDs. An unknown ID is a hard
  `registry-unknown-cast` finding, not a broken reference.
- The four live IDs must match `assets/chapter01/v2/cast/cast.json`: `vannon`,
  `shinon`, `lhytaria`, `lillith`. A test reads that file; it does not write it.

`state` and `expression` are separate axes in every beat. An outfit or eye-colour
change does not rename a character and does not become an expression.

## Determinism

`story/beats.json` carries `asOf: "2026-12-09"`. The CLI passes it to the engine
and never reads the system clock. The report is byte-identical across time zones
and system dates. A test runs the CLI with two clocks and two TZs and compares
the bytes.

```bash
npm run story:status -- --json
npm run story:test
```

The report includes all v2 fields in `chain`. `asOf` is fixed. The v1 compatibility
test remains green.

## Alignment for the Comic side

- Target `agent-factory.story-beats/2`, not `/1`.
- Use `chain[].characters` for the visible cast, `chain[].g` for weight, and
  `chain[].state` for outfit/eye changes.
- `null` is missing data. Do not turn it into a default weight or a placeholder
  emotion.
- The live 19 beats are `sourceBeatFormat: "agent-factory.story-beats/2"`.
  Their optional fields are null/empty until the chapter is authored in full.
- Tags on assets should use the `characters` IDs, the `state.axis` values and
  the `wall.style` values above.
- `bands.sections[].beats` groups the reading order into sections. It is not a
  page layout. Use `bands.coverage.unknown` to see how much weight data is
  still missing before you trust a weight band.
- `contract.promises` is the chapter's thread decision. `answered` needs the
  closing beat, `carried` needs the next chapter, `open` needs a reason. A
  missing decision is a schema error; do not invent it.
- `story:recipe` is the page-level output. Use `beats[]` to know which beats the
  page carries, `cells[].slots` for the cast placement and `light` for the key,
  fill, rim, glow and camera. Do not re-derive the layout from the pace: the
  recipe already names it, including a fallback for dense pages.
- `npm run story:parse -- <file>` writes exactly the `chain` payload the comic
  side reads. Use `--check` before the file replaces anything.
