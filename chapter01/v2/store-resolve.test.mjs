// The store contract, tested offline. These tests never touch the network and
// never read an image from the store: they check the catalog that every render
// depends on, and the resolution rules around it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { CHAPTER, ROOT } from '../../chapter.config.mjs';
import crypto from 'node:crypto';
import {
  loadCatalog, catalogEntry, listCatalog, resolveAsset, resolveLayer, fetchAsset,
  StoreAssetMissingError, FAMILIES, ALPHA_MODES, CATALOG_FORMAT,
} from './store-resolve.mjs';
import { validateStack, validateFamilies, compileStack, ROLE_Z, STACK_ROLES } from './layer-stack.mjs';
import { keyImage, keyPixels, glassMask } from './greenscreen.mjs';

const catalog = loadCatalog();
const catalogPath = path.join(ROOT, CHAPTER.store.catalog);

const okAsset = (id) => {
  const entry = catalogEntry(id);
  return { id, file: path.join(ROOT, CHAPTER.store.cache, entry.path), ...entry };
};

test('store catalog has the documented format and no global commit clock', () => {
  assert.equal(catalog.format, CATALOG_FORMAT);
  assert.equal(catalog.store, CHAPTER.store.repo);
  assert.equal(catalog.storeCommit, undefined, 'kein globaler Commit: der Store darf weiterziehen, ohne den Check zu töten');
  assert.ok(Object.keys(catalog.assets).length > 0);
});

test('every catalog entry carries id, family, path, size, alpha, sha256 and ref', () => {
  for (const entry of listCatalog()) {
    const label = entry.id;
    assert.equal(entry.id, entry.path, `${label}: id und path müssen gleich sein`);
    assert.ok(FAMILIES.includes(entry.family), `${label}: Familie ${entry.family}`);
    assert.ok(ALPHA_MODES.includes(entry.alpha), `${label}: alpha ${entry.alpha}`);
    assert.ok(entry.width > 0 && entry.height > 0, `${label}: Maße fehlen`);
    assert.match(entry.sha256, /^[0-9a-f]{64}$/, `${label}: sha256`);
    assert.ok(entry.bytes > 0, `${label}: bytes`);
    assert.match(entry.ref, /^([0-9a-f]{40}|main)$/, `${label}: ref ${entry.ref}`);
    assert.ok(label.split('/').pop().endsWith(path.extname(entry.path)), `${label}: Endung`);
  }
});

test('a catalog entry names the file family it belongs to', () => {
  const prefixFamily = { 'ext-': 'ext', 'room-': 'room', 'opening-': 'opening', 'prop-': 'prop' };
  for (const entry of listCatalog()) {
    const base = entry.path.split('/').pop();
    for (const [prefix, family] of Object.entries(prefixFamily)) {
      if (base.startsWith(prefix)) assert.equal(entry.family, family, `${entry.id}: Familie ${family} erwartet`);
    }
    if (entry.family === 'cutout') assert.ok(entry.path.startsWith('cutouts/'), `${entry.id}: cutout außerhalb cutouts/`);
    if (entry.family === 'opening' || entry.family === 'prop') assert.equal(entry.alpha, 'green', `${entry.id}: Greenscreen braucht alpha=green`);
  }
});

