import test from 'node:test';
import assert from 'node:assert/strict';

import { BANDS_FORMAT, DENSITY_LEVELS, bandIssues, validateBands } from './bands.mjs';
import { evaluateStory } from './engine.mjs';
import {
  ALLOW_FORMAT,
  BEATS_FORMAT,
  DENSITY,
  IDEAS_FORMAT,
  STORY_FORMAT,
  THREADS_FORMAT,
  WORLD_FORMAT,
  loadStory,
  validateStory,
} from './schema.mjs';

const beat = (id, pace = 'establishing', g = null, pages = [`P${id}`]) => ({ id, pace, g, pages });
const section = (over = {}) => ({
  id: 'section:s1',
  title: 'Abschnitt',
  from: 'B01',
  to: 'B02',
  g: [1, 6],
  density: ['low', 'high'],
  ...over,
});
const bandsOf = (...sections) => ({ format: BANDS_FORMAT, sections });
const issuesOf = (beats, bands) => bandIssues(beats, bands);
const errorsOf = (bands, order = ['B01', 'B02']) => {
  const errors = [];
  validateBands(bands, order, errors);
  return errors.join('\n');
};

test('a weight exactly at either band edge is inside', () => {
  const beats = [beat('B01', 'establishing', 3), beat('B02', 'establishing', 5)];
  const { findings, coverage } = issuesOf(beats, bandsOf(section({ g: [3, 5] })));
  assert.deepEqual(findings, []);
  assert.equal(coverage.measured, 2);
  assert.equal(coverage.outside, 0);
});

test('a weight one step outside either edge is a soft finding', () => {
  const beats = [beat('B01', 'establishing', 2), beat('B02', 'establishing', 6)];
  const { findings, coverage } = issuesOf(beats, bandsOf(section({ g: [3, 5] })));
  assert.deepEqual(findings.map((finding) => finding.id), ['band-weight:B01', 'band-weight:B02']);
  for (const finding of findings) {
    assert.equal(finding.code, 'band-weight');
    assert.equal(finding.severity, 'soft');
    assert.deepEqual(finding.beats, [finding.subject]);
    assert.equal(finding.pages.length, 1);
  }
  assert.match(findings[0].why, /Gewicht 2 außerhalb von 3 bis 5/);
  assert.match(findings[1].why, /Gewicht 6 außerhalb von 3 bis 5/);
  assert.equal(coverage.outside, 2);
});

test('a null weight is unmeasured, not outside and not zero', () => {
  const { findings, coverage } = issuesOf(
    [beat('B01')],
    bandsOf(section({ to: 'B01', g: [6, 6], density: ['low', 'low'] })),
  );
  assert.deepEqual(findings, []);
  assert.deepEqual(coverage, { beats: 1, measured: 0, unknown: 1, outside: 0 });
});

test('a density exactly at either band edge is inside', () => {
  const beats = [beat('B01', 'establishing'), beat('B02', 'interaction'), beat('B03', 'rest')];
  const { findings } = issuesOf(
    beats,
    bandsOf(section({ from: 'B01', to: 'B03', density: ['low', 'mid'] })),
  );
  assert.deepEqual(findings, []);
});

test('a density one step outside either edge is a soft finding', () => {
  const below = issuesOf([beat('B01', 'establishing')], bandsOf(section({ to: 'B01', density: ['mid', 'high'] })));
  assert.deepEqual(below.findings.map((finding) => finding.id), ['band-density:B01']);
  assert.match(below.findings[0].why, /Dichte low außerhalb von mid bis high/);

  const above = issuesOf([beat('B01', 'peak')], bandsOf(section({ to: 'B01', density: ['low', 'mid'] })));
  assert.deepEqual(above.findings.map((finding) => finding.id), ['band-density:B01']);
  assert.match(above.findings[0].why, /Dichte high außerhalb von low bis mid/);
  assert.equal(above.findings[0].severity, 'soft');
});

