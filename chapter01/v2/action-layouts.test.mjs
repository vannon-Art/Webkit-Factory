import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ROOT, CHAPTER, abs } from '../../chapter.config.mjs';
import { PAGE_LAYOUTS, PAGE_LAYOUT_IDS, pageLayout } from './page-layouts.mjs';
import { ACTION_LAYOUTS, ACTION_LAYOUT_IDS, SPECIAL_LAYOUT_IDS, ACTION_TECHNIQUES, TECHNIQUE_IDS } from './action-layouts.mjs';
import { alphaProfile, profilesFor } from './slot-alpha.mjs';
import { checkActionLayout } from './slot-fit.mjs';

const CAST = ['vannon', 'shinon', 'lhytaria', 'lillith'];

test('20 action layouts are registered in the same registry as the 19 fixed ones', () => {
  assert.equal(ACTION_LAYOUTS.length, 20);
  assert.equal(PAGE_LAYOUTS.length, 39);
  assert.equal(new Set(PAGE_LAYOUT_IDS).size, 39);
  assert.equal(PAGE_LAYOUT_IDS.filter((id) => id.startsWith('act-') || id.startsWith('special-')).length, 20);
  for (const id of ACTION_LAYOUT_IDS) assert.deepEqual(pageLayout(id), ACTION_LAYOUTS.find((entry) => entry.id === id).cells);
});

test('five specials are named with the situation they cover', () => {
  assert.equal(SPECIAL_LAYOUT_IDS.length, 5);
  for (const id of SPECIAL_LAYOUT_IDS) {
    const layout = ACTION_LAYOUTS.find((entry) => entry.id === id);
    assert.ok(layout.action.situation && layout.action.situation.length > 40, `${id}: kein Situationssatz`);
    assert.match(layout.action.situation, /: /, `${id}: Satz nennt die Situation nicht`);
  }
});

test('figure counts 1–3, all framings, and at least four angles occur', () => {
  const figures = new Set(ACTION_LAYOUTS.map((entry) => entry.action.figures));
  assert.deepEqual([...figures].sort(), [1, 2, 3]);
  for (const layout of ACTION_LAYOUTS) assert.equal(layout.action.figures, layout.action.slots.length, `${layout.id}: Figurenzahl != Slots`);
  const framings = new Set(ACTION_LAYOUTS.map((entry) => entry.action.framing));
  assert.deepEqual([...framings].sort(), ['bust', 'close', 'full']);
  const angles = new Set(ACTION_LAYOUTS.map((entry) => entry.action.angle));
  assert.ok(angles.size >= 4, `nur ${angles.size} Winkel: ${[...angles].join(', ')}`);
});

test('every layout derives from a found technique with a source URL', () => {
  assert.ok(ACTION_TECHNIQUES.length >= 15);
  for (const technique of ACTION_TECHNIQUES) {
    assert.match(technique.url, /^https:\/\//, `${technique.id}: keine Quelle`);
    assert.ok(technique.panel.length > 30, `${technique.id}: kein konkretes Panel genannt`);
  }
  for (const layout of ACTION_LAYOUTS) {
    assert.ok(TECHNIQUE_IDS.includes(layout.action.technique), `${layout.id}: Technik ${layout.action.technique} fehlt in der Tabelle`);
  }
});

test('every slot names a documented cutout and its alpha is real', async () => {
  for (const layout of ACTION_LAYOUTS) {
    for (const slot of layout.action.slots) {
      assert.ok(CAST.includes(slot.character), `${layout.id}: ${slot.character} ist kein belegter Cast`);
      assert.equal(slot.storeId, `cast/${slot.cutout}`);
      assert.ok(fs.existsSync(abs(slot.file)), `${layout.id}: ${slot.file} fehlt`);
      assert.ok(slot.cutout.startsWith(`${slot.character}-`), `${layout.id}: Cutout passt nicht zur Figur`);
      const profile = await alphaProfile(slot.file);
      assert.ok(profile.bbox.w > 10 && profile.bbox.h > 10, `${layout.id}: ${slot.cutout} hat kein Alpha`);
      assert.ok(profile.hand.w > 0, `${layout.id}: kein Handband`);
    }
  }
});

test('the layouts are deterministic: no wall clock, no Math.random', () => {
  const source = fs.readFileSync(abs(`${CHAPTER.v2}/action-layouts.mjs`), 'utf8');
  assert.doesNotMatch(source, /Math\.random|new Date|Date\.now|toLocale/);
});

test('all five placement rules pass on all 20 layouts', async () => {
  const profiles = await profilesFor(ACTION_LAYOUTS);
  const broken = [];
  for (const layout of ACTION_LAYOUTS) {
    const result = checkActionLayout(layout, profiles);
    for (const rule of result.rules) if (!rule.ok) broken.push(`${layout.id} ${rule.id}: ${rule.detail}`);
  }
  assert.deepEqual(broken, []);
});

test('no two layouts repeat the same geometry and slots', () => {
  const signatures = new Set(ACTION_LAYOUTS.map((layout) => JSON.stringify({
    cells: layout.cells,
    slots: layout.action.slots.map(({ character, cutout, cell, x, baseline, h, bleed }) => ({ character, cutout, cell, x, baseline, h, bleed })),
  })));
  assert.equal(signatures.size, 20);
});

test('the reference document names every layout and every technique', () => {
  const doc = fs.readFileSync(`${ROOT}/docs/action-layout-referenzen.md`, 'utf8');
  for (const id of ACTION_LAYOUT_IDS) assert.ok(doc.includes(id), `Doku fehlt ${id}`);
  for (const id of TECHNIQUE_IDS) assert.ok(doc.includes(id), `Doku fehlt Technik ${id}`);
});
