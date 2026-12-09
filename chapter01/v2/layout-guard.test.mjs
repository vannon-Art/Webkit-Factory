import test from 'node:test';
import assert from 'node:assert/strict';
import { guardLayout, LIMITS, BASELINE_FORMAT } from './layout-guard.mjs';

const LAYOUT = 'agent-factory.layout/1';

function page(over = {}) {
  const { layout, ...rest } = over;
  const base = { id: 'P1', scene: 'action', width: 1080, height: 1000, rhythm: 'action' };
  return {
    ...base,
    ...rest,
    layout: {
      format: LAYOUT,
      width: base.width,
      height: base.height,
      text: [],
      actors: [],
      plates: [],
      ...layout,
    },
  };
}

function actor(over = {}) {
  return {
    src: 'assets/cast/cutouts/a.png',
    file: 'a.png',
    character: 'vannon',
    variant: 'vannon-a',
    slot: 'action',
    rect: { x: 0.1, y: 0.1, w: 0.3, h: 0.6 },
    mirror: false,
    box: { x: 108, y: 100, w: 324, h: 600 },
    source: { w: 324, h: 600 },
    scale: 1,
    face: { x: 540, y: 240, r: 70 },
    ...over,
  };
}

test('a clean layout has no findings', () => {
  const result = guardLayout({ pages: [page({ layout: { actors: [actor()] } })] });
  assert.equal(result.ok, true);
  assert.equal(result.findings.length, 0);
});

test('the same bitmap in the same box twice in a scene is a duplicate shot', () => {
  const result = guardLayout({
    pages: [
      page({ id: 'P1', layout: { actors: [actor()] } }),
      page({ id: 'P2', layout: { actors: [actor({ mirror: true })] } }),
    ],
  });
  assert.equal(result.ok, false);
  const shot = result.fresh.find((finding) => finding.rule === 'duplicate-shot');
  assert.equal(shot.id, 'duplicate-shot:P2:a.png');
  assert.match(shot.detail, /nur gespiegelt/);
});

test('a different rect is a different shot', () => {
  const result = guardLayout({
    pages: [
      page({ id: 'P1', layout: { actors: [actor()] } }),
      // A different rect draws a different box; the guard compares boxes.
      page({ id: 'P2', layout: { actors: [actor({ rect: { x: 0.25, y: 0.02, w: 0.4, h: 0.9 }, box: { x: 270, y: 20, w: 432, h: 900 } })] } }),
    ],
  });
  assert.equal(result.findings.some((finding) => finding.rule === 'duplicate-shot'), false);
});

test('an upscaled cutout fails above the limit, not at it', () => {
  const over = guardLayout({ pages: [page({ layout: { actors: [actor({ scale: LIMITS.cutoutScale + 0.05 })] } })] });
  assert.equal(over.findings[0].rule, 'upscale');
  const at = guardLayout({ pages: [page({ layout: { actors: [actor({ scale: LIMITS.cutoutScale })] } })] });
  assert.equal(at.ok, true);
});

test('an upscaled plate fails above the plate limit', () => {
  const result = guardLayout({
    pages: [page({ layout: { plates: [{ file: 'bg.jpg', source: { w: 800, h: 600 }, box: { x: 0, y: 0, w: 1080, h: 1000 }, scale: LIMITS.plateScale + 0.1 }] } })],
  });
  assert.equal(result.findings[0].id, 'upscale:P1:bg.jpg');
});

test('text on a face is a finding, and approximate sfx is no loophole', () => {
  const face = { x: 300, y: 300, r: 120 };
  const onFace = { kind: 'caption', box: { x: 200, y: 260, w: 400, h: 90 } };
  const result = guardLayout({ pages: [page({ layout: { actors: [actor({ face })], text: [onFace] } })] });
  assert.equal(result.findings[0].id, 'text-over-face:P1:caption-vannon');
  const sfx = guardLayout({ pages: [page({ layout: { actors: [actor({ face })], text: [{ ...onFace, kind: 'sfx', approximate: true }] } })] });
  assert.equal(sfx.findings[0].id, 'text-over-face:P1:sfx-vannon');
});

test('text outside the canvas is a finding', () => {
  const result = guardLayout({ pages: [page({ layout: { text: [{ kind: 'dialogue', box: { x: 900, y: 900, w: 400, h: 200 } }] } })] });
  assert.equal(result.findings[0].id, 'text-out-of-frame:P1:dialogue');
});

