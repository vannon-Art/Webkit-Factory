import test from 'node:test';
import assert from 'node:assert/strict';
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
import { evaluateStory } from './engine.mjs';

const FORMATS = { world: WORLD_FORMAT, beats: BEATS_FORMAT, threads: THREADS_FORMAT, ideas: IDEAS_FORMAT };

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
    opens: [],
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
      cast: ['vannon', 'lillith', 'shinon'],
      facts: [],
      knowledge: {},
      relations: {},
      places: {},
      ...(over.world ?? {}),
    },
    threads: over.threads ?? [],
    beats: over.beats ?? [beat()],
    ideas: over.ideas ?? [],
    allow: over.allow ?? null,
  };
}

const thread = (over = {}) => ({
  id: 'thread:t', kind: 'question', weight: 3, question: 'Was ist offen?', ...over,
});

test('a clean chain has no findings', () => {
  const report = evaluateStory(story({
    beats: [
      beat({ id: 'B01', changes: { 'fact:a': true } }),
      beat({ id: 'B02', pace: 'interaction', kind: 'reaction', pages: ['P2'], requires: ['fact:a'], because: ['B01'] }),
    ],
  }));
  assert.equal(report.clean, true);
  assert.equal(report.ranking.length, 0);
});

test('a prerequisite that no beat produces is a hard finding, grouped by root cause', () => {
  const report = evaluateStory(story({
    beats: [
      beat({ id: 'B01' }),
      beat({ id: 'B02', pace: 'interaction', pages: ['P2'], requires: ['fact:x'], because: ['B01'] }),
      beat({ id: 'B03', pace: 'reaction', pages: ['P3'], requires: ['fact:x'], because: ['B02'] }),
    ],
  }));
  const finding = report.findings.find((entry) => entry.code === 'requirement-unmet');
  assert.equal(finding.id, 'requirement-unmet:fact:x');
  assert.equal(finding.severity, 'hard');
  assert.deepEqual(finding.beats, ['B02', 'B03']);
  assert.match(finding.why, /Kein Beat stellt es her/);
  assert.equal(report.ok, false);
});

test('a prerequisite that arrives after the beat says so', () => {
  const report = evaluateStory(story({
    beats: [
      beat({ id: 'B01', requires: ['fact:x'] }),
      beat({ id: 'B02', pace: 'interaction', pages: ['P2'], changes: { 'fact:x': true }, because: ['B01'] }),
    ],
  }));
  const finding = report.findings.find((entry) => entry.code === 'requirement-unmet');
  assert.match(finding.why, /B02 — zu spät/);
});

test('a beat without cause is an orphan, the first beat is not', () => {
  const report = evaluateStory(story({
    beats: [
      beat({ id: 'B01' }),
      beat({ id: 'B02', pace: 'interaction', pages: ['P2'] }),
    ],
  }));
  assert.equal(report.findings.some((entry) => entry.code === 'beat-orphan' && entry.subject === 'B02'), true);
  assert.equal(report.findings.some((entry) => entry.subject === 'B01'), false);
});

test('a decision without a cited motive is a finding', () => {
  const report = evaluateStory(story({
    beats: [
      beat({ id: 'B01', changes: { 'fact:a': true } }),
      beat({ id: 'B02', kind: 'decision', pace: 'peak', pages: ['P2'], requires: ['fact:a'] }),
    ],
  }));
  const finding = report.findings.find((entry) => entry.code === 'decision-unmotivated');
  assert.equal(finding.severity, 'hard');
  assert.match(finding.why, /because ist leer/);
});

test('a decision with a cited beat that creates its prerequisite is motivated', () => {
  const report = evaluateStory(story({
    beats: [
      beat({ id: 'B01', changes: { 'fact:a': true } }),
      beat({ id: 'B02', kind: 'decision', pace: 'peak', pages: ['P2'], requires: ['fact:a'], because: ['B01'], changes: { 'fact:b': true } }),
    ],
  }));
  assert.equal(report.findings.some((entry) => entry.code === 'decision-unmotivated'), false);
});

test('a decision that cites a beat with no relevant effect is still unmotivated', () => {
  const report = evaluateStory(story({
    world: { facts: [{ id: 'fact:a' }] },
    beats: [
      beat({ id: 'B01', changes: { 'fact:unrelated': true } }),
      beat({ id: 'B02', kind: 'decision', pace: 'peak', pages: ['P2'], requires: ['fact:a'], because: ['B01'], changes: { 'fact:b': true } }),
    ],
  }));
  assert.equal(report.findings.some((entry) => entry.code === 'decision-unmotivated'), true);
});

