import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { RECIPE_FORMAT, compileBeat, compilePage } from './recipe.mjs';
import { PAGE_LAYOUT_IDS, pageLayoutSpec } from '../chapter01/v2/page-layouts.mjs';
import { PACES, loadStory } from './schema.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const cli = path.join(here, 'recipe-cli.mjs');
const story = loadStory();
const live = (id) => story.beats.find((beat) => beat.id === id);

const beat = (id, over = {}) => ({
  id,
  kind: 'setup',
  pace: 'establishing',
  pov: 'vannon',
  status: 'drafted',
  title: `Beat ${id}`,
  pages: [`P-${id}`],
  characters: ['vannon'],
  dialogue: [],
  caption: [],
  sfx: [],
  g: null,
  // A beat must name a place: an unknown or missing place throws.
  continuity: { time: null, place: 'workshop', weather: null },
  emotion: { from: null, to: null, intensity: null },
  ...over,
});

const slotsOf = (recipe) => recipe.cells.flatMap((cell) => cell.slots);

const runCli = (target, tz = 'UTC') => execFileSync(process.execPath, [cli, target], {
  cwd: root,
  env: { ...process.env, TZ: tz },
  maxBuffer: 4 * 1024 * 1024,
});
const runCliFail = (target, tz = 'UTC') => {
  try {
    runCli(target, tz);
    return null;
  } catch (error) {
    return { status: error.status, stderr: error.stderr.toString('utf8') };
  }
};

test('B01 becomes a wide establishing recipe', () => {
  const recipe = compileBeat(live('B01'));
  assert.equal(recipe.format, RECIPE_FORMAT);
  assert.equal(recipe.page, 'P00-01');
  assert.deepEqual(recipe.beats, ['B01']);
  assert.equal(recipe.pace, 'establishing');
  assert.equal(recipe.pov, 'vannon');
  assert.equal(recipe.layout.id, 'wide-open');
  assert.equal(recipe.layout.kind, 'strip');
  assert.equal(recipe.cells.length, 4);

  const slots = slotsOf(recipe);
  assert.deepEqual(slots.map((slot) => slot.character), ['vannon']);
  assert.deepEqual(slots[0], {
    character: 'vannon', shot: 'wide', anchor: 'bottom', side: 'left',
  });
  assert.deepEqual(recipe.light.key, { color: '#38bdf8', strength: 0.34, side: 'left' });
  assert.equal(recipe.light.fill.strength, 0.18);
  assert.equal(recipe.light.glow.color, '#38bdf8');
  assert.equal(recipe.light.camera.mode, 'low');
  assert.deepEqual(recipe.cells[0].rect, pageLayoutSpec('wide-open').cells[0]);
});

test('the recipe is deterministic, also through the CLI and another time zone', () => {
  const first = JSON.stringify(compileBeat(live('B01')));
  const second = JSON.stringify(compileBeat(live('B01')));
  assert.equal(first, second);
  assert.equal(JSON.parse(first).background.place, 'workshop');
  assert.equal(JSON.parse(first).format, RECIPE_FORMAT);

  const utc = runCli('B01', 'UTC');
  const kiritimati = runCli('B01', 'Pacific/Kiritimati');
  assert.equal(Buffer.compare(utc, kiritimati), 0);
  const recipe = JSON.parse(utc.toString('utf8'));
  assert.equal(recipe.format, RECIPE_FORMAT);
  assert.equal(recipe.page, 'P00-01');
  assert.equal(recipe.background.place, 'workshop');
});

test('the CLI stops on the title card, which names no place', () => {
  const fail = runCliFail('P00-10');
  assert.equal(fail.status, 2);
  assert.match(fail.stderr, /Unbekannter Ort/);
  assert.equal(runCliFail('P00-10', 'Pacific/Kiritimati').stderr, fail.stderr);
});

