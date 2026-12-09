import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { parseMarkup } from './parser.mjs';
import { validateStory } from './schema.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const fixture = (name) => fs.readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');
const markup = () => fixture('markup-v2.md');
const fixtureStory = () => JSON.parse(fixture('story-v2.json'));
const CAST = ['vannon', 'lillith'];
const parse = (text, options = {}) => parseMarkup(text, { cast: CAST, ...options });
const cli = path.join(here, 'parse.mjs');
const runCli = (args) => spawnSync(process.execPath, [cli, ...args], { cwd: root, encoding: 'utf8' });
const withMarkup = (text, run) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'story-check-'));
  const file = path.join(dir, 'chapter.md');
  fs.writeFileSync(file, text);
  try {
    return run(file);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
};

const beat = (lines, over = '') => [
  `{{beat id=B01 kind=setup pace=establishing pov=vannon title="Ein Beat" pages=P1${over}}}`,
  ...lines,
  '{{/beat}}',
].join('\n');

test('the v2 fixture markup parses to the frozen v2 beats', () => {
  const result = parse(markup());
  assert.equal(result.ok, true, result.errors.join('\n'));
  assert.deepEqual(result.beats, fixtureStory().beats);
});

test('the parsed fixture beats pass the full story schema', () => {
  const data = fixtureStory();
  const result = parse(markup());
  assert.equal(result.ok, true, result.errors.join('\n'));
  data.beats = result.beats;
  const validation = validateStory(data);
  assert.equal(validation.ok, true, validation.errors.join('\n'));
});

test('the parser is deterministic', () => {
  assert.deepEqual(parse(markup()), parse(markup()));
});

test('a marker outside a beat is an error with its line number', () => {
  const result = parse('{{line who=vannon g=4}}Hallo');
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /Zeile 1: \{\{line\}\} steht außerhalb eines Beats/);
});

test('an unclosed beat is an error', () => {
  const result = parse('{{beat id=B01 kind=setup pace=establishing pov=vannon title="Titel" pages=P1}}');
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /Beat B01 ist nicht mit \{\{\/beat\}\} geschlossen/);
});

test('a close without an open beat is an error', () => {
  const result = parse('{{/beat}}');
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /\{\{\/beat\}\} ohne offenen Beat/);
});

test('an unknown marker is an error, not prose', () => {
  const result = parse(beat(['{{mood froehlich}}']));
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /Unbekannter Marker „mood“/);
});

test('a duplicate beat id is an error', () => {
  const text = [
    beat(['{{note}}Der erste Beat.']),
    beat(['{{note}}Der zweite Beat.']),
  ].join('\n\n');
  const result = parse(text);
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /Beat-ID B01 ist doppelt/);
});

test('a line whose who is not in characters is an error', () => {
  const result = parse(beat([
    '{{characters lillith}}',
    '{{line who=vannon g=4}}Hallo',
  ]));
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /characters enthält pov „vannon“ nicht/);
  assert.match(result.errors.join('\n'), /dialogue.who „vannon“ fehlt in characters/);
});

test('a wall with an unknown style is an error', () => {
  const result = parse(beat(['{{wall kind=meta style=stare g=2}}']));
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /wall.style „stare“ ist unbekannt/);
});

test('a state with an unknown axis is an error', () => {
  const result = parse(beat(['{{state character=vannon axis=hair from=a to=b}}']));
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /state.axis „hair“ ist unbekannt/);
});

test('a change with an unknown key is an error', () => {
  const result = parse(beat(['{{change key=mood:gut value=true}}']));
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /„mood:gut“ ist kein gültiger Change/);
});

test('a beat without pace is an error', () => {
  const result = parse('{{beat id=B01 kind=setup pov=vannon title="Titel" pages=P1}}\n{{/beat}}');
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /\{\{beat\}\}: Attribut „pace“ fehlt/);
});

test('a weight outside 1-6 is an error', () => {
  const result = parse(beat([], ' g=9'));
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /g „9“ ist keine ganze Zahl 1-6/);
});

test('continuity needs all three fields when the marker is present', () => {
  const result = parse(beat(['{{continuity time=02:17 place=werkstatt}}']));
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /Attribut „weather“ fehlt/);
});

test('a line without text is an error', () => {
  const result = parse(beat(['{{line who=vannon g=4}}']));
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /\{\{line\}\} braucht Text/);
});

test('plain text inside a beat is an error, not a silent drop', () => {
  const result = parse(beat(['Das ist ein Satz ohne Marker.']));
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /Text im Beat ohne Marker/);
});

test('a marker must start at the line start', () => {
  const result = parse(beat(['Text {{line who=vannon g=4}}Hallo']));
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /Marker muss am Zeilenanfang stehen/);
});

test('an unknown cast id is an error when a cast is given', () => {
  const result = parse(beat(['{{line who=shadow g=4}}Hallo']));
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /who „shadow“ ist keine Cast-ID/);
});

test('a duplicate note is an error', () => {
  const result = parse(beat(['{{note}}Erster Text.', '{{note}}Zweiter Text.']));
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /\{\{note\}\} ist doppelt/);
});

