import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

import {
  VIEW_IDS, checkScenes, loadLocations, loadRig, loadScenes, validateLocations,
  validateRig, validateScene,
} from './scene.schema.mjs';
import { renderView } from './render.mjs';
import { backgroundFor, compileBeat, compilePage } from '../recipe.mjs';
import { ALIAS_FORMAT, PLACE_ROLES, loadPlaces, placeIds, resolvePlace } from '../places.mjs';
import { loadStory } from '../schema.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const cli = path.join(here, 'cli.mjs');
const rig = loadRig();
const locations = loadLocations();
const entries = loadScenes();
const sha256 = (data) => createHash('sha256').update(data).digest('hex');

const beat = (over = {}) => ({
  id: 'B99',
  kind: 'setup',
  pace: 'establishing',
  pov: 'vannon',
  pages: ['P-TEST'],
  characters: ['vannon'],
  dialogue: [],
  caption: [],
  sfx: [],
  g: null,
  continuity: { time: null, place: null, weather: null },
  emotion: { from: null, to: null, intensity: null },
  ...over,
});

const relative = (file) => path.relative(root, file);

test('the rig fixes four views around one camera', () => {
  assert.deepEqual(rig.views, [
    { id: 'front', yaw: 0 },
    { id: 'left', yaw: 90 },
    { id: 'back', yaw: 180 },
    { id: 'right', yaw: 270 },
  ]);
  assert.deepEqual(validateRig(rig), { ok: true, errors: [] });
  assert.ok(rig.eyeHeight > 0 && rig.fovDeg > 0 && rig.horizon >= 0 && rig.horizon <= 1);
});

test('the place registry is the one source: every scene exists and every role fits', () => {
  const { places } = loadPlaces();
  assert.deepEqual(Object.keys(places).sort(), placeIds());
  const scenes = new Set(entries.map(({ scene }) => scene.id));
  const prefix = {
    master: /^backgrounds\//,
    room: /^backgrounds\//,
    opening: /^props\/opening-/,
    states: /^backgrounds\//,
    views: /^backgrounds\//,
    props: /^props\/prop-/,
  };
  for (const [id, place] of Object.entries(places)) {
    assert.equal(place.id, id, `${id}: id-Feld`);
    assert.ok(scenes.has(place.scene), `${id}: Kit-Szene ${place.scene} fehlt`);
    for (const role of PLACE_ROLES) assert.ok(Object.hasOwn(place, role), `${id}: Rolle ${role} fehlt`);
    for (const role of ['master', 'room', 'opening']) {
      if (place[role] === null) continue;
      assert.match(place[role], prefix[role], `${id}.${role}: ${place[role]}`);
    }
    for (const prop of place.props) assert.match(prop, prefix.props, `${id}.props: ${prop}`);
    for (const state of place.states) assert.match(state, prefix.states, `${id}.states: ${state}`);
    for (const [view, file] of Object.entries(place.views)) {
      assert.ok(VIEW_IDS.includes(view), `${id}.views.${view}: unbekannte Ansicht`);
      assert.match(file, prefix.views, `${id}.views.${view}: ${file}`);
    }
  }
});

test('the alias table names ten old spellings, each pointing at a place id', () => {
  assert.deepEqual(locations, {
    backstreet: 'backstreet',
    'city-normal': 'city-street',
    workshop: 'workshop',
    'server-room': 'server-room',
    stairwell: 'stairwell',
    door: 'door-alley',
    'robot-rain': 'robot-rain',
    rooftop: 'rooftop-night',
    lobby: 'corridor-lobby',
    apartment: 'window-apartment',
  });
  assert.deepEqual(validateLocations(locations), { ok: true, errors: [] });
  const known = new Set(placeIds());
  for (const [spelling, id] of Object.entries(locations)) {
    assert.ok(known.has(id), `${spelling} -> ${id} is not a place id`);
  }
  const doc = JSON.parse(fs.readFileSync(path.join(here, 'locations.json'), 'utf8'));
  assert.equal(doc.format, ALIAS_FORMAT);
  assert.match(doc.until, /^\d{4}-\d{2}-\d{2}$/);
});

test('the built scenes validate and map to their location', () => {
  for (const id of ['backstreet', 'city-street', 'workshop']) {
    assert.ok(entries.some(({ scene }) => scene.id === id), `${id} is missing`);
  }
  assert.ok(entries.length >= 3);
  for (const { file, base, scene } of entries) {
    assert.equal(base, scene.id, relative(file));
    assert.deepEqual(validateScene(scene, { rig, locations }), { ok: true, errors: [] });
    assert.equal(locations[scene.location], scene.id);
    assert.ok(scene.cutouts.openings.some((opening) => opening.glass), `${scene.id}: no glazed opening`);
    assert.ok(scene.cutouts.reflective.length > 0, `${scene.id}: no reflective cutout`);
  }
  assert.equal(checkScenes({ rig, locations }).ok, true);
});