test('a single-level band accepts only that level', () => {
  const beats = [beat('B01', 'peak'), beat('B02', 'action'), beat('B03', 'interaction')];
  const { findings } = issuesOf(
    beats,
    bandsOf(section({ from: 'B01', to: 'B03', density: ['high', 'high'] })),
  );
  assert.deepEqual(findings.map((finding) => finding.id), ['band-density:B03']);
});

test('a beat belongs to the section that names it, and to one section only', () => {
  const beats = [beat('B01'), beat('B02'), beat('B03'), beat('B04')];
  const { sections } = issuesOf(beats, bandsOf(
    section({ id: 'section:a', from: 'B01', to: 'B02', density: ['low', 'low'] }),
    section({ id: 'section:b', from: 'B03', to: 'B04', density: ['low', 'low'] }),
  ));
  assert.deepEqual(sections.map((entry) => entry.beats), [['B01', 'B02'], ['B03', 'B04']]);
});

test('every pace density is one of the three band levels', () => {
  for (const [pace, level] of Object.entries(DENSITY)) {
    assert.ok(DENSITY_LEVELS.includes(level), `${pace} -> ${level}`);
  }
});

test('the live bands cover all 19 beats and report no beat outside', () => {
  const storyData = loadStory();
  const validation = validateStory(storyData);
  assert.equal(validation.ok, true, validation.errors.join('\n'));
  assert.equal(storyData.bands.format, BANDS_FORMAT);

  const { sections, findings, coverage } = issuesOf(storyData.beats, storyData.bands);
  assert.deepEqual(findings, []);
  assert.equal(coverage.beats, 19);
  assert.equal(coverage.measured, 0);
  assert.equal(coverage.unknown, 19);
  assert.equal(coverage.outside, 0);
  assert.equal(sections.length, 8);
  const covered = sections.flatMap((entry) => entry.beats);
  assert.equal(covered.length, 19);
  assert.equal(new Set(covered).size, 19);
});

test('the live section boundaries land where the chapter turns', () => {
  const { sections } = issuesOf(loadStory().beats, loadStory().bands);
  assert.equal(sections[0].beats.at(-1), 'B04');
  assert.equal(sections[1].beats[0], 'B05');
  assert.equal(sections[2].beats.at(-1), 'B10');
  assert.equal(sections[3].beats[0], 'B11');
  assert.equal(sections[6].beats[0], 'B18');
  assert.equal(sections[7].beats[0], 'B19');
});

test('a band file must use the bands format', () => {
  assert.match(errorsOf({ format: 'other', sections: [section()] }), /bands\.format: erwartet agent-factory\.story-bands\/1/);
});

test('a gap between bands is an error, not a finding', () => {
  const message = errorsOf(bandsOf(section({ from: 'B01', to: 'B01' })));
  assert.match(message, /„B02“ liegt in keinem Band/);
});

test('an overlap between bands is an error', () => {
  const message = errorsOf(bandsOf(
    section({ id: 'section:a', from: 'B01', to: 'B02' }),
    section({ id: 'section:b', from: 'B02', to: 'B03' }),
  ), ['B01', 'B02', 'B03']);
  assert.match(message, /„B02“ liegt in zwei Bändern/);
});

test('a band that names an unknown beat is an error', () => {
  const message = errorsOf(bandsOf(section({ from: 'B09', to: 'B02' })));
  assert.match(message, /from: Beat „B09“ existiert nicht/);
  assert.match(message, /„B01“ liegt in keinem Band/);
});

test('a reversed band is an error', () => {
  const message = errorsOf(bandsOf(section({ from: 'B02', to: 'B01' })));
  assert.match(message, /„B02“ liegt nach „B01“/);
});

test('bands out of reading order are an error', () => {
  const message = errorsOf(bandsOf(
    section({ id: 'section:b', from: 'B02', to: 'B03' }),
    section({ id: 'section:a', from: 'B01', to: 'B01' }),
  ), ['B01', 'B02', 'B03']);
  assert.match(message, /müssen in Lesereihenfolge stehen/);
});