test('every pace has its layout and the layout comes from the library', () => {
  const expected = {
    establishing: 'wide-open',
    interaction: 'four-grid',
    reaction: 'spotlight',
    action: 'five-classic',
    peak: 'climax-six',
    rest: 'three-stack',
    transition: 'speed-strip',
  };
  assert.deepEqual(Object.keys(expected).sort(), [...PACES].sort());
  for (const [pace, layout] of Object.entries(expected)) {
    const recipe = compileBeat(beat(`P-${pace}`, { pace }));
    assert.equal(recipe.layout.id, layout, pace);
    assert.ok(PAGE_LAYOUT_IDS.includes(layout), `${layout} is not in the library`);
    assert.deepEqual(
      recipe.cells.map((cell) => cell.rect),
      pageLayoutSpec(layout).cells,
      `${pace}: cells drift from the library`,
    );
  }
});

test('a speaker gets the cell of their slot and keeps the line order', () => {
  const line = beat('B90', {
    pace: 'interaction',
    characters: ['vannon', 'lillith'],
    dialogue: [
      { who: 'vannon', text: 'Ich habe nichts verändert.', g: 4 },
      { who: 'lillith', text: 'Dann hast du ihn nicht gelesen.', g: 4 },
    ],
  });
  const recipe = compileBeat(line);
  const cellOf = (who) => recipe.cells.find((cell) => cell.slots.some((slot) => slot.character === who));
  assert.deepEqual(cellOf('vannon').text.dialogue, [{ who: 'vannon', text: 'Ich habe nichts verändert.', g: 4 }]);
  assert.deepEqual(cellOf('lillith').text.dialogue, [{ who: 'lillith', text: 'Dann hast du ihn nicht gelesen.', g: 4 }]);
  assert.equal(recipe.cells.filter((cell) => cell.text.dialogue.length > 0).length, 2);
});

test('an off-page speaker goes to the first cell, not to a missing slot', () => {
  const recipe = compileBeat(beat('B91', {
    characters: ['vannon'],
    dialogue: [{ who: 'shinon', text: 'Nur ein Test.', g: 2 }],
  }));
  assert.deepEqual(recipe.cells[0].text.dialogue, [{ who: 'shinon', text: 'Nur ein Test.', g: 2 }]);
});

test('caption goes to the first cell, sfx to the point-of-view cell', () => {
  const recipe = compileBeat(beat('B92', {
    pace: 'interaction',
    characters: ['vannon', 'lillith'],
    caption: ['Drei Stunden alt.'],
    sfx: ['KLIRR'],
  }));
  assert.deepEqual(recipe.cells[0].text.caption, ['Drei Stunden alt.']);
  const povCell = recipe.cells.find((cell) => cell.slots.some((slot) => slot.character === 'vannon'));
  assert.deepEqual(povCell.text.sfx, ['KLIRR']);
});

test('a shared page merges its beats into one recipe', () => {
  const page = 'ABN-ACT-01';
  const beats = story.beats.filter((entry) => entry.pages.includes(page));
  assert.equal(beats.length, 3);
  const recipe = compilePage(page, beats);
  assert.deepEqual(recipe.beats, beats.map((entry) => entry.id));
  const expected = [...new Set(beats.flatMap((entry) => entry.characters))];
  assert.deepEqual(new Set(slotsOf(recipe).map((slot) => slot.character)), new Set(expected));
  assert.equal(slotsOf(recipe).length, new Set(expected).size);
  // A figure in a small edge cell gets a head, not a full figure.
  for (const cell of recipe.cells) {
    if (cell.rect.w * cell.rect.h >= 0.15) continue;
    for (const slot of cell.slots) {
      if (slot.character !== recipe.pov) assert.equal(slot.shot, 'close');
    }
  }
});

test('a beat that does not carry the page cannot label it', () => {
  assert.throws(() => compilePage('P00-01', [live('B11')]), /liegt nicht auf P00-01/);
});