test('a rhythm that does not match the cast slot is a finding', () => {
  const result = guardLayout({ pages: [page({ rhythm: 'establishing', layout: { actors: [actor({ slot: 'action' })] } })] });
  assert.equal(result.findings[0].id, 'slot-mismatch:P1:vannon-a');
  const unmapped = guardLayout({ pages: [page({ rhythm: 'rest', layout: { actors: [actor({ slot: 'action' })] } })] });
  assert.equal(unmapped.ok, true);
});

test('one variant may not carry more than half of a scene', () => {
  const pages = [
    page({ id: 'P1', layout: { actors: [actor({ rect: { x: 0, y: 0, w: 0.2, h: 0.5 } }), actor({ rect: { x: 0.2, y: 0, w: 0.2, h: 0.5 } })] } }),
    page({ id: 'P2', layout: { actors: [actor({ rect: { x: 0, y: 0, w: 0.3, h: 0.5 } }), actor({ rect: { x: 0.3, y: 0, w: 0.3, h: 0.5 } })] } }),
    page({ id: 'P3', layout: { actors: [actor({ file: 'b.png', variant: 'b', rect: { x: 0, y: 0, w: 0.2, h: 0.5 } }), actor({ file: 'c.png', variant: 'c', rect: { x: 0.5, y: 0, w: 0.2, h: 0.5 } })] } }),
  ];
  const result = guardLayout({ pages });
  const share = result.findings.filter((finding) => finding.rule === 'variant-share');
  assert.equal(share.length, 1);
  assert.equal(share[0].id, 'variant-share:action:a.png');
  assert.match(share[0].detail, /4\/6/);
});

test('a baseline entry accepts a finding, a stale entry fails, a missing reason fails', () => {
  const pages = [
    page({ id: 'P1', layout: { actors: [actor(), actor({ file: 'b.png', variant: 'b', rect: { x: 0.6, y: 0.1, w: 0.2, h: 0.5 } })] } }),
    page({ id: 'P2', layout: { actors: [actor(), actor({ file: 'b.png', variant: 'b', rect: { x: 0.6, y: 0.1, w: 0.2, h: 0.5 } })] } }),
  ];
  const id = 'duplicate-shot:P2:a.png';
  const other = 'duplicate-shot:P2:b.png';
  const entry = (entryId) => ({ id: entryId, reason: 'Abnahme 01, wird neu komponiert', owner: 'vannon', expires: '2099-12-31' });
  const accepted = guardLayout({ pages, baseline: { format: BASELINE_FORMAT, maxAccepted: 2, accepted: [entry(id), entry(other)] } });
  assert.equal(accepted.ok, true);
  assert.deepEqual(accepted.accepted, [id, other]);

  const stale = guardLayout({ pages: [page({ layout: { actors: [actor()] } })], baseline: { format: BASELINE_FORMAT, accepted: [entry(id)] } });
  assert.equal(stale.ok, false);
  assert.deepEqual(stale.stale, [id]);

  const noReason = guardLayout({ pages, baseline: { format: BASELINE_FORMAT, accepted: [{ ...entry(id), reason: 'x' }, entry(other)] } });
  assert.equal(noReason.ok, false);
  assert.match(noReason.errors[0], /ohne Begründung/);
});

test('the baseline has a ceiling, an owner and an expiry', () => {
  const pages = [
    page({ id: 'P1', layout: { actors: [actor(), actor({ file: 'b.png', variant: 'b', rect: { x: 0.6, y: 0.1, w: 0.2, h: 0.5 } })] } }),
    page({ id: 'P2', layout: { actors: [actor(), actor({ file: 'b.png', variant: 'b', rect: { x: 0.6, y: 0.1, w: 0.2, h: 0.5 } })] } }),
  ];
  const one = { id: 'duplicate-shot:P2:a.png', reason: 'Abnahme 01, wird neu komponiert', owner: 'vannon', expires: '2099-12-31' };
  const other = { id: 'duplicate-shot:P2:b.png', reason: 'Abnahme 01, gleiche Ursache', owner: 'vannon', expires: '2099-12-31' };

  const tooMany = guardLayout({ pages, baseline: { format: BASELINE_FORMAT, maxAccepted: 1, accepted: [one, other] } });
  assert.equal(tooMany.ok, false);
  assert.match(tooMany.errors.join(' '), /über maxAccepted 1/);

  const noOwner = guardLayout({ pages, baseline: { format: BASELINE_FORMAT, accepted: [{ ...one, owner: undefined }, other] } });
  assert.match(noOwner.errors.join(' '), /ohne owner/);

  const expired = guardLayout({ pages, baseline: { format: BASELINE_FORMAT, accepted: [{ ...one, expires: '2020-01-01' }, other] } });
  assert.match(expired.errors.join(' '), /abgelaufen/);
});

