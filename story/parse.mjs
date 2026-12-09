#!/usr/bin/env node
// `npm run story:parse -- <file>` — chapter text with markers becomes
// agent-factory.story-beats/2. The CLI reads the live story only for the cast
// list, chapter name and asOf; the parser never reads the clock.
//
//   node story/parse.mjs <file>                 JSON to stdout
//   node story/parse.mjs <file> --out <file>    write JSON to a file
//   node story/parse.mjs <file> --check         validate against the live story
//
// Exit codes: 0 ok, 1 check found a hard finding, 2 invalid markup or files.

import fs from 'node:fs';
import path from 'node:path';

import { BEATS_FORMAT_V2, loadStory, validateStory } from './schema.mjs';
import { evaluateStory } from './engine.mjs';
import { parseMarkup } from './parser.mjs';

const HELP = `npm run story:parse -- <datei> [-- --out <datei>] [-- --check]
  --out <datei>  Beats als JSON schreiben
  --check        gegen world, threads und registry prüfen; Bänder und Vertrag nur im vollen Lauf`;

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log(HELP);
  process.exit(0);
}

let out = null;
let check = false;
const positional = [];
for (let index = 0; index < args.length; index += 1) {
  const arg = args[index];
  if (arg === '--out') {
    const value = args[index + 1];
    if (!value || value.startsWith('-')) {
      console.error('--out braucht einen Dateinamen.');
      process.exit(2);
    }
    out = value;
    index += 1;
  } else if (arg === '--check') {
    check = true;
  } else if (arg.startsWith('-')) {
    console.error(`Unbekannte Option: ${arg}`);
    process.exit(2);
  } else {
    positional.push(arg);
  }
}
if (positional.length !== 1) {
  console.error(HELP);
  process.exit(2);
}

const file = path.resolve(positional[0]);
let text;
try {
  text = fs.readFileSync(file, 'utf8');
} catch (error) {
  console.error(`MARKUP NICHT LESBAR\n  ${error.message}`);
  process.exit(2);
}

let story;
try {
  story = loadStory();
} catch (error) {
  console.error(`STORY-DATEN NICHT LESBAR\n  ${error.message}`);
  process.exit(2);
}

const parsed = parseMarkup(text, { cast: story.world.cast });
if (!parsed.ok) {
  console.error('MARKUP UNGÜLTIG');
  for (const error of parsed.errors) console.error(`  - ${error}`);
  process.exit(2);
}
if (parsed.beats.length === 0) {
  console.error('MARKUP OHNE BEATS');
  process.exit(2);
}

const output = {
  format: BEATS_FORMAT_V2,
  chapter: story.chapter,
  asOf: story.asOf,
  beats: parsed.beats,
};

if (check) {
  // A partial file must not inherit every open thread of the live chapter.
  // Check the threads it references; the full chapter check stays story:status.
  const referenced = new Set(parsed.beats.flatMap((beat) => [...beat.opens, ...beat.closes]));
  // A slice of the chapter has no section bands and no chapter contract: both
  // need the whole reading order. The full chapter check stays story:status.
  const candidate = {
    ...story,
    beatFormat: BEATS_FORMAT_V2,
    formats: { ...story.formats, beats: BEATS_FORMAT_V2 },
    beats: parsed.beats,
    threads: story.threads.filter((thread) => referenced.has(thread.id)),
    ideas: [],
    allow: null,
    bands: null,
    contract: null,
  };
  const validation = validateStory(candidate);
  if (!validation.ok) {
    console.error('MARKUP CHECK FAIL');
    for (const error of validation.errors) console.error(`  - ${error}`);
    process.exit(2);
  }
  const report = evaluateStory(candidate, { today: story.asOf });
  if (report.counts.hard === 0) {
    console.log(`MARKUP OK: ${report.counts.beats} Beats · 0 hart · ${report.counts.soft} weich offen · Bänder und Vertrag nicht geprüft (Teilkapitel)`);
    process.exit(0);
  }
  console.log(
    `MARKUP CHECK FAIL: ${report.counts.beats} Beats · ${report.counts.hard} hart · ${report.counts.soft} weich offen`
    + ' · Bänder und Vertrag nicht geprüft (Teilkapitel)',
  );
  process.exit(1);
}

const json = `${JSON.stringify(output, null, 2)}\n`;
if (out) {
  const target = path.resolve(out);
  if (target === file) {
    console.error('--out darf nicht die Eingabedatei sein.');
    process.exit(2);
  }
  const temp = `${target}.tmp`;
  try {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(temp, json);
    fs.renameSync(temp, target);
  } catch (error) {
    try { fs.rmSync(temp, { force: true }); } catch { /* ignore */ }
    console.error(`MARKUP NICHT GESCHRIEBEN\n  ${error.message}`);
    process.exit(2);
  }
  console.log(`MARKUP OK: ${parsed.beats.length} Beats -> ${path.relative(process.cwd(), target)}`);
} else {
  console.log(json.trimEnd());
}
