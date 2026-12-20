// Anchors the geometry recorder against hand-computed numbers from the artwork
// contract. If layoutPanel drifts away from what the renderer draws, these
// numbers change and the guard would be measuring a fiction.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CHAPTER, abs } from '../../chapter.config.mjs';
import { layoutPanel } from './composer.mjs';

const artworkScene = CHAPTER.scenes.find((scene) => scene.id === 'artwork');
const contract = JSON.parse(fs.readFileSync(abs(artworkScene.contract), 'utf8'));
const panel = contract.panels[0];
const width = contract.width;
const near = (actual, expected, tolerance = 1) => Math.abs(actual - expected) <= tolerance;

test('layoutPanel reports the artwork page at contract size', async () => {
  const layout = await layoutPanel(panel, { width });
  assert.equal(layout.format, 'agent-factory.layout/1');
  assert.equal(layout.width, artworkScene.width);
  assert.equal(layout.height, artworkScene.height);
  assert.ok(layout.actors.length >= 2);
});

test('the cover plate is reported as a 2x upscale of an 832 px source', async () => {
  const layout = await layoutPanel(panel, { width });
  const plate = layout.plates[0];
  // The plate is named by its store id now; the source bytes are the 832 px keep plate, stairwell deleted.
  assert.equal(plate.file, 'room-corridor-lobby-night.jpg');
  assert.equal(plate.source.w, 832);
  assert.equal(plate.scale, 2);
  assert.deepEqual(plate.box, { x: 0, y: 0, w: artworkScene.width, h: artworkScene.height });
});

test('the Lillith cutout box matches rect, aspect and anchor math', async () => {
  const layout = await layoutPanel(panel, { width });
  const actor = layout.actors.find((entry) => entry.file === 'lillith-challenge.png');
  // rect { x .3, y .17, w .64, h .75 } on the chapter page, anchor bottom:
  // box 480x1650, the 681x1142 art is fit to width (1024) and cropped at the feet.
  assert.equal(actor.box.x, 480);
  assert.equal(actor.box.w, 1024);
  assert.equal(actor.box.y, 307);
  assert.equal(actor.box.h, 1717);
  assert.equal(actor.scale, 1.5037);
  assert.equal(actor.slot, 'action');
  assert.ok(actor.face && actor.face.r > 100, 'face circle exists');
  assert.ok(actor.face.y - actor.face.r >= 0, 'face inside the page');
});

test('a break on a page without cells is an error, not a silent drop', async () => {
  const bare = { id: 'BARE', height: 1600, break: { axis: 'y', at: 0.5, gap: 0.03, seed: 3 }, layers: [] };
  await assert.rejects(() => layoutPanel(bare, { width: 1080 }), /ohne Zellen/);
});

test('the cover title box starts where the renderer draws it', async () => {
  const layout = await layoutPanel(panel, { width });
  const title = layout.text.find((entry) => entry.kind === 'cover-title');
  assert.equal(title.box.x, 88); // W * 0.055
  assert.ok(near(title.box.y, 148), `y=${title.box.y}`); // H * 0.12 - font size
  assert.ok(title.box.w > 800, `w=${title.box.w}`);
});