test('closing a thread that no beat opened is a hard finding', () => {
  const report = evaluateStory(story({
    threads: [thread()],
    beats: [beat({ id: 'B01', closes: ['thread:t'] })],
  }));
  const finding = report.findings.find((entry) => entry.code === 'close-without-open');
  assert.equal(finding.severity, 'hard');
});

test('an effect that no later beat picks up dangles', () => {
  const report = evaluateStory(story({
    beats: [
      beat({ id: 'B01', changes: { 'fact:unused': true } }),
      beat({ id: 'B02', pace: 'interaction', pages: ['P2'], changes: { 'fact:b': true }, because: ['B01'] }),
    ],
  }));
  const finding = report.findings.find((entry) => entry.code === 'effect-dangling');
  assert.equal(finding.id, 'effect-dangling:fact:unused');
});

test('three beats of the same density without rest or peak are pacing debt', () => {
  const report = evaluateStory(story({
    beats: [
      beat({ id: 'B01', pace: 'interaction', changes: { 'fact:a': true } }),
      beat({ id: 'B02', pace: 'interaction', pages: ['P2'], requires: ['fact:a'], because: ['B01'] }),
      beat({ id: 'B03', pace: 'reaction', pages: ['P3'], requires: ['fact:a'], because: ['B02'] }),
    ],
  }));
  const finding = report.findings.find((entry) => entry.code === 'pacing-debt');
  assert.deepEqual(finding.beats, ['B01', 'B02', 'B03']);
  assert.match(finding.why, /Dichte mid/);
});

test('a peak inside the run pays the pacing debt', () => {
  const report = evaluateStory(story({
    beats: [
      beat({ id: 'B01', pace: 'interaction', changes: { 'fact:a': true } }),
      beat({ id: 'B02', pace: 'peak', pages: ['P2'], requires: ['fact:a'], because: ['B01'] }),
      beat({ id: 'B03', pace: 'interaction', pages: ['P3'], requires: ['fact:a'], because: ['B02'] }),
    ],
  }));
  assert.equal(report.findings.some((entry) => entry.code === 'pacing-debt'), false);
});

test('a thread that is open too long is soft, with a number', () => {
  const beats = [beat({ id: 'B01', opens: ['thread:t'] })];
  for (let index = 2; index <= 8; index += 1) {
    beats.push(beat({
      id: `B0${index}`, pace: index % 2 ? 'reaction' : 'interaction', pages: [`P${index}`], because: [beats.at(-1).id],
    }));
  }
  const report = evaluateStory(story({ threads: [thread()], beats }));
  const finding = report.findings.find((entry) => entry.code === 'thread-overdue');
  assert.equal(finding.severity, 'soft');
  assert.match(finding.why, /7 Beats offen/);
  assert.match(finding.why, /Schuld 21/);
});

test('an accepted soft finding leaves the ranking, keeps its reason', () => {
  const beats = [beat({ id: 'B01', opens: ['thread:t'] })];
  for (let index = 2; index <= 8; index += 1) {
    // The rest at B02 pays the pacing debt; only the thread finding is left.
    beats.push(beat({ id: `B0${index}`, pace: index === 2 ? 'rest' : 'establishing', pages: [`P${index}`], because: [beats.at(-1).id] }));
  }
  const allow = {
    format: ALLOW_FORMAT,
    maxAccepted: 1,
    accepted: [{ id: 'thread-overdue:thread:t', reason: 'Kapitelende, Payoff in Band 2', owner: 'vannon', expires: '2099-01-01' }],
  };
  const report = evaluateStory(story({ threads: [thread()], beats, allow }), { today: '2026-12-09' });
  assert.equal(report.accepted.length, 1);
  assert.equal(report.ledger.find((entry) => entry.id === 'thread:t').accepted, true);
  assert.equal(report.ranking.some((entry) => entry.code === 'thread-overdue'), false);
  assert.equal(report.clean, true);
});

test('an expired acceptance is an error, not a pass', () => {
  const beats = [beat({ id: 'B01', opens: ['thread:t'] })];
  for (let index = 2; index <= 8; index += 1) {
    beats.push(beat({ id: `B0${index}`, pace: index === 2 ? 'rest' : 'establishing', pages: [`P${index}`], because: [beats.at(-1).id] }));
  }
  const allow = {
    format: ALLOW_FORMAT,
    maxAccepted: 1,
    accepted: [{ id: 'thread-overdue:thread:t', reason: 'Kapitelende, Payoff in Band 2', owner: 'vannon', expires: '2020-01-01' }],
  };
  const report = evaluateStory(story({ threads: [thread({ weight: 5 })], beats, allow }), { today: '2026-12-09' });
  assert.equal(report.accepted.length, 0);
  assert.match(report.allowErrors.join(' '), /abgelaufen/);
});