test('a page without a layout record is a finding, not a silent pass', () => {
  const result = guardLayout({ pages: [{ id: 'P9', scene: 'action', width: 1080, height: 1000 }] });
  assert.equal(result.findings[0].id, 'layout-missing:P9:record');
});

test('a foreign layout format disables nothing silently', () => {
  const result = guardLayout({ pages: [page({ layout: { format: 'nonsense/9' } })] });
  assert.equal(result.findings[0].id, 'layout-format:P1:nonsense/9');
  assert.equal(result.ok, false);
});

test('an upscaled cutout with an unknown source size still fails', () => {
  const result = guardLayout({ pages: [page({ layout: { actors: [actor({ scale: null })] } })] });
  assert.equal(result.findings[0].rule, 'upscale');
});

test('a face outside the canvas is a finding, a 2px touch is not', () => {
  const cut = guardLayout({ pages: [page({ layout: { actors: [actor({ face: { x: 120, y: 40, r: 150 } })] } })] });
  assert.equal(cut.findings[0].id, 'face-out-of-frame:P1:a.png');
  const touch = guardLayout({ pages: [page({ layout: { actors: [actor({ face: { x: 1000, y: 300, r: 90 } })] } })] });
  assert.equal(touch.findings.some((finding) => finding.rule === 'face-out-of-frame'), false);
});

test('a cutout without a cast variant is a finding, not silence', () => {
  const result = guardLayout({ pages: [page({ layout: { actors: [actor({ face: null, slot: null, variant: null })] } })] });
  assert.equal(result.findings[0].id, 'actor-unmapped:P1:a.png');
});

test('a renamed rhythm cannot switch the slot rule off', () => {
  const unknown = guardLayout({ pages: [page({ rhythm: 'peak2', layout: { actors: [actor()] } })] });
  assert.equal(unknown.findings[0].id, 'rhythm-unmapped:P1:peak2');
  const allowed = guardLayout({ pages: [page({ rhythm: 'rest', layout: { actors: [actor()] } })] });
  assert.equal(allowed.ok, true);
});

test('a shot nudged by one percent of the page is still the same shot', () => {
  const near = guardLayout({
    pages: [
      page({ id: 'P1', layout: { actors: [actor()] } }),
      page({ id: 'P2', layout: { actors: [actor({ rect: { x: 0.11, y: 0.1, w: 0.3, h: 0.6 }, box: { x: 119, y: 100, w: 324, h: 600 } })] } }),
    ],
  });
  assert.equal(near.findings.filter((finding) => finding.rule === 'duplicate-shot').length, 1);
  const far = guardLayout({
    pages: [
      page({ id: 'P1', layout: { actors: [actor()] } }),
      page({ id: 'P2', layout: { actors: [actor({ rect: { x: 0.18, y: 0.1, w: 0.3, h: 0.6 }, box: { x: 194, y: 100, w: 324, h: 600 } })] } }),
    ],
  });
  assert.equal(far.findings.some((finding) => finding.rule === 'duplicate-shot'), false);
});

test('a two-page scene cannot be carried by one variant', () => {
  const result = guardLayout({
    pages: [
      page({ id: 'P1', layout: { actors: [actor(), actor({ rect: { x: 0.5, y: 0.1, w: 0.3, h: 0.6 } })] } }),
      page({ id: 'P2', layout: { actors: [actor({ rect: { x: 0.1, y: 0.2, w: 0.3, h: 0.6 } })] } }),
    ],
  });
  assert.equal(result.findings.find((finding) => finding.rule === 'variant-share').id, 'variant-share:action:a.png');
});