test('every store id named in a scene contract exists in the catalog', () => {
  const dir = path.join(ROOT, 'chapter01/v2');
  const files = fs.readdirSync(dir).filter((name) => name.startsWith('scene-') && name.endsWith('.json')).sort();
  assert.ok(files.length > 0);
  const missing = [];
  const collect = (value) => {
    if (Array.isArray(value)) { for (const item of value) collect(item); return; }
    if (!value || typeof value !== 'object') return;
    // A placeholder names a missing id on purpose (docs/store-resolution.md).
    // Every other id must resolve.
    if (typeof value.store === 'string' && value.onMissing !== 'placeholder' && !catalog.assets[value.store]) missing.push(value.store);
    for (const item of Object.values(value)) collect(item);
  };
  for (const name of files) collect(JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8')));
  assert.deepEqual(missing, [], `unbekannte Store-IDs (npm run store:catalog): ${missing.join(', ')}`);
});

// The other direction, and the one that was missing: the catalog may not keep
// an id that no reader names any more. A cutout that leaves the cast, a layer
// that is dropped, an entry that moves out of the template canon — all of them
// leave a catalog entry behind until someone runs `npm run store:catalog`.
// This test proves that debt before the push, offline.
test('the committed catalog names exactly the ids the readers name', async () => {
  const { readerIds } = await import('./store-refs.mjs');
  const named = new Set(readerIds());
  const committed = new Set(Object.keys(catalog.assets));
  const stale = [...committed].filter((id) => !named.has(id)).sort();
  const missing = [...named].filter((id) => !committed.has(id)).sort();
  const report = [...stale.map((id) => `  Katalog kennt ${id}, kein Leser nennt ihn mehr`),
    ...missing.map((id) => `  Leser nennt ${id}, der Katalog kennt ihn nicht`)];
  assert.deepEqual(report, [], `Katalog und Leser passen nicht zusammen (npm run store:catalog):\n${report.join('\n')}`);
  assert.ok(named.size > 0, 'die Leserliste darf nicht leer sein');
});

test('a missing store id throws instead of picking another file', async () => {
  assert.throws(() => catalogEntry('cutouts/gibt-es-nicht.png'), (error) => {
    assert.ok(error instanceof StoreAssetMissingError);
    assert.equal(error.code, 'STORE_ASSET_MISSING');
    return true;
  });
  await assert.rejects(resolveAsset('cutouts/gibt-es-nicht.png'), { code: 'STORE_ASSET_MISSING' });
  await assert.rejects(resolveLayer({ type: 'cutout', store: 'cutouts/gibt-es-nicht.png' }), { code: 'STORE_ASSET_MISSING' });
});

test('the documented placeholder is opt-in and carries no image', async () => {
  const layer = await resolveLayer({ type: 'cutout', store: 'cutouts/gibt-es-nicht.png', onMissing: 'placeholder' });
  assert.equal(layer.placeholder.id, 'cutouts/gibt-es-nicht.png');
  assert.equal(layer.src, undefined, 'Platzhalter darf keine Bildquelle setzen');
});

test('stack roles are ordered ext -> room -> opening -> prop -> figure and a wrong order is refused', () => {
  assert.deepEqual([...STACK_ROLES], ['ext', 'room', 'opening', 'prop', 'figure']);
  // Only the backdrop roles keep a fixed band; prop and figure get z from the
  // foot line (depth.mjs), so a table can stand in front of a figure.
  assert.ok(ROLE_Z.ext < ROLE_Z.room && ROLE_Z.room < ROLE_Z.opening);
  assert.equal(ROLE_Z.prop, undefined);
  assert.equal(ROLE_Z.figure, undefined);
  const store = 'cutouts/vannon-desk-guarded.png';
  assert.throws(() => validateStack([{ role: 'figure', store }, { role: 'room', store }]), /nicht automatisch umsortiert/);
  assert.throws(() => validateStack([{ role: 'light', store }]), /unbekannte Rolle/);
  assert.throws(() => validateStack([{ role: 'figure' }]), /kein Store-ID/);
  assert.throws(() => validateStack([{ role: 'figure', store: 'Assets/Bad Name.png' }]), /kein Pfad im Store/);
});

test('a stack declares the role its family provides', () => {
  assert.throws(() => validateFamilies([{ role: 'room', store: 'cutouts/vannon-desk-guarded.png' }]), /Familie room/);
});

test('compileStack resolves ids, keeps the backdrop bands and orders standing layers by the foot line', async () => {
  const stack = [
    { role: 'ext', store: 'inbox/wave-2/ext-workshop-rain-night.jpg' },
    { role: 'room', store: 'inbox/wave-2/room-workshop-bare.jpg' },
    { role: 'opening', store: 'inbox/wave-2/opening-workshop-window-wide.png' },
    // The desk stands nearer (0.96) than the figure (0.90) and must be painted last.
    { role: 'prop', store: 'inbox/wave-2/prop-workshop-desk.png', rect: { x: 0.1, y: 0.7, w: 0.6, h: 0.26 } },
    { role: 'figure', store: 'cutouts/vannon-desk-guarded.png', rect: { x: 0.3, y: 0.3, w: 0.4, h: 0.6 } },
  ];
  const light = { from: [0.6, -0.8], strength: 0.5 };
  const { layers, used, warnings } = await compileStack(stack, { resolve: async (id) => okAsset(id), catalog, light });
  // `used` keeps the declared role order; `layers` is sorted to paint order.
  assert.deepEqual(used.map((entry) => entry.role), [...STACK_ROLES]);
  assert.deepEqual(layers.slice(0, 3).map((layer) => layer.z), [0, 100, 200]);
  const zs = layers.map((layer) => layer.z);
  assert.deepEqual(zs, [...zs].sort((a, b) => a - b), 'layers sind nach z sortiert');
  const prop = layers.find((layer) => layer.storeRole === 'prop');
  const figure = layers.find((layer) => layer.storeRole === 'figure');
  assert.equal(prop.floor, 0.96);
  assert.equal(figure.floor, 0.9);
  assert.ok(prop.z > figure.z, `Prop ${prop.z} > Figur ${figure.z}`);
  assert.equal(prop.light.strength, 0.5);
  // Paint order: backdrops, then the farther figure, then the nearer prop.
  assert.deepEqual(layers.map((layer) => layer.type), ['plate', 'room', 'opening', 'cutout', 'prop']);
  assert.equal(used.length, 5);
  assert.equal(used.find((entry) => entry.role === 'prop').floor, 0.96);
  assert.equal(warnings.length, 0);
  const room = layers.find((layer) => layer.type === 'room');
  assert.equal(room.holes.length, 1, 'der Raum erbt die Öffnung als Loch');
  assert.equal(room.holes[0].src, used.find((entry) => entry.role === 'opening').src);
  for (const entry of used) assert.match(entry.sha256, /^[0-9a-f]{64}$/);
});

test('compileStack without a room keeps the opening and reports it', async () => {
  const { warnings } = await compileStack(
    [{ role: 'ext', store: 'inbox/wave-2/ext-workshop-rain-night.jpg' }, { role: 'opening', store: 'inbox/wave-2/opening-workshop-window-wide.png' }],
    { resolve: async (id) => okAsset(id), catalog },
  );
  assert.ok(warnings.some((line) => line.includes('Öffnung ohne Raum')));
});

test('greenscreen key removes green, keeps the object and despills the edge', async () => {
  const width = 8;
  const height = 8;
  const raw = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      const inside = x >= 3 && x <= 4 && y >= 3 && y <= 4;
      raw[i] = inside ? 200 : 10;
      raw[i + 1] = inside ? 40 : 240;
      raw[i + 2] = inside ? 20 : 10;
      raw[i + 3] = 255;
    }
  }
  const keyed = keyPixels(raw, width, height, { choke: 0, feather: 0 });
  assert.equal(keyed.data[(0 * width + 0) * 4 + 3], 0, 'Grün muss transparent werden');
  assert.equal(keyed.data[(3 * width + 3) * 4 + 3], 255, 'Objekt bleibt deckend');
  assert.ok(keyed.ratio > 0.5 && keyed.ratio < 1, `keyed ratio ${keyed.ratio}`);
  const png = await keyImage(await sharp(raw, { raw: { width, height, channels: 4 } }).png().toBuffer());
  assert.equal(png.width, width);
  assert.ok(png.keyedRatio > 0.5);
});