test('a hard finding cannot be accepted', () => {
  const allow = {
    format: ALLOW_FORMAT,
    maxAccepted: 1,
    accepted: [{ id: 'requirement-unmet:fact:x', reason: 'Das ist keine Geschmacksfrage', owner: 'vannon', expires: '2099-01-01' }],
  };
  const report = evaluateStory(story({
    beats: [beat({ id: 'B01' }), beat({ id: 'B02', pages: ['P2'], requires: ['fact:x'], because: ['B01'] })],
    allow,
  }), { today: '2026-12-09' });
  assert.match(report.allowErrors.join(' '), /nicht akzeptierbar/);
  assert.equal(report.ranking.some((entry) => entry.code === 'requirement-unmet'), true);
});

test('a stale acceptance is an error', () => {
  const allow = { format: ALLOW_FORMAT, maxAccepted: 1, accepted: [{ id: 'thread-overdue:thread:gone', reason: 'Alter Eintrag, kein Finding', owner: 'vannon', expires: '2099-01-01' }] };
  const report = evaluateStory(story({ allow }), { today: '2026-12-09' });
  assert.deepEqual(report.stale, ['thread-overdue:thread:gone']);
  assert.match(report.allowErrors.join(' '), /kein Finding mehr/);
});

test('an idea on a produced prerequisite is ready, an insert carries its price', () => {
  const report = evaluateStory(story({
    beats: [
      beat({ id: 'B01', changes: { 'fact:a': true } }),
      beat({ id: 'B02', pace: 'interaction', pages: ['P2'], requires: ['fact:a'], because: ['B01'] }),
      beat({ id: 'B03', pace: 'reaction', pages: ['P3'], requires: ['fact:a'], because: ['B02'] }),
    ],
    ideas: [{
      id: 'idea:x', title: 'Idee', claim: 'Eine Idee mit Preis', status: 'parked', mode: 'insert',
      before: 'B02', value: 4, requires: ['fact:a'], provides: ['knows:vannon:x'], breaks: [], closes: [],
    }],
  }));
  const idea = report.ideas[0];
  assert.equal(idea.status, 'ready');
  assert.equal(idea.placement.beats, 2);
  assert.deepEqual(idea.placement.pages, ['P2', 'P3']);
});

test('an idea whose prerequisite arrives too late is blocked, with the beat named', () => {
  const report = evaluateStory(story({
    beats: [
      beat({ id: 'B01' }),
      beat({ id: 'B02', pace: 'interaction', pages: ['P2'], because: ['B01'] }),
      beat({ id: 'B03', pace: 'reaction', pages: ['P3'], changes: { 'fact:x': true }, because: ['B02'] }),
    ],
    ideas: [{
      id: 'idea:x', title: 'Idee', claim: 'Eine Idee mit Preis', status: 'parked', mode: 'rewrite',
      before: 'B02', value: 4, requires: ['fact:x'], provides: ['knows:vannon:x'], breaks: [], closes: [],
    }],
  }));
  assert.equal(report.ideas[0].status, 'blocked');
  assert.equal(report.ideas[0].missing[0].lateBeat, 'B03');
});

test('an idea can wait on another parked idea', () => {
  const report = evaluateStory(story({
    beats: [beat({ id: 'B01' }), beat({ id: 'B02', pages: ['P2'], because: ['B01'] })],
    ideas: [
      {
        id: 'idea:base', title: 'Basis', claim: 'Die Basisidee', status: 'parked', mode: 'rewrite',
        before: 'B01', value: 4, requires: [], provides: ['knows:vannon:x'], breaks: [], closes: [],
      },
      {
        id: 'idea:next', title: 'Folge', claim: 'Hängt an der Basis', status: 'parked', mode: 'rewrite',
        before: 'B02', value: 3, requires: ['knows:vannon:x'], provides: ['fact:y'], breaks: [], closes: [],
      },
    ],
  }));
  const next = report.ideas.find((idea) => idea.id === 'idea:next');
  assert.equal(next.status, 'blocked');
  assert.equal(next.missing[0].needsIdea, 'idea:base');
});

