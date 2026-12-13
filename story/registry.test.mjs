import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { CHAPTER, abs } from '../chapter.config.mjs';
import { evaluateStory } from './engine.mjs';
import { REGISTRY_FORMAT, matchCharacter, validateRegistry } from './registry.mjs';
import { loadStory } from './schema.mjs';

const readJson = (url) => JSON.parse(fs.readFileSync(url, 'utf8'));
const registry = readJson(new URL('./registry.json', import.meta.url));
const cast = readJson(abs(CHAPTER.cast.catalog));

test('the live registry is valid', () => {
  const result = validateRegistry(registry);
  assert.equal(result.ok, true, result.errors.join('\n'));
  assert.equal(registry.format, REGISTRY_FORMAT);
});

test('the registry IDs and canon paths match cast.json', () => {
  assert.deepEqual(
    registry.characters.map((character) => character.id).sort(),
    cast.characters.map((character) => character.id).sort(),
  );
  const byId = new Map(registry.characters.map((character) => [character.id, character]));
  for (const character of cast.characters) {
    const entry = byId.get(character.id);
    assert.ok(entry, `registry missing ${character.id}`);
    assert.equal(entry.name, character.name);
    assert.equal(entry.canon, character.reference);
    if (entry.canon.startsWith('assets/')) {
      assert.equal(fs.existsSync(new URL(`../${entry.canon}`, import.meta.url)), true, `${entry.canon} fehlt`);
    }
  }
});

test('an unknown name can be matched by features, not by the name', () => {
  const match = matchCharacter(registry, {
    name: 'Unbekannt',
    features: ['magenta-violet-hair', 'long-hair', 'violet-eyes', 'black-asymmetric-coat'],
  });
  assert.ok(match, 'no feature match');
  assert.equal(match.id, 'lillith');
  assert.equal(match.reason, 'features');
  assert.ok(match.score >= 0.5);
});

test('an unknown cast ID is a hard finding, not a dead reference', () => {
  const data = loadStory();
  data.world.cast = [...data.world.cast, 'shadow'];
  const report = evaluateStory(data, { today: data.asOf });
  const finding = report.findings.find((entry) => entry.code === 'registry-unknown-cast' && entry.subject === 'shadow');
  assert.ok(finding, 'no registry finding');
  assert.equal(finding.severity, 'hard');
  assert.equal(finding.urgency, 5);
  assert.equal(report.ok, false);
});

test('a silently renamed registry ID is a finding, not a dead reference', () => {
  const data = loadStory();
  data.registry.characters.find((character) => character.id === 'lillith').id = 'lillith-renamed';
  const report = evaluateStory(data, { today: data.asOf });
  const finding = report.findings.find((entry) => entry.code === 'registry-unknown-cast' && entry.subject === 'lillith');
  assert.ok(finding, 'no finding for the silent rename');
  assert.match(finding.why, /registry\.json kennt diese ID nicht/);
  assert.equal(report.ok, false);
});

test('a former name without a rename ledger entry is a hard finding', () => {
  const data = loadStory();
  const lillith = data.registry.characters.find((character) => character.id === 'lillith');
  lillith.formerNames = ['Die Reviewerin'];
  data.registry.renames = [];
  const report = evaluateStory(data, { today: data.asOf });
  const finding = report.findings.find((entry) => entry.code === 'rename-unlogged' && entry.subject === 'lillith');
  assert.ok(finding, 'no rename finding');
  assert.equal(finding.severity, 'hard');
  assert.match(finding.why, /Die Reviewerin/);
});

test('a registered rename clears the finding', () => {
  const data = loadStory();
  const lillith = data.registry.characters.find((character) => character.id === 'lillith');
  lillith.formerNames = ['Die Reviewerin'];
  data.registry.renames = [{
    id: 'rename:lillith-die-reviewerin',
    character: 'lillith',
    from: 'Die Reviewerin',
    to: 'Lillith',
    chapter: 'TEST',
    reason: 'Der alte Name war zu lang.',
    at: '2026-12-09',
  }];
  const check = validateRegistry(data.registry);
  assert.equal(check.ok, true, check.errors.join('\n'));
  const report = evaluateStory(data, { today: data.asOf });
  assert.equal(report.findings.some((entry) => entry.code === 'rename-unlogged'), false);
});