test('glassMask finds the pane a frame encloses, not the backdrop behind it', () => {
  const width = 10;
  const height = 10;
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      const onRing = x >= 2 && x <= 7 && y >= 2 && y <= 7 && (x === 2 || x === 7 || y === 2 || y === 7);
      data[i + 3] = onRing ? 255 : 0;
    }
  }
  const { mask, count, bbox } = glassMask(data, width, height);
  assert.deepEqual(bbox, { x0: 2, y0: 2, x1: 7, y1: 7 });
  assert.equal(count, 16, 'nur die eingeschlossene Fläche ist Glas');
  assert.equal(mask[0], 0, 'der Hintergrund außerhalb des Rahmens ist kein Loch');
  assert.equal(mask[3 * width + 3], 1);
});

test('the resolver modules carry no clock and no random', () => {
  for (const rel of ['chapter01/v2/store-resolve.mjs', 'chapter01/v2/layer-stack.mjs', 'chapter01/v2/greenscreen.mjs', 'chapter01/v2/store-refs.mjs', 'scripts/store-catalog.mjs', 'scripts/build-store-proof.mjs']) {
    const text = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.ok(!/Math\.random/.test(text), `${rel}: Math.random ist verboten`);
    assert.ok(!/new Date\(|Date\.now/.test(text), `${rel}: Zeit ist verboten`);
  }
});

test('the catalog file on disk is the one the renderer reads', () => {
  const disk = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
  assert.deepEqual(Object.keys(disk.assets).sort(), Object.keys(catalog.assets).sort());
});

test('fetchAsset streams, caps and hash-checks a download (offline fake fetch)', async () => {
  const payload = Buffer.from('fake-png-bytes-for-the-store-test');
  const id = 'cutouts/vannon-stand-wary.png';
  const base = catalogEntry(id);
  const entry = {
    ...base,
    path: 'cutouts/test-fetchasset-hardening.png',
    bytes: payload.length,
    sha256: crypto.createHash('sha256').update(payload).digest('hex'),
  };
  const body = async function* () { yield payload.subarray(0, 5); yield payload.subarray(5); };
  const okFetch = async () => ({ ok: true, status: 200, body: body(), headers: { get: () => String(payload.length) } });
  const file = await fetchAsset(entry, { fetchImpl: okFetch });
  assert.equal(fs.readFileSync(file, 'utf8'), payload.toString('utf8'));
  fs.rmSync(file, { force: true });

  // Oversized body: the stream is refused before it can exhaust memory.
  const bigBody = async function* () { yield Buffer.alloc(entry.bytes + 1); };
  await assert.rejects(
    fetchAsset(entry, { fetchImpl: async () => ({ ok: true, status: 200, body: bigBody(), headers: { get: () => null } }) }),
    /größer als Katalog/,
  );

  // Wrong hash: a hard error, and nothing is written to the cache.
  const wrongEntry = { ...entry, sha256: '0'.repeat(64) };
  await assert.rejects(fetchAsset(wrongEntry, { fetchImpl: okFetch }), /sha256/);
  assert.equal(fs.existsSync(file), false, 'ein abgelehnter Download darf nichts in den Cache schreiben');

  // A cache path that escapes the cache dir is refused before any fetch.
  await assert.rejects(fetchAsset({ ...entry, path: '../escape.png' }, { fetchImpl: okFetch }), /außerhalb/);
});
