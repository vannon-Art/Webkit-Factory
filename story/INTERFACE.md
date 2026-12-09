# Story ↔ Comic: interface

## Versionen

| Layer | Path | Version |
|---|---|---|
| Story wrapper | [`schema.mjs`](schema.mjs) | `agent-factory.story/1` |
| Beat payload | [`schema.mjs`](schema.mjs) | `agent-factory.story-beats/2` |
| Report | [`schema.mjs`](schema.mjs) | `agent-factory.story-report/2` |
| Registry | [`registry.mjs`](registry.mjs) | `agent-factory.story-registry/1` |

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