test('a weight band outside 1-6 or reversed is an error', () => {
  assert.match(errorsOf(bandsOf(section({ g: [0, 3] }))), /g: ganze Zahlen 1-6/);
  assert.match(errorsOf(bandsOf(section({ g: [3, 7] }))), /g: ganze Zahlen 1-6/);
  assert.match(errorsOf(bandsOf(section({ g: [5, 3] }))), /g: min 5 liegt über max 3/);
  assert.match(errorsOf(bandsOf(section({ g: [2.5, 3] }))), /\[min, max\] mit ganzen Zahlen/);
});

test('a density band with an unknown or reversed level is an error', () => {
  assert.match(errorsOf(bandsOf(section({ density: ['quiet', 'high'] }))), /density: \[min, max\] aus low, mid, high/);
  assert.match(errorsOf(bandsOf(section({ density: ['high', 'low'] }))), /density: high liegt über low/);
});

test('a duplicate or malformed section id is an error', () => {
  const duplicate = errorsOf(bandsOf(
    section({ id: 'section:a', from: 'B01', to: 'B01' }),
    section({ id: 'section:a', from: 'B02', to: 'B02' }),
  ));
  assert.match(duplicate, /section:a ist doppelt/);
  assert.match(errorsOf(bandsOf(section({ id: 's1' }))), /ist keine Abschnitts-ID/);
});

test('an unknown band field is an error', () => {
  assert.match(errorsOf({ ...bandsOf(section()), extra: true }), /bands\.extra: unbekanntes Feld/);
  assert.match(errorsOf(bandsOf({ ...section(), mood: 'grim' })), /mood: unbekanntes Feld/);
});

test('an empty band list is an error', () => {
  assert.match(errorsOf({ format: BANDS_FORMAT, sections: [] }), /nicht-leere Liste/);
});

function storyWith(over = {}) {
  const full = (id, pace, cause) => ({
    id,
    kind: id === 'B01' ? 'setup' : 'reaction',
    pace,
    pov: 'vannon',
    status: 'rendered',
    title: `Beat ${id}`,
    pages: [`P${id}`],
    requires: [],
    because: cause ? [cause] : [],
    opens: [],
    closes: [],
    changes: {},
  });
  return {
    format: STORY_FORMAT,
    chapter: 'TEST',
    formats: {
      world: WORLD_FORMAT, beats: BEATS_FORMAT, threads: THREADS_FORMAT, ideas: IDEAS_FORMAT, bands: BANDS_FORMAT,
    },
    world: {
      format: WORLD_FORMAT, at: '00:00', cast: ['vannon'], facts: [], knowledge: {}, relations: {}, places: {},
    },
    threads: [],
    beats: [full('B01', 'establishing'), full('B02', 'peak', 'B01')],
    ideas: [],
    allow: null,
    bands: bandsOf(section({ from: 'B01', to: 'B02', g: [1, 6], density: ['low', 'low'] })),
    ...over,
  };
}

test('the engine reports a band finding and accepts it as soft debt', () => {
  const data = storyWith();
  const validation = validateStory(data);
  assert.equal(validation.ok, true, validation.errors.join('\n'));

  const report = evaluateStory(data, { today: '2026-12-09' });
  assert.equal(report.bands.sections.length, 1);
  assert.equal(report.bands.coverage.unknown, 2);
  assert.deepEqual(report.bands.sections[0].beats, ['B01', 'B02']);

  const finding = report.ranking.find((entry) => entry.code === 'band-density');
  assert.ok(finding, 'no band finding');
  assert.equal(finding.id, 'band-density:B02');
  assert.equal(finding.severity, 'soft');

  const allow = {
    format: ALLOW_FORMAT,
    maxAccepted: 1,
    accepted: [{
      id: 'band-density:B02',
      reason: 'Der Peak am Abschnittsende ist gewollt.',
      owner: 'vannon',
      expires: '2099-01-01',
    }],
  };
  const accepted = evaluateStory({ ...data, allow }, { today: '2026-12-09' });
  assert.equal(accepted.ranking.some((entry) => entry.code === 'band-density'), false);
  assert.equal(accepted.accepted.length, 1);
});
