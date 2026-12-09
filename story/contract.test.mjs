import test from 'node:test';
import assert from 'node:assert/strict';

import { CONTRACT_FORMAT, validateContract } from './contract.mjs';
import { evaluateStory } from './engine.mjs';
import {
  ALLOW_FORMAT,
  BEATS_FORMAT,
  IDEAS_FORMAT,
  STORY_FORMAT,
  THREADS_FORMAT,
  WORLD_FORMAT,
  loadStory,
  validateStory,
} from './schema.mjs';

const THREADS = [{ id: 'thread:t', kind: 'question', weight: 3, question: 'Was ist offen?' }];
const BEATS = [
  { id: 'B01', closes: [], pages: ['P1'] },
  { id: 'B02', closes: ['thread:t'], pages: ['P2'] },
];

const promise = (over = {}) => ({ thread: 'thread:t', status: 'answered', by: 'B02', ...over });
const carried = (over = {}) => ({
  thread: 'thread:t',
  status: 'carried',
  to: 'chapter-02',
  reason: 'Der Faden gehört in das nächste Kapitel.',
  ...over,
});
const open = (over = {}) => ({
  thread: 'thread:t',
  status: 'open',
  reason: 'Die Frage bleibt bewusst offen.',
  ...over,
});
const contract = (over = {}) => ({
  format: CONTRACT_FORMAT,
  chapter: 'TEST',
  premise: 'Zwei Menschen streiten über einen Auftrag, den keiner beweisen kann.',
  budget: { beats: [1, 3], pages: [1, 3] },
  promises: [promise()],
  exit: ['fact:a'],
  ...over,
});
const errorsOf = (value, context = {}) => {
  const errors = [];
  validateContract(value, {
    chapter: 'TEST', threads: THREADS, beats: BEATS, ...context,
  }, errors);
  return errors.join('\n');
};

const beat = (id, over = {}) => ({
  id,
  kind: 'setup',
  pace: 'establishing',
  pov: 'vannon',
  status: 'rendered',
  title: `Beat ${id}`,
  pages: [`P${id}`],
  requires: [],
  because: [],
  opens: [],
  closes: [],
  changes: {},
  ...over,
});

function storyWith(over = {}) {
  return {
    format: STORY_FORMAT,
    chapter: 'TEST',
    formats: {
      world: WORLD_FORMAT, beats: BEATS_FORMAT, threads: THREADS_FORMAT, ideas: IDEAS_FORMAT,
    },
    world: {
      format: WORLD_FORMAT, at: '00:00', cast: ['vannon'], facts: [], knowledge: {}, relations: {}, places: {},
    },
    threads: THREADS,
    beats: [
      beat('B01', { opens: ['thread:t'], changes: { 'fact:a': true } }),
      beat('B02', { pace: 'interaction', because: ['B01'], closes: ['thread:t'] }),
    ],
    ideas: [],
    allow: null,
    bands: null,
    contract: contract(),
    ...over,
  };
}

test('a complete contract passes validation', () => {
  assert.equal(errorsOf(contract()), '');
});

test('the live contract is valid and decides every live thread', () => {
  const story = loadStory();
  const validation = validateStory(story);
  assert.equal(validation.ok, true, validation.errors.join('\n'));
  assert.equal(story.contract.format, CONTRACT_FORMAT);
  assert.equal(story.contract.promises.length, story.threads.length);
  assert.deepEqual(
    story.contract.promises.map((entry) => entry.thread).sort(),
    story.threads.map((thread) => thread.id).sort(),
  );
});

test('the contract must name the chapter it belongs to', () => {
  assert.match(errorsOf(contract({ chapter: 'OTHER' })), /ist nicht das Kapitel „TEST“/);
  assert.match(errorsOf(contract({ chapter: '' })), /Kapitelname fehlt/);
});

test('a thread without a decision is a schema error', () => {
  const threads = [...THREADS, { id: 'thread:u', kind: 'question', weight: 2, question: 'Und was noch?' }];
  assert.match(errorsOf(contract(), { threads }), /Faden „thread:u“ fehlt/);
});

test('a duplicate thread decision is a schema error', () => {
  const message = errorsOf(contract({ promises: [promise(), promise()] }));
  assert.match(message, /thread:t ist doppelt/);
});

