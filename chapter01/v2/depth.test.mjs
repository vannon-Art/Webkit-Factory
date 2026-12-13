// Depth is a fact about the scene, not about the layer class. These tests pin
// the two ways the old renderer lied: a fixed z band, and a shadow that was not
// tied to a light or to the foot line.
import test from 'node:test';
import assert from 'node:assert/strict';
import { floorOfItem, depthZ, orderStanding, DepthOrderError, STANDING_Z } from './depth.mjs';
import { contactShadowBox, normalizeLight } from './contact-shadow.mjs';
import { guardDepth } from './depth-gate.mjs';

test('the floor line comes from the object rect, or from an explicit floor', () => {
  assert.equal(floorOfItem({ rect: { x: 0.1, y: 0.7, w: 0.5, h: 0.2 } }), 0.9);
  assert.equal(floorOfItem({ rect: { x: 0, y: 0, w: 1, h: 1 }, floor: 0.42 }), 0.42);
  assert.equal(floorOfItem({ store: 'x' }), null);
});

test('a nearer object gets a higher z, so the prop can stand in front', () => {
  const far = depthZ(0.84);
  const near = depthZ(0.95);
  assert.ok(near > far, `${near} > ${far}`);
  assert.ok(far >= STANDING_Z.base && near <= STANDING_Z.base + STANDING_Z.span + 1);
  assert.equal(depthZ(0.95), 300 + Math.round(0.95 * 600 * 10000) / 10000);
});

test('two objects on the same foot line that overlap are refused, not guessed', () => {
  const rect = { x: 0.2, y: 0.5, w: 0.4, h: 0.4 };
  assert.throws(
    () => orderStanding([
      { id: 'prop/tisch', role: 'prop', rect, floor: 0.9, index: 0 },
      { id: 'cutouts/vannon', role: 'figure', rect, floor: 0.9, index: 1 },
    ]),
    (error) => error instanceof DepthOrderError && /Tiefe nicht entscheidbar/.test(error.message) && error.pair.length === 2,
  );
  // Side by side on the same line is fine: no overlap, no question.
  const sorted = orderStanding([
    { id: 'a', role: 'prop', rect: { x: 0, y: 0.5, w: 0.2, h: 0.4 }, floor: 0.9, index: 0 },
    { id: 'b', role: 'prop', rect: { x: 0.6, y: 0.5, w: 0.2, h: 0.4 }, floor: 0.9, index: 1 },
  ]);
  assert.deepEqual(sorted.map((entry) => entry.id), ['a', 'b']);
});

test('the contact shadow falls away from the light and sits on the foot line', () => {
  const fromRight = normalizeLight({ from: [0.8, -0.6], strength: 0.6 });
  assert.ok(fromRight.from[0] > 0);
  const box = contactShadowBox({ cx: 500, floorY: 1200, width: 400, light: { from: [0.8, -0.6], strength: 0.6 } });
  assert.ok(box.cx < 500, `Schatten nach links: ${box.cx}`);
  assert.equal(box.floorY, 1200);
  assert.ok(box.x + box.w > box.cx && box.x < box.cx, 'box um den Schattenmittelpunkt');
  assert.ok(box.ry > 2, 'weiche Höhe');
  const fromLeft = contactShadowBox({ cx: 500, floorY: 1200, width: 400, light: { from: [-0.8, -0.6], strength: 0.6 } });
  assert.ok(fromLeft.cx > 500, `Schatten nach rechts: ${fromLeft.cx}`);
});

test('the gate rejects the old class order: figure z 400 over prop z 300', () => {
  const page = { id: 'P', width: 1080, height: 1600 };
  const depth = [
    { id: 'prop/tisch', role: 'prop', z: 300, floor: 0.95, box: { x: 100, y: 1000, w: 800, h: 400 }, shadow: { mode: 'floor', floorY: 1520 } },
    { id: 'cutouts/vannon', role: 'figure', z: 400, floor: 0.84, box: { x: 300, y: 500, w: 400, h: 840 }, shadow: { mode: 'floor', floorY: 1344 } },
  ];
  const verdict = guardDepth({ page, depth });
  assert.equal(verdict.ok, false);
  assert.ok(verdict.findings.some((finding) => finding.rule === 'depth-order' && finding.id === 'prop/tisch'), JSON.stringify(verdict.findings));
});

test('the gate passes when the nearer table is painted last', () => {
  const page = { id: 'P', width: 1080, height: 1600 };
  const depth = [
    { id: 'cutouts/vannon', role: 'figure', z: depthZ(0.84, 1), floor: 0.84, box: { x: 300, y: 500, w: 400, h: 844 }, shadow: { mode: 'floor', floorY: 1344 } },
    { id: 'prop/tisch', role: 'prop', z: depthZ(0.95, 0), floor: 0.95, box: { x: 100, y: 1000, w: 800, h: 520 }, shadow: { mode: 'floor', floorY: 1520 } },
  ];
  const verdict = guardDepth({ page, depth });
  assert.equal(verdict.ok, true, JSON.stringify(verdict.findings));
});

test('a standing object without a contact shadow fails, a misplaced one too', () => {
  const page = { id: 'P', width: 1080, height: 1600 };
  const base = { id: 'prop/stuhl', role: 'prop', z: depthZ(0.9, 0), floor: 0.9, box: { x: 100, y: 1200, w: 200, h: 240 } };
  const missing = guardDepth({ page, depth: [{ ...base, shadow: { mode: 'legacy', floorY: 1440 } }] });
  assert.ok(missing.findings.some((finding) => finding.rule === 'shadow-missing' && finding.id === 'prop/stuhl'));
  const misplaced = guardDepth({ page, depth: [{ ...base, shadow: { mode: 'floor', floorY: 1500 } }] });
  assert.ok(misplaced.findings.some((finding) => finding.rule === 'shadow-unplaced'));
  const clean = guardDepth({ page, depth: [{ ...base, shadow: { mode: 'floor', floorY: 1440 } }] });
  assert.equal(clean.ok, true, JSON.stringify(clean.findings));
});

test('the gate refuses a pair the scene cannot order', () => {
  const page = { id: 'P', width: 1080, height: 1600 };
  const box = { x: 100, y: 1200, w: 300, h: 240 };
  const verdict = guardDepth({
    page,
    depth: [
      { id: 'prop/a', role: 'prop', z: depthZ(0.9, 0), floor: 0.9, box, shadow: { mode: 'floor', floorY: 1440 } },
      { id: 'figure/b', role: 'figure', z: depthZ(0.9, 1), floor: 0.9, box, shadow: { mode: 'floor', floorY: 1440 } },
    ],
  });
  assert.ok(verdict.findings.some((finding) => finding.rule === 'depth-ambiguous'));
});