test('a complete payload needs continuity, emotion and weight', () => {
  const result = parse(beat([], ' payloadStatus=complete'));
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /complete: continuity.time braucht Text/);
  assert.match(result.errors.join('\n'), /complete: emotion.from braucht Text/);
  assert.match(result.errors.join('\n'), /complete: g braucht 1-6/);
});

test('a because that points forward is an error', () => {
  const text = [
    '{{beat id=B01 kind=setup pace=establishing pov=vannon title="Beat A" pages=P1}}',
    '{{because B02}}',
    '{{/beat}}',
    '{{beat id=B02 kind=reaction pace=reaction pov=vannon title="Beat B" pages=P2}}',
    '{{/beat}}',
  ].join('\n');
  const result = parse(text);
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /because „B02“ liegt nicht vor B01/);
});

test('the CLI prints the parsed fixture as story-beats/2', () => {
  const cli = path.join(here, 'parse.mjs');
  const output = execFileSync(process.execPath, [cli, path.join(here, 'fixtures', 'markup-v2.md')], {
    cwd: root,
    encoding: 'utf8',
  });
  const parsed = JSON.parse(output);
  assert.equal(parsed.format, 'agent-factory.story-beats/2');
  assert.equal(parsed.chapter, 'SESSION ZERO / ABNAHME 01');
  assert.equal(parsed.asOf, '2026-12-09');
  assert.deepEqual(parsed.beats, fixtureStory().beats);
});

test('the CLI writes the beats to --out', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'story-parse-'));
  const target = path.join(dir, 'beats.json');
  try {
    const cli = path.join(here, 'parse.mjs');
    execFileSync(process.execPath, [cli, path.join(here, 'fixtures', 'markup-v2.md'), '--out', target], {
      cwd: root,
      encoding: 'utf8',
    });
    const parsed = JSON.parse(fs.readFileSync(target, 'utf8'));
    assert.deepEqual(parsed.beats, fixtureStory().beats);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('a second continuity marker is an error and keeps the first value', () => {
  const result = parse(beat([
    '{{continuity time=02:17 place=werkstatt weather=Regen}}',
    '{{continuity time=02:18 place=tuer weather=Regen}}',
  ]));
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /\{\{continuity\}\} ist doppelt/);
  assert.equal(result.beats[0].continuity.time, '02:17');
});

test('a second emotion marker is an error and keeps the first value', () => {
  const result = parse(beat([
    '{{emotion from=ruhig to=wach intensity=2}}',
    '{{emotion from=wach to=zorn intensity=4}}',
  ]));
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /\{\{emotion\}\} ist doppelt/);
  assert.equal(result.beats[0].emotion.to, 'wach');
});

test('the parser emits the canonical beat key order', () => {
  const result = parse(markup());
  assert.deepEqual(Object.keys(result.beats[0]), [
    'id', 'kind', 'pace', 'pov', 'status', 'title', 'pages', 'requires', 'because',
    'opens', 'closes', 'changes', 'note', 'characters', 'continuity', 'emotion', 'g',
    'dialogue', 'caption', 'sfx', 'wall', 'state', 'expression', 'payloadStatus',
  ]);
});

test('--check exits 0 on a clean live beat', () => {
  const result = withMarkup(beat(['{{opens thread:wer-hat-die-sitzung-gestartet}}']), (file) => runCli([file, '--check']));
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /MARKUP OK: 1 Beats · 0 hart/);
});

test('--check exits 1 on a hard finding', () => {
  const result = withMarkup(beat(['{{requires fact:gibt-es-nicht}}']), (file) => runCli([file, '--check']));
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stdout, /MARKUP CHECK FAIL: 1 Beats · 1 hart/);
});

test('--check exits 2 on an unknown thread', () => {
  const result = withMarkup(beat(['{{opens thread:gibt-es-nicht}}']), (file) => runCli([file, '--check']));
  assert.equal(result.status, 2);
  assert.match(result.stderr, /fehlt in threads\.json/);
});

test('--check exits 2 when a thread is closed but not opened', () => {
  const result = withMarkup(beat(['{{closes thread:wer-hat-die-sitzung-gestartet}}']), (file) => runCli([file, '--check']));
  assert.equal(result.status, 2);
  assert.match(result.stderr, /wird von keinem Beat geöffnet/);
});

test('--check exits 0 on a soft finding', () => {
  const text = [
    beat(['{{change key=fact:unbenutzt value=true}}']),
    '{{beat id=B02 kind=reaction pace=reaction pov=vannon title="Beat B" pages=P2}}',
    '{{because B01}}',
    '{{/beat}}',
  ].join('\n');
  const result = withMarkup(text, (file) => runCli([file, '--check']));
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /0 hart · 1 weich offen/);
});

test('--out refuses the input file', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'story-out-'));
  const file = path.join(dir, 'chapter.md');
  fs.writeFileSync(file, beat([]));
  try {
    const result = runCli([file, '--out', file]);
    assert.equal(result.status, 2);
    assert.match(result.stderr, /darf nicht die Eingabedatei sein/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('--out refuses a flag as the filename', () => {
  const result = runCli(['story/fixtures/markup-v2.md', '--out', '--check']);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /--out braucht einen Dateinamen/);
});
