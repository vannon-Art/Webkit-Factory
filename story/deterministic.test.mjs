import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const cli = path.join(here, 'cli.mjs');
const fakeDate = path.join(here, 'testing', 'fake-date.cjs');

function run(env) {
  return execFileSync(process.execPath, ['--require', fakeDate, cli, '--json'], {
    cwd: root,
    env: { ...process.env, ...env },
    maxBuffer: 20 * 1024 * 1024,
  });
}

test('story:status --json is byte-identical across dates and time zones', () => {
  const first = run({ TZ: 'UTC', FAKE_NOW: '2035-06-01T12:00:00Z' });
  const second = run({ TZ: 'Pacific/Kiritimati', FAKE_NOW: '2036-12-31T23:59:59Z' });
  assert.equal(Buffer.compare(first, second), 0);
});

test('the report carries every v2 beat field for all 19 beats', () => {
  const report = JSON.parse(run({ TZ: 'UTC', FAKE_NOW: '2035-06-01T12:00:00Z' }).toString('utf8'));
  assert.equal(report.asOf, '2026-12-09');
  assert.equal(report.format, 'agent-factory.story-report/2');
  assert.equal(report.beatFormat, 'agent-factory.story-beats/2');
  assert.equal(report.sourceBeatFormat, 'agent-factory.story-beats/2');
  assert.equal(report.chain.length, 19);

  const fields = [
    'pace', 'pov', 'characters', 'continuity', 'emotion', 'g',
    'dialogue', 'caption', 'sfx', 'wall', 'state', 'expression',
  ];
  for (const beat of report.chain) {
    for (const field of fields) {
      assert.ok(Object.hasOwn(beat, field), `${beat.id}: ${field} fehlt`);
    }
    assert.ok(beat.characters.includes(beat.pov), `${beat.id}: pov fehlt in characters`);
  }

  const first = report.chain[0];
  assert.equal(first.g, null);
  assert.deepEqual(first.characters, ['vannon']);
  assert.deepEqual(first.continuity, { time: null, place: 'workshop', weather: null });
  assert.deepEqual(first.emotion, { from: null, to: null, intensity: null });
  assert.deepEqual(first.dialogue, []);
  assert.deepEqual(first.caption, []);
  assert.deepEqual(first.sfx, []);
  assert.deepEqual(first.wall, []);
  assert.deepEqual(first.state, []);
  assert.deepEqual(first.expression, []);
});