test('the heaviest measured beat picks the pace, null does not count as 0', () => {
  const on = (entry, page) => ({ ...entry, pages: [page] });
  const light = beat('B93', { pace: 'rest', g: 1 });
  const heavy = beat('B94', { pace: 'peak', pov: 'lillith', characters: ['lillith'], g: 5 });
  const recipe = compilePage('P-X', [on(light, 'P-X'), on(heavy, 'P-X')]);
  assert.equal(recipe.pace, 'peak');
  assert.equal(recipe.pov, 'lillith');
  assert.equal(recipe.layout.id, 'climax-six');

  const unmeasured = beat('B95', { pace: 'rest', g: null });
  const measured = beat('B96', { pace: 'peak', g: 2 });
  assert.equal(compilePage('P-Y', [on(unmeasured, 'P-Y'), on(measured, 'P-Y')]).pace, 'peak');

  const tie = compilePage('P-Z', [on(light, 'P-Z'), on(beat('B97', { pace: 'action', g: 1 }), 'P-Z')]);
  assert.equal(tie.pace, 'rest');
  assert.equal(
    compilePage('P-W', [on(unmeasured, 'P-W'), on(beat('B98', { pace: 'rest', g: null }), 'P-W')]).pace,
    'rest',
  );
});

test('a page with more figures than its layout has cells takes the next larger layout', () => {
  const four = beat('B96', {
    pace: 'rest',
    characters: ['vannon', 'lillith', 'shinon', 'lhytaria'],
  });
  const recipe = compileBeat(four);
  assert.equal(recipe.layout.id, 'four-grid');
  assert.equal(slotsOf(recipe).length, 4);
});

test('a multi-page beat uses its first page by beat, and the page you name by page', () => {
  const two = beat('B78', { pages: ['P-A', 'P-B'] });
  assert.equal(compileBeat(two).page, 'P-A');
  const second = compilePage('P-B', [two]);
  assert.equal(second.page, 'P-B');
  assert.deepEqual(second.beats, ['B78']);
});

test('too many figures, an unknown pace or a missing page fail loud', () => {
  assert.throws(() => compileBeat(beat('B97', {
    pace: 'rest',
    characters: ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
  })), /kein Layout/);
  assert.throws(() => compileBeat(beat('B98', { pace: 'dream' })), /unbekannter Pace/);
  assert.throws(() => compilePage('P-Z', []), /keinen Beat/);
  assert.throws(() => compileBeat(beat('B99', { pages: [] })), /keine Seite/);
});

test('the light follows the point of view, the second figure and the intensity', () => {
  const low = compileBeat(beat('B80', { emotion: { from: null, to: null, intensity: 1 } }));
  const high = compileBeat(beat('B81', { emotion: { from: null, to: null, intensity: 5 } }));
  assert.ok(high.light.key.strength > low.light.key.strength);
  assert.equal(high.light.key.color, '#38bdf8');

  const pair = compileBeat(beat('B82', {
    pov: 'vannon',
    characters: ['vannon', 'lillith'],
  }));
  assert.equal(pair.light.rim.color, '#e879f9');

  const unknown = compileBeat(beat('B83', { pov: 'nobody', characters: ['nobody'] }));
  assert.equal(unknown.light.key.color, '#94a3b8');
});

test('15 live pages compile, the title card stops on its missing place', () => {
  const pages = [...new Set(story.beats.flatMap((entry) => entry.pages))];
  assert.equal(pages.length, 16);
  const recipes = [];
  const stopped = [];
  for (const page of pages) {
    const beats = story.beats.filter((entry) => entry.pages.includes(page));
    try {
      recipes.push(compilePage(page, beats));
    } catch (error) {
      stopped.push([page, error.code, error.id]);
    }
  }
  assert.deepEqual(stopped, [['P00-10', 'PLACE_UNKNOWN', null]]);
  assert.equal(recipes.length, 15);
  assert.equal(new Set(recipes.map((recipe) => recipe.page)).size, 15);
  assert.deepEqual(
    recipes.flatMap((recipe) => recipe.beats).sort(),
    story.beats.filter((entry) => entry.id !== 'B10').map((entry) => entry.id).sort(),
  );
  for (const recipe of recipes) {
    assert.ok(PAGE_LAYOUT_IDS.includes(recipe.layout.id), `${recipe.page}: ${recipe.layout.id}`);
    assert.ok(recipe.background.place, `${recipe.page}: kein Ort`);
  }
});

test('the CLI rejects an unknown beat or page with exit 2', () => {
  assert.throws(
    () => execFileSync(process.execPath, [cli, 'B00'], { cwd: root, stdio: 'pipe' }),
    (error) => error.status === 2,
  );
});