test('an idea does not claim a consumer that lies before its placement', () => {
  const report = evaluateStory(story({
    beats: [
      beat({ id: 'B01', requires: ['fact:x'], changes: { 'fact:noise': true } }),
      beat({ id: 'B02', pages: ['P2'], requires: ['fact:x'], changes: { 'fact:noise': true } }),
    ],
    ideas: [{
      id: 'idea:x', title: 'Idee', claim: 'Repariert nur, was danach kommt', status: 'parked', mode: 'insert',
      before: 'B02', value: 4, requires: [], provides: ['fact:x'], breaks: [], closes: [],
    }],
  }));
  assert.deepEqual(report.ideas[0].unblocks[0].beats, ['B02']);
});

test('an idea that requires what it provides is circular, not absent', () => {
  const report = evaluateStory(story({
    beats: [beat({ id: 'B01' }), beat({ id: 'B02', pages: ['P2'], because: ['B01'] })],
    ideas: [{
      id: 'idea:x', title: 'Idee', claim: 'Hängt an sich selbst', status: 'parked', mode: 'rewrite',
      before: 'B02', value: 3, requires: ['knows:vannon:x'], provides: ['knows:vannon:x'], breaks: [], closes: [],
    }],
  }));
  assert.equal(report.ideas[0].status, 'blocked');
  assert.equal(report.ideas[0].missing[0].reason, 'self');
});

test('the acceptance ceiling also holds when the engine is called directly', () => {
  const beats = [beat({ id: 'B01', opens: ['thread:t'] })];
  for (let index = 2; index <= 8; index += 1) {
    beats.push(beat({ id: `B0${index}`, pace: index === 2 ? 'rest' : 'establishing', pages: [`P${index}`], because: [beats.at(-1).id] }));
  }
  const allow = {
    format: ALLOW_FORMAT,
    maxAccepted: 0,
    accepted: [{ id: 'thread-overdue:thread:t', reason: 'Keine Decke für diesen Lauf', owner: 'vannon', expires: '2099-01-01' }],
  };
  const report = evaluateStory(story({ threads: [thread()], beats, allow }), { today: '2026-12-09' });
  assert.equal(report.accepted.length, 0);
  assert.match(report.allowErrors.join(' '), /maxAccepted 0/);
});

test('an idea that breaks a needed fact reports the conflict and decides nothing', () => {
  const report = evaluateStory(story({
    beats: [
      beat({ id: 'B01' }),
      beat({ id: 'B02', pages: ['P2'], requires: ['fact:a'], because: ['B01'] }),
    ],
    world: { facts: [{ id: 'fact:a' }] },
    ideas: [{
      id: 'idea:x', title: 'Idee', claim: 'Zerstört den Fakt', status: 'parked', mode: 'insert',
      before: 'B01', value: 2, requires: ['fact:a'], provides: ['fact:b'], breaks: ['fact:a'], closes: [],
    }],
  }));
  const idea = report.ideas[0];
  assert.equal(idea.status, 'conflict');
  assert.deepEqual(idea.conflicts[0].beats, ['B02']);
});

test('the real chapter produces the known causal gaps, deterministically', () => {
  const storyData = loadStory();
  const validation = validateStory(storyData);
  assert.equal(validation.ok, true, validation.errors.join('\n'));

  const report = evaluateStory(storyData, { today: '2026-12-09' });
  assert.equal(report.counts.beats, 19);
  // 10 Intro-Seiten + 6 Abnahme-Seiten. Die Key-Art ist kein Beat.
  assert.equal(report.counts.pages, 16);
  assert.equal(report.counts.openThreads, 6);
  assert.equal(report.accepted.length, 3);
  assert.deepEqual(report.stale, []);
  assert.deepEqual(report.allowErrors, []);

  const unmet = report.ranking.filter((entry) => entry.code === 'requirement-unmet').map((entry) => entry.subject).sort();
  assert.deepEqual(unmet, ['knows:lillith:auftrag-inhalt', 'knows:vannon:auftrag-inhalt']);
  assert.equal(report.ok, false);

  const idea = (id) => report.ideas.find((entry) => entry.id === id);
  assert.equal(idea('idea:lillith-kennt-den-auftrag').status, 'ready');
  assert.equal(idea('idea:vannon-liest-den-auftrag').status, 'ready');
  assert.equal(idea('idea:lillith-startet-die-sitzung').status, 'blocked');
  assert.equal(idea('idea:auftrag-verbrennen').status, 'conflict');

  assert.deepEqual(evaluateStory(storyData, { today: '2026-12-09' }), report);
});