test('every view is a full SVG and carries every cutout id', () => {
  const opposite = { front: 'back', back: 'front', left: 'right', right: 'left' };
  for (const { scene } of entries) {
    const source = scene.cutouts.reflective[0].source;
    const cutoutIds = [
      ...scene.cutouts.openings.map((opening) => opening.id),
      ...scene.cutouts.reflective.map((entry) => entry.id),
    ];
    for (const view of VIEW_IDS) {
      const result = renderView(scene, view);
      assert.equal(result.view, view);
      assert.equal(result.width, scene.size.width);
      assert.equal(result.height, scene.size.height);
      assert.match(result.svg, /^<svg /);
      assert.match(result.svg, /<\/svg>$/);
      for (const id of cutoutIds) {
        assert.ok(result.svg.includes(`data-cutout="${id}"`), `${scene.id}/${view}: ${id} missing`);
      }
      assert.deepEqual(Object.keys(result.masks).sort(), ['frame', 'glass', 'opening', 'silhouette']);
      for (const mask of Object.values(result.masks)) {
        assert.match(mask, /^<svg /);
        assert.match(mask, new RegExp(`width="${scene.size.width}"`));
        assert.match(mask, new RegExp(`height="${scene.size.height}"`));
        assert.doesNotMatch(mask, /Gradient/);
      }
      assert.match(result.masks.silhouette, /fill="#fff"/);
      assert.match(result.masks.silhouette, /fill="#000"/);
      assert.match(result.masks.glass, /fill="#fff"/);
      assert.match(result.masks.opening, /fill="#fff"/);
      const expected = source === 'opposite' ? opposite[view] : source;
      assert.equal(result.reflection.sourceView, expected, `${scene.id}/${view}`);
      assert.match(result.reflection.svg, /^<svg /);
      assert.equal(result.reflection.svg.includes(`data-source-view="${expected}"`), true);
    }
  }
});

test('the four views of a scene differ, also across a second render', () => {
  for (const { scene } of entries) {
    const hashes = VIEW_IDS.map((view) => sha256(renderView(scene, view).svg));
    assert.equal(new Set(hashes).size, 4, `${scene.id}: two views are identical`);
  }
  const first = JSON.stringify(renderView(entries[0].scene, 'front'));
  const second = JSON.stringify(renderView(entries[0].scene, 'front'));
  assert.equal(first, second);
});

