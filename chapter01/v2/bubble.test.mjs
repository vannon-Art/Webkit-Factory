// The reserved area is the layout's only statement about text placement. These
// tests hold the renderer to it: fit inside, never clip, fail loudly, and never
// cover a figure.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCanvas } from '@napi-rs/canvas';
import { fitBubble, bubbleHits, insideReserve, BubbleOverflowError, RESERVE } from './bubble.mjs';
import { layoutPanel } from './composer.mjs';

const ctx = createCanvas(8, 8).getContext('2d');
const STYLE = { size: 23, font: 'Barlow' };
const RESERVE_BOX = { x: 100, y: 50, w: 400, h: 130 };

test('a short line fits the reserved box without shrinking', () => {
  const m = fitBubble(ctx, { speaker: 'lhytaria', text: 'Der Aufzug fährt ohne dich.' }, RESERVE_BOX, STYLE);
  assert.ok(m.lines.length >= 1);
  assert.equal(m.size, STYLE.size);
  assert.equal(m.shrunkBy, 0);
  assert.equal(m.padX, RESERVE.padX);
  assert.equal(m.lineH, Math.round(m.size * RESERVE.lineHeight * 10) / 10);
  assert.ok(insideReserve(m, RESERVE_BOX), `${m.x},${m.y} ${m.w}x${m.h}+${m.tail} in ${JSON.stringify(RESERVE_BOX)}`);
});

test('a long line shrinks to fit but stays inside the reserve', () => {
  const reserve = { x: 0, y: 0, w: 220, h: 96 };
  const m = fitBubble(ctx, { speaker: 'lillith', text: 'Zwei Schritte zurück. Dann reden wir.' }, reserve, STYLE);
  assert.ok(m.size < STYLE.size, `size=${m.size}`);
  assert.ok(m.size >= RESERVE.minSize);
  assert.ok(insideReserve(m, reserve));
  assert.ok(m.h + m.tail <= reserve.h + 0.5, `${m.h}+${m.tail} <= ${reserve.h}`);
});

test('a bubble that cannot fit at the smallest size is an error, not a clip', () => {
  const reserve = { x: 0, y: 0, w: 400, h: 30 };
  assert.throws(
    () => fitBubble(ctx, { speaker: 'vannon', text: 'Drei Wege rein. Einer raus.' }, reserve, STYLE),
    (error) => error instanceof BubbleOverflowError && error.speaker === 'vannon' && /reserviert/.test(error.message),
  );
});

test('a covered figure is named, not painted over', () => {
  const figures = [
    { id: 'v1', character: 'vannon', rect: { x: 50, y: 50, w: 100, h: 100 } },
    { id: 's1', character: 'shinon', rect: { x: 300, y: 0, w: 50, h: 50 } },
  ];
  const hits = bubbleHits({ x: 120, y: 80, w: 100, h: 40 }, figures);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].character, 'vannon');
  assert.equal(bubbleHits({ x: 200, y: 200, w: 100, h: 40 }, figures).length, 0);
});

test('composePanel draws the dialogue into the area the layout reserves', async () => {
  const page = {
    id: 'BUBBLE-TEST',
    height: 1600,
    layoutKind: 'strip',
    cells: [{
      rect: { x: 0, y: 0, w: 1, h: 1 },
      bubble: { x: 0.05, y: 0.06, w: 0.5, h: 0.12 },
      dialogue: [{ speaker: 'vannon', text: 'Drei Wege rein. Einer raus.' }],
      layers: [],
    }],
  };
  const record = await layoutPanel(page, { width: 1080 });
  const text = record.text.find((entry) => entry.kind === 'dialogue');
  assert.ok(text, 'dialogue box recorded');
  assert.equal(text.speaker, 'vannon');
  const reserve = { x: 0.05 * 1080, y: 0.06 * 1600, w: 0.5 * 1080, h: 0.12 * 1600 };
  assert.ok(insideReserve({ ...text.box, tail: 0 }, reserve), `${JSON.stringify(text.box)} außerhalb ${JSON.stringify(reserve)}`);
  assert.ok(text.lines >= 1);
});