test('a decision for an unknown thread or beat is a schema error', () => {
  assert.match(errorsOf(contract({ promises: [promise({ thread: 'thread:x' })] })), /fehlt in threads\.json/);
  assert.match(errorsOf(contract({ promises: [promise({ by: 'B09' })] })), /Beat „B09“ existiert nicht/);
});

test('an answered decision needs a beat and no chapter', () => {
  assert.match(errorsOf(contract({ promises: [promise({ by: undefined })] })), /by: Beat-ID fehlt/);
  assert.match(errorsOf(contract({ promises: [promise({ to: 'chapter-02' })] })), /to: nur bei carried erlaubt/);
});

test('a carried decision needs a chapter and a reason, not a beat', () => {
  assert.match(errorsOf(contract({ promises: [carried({ to: undefined })] })), /to: Kapitel-ID fehlt/);
  assert.match(errorsOf(contract({ promises: [carried({ to: 'Chapter 2' })] })), /to: Kapitel-ID fehlt/);
  assert.match(errorsOf(contract({ promises: [carried({ reason: 'zu kurz' })] })), /reason: Begründung fehlt/);
  assert.match(errorsOf(contract({ promises: [carried({ by: 'B02' })] })), /by: nur bei answered erlaubt/);
});

test('an open decision needs a reason, not a beat or a chapter', () => {
  assert.match(errorsOf(contract({ promises: [open({ reason: 'kurz' })] })), /reason: Begründung fehlt/);
  assert.match(errorsOf(contract({ promises: [open({ by: 'B02' })] })), /by: nur bei answered erlaubt/);
  assert.match(errorsOf(contract({ promises: [open({ to: 'chapter-02' })] })), /to: nur bei carried erlaubt/);
});

test('a budget outside the chapter size or reversed is a schema error', () => {
  assert.match(errorsOf(contract({ budget: { beats: [0, 3], pages: [1, 3] } })), /min muss mindestens 1 sein/);
  assert.match(errorsOf(contract({ budget: { beats: [3, 1], pages: [1, 3] } })), /min 3 liegt über max 1/);
  assert.match(errorsOf(contract({ budget: { beats: [1.5, 3], pages: [1, 3] } })), /\[min, max\] mit ganzen Zahlen/);
});

test('an exit key must be a real requirement and is unique', () => {
  assert.match(errorsOf(contract({ exit: ['mood:gut'] })), /keine Voraussetzung/);
  assert.match(errorsOf(contract({ exit: ['fact:a', 'fact:a'] })), /fact:a ist doppelt/);
  assert.match(errorsOf(contract({ exit: [] })), /nicht-leere Liste fehlt/);
});

test('unknown fields in the contract and in a decision are errors', () => {
  assert.match(errorsOf({ ...contract(), extra: true }), /contract\.extra: unbekanntes Feld/);
  assert.match(errorsOf(contract({ promises: [promise({ mood: 'grim' })] })), /mood: unbekanntes Feld/);
});

test('a false answered promise is a hard finding', () => {
  const data = storyWith({ contract: contract({ promises: [promise({ by: 'B01' })] }) });
  const report = evaluateStory(data);
  const finding = report.findings.find((entry) => entry.code === 'contract-promise-false');
  assert.ok(finding, 'no contract finding');
  assert.equal(finding.severity, 'hard');
  assert.equal(finding.id, 'contract-promise-false:thread:t');
  assert.match(finding.why, /geschlossen wird der Faden aber in B02/);
  assert.equal(report.ok, false);
});

test('a promise that keeps a closed thread open is a hard finding', () => {
  const data = storyWith({ contract: contract({ promises: [carried()] }) });
  const report = evaluateStory(data);
  const finding = report.findings.find((entry) => entry.code === 'contract-promise-false');
  assert.ok(finding, 'no contract finding');
  assert.match(finding.why, /B02 schließt den Faden/);
});

test('an exit state that the chapter does not reach is a hard finding', () => {
  const data = storyWith({ contract: contract({ exit: ['fact:missing'] }) });
  const report = evaluateStory(data);
  const finding = report.findings.find((entry) => entry.code === 'contract-exit-unmet');
  assert.ok(finding, 'no exit finding');
  assert.equal(finding.id, 'contract-exit-unmet:fact:missing');
  assert.equal(finding.severity, 'hard');
  assert.match(finding.title, /Kapitelende nicht erreicht/);
});