test('visibleYaw drops a layer and depth drives the parallax placement', () => {
  const scene = structuredClone(entries[0].scene);
  scene.layers.push({
    id: 'marker-front', depth: 1, z: 98, visibleYaw: [310, 50],
    art: [{ type: 'rect', x: 0, y: 0, w: 10, h: 10, fill: '#ff00ff' }],
  });
  scene.layers.push({
    id: 'parallax', depth: 1, z: 99, visibleYaw: [0, 360],
    art: [{ type: 'rect', x: 0, y: 0, w: 10, h: 10, fill: '#00ff00' }],
  });
  const front = renderView(scene, 'front').svg;
  const left = renderView(scene, 'left').svg;
  const back = renderView(scene, 'back').svg;
  assert.match(front, /#ff00ff/);
  assert.doesNotMatch(left, /#ff00ff/);
  assert.match(front, /id="layer-parallax"[^>]*transform="translate\(0 72\)/);
  assert.match(left, /id="layer-parallax"[^>]*transform="translate\(200 0\)/);
  assert.match(back, /id="layer-parallax"[^>]*transform="translate\(0 -72\)/);
});

test('a fixed reflective source wins over the opposite view', () => {
  const scene = structuredClone(entries[0].scene);
  scene.cutouts.reflective[0].source = 'front';
  assert.equal(renderView(scene, 'front').reflection.sourceView, 'front');
  assert.equal(renderView(scene, 'left').reflection.sourceView, 'front');
});

test('a second reflective entry adds an id but not a second plate', () => {
  const scene = structuredClone(entries[0].scene);
  const single = renderView(scene, 'front').reflection.sourceView;
  scene.cutouts.reflective.push({ id: 'extra-mirror', source: 'left', opacity: 0.2 });
  const result = renderView(scene, 'front');
  assert.equal(result.reflection.sourceView, single);
  assert.equal((result.reflection.svg.match(/<g data-cutout=/g) ?? []).length, 1);
  assert.equal((result.reflection.svg.match(/data-source-view="left"/g) ?? []).length, 0);
  assert.ok(result.svg.includes('data-cutout="extra-mirror"'));
});

test('a cutout is drawn only where its plate is in shot, and its id stays', () => {
  const scene = entries.find(({ scene: entry }) => entry.id === 'backstreet').scene;
  const front = renderView(scene, 'front').svg;
  const left = renderView(scene, 'left').svg;
  assert.match(front, /data-cutout="window-shop" data-kind="window" transform=/);
  assert.match(left, /data-cutout="window-shop" data-kind="window"\/>/);
  assert.doesNotMatch(left, /data-cutout="window-shop" data-kind="window" transform=/);
  assert.match(left, /data-cutout="puddle-sign" data-kind="puddle" transform=/);
});

test('the silhouette cuts only a shown wall hole, never a puddle', () => {
  const scene = structuredClone(entries[0].scene);
  scene.cutouts.openings = scene.cutouts.openings.filter((opening) => opening.kind === 'window' || opening.kind === 'puddle');
  scene.layers.push({
    id: 'in-front', depth: 0.9, z: 60, visibleYaw: [0, 360],
    art: [{ type: 'rect', x: 0, y: 0, w: 10, h: 10, fill: '#fff' }],
  });
  const silhouette = renderView(scene, 'front').masks.silhouette;
  const holes = silhouette.match(/<polygon[^>]*fill="#000"/g) ?? [];
  assert.equal(holes.length, 1, 'a puddle must not become a hole');
  const hole = /<polygon[^>]*fill="#000"/.exec(silhouette);
  assert.match(silhouette.slice(hole.index), /id="silhouette-in-front"/, 'a layer in front of the cutout was erased');
});

const run = (args, options = {}) => execFileSync(process.execPath, [cli, ...args], {
  cwd: root, maxBuffer: 8 * 1024 * 1024, ...options,
});

test('the CLI renders one view, is deterministic and rejects a bad id', () => {
  const first = run(['render', 'backstreet', 'front']);
  const second = run(['render', 'backstreet', 'front'], { env: { ...process.env, TZ: 'Pacific/Kiritimati' } });
  assert.equal(Buffer.compare(first, second), 0);
  assert.match(first.toString('utf8'), /^<svg /);
  assert.match(first.toString('utf8'), /data-scene="backstreet"/);
  assert.match(first.toString('utf8'), /data-view="front"/);
  assert.throws(
    () => run(['render', 'nowhere', 'front']),
    (error) => error.status === 2,
  );
});

test('the CLI check passes and all writes an index that matches the files', (t) => {
  const check = run(['check']).toString('utf8');
  const masks = entries.length * VIEW_IDS.length * 4;
  assert.ok(check.includes(`BG CHECK PASS: ${entries.length} scenes x 4 views, ${masks} masks`), check);

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bg-all-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  run(['all', '--out', dir]);
  const index = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));
  assert.equal(index.format, 'agent-factory.background-index/1');
  assert.equal(index.files.length, entries.length * VIEW_IDS.length * 6);
  assert.equal(index.scenes.length, entries.length);
  const sizes = new Map(entries.map(({ scene }) => [scene.id, scene.size]));
  for (const file of index.files) {
    const abs = path.join(dir, file.path);
    assert.ok(fs.existsSync(abs), file.path);
    assert.equal(file.width, sizes.get(file.scene).width, file.path);
    assert.equal(file.height, sizes.get(file.scene).height, file.path);
    assert.equal(sha256(fs.readFileSync(abs)), file.sha256, file.path);
  }
  assert.ok(index.files.some((file) => file.kind === 'view'));
  assert.ok(index.files.some((file) => file.kind === 'reflection'));
  assert.deepEqual(index.files.filter((file) => file.kind === 'mask').map((file) => file.mask).filter((mask, i, all) => all.indexOf(mask) === i).sort(), ['frame', 'glass', 'opening', 'silhouette']);
  assert.ok(fs.existsSync(path.join(dir, 'backstreet', 'front.masks', 'silhouette.svg')));
});

test('the PNG path uses the existing rasteriser and is byte-identical', async (t) => {
  const first = fs.mkdtempSync(path.join(os.tmpdir(), 'bg-png-a-'));
  const second = fs.mkdtempSync(path.join(os.tmpdir(), 'bg-png-b-'));
  t.after(() => {
    fs.rmSync(first, { recursive: true, force: true });
    fs.rmSync(second, { recursive: true, force: true });
  });
  run(['render', 'workshop', 'left', '--out', first, '--png']);
  run(['render', 'workshop', 'left', '--out', second, '--png']);
  const a = fs.readFileSync(path.join(first, 'workshop', 'left.png'));
  const b = fs.readFileSync(path.join(second, 'workshop', 'left.png'));
  assert.ok(a.equals(b));
  const { default: sharp } = await import('sharp');
  const meta = await sharp(a).metadata();
  assert.equal(meta.width, 1200);
  assert.equal(meta.height, 1800);
});

test('a light may use a palette key and a malformed scene names its file', (t) => {
  const scene = structuredClone(entries[0].scene);
  scene.lights[0].color = '@accent';
  assert.deepEqual(validateScene(scene, { rig, locations }), { ok: true, errors: [] });

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bg-bad-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.writeFileSync(path.join(dir, 'broken.json'), '{ broken');
  assert.throws(() => checkScenes({ rig, locations, dir }), /broken\.json is not valid JSON/);
});

test('the recipe picks a place from the location and a view from kind and emotion', () => {
  const at = (kind, intensity, place = 'workshop') => backgroundFor(beat({
    kind, continuity: { place }, emotion: { from: null, to: null, intensity },
  }));
  assert.deepEqual(at('setup', null), { place: 'workshop', scene: 'workshop', view: 'front' });
  assert.deepEqual(at('setup', 4), { place: 'workshop', scene: 'workshop', view: 'left' });
  assert.deepEqual(at('interaction', 3), { place: 'workshop', scene: 'workshop', view: 'left' });
  assert.deepEqual(at('interaction', 5), { place: 'workshop', scene: 'workshop', view: 'right' });
  assert.deepEqual(at('decision', 2), { place: 'workshop', scene: 'workshop', view: 'front' });
  assert.deepEqual(at('decision', 4), { place: 'workshop', scene: 'workshop', view: 'back' });
  assert.deepEqual(at('reaction', null), { place: 'workshop', scene: 'workshop', view: 'right' });
  assert.deepEqual(at('reaction', 4), { place: 'workshop', scene: 'workshop', view: 'left' });
  assert.deepEqual(at('reveal', null), { place: 'workshop', scene: 'workshop', view: 'back' });
  assert.deepEqual(at('reveal', 5), { place: 'workshop', scene: 'workshop', view: 'front' });
  assert.deepEqual(at('rest', 4), { place: 'workshop', scene: 'workshop', view: 'right' });
  assert.deepEqual(at('transition', 4), { place: 'workshop', scene: 'workshop', view: 'back' });

  // The live payload names the field `place`; `location` is the story spelling.
  assert.deepEqual(backgroundFor(beat({ continuity: { place: 'city-normal' } })), { place: 'city-street', scene: 'city-street', view: 'front' });
  assert.deepEqual(backgroundFor(beat({ continuity: { location: 'city-normal' } })), { place: 'city-street', scene: 'city-street', view: 'front' });
  // A place id is the key too: the alias table is a translation, not a gate.
  assert.deepEqual(backgroundFor(beat({ continuity: { place: 'city-street' } })), { place: 'city-street', scene: 'city-street', view: 'front' });
});

test('an unknown place and a missing place both throw PLACE_UNKNOWN', () => {
  const code = (error) => error.code === 'PLACE_UNKNOWN';
  assert.throws(() => backgroundFor(beat({ continuity: { place: 'nowhere' } })), code);
  assert.throws(() => backgroundFor(beat({ continuity: { location: 'nowhere' } })), code);
  assert.throws(() => backgroundFor(beat({ continuity: { place: null } })), code);
  assert.throws(() => backgroundFor(beat({ continuity: {} })), code);
  assert.throws(() => backgroundFor(beat({})), code);
  assert.throws(() => resolvePlace('nowhere'), /Unbekannter Ort/);
  // A known place that lacks a role you ask for throws, with the role named.
  assert.throws(
    () => resolvePlace('backstreet', { require: ['room'] }),
    (error) => error.code === 'PLACE_INCOMPLETE' && error.missing.join() === 'room',
  );
  // The roles a place lacks are reported even when the call does not require them.
  assert.deepEqual(resolvePlace('backstreet').missingRoles.includes('room'), true);
});

test('every live page names a place except the title card', () => {
  const story = loadStory();
  const pages = [...new Set(story.beats.flatMap((entry) => entry.pages))];
  assert.equal(pages.length, 16);
  const known = new Set(placeIds());
  const scenes = new Set(placeIds().map((id) => resolvePlace(id).scene));
  let compiled = 0;
  for (const page of pages) {
    const beats = story.beats.filter((entry) => entry.pages.includes(page));
    if (page === 'P00-10') {
      // A title card names no place. The recipe stops instead of picking one.
      assert.throws(() => compilePage(page, beats), (error) => error.code === 'PLACE_UNKNOWN', page);
      continue;
    }
    const recipe = compilePage(page, beats);
    compiled += 1;
    assert.ok(known.has(recipe.background.place), `${page}: ${recipe.background.place}`);
    assert.ok(scenes.has(recipe.background.scene), `${page}: ${recipe.background.scene}`);
    assert.ok(VIEW_IDS.includes(recipe.background.view), `${page}: ${recipe.background.view}`);
  }
  assert.equal(compiled, 15);
  assert.deepEqual(compileBeat(story.beats[0]).background, { place: 'workshop', scene: 'workshop', view: 'front' });
});
