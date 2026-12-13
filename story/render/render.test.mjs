// Tests for the render system: picker, hitboxes, shader, worker pool.
// Run: node --test story/render/render.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { pickAssets, resolvePicks, ROLE_FAMILY } from './asset-picker.mjs';
import { alphaBox, separate, overlaps, touches } from './hitbox.mjs';
import { runShader, DEFAULT_PASSES } from './shader.mjs';

const sha = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex');

const catalog = {
  'backgrounds/room-workshop-night.jpg': { family: 'room', width: 1080, height: 1620, alpha: 'none' },
  'backgrounds/room-vannon-desk-night.jpg': { family: 'room', width: 1080, height: 1620, alpha: 'none' },
  'cutouts/vannon-stand-wary.png': { family: 'cutout', width: 400, height: 1182, alpha: 'rgba' },
  'cutouts/vannon-desk-guarded.png': { family: 'cutout', width: 420, height: 1100, alpha: 'rgba' },
  'cutouts/lillith-challenge.png': { family: 'cutout', width: 408, height: 1200, alpha: 'rgba' },
  'cutouts/tpl-small.png': { family: 'cutout', width: 205, height: 640, alpha: 'rgba' },
  'props/prop-workshop-bench.png': { family: 'prop', width: 832, height: 624, alpha: 'green' },
  'props/opening-workshop-window-narrow.png': { family: 'opening', width: 900, height: 700, alpha: 'green' },
  'backgrounds/ext-workshop-night.jpg': { family: 'ext', width: 1080, height: 1620, alpha: 'none' },
};

test('picker: family is a hard filter', () => {
  const [pick] = pickAssets(catalog, { role: 'figure' });
  assert.equal(catalog[pick.id].family, ROLE_FAMILY.figure);
  assert.ok(pick.reason.length > 0);
});

test('picker: a cutout that would upscale past 1.25 is rejected, not down-ranked', () => {
  const picks = pickAssets(catalog, { role: 'figure', drawnWidth: 300 });
  assert.ok(!picks.some((pick) => pick.id === 'cutouts/tpl-small.png'));
  const rejected = picks[0].rejected.find((entry) => entry.id === 'cutouts/tpl-small.png');
  assert.match(rejected.why, /upscale/);
});

test('picker: place wins, then headroom, then usage; ties break on id', () => {
  const first = pickAssets(catalog, { role: 'figure', place: 'vannon' });
  // Both vannon cutouts match the place; the id breaks the tie.
  assert.equal(first[0].id, 'cutouts/vannon-desk-guarded.png');
  const again = pickAssets(catalog, { role: 'figure', place: 'vannon' });
  assert.deepEqual(again.map((pick) => pick.id), first.map((pick) => pick.id));
  const used = pickAssets(catalog, { role: 'figure', place: 'vannon', usage: { 'cutouts/vannon-desk-guarded.png': 9 } });
  assert.equal(used[0].id, 'cutouts/vannon-stand-wary.png');
});

test('picker: resolvePicks fills a stack and leaves named items alone', () => {
  const stack = [
    { role: 'room', store: 'backgrounds/room-workshop-night.jpg' },
    { role: 'figure', pick: { place: 'lillith' }, rect: { x: 0, y: 0, w: 0.32, h: 0.6 } },
  ];
  const { stack: out, receipts } = resolvePicks(stack, catalog, {}, 1080);
  assert.equal(out[0].store, 'backgrounds/room-workshop-night.jpg');
  assert.equal(out[1].store, 'cutouts/lillith-challenge.png');
  assert.equal(receipts.length, 1);
});

test('hitbox: alphaBox ignores transparent margins', () => {
  const w = 10; const h = 10;
  const data = Buffer.alloc(w * h * 4);
  for (let y = 3; y < 6; y += 1) for (let x = 4; x < 8; x += 1) data[(y * w + x) * 4 + 3] = 255;
  assert.deepEqual(alphaBox(data, w, h), { x: 4, y: 3, w: 4, h: 3 });
  assert.equal(alphaBox(Buffer.alloc(w * h * 4), w, h), null);
});

test('hitbox: separate leaves no overlap and brings the forms together', () => {
  const items = [
    { id: 'a', box: { x: 0, y: 0, w: 100, h: 100 } },
    { id: 'b', box: { x: 60, y: 0, w: 100, h: 100 } },
    { id: 'c', box: { x: 120, y: 0, w: 100, h: 100 } },
  ];
  const { placed, moves, clean } = separate(items, { bounds: { w: 1080, h: 1620 } });
  assert.equal(clean, true);
  for (let i = 0; i < placed.length; i += 1) {
    for (let j = i + 1; j < placed.length; j += 1) assert.equal(overlaps(placed[i].box, placed[j].box), false);
  }
  assert.equal(moves.length, 2);
  // b was pushed exactly to a's edge: they touch, they are not scattered.
  assert.equal(touches(placed[0].box, placed[1].box), true);
  assert.equal(placed[1].box.x, 100);
});

test('hitbox: separate is deterministic', () => {
  const items = [
    { id: 'a', box: { x: 0, y: 0, w: 100, h: 100 } },
    { id: 'b', box: { x: 50, y: 50, w: 100, h: 100 } },
  ];
  const one = separate(items, { bounds: { w: 1080, h: 1620 } });
  const two = separate(items, { bounds: { w: 1080, h: 1620 } });
  assert.deepEqual(one, two);
});

test('shader: same seed gives the same bytes, another seed does not', async () => {
  const input = await (await import('sharp')).default({
    create: { width: 64, height: 96, channels: 3, background: { r: 40, g: 60, b: 50 } },
  }).jpeg().toBuffer();
  const a = await runShader(input, { seed: 'CL-01' });
  const b = await runShader(input, { seed: 'CL-01' });
  const c = await runShader(input, { seed: 'CL-02' });
  assert.equal(sha(a.buffer), sha(b.buffer));
  assert.notEqual(sha(a.buffer), sha(c.buffer));
  assert.deepEqual(a.passes.map((pass) => pass.name), DEFAULT_PASSES.map((pass) => pass.name));
});