test('an exit that the world already had is not earned', () => {
  const base = storyWith();
  const report = evaluateStory({
    ...base,
    world: { ...base.world, facts: [{ id: 'fact:a' }] },
    beats: [
      beat('B01', { opens: ['thread:t'] }),
      beat('B02', { pace: 'interaction', because: ['B01'], closes: ['thread:t'] }),
    ],
  });
  const finding = report.findings.find((entry) => entry.code === 'contract-exit-inherited');
  assert.ok(finding, 'no inherited exit finding');
  assert.equal(finding.severity, 'hard');
  assert.equal(finding.id, 'contract-exit-inherited:fact:a');
  assert.match(finding.why, /schon vor B01/);
  assert.deepEqual(report.contract.exit.inherited, ['fact:a']);
  assert.equal(evaluateStory(storyWith()).findings.some((entry) => entry.code === 'contract-exit-inherited'), false);
});

test('an answered promise on a thread that never closes is a hard finding', () => {
  const report = evaluateStory(storyWith({
    beats: [
      beat('B01', { opens: ['thread:t'], changes: { 'fact:a': true } }),
      beat('B02', { pace: 'interaction', because: ['B01'] }),
    ],
  }));
  const finding = report.findings.find((entry) => entry.code === 'contract-promise-false');
  assert.ok(finding, 'no contract finding');
  assert.match(finding.why, /am Ende offen/);
});

test('an open promise on a closed thread is a hard finding', () => {
  const report = evaluateStory(storyWith({ contract: contract({ promises: [open()] }) }));
  const finding = report.findings.find((entry) => entry.code === 'contract-promise-false');
  assert.ok(finding, 'no contract finding');
  assert.match(finding.why, /B02 schließt den Faden/);
});

test('a contract without a premise is a schema error', () => {
  assert.match(errorsOf(contract({ premise: undefined })), /premise: ein Satz/);
  assert.match(errorsOf(contract({ premise: 'Zu kurz.' })), /premise: ein Satz/);
});

test('a budget edge is inside, one page over is a soft finding', () => {
  const atEdge = evaluateStory(storyWith({ contract: contract({ budget: { beats: [2, 2], pages: [2, 2] } }) }));
  assert.equal(atEdge.findings.some((entry) => entry.code === 'contract-budget'), false);

  const over = evaluateStory(storyWith({ contract: contract({ budget: { beats: [3, 4], pages: [3, 4] } }) }));
  const findings = over.findings.filter((entry) => entry.code === 'contract-budget');
  assert.deepEqual(findings.map((entry) => entry.id).sort(), ['contract-budget:beats', 'contract-budget:pages']);
  for (const finding of findings) {
    assert.equal(finding.severity, 'soft');
    assert.match(finding.why, /außerhalb von 3 bis 4/);
  }
});

test('an accepted budget finding leaves the ranking', () => {
  const allow = {
    format: ALLOW_FORMAT,
    maxAccepted: 1,
    accepted: [{
      id: 'contract-budget:beats',
      reason: 'Das Kapitel ist absichtlich größer als das Budget.',
      owner: 'vannon',
      expires: '2099-01-01',
    }],
  };
  const report = evaluateStory(storyWith({
    contract: contract({ budget: { beats: [3, 4], pages: [2, 2] } }),
    allow,
  }), { today: '2026-12-09' });
  assert.equal(report.ranking.some((entry) => entry.code === 'contract-budget'), false);
  assert.equal(report.accepted.length, 1);
});

test('the live contract holds and is reported with its three decisions', () => {
  const story = loadStory();
  const report = evaluateStory(story, { today: story.asOf });
  assert.ok(report.contract, 'no contract in the report');
  assert.deepEqual(report.contract.counts, { promises: 7, answered: 1, carried: 3, open: 3 });
  assert.deepEqual(report.contract.exit, { required: 5, unmet: [], inherited: [] });
  assert.match(report.contract.premise, /^Zwei Menschen streiten/);
  assert.equal(report.findings.some((entry) => entry.code.startsWith('contract-')), false);
  assert.equal(report.contract.promises.find((entry) => entry.status === 'answered').by, 'B19');
});
