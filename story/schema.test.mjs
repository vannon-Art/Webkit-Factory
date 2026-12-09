import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  ALLOW_FORMAT,
  BEATS_FORMAT,
  IDEAS_FORMAT,
  STORY_FORMAT,
  THREADS_FORMAT,
  WORLD_FORMAT,
  validateStory,
} from './schema.mjs';
import { evaluateStory } from './engine.mjs';

const FORMATS = { world: WORLD_FORMAT, beats: BEATS_FORMAT, threads: THREADS_FORMAT, ideas: IDEAS_FORMAT };
const FIXTURE = new URL('./fixtures/story-v2.json', import.meta.url);
const fixture = () => JSON.parse(fs.readFileSync(FIXTURE, 'utf8'));
const cloneFixture = () => JSON.parse(JSON.stringify(fixture()));

function beat(over = {}) {
  return {
    id: 'B01',
    kind: 'setup',
    pace: 'establishing',
    pov: 'vannon',
    status: 'rendered',
    title: 'Ein Beat',
    pages: ['P1'],
    requires: [],
    because: [],
    opens: ['thread:t'],
    closes: [],
    changes: {},
    ...over,
  };
}

function story(over = {}) {
  return {
    format: STORY_FORMAT,
    chapter: 'TEST',
    formats: FORMATS,
    world: {
      format: WORLD_FORMAT,
      at: '00:00',
      cast: ['vannon', 'lillith'],
      facts: [{ id: 'fact:a' }],
      knowledge: { vannon: [] },
      relations: { 'trust.vannon.lillith': 0 },
      places: { vannon: 'raum' },
    },
    threads: [{ id: 'thread:t', kind: 'question', weight: 3, question: 'Was ist offen?' }],
    beats: [beat()],
    ideas: [],
    allow: null,
    ...over,
  };
}

test('a small valid story passes', () => {
  const result = validateStory(story());
  assert.equal(result.ok, true, result.errors.join('\n'));
});

test('a duplicate beat id is an error', () => {
  const result = validateStory(story({ beats: [beat(), beat({ pages: ['P2'] })] }));
  assert.equal(result.ok, false);
  assert.match(result.errors.join(' '), /B01 ist doppelt/);
});

test('an unknown pace is an error, not a new vocabulary', () => {
  const result = validateStory(story({ beats: [beat({ pace: 'peak2' })] }));
  assert.equal(result.ok, false);
  assert.match(result.errors.join(' '), /pace: erwartet/);
});

test('a because that points forward is an error', () => {
  const result = validateStory(story({
    beats: [beat({ id: 'B01', because: ['B02'] }), beat({ id: 'B02', opens: [], pages: ['P2'] })],
  }));
  assert.equal(result.ok, false);
  assert.match(result.errors.join(' '), /liegt nicht davor/);
});

test('an unknown thread reference is an error', () => {
  const result = validateStory(story({ beats: [beat({ closes: ['thread:fehlt'] })] }));
  assert.equal(result.ok, false);
  assert.match(result.errors.join(' '), /thread:fehlt.*fehlt in threads.json/);
});

test('a change with an unknown key is an error', () => {
  const result = validateStory(story({ beats: [beat({ changes: { 'mood:gut': true } })] }));
  assert.equal(result.ok, false);
  assert.match(result.errors.join(' '), /kein gültiger Change/);
});

test('a thread that no beat opens is an error', () => {
  const result = validateStory(story({ beats: [beat({ opens: [] })] }));
  assert.equal(result.ok, false);
  assert.match(result.errors.join(' '), /wird von keinem Beat geöffnet/);
});

test('an idea before an unknown beat is an error', () => {
  const result = validateStory(story({
    ideas: [{
      id: 'idea:x', title: 'Idee', claim: 'Eine geparkte Idee', status: 'parked', mode: 'insert',
      before: 'B99', value: 3, requires: ['fact:a'], provides: ['fact:b'], breaks: [], closes: [],
    }],
  }));
  assert.equal(result.ok, false);
  assert.match(result.errors.join(' '), /before: Beat „B99“ existiert nicht/);
});

test('an accepted finding needs a reason, an owner and an expiry', () => {
  const result = validateStory(story({
    allow: {
      format: ALLOW_FORMAT,
      maxAccepted: 1,
      accepted: [{ id: 'thread-overdue:thread:t', owner: 'vannon', expires: '2099-01-01' }],
    },
  }));
  assert.equal(result.ok, false);
  assert.match(result.errors.join(' '), /reason: Begründung fehlt/);
});

test('the acceptance ceiling is enforced by the schema', () => {
  const entry = (id) => ({ id, reason: 'Bewusste Schuld im Kapitel', owner: 'vannon', expires: '2099-01-01' });
  const result = validateStory(story({
    allow: { format: ALLOW_FORMAT, maxAccepted: 1, accepted: [entry('a:b'), entry('c:d')] },
  }));
  assert.equal(result.ok, false);
  assert.match(result.errors.join(' '), /über maxAccepted 1/);
});

test('the frozen v2 fixture passes the schema', () => {
  const result = validateStory(fixture());
  assert.equal(result.ok, true, result.errors.join('\n'));
});

test('the frozen v2 fixture carries every field through the engine', () => {
  const report = evaluateStory(fixture());
  const first = report.chain[0];
  assert.equal(first.g, 4);
  assert.deepEqual(first.characters, ['vannon', 'lillith']);
  assert.equal(first.continuity.weather, 'Regen');
  assert.equal(first.emotion.intensity, 2);
  assert.equal(first.dialogue[0].who, 'vannon');
  assert.equal(first.caption[0], 'Die Sitzung ist älter als der Auftrag.');
  assert.equal(first.sfx[0], 'KLICK');
  assert.equal(first.wall[0].style, 'eye-contact');
  assert.equal(first.state[0].axis, 'outfit');
  assert.equal(first.expression[0].character, 'lillith');
  assert.equal(report.chain[1].wall[0].kind, 'fourth-wall');
  assert.equal(report.sourceBeatFormat, 'agent-factory.story-beats/2');
});

test('v2 rejects an unknown beat field', () => {
  const data = cloneFixture();
  data.beats[0].mood = 'grim';
  const result = validateStory(data);
  assert.equal(result.ok, false);
  assert.match(result.errors.join(' '), /mood: unbekanntes Feld/);
});

test('v2 rejects a missing required beat field', () => {
  const data = cloneFixture();
  delete data.beats[0].g;
  const result = validateStory(data);
  assert.equal(result.ok, false);
  assert.match(result.errors.join(' '), /g: Pflichtfeld fehlt/);
});

test('v2 rejects an unknown field inside continuity', () => {
  const data = cloneFixture();
  data.beats[0].continuity.mood = 'wet';
  const result = validateStory(data);
  assert.equal(result.ok, false);
  assert.match(result.errors.join(' '), /continuity\.mood: unbekanntes Feld/);
});

test('v2 requires the entity registry', () => {
  const data = cloneFixture();
  delete data.registry;
  const result = validateStory(data);
  assert.equal(result.ok, false);
  assert.match(result.errors.join(' '), /story\.registry: die v2-Nutzlast braucht/);
});
