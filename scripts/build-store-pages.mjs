#!/usr/bin/env node
// Render three real pages from the store and measure them. Not a gallery: a
// proof with numbers.
//
//   node scripts/build-store-pages.mjs
//
// For every page the script answers four questions with pixels, not opinion:
//   1. does the opening sit in the window of the room plate?   -> px per edge
//   2. does the exterior show through the hole?                -> share + shift
//   3. does the prop stand on the floor?                       -> px delta
//   4. is the figure covered from above?                       -> px overlap
//
// The contract is chapter01/v2/scene-store-pages.json. Every layer resolves
// through chapter01/v2/store-catalog.json and is sha256-checked on download.
// Output: out/store-pages/ (pages + report.json) and docs/store-pages/
// (contact sheet + report.json, both tracked).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import sharp from 'sharp';
import { CHAPTER, ROOT, abs } from '../chapter.config.mjs';
import { loadChapterModule } from './chapter-modules.mjs';

const { composePanel } = await loadChapterModule('composer');
const { compileStack, stackRolesOf } = await loadChapterModule('layerStack');
const { resetStoreUsage, listCatalog, usedStoreAssets } = await loadChapterModule('storeResolve');
const L = await loadChapterModule('composerLayers');
const M = await loadChapterModule('pageMeasure');
const { glassMask } = await loadChapterModule('greenscreen');
const { cutoutBox } = await loadChapterModule('effects');
const STORE_RAW = `https://raw.githubusercontent.com/${CHAPTER.store.repo}/main`;

const require = createRequire(import.meta.url);
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');

const OUT = abs(CHAPTER.storePages.out);
const DOCS = abs(CHAPTER.storePages.docs);
const contract = JSON.parse(fs.readFileSync(abs(CHAPTER.storePages.contract), 'utf8'));
const W = contract.width || 1080;
const sha256 = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex');
const round = (value, digits = 2) => (value === null || value === undefined ? null : Math.round(value * 10 ** digits) / 10 ** digits);
const catalogFamily = new Map(listCatalog().map((entry) => [entry.id, entry.family]));

for (const [file, alias] of [['Barlow-SemiBold.ttf', 'BarlowSemi'], ['Barlow-Regular.ttf', 'Barlow']]) {
  const fontPath = path.join(ROOT, 'assets/fonts', file);
  if (fs.existsSync(fontPath)) GlobalFonts.registerFromPath(fontPath, alias);
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(DOCS, { recursive: true });

/** Draw one layer alone on a transparent page: the exact pixels it contributes. */
function layerPixels(layer, width, height, { roomBase = false } = {}) {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (roomBase) {
    const img = L.imageCache.get(layer.src);
    if (!img) throw new Error(`Raumplatte nicht im Cache: ${layer.src}`);
    ctx.drawImage(img, 0, 0, width, height);
  } else if (layer.type === 'plate') L.drawPlateLayer(ctx, layer, width, height);
  else if (layer.type === 'room') L.drawRoomLayer(ctx, layer, width, height);
  else if (layer.type === 'opening' || layer.type === 'prop') L.drawSourceLayer(ctx, layer, width, height);
  else if (layer.type === 'cutout') L.drawCutoutLayer(ctx, layer, width, height);
  else if (layer.type === 'placeholder') L.drawPlaceholderLayer(ctx, layer, width, height);
  else throw new Error(`Layer-Typ ${layer.type} wird nicht gemessen`);
  return ctx.getImageData(0, 0, width, height).data;
}

/** Glass mask of a keyed opening, in source pixels. */
async function glassOf(opening) {
  const keyed = L.imageCache.get(L.keyedKey(opening.src));
  if (!keyed) throw new Error(`Öffnung nicht gekeyt: ${opening.src}`);
  const canvas = createCanvas(keyed.width, keyed.height);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(keyed, 0, 0);
  const { data } = ctx.getImageData(0, 0, keyed.width, keyed.height);
  return { ...glassMask(data, keyed.width, keyed.height), width: keyed.width, height: keyed.height };
}

function bboxOfMask(mask, width, height) {
  let x0 = width; let y0 = height; let x1 = -1; let y1 = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (!mask[y * width + x]) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) return null;
  return { x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

async function rawOf(file) {
  const { data, info } = await sharp(file).raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height, channels: info.channels };
}

// The actor's body, without the contact shadow the composer adds on top: the
// shadow would answer "where do the feet stand" with "where the blur ends".
async function bodyPixels(figure, width, height) {
  const img = L.imageCache.get(L.matteKey(figure.src)) || L.imageCache.get(figure.src);
  if (!img) throw new Error(`Figur nicht im Cache: ${figure.src}`);
  const geometry = cutoutBox(img, figure, width, height);
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, geometry.dx, geometry.dy, geometry.dw, geometry.dh);
  return { data: ctx.getImageData(0, 0, width, height).data, geometry };
}

/**
 * Which place offer a full stack? The store name encodes the family and the
 * place, never the room; so a family file belongs to a room when its name
 * starts with `<family>-<place>-` for the longest place the other families
 * agree on. No guessing: a name that matches nothing is listed as unmatched.
 */
async function storeCoverage() {
  const families = ['ext', 'room', 'opening', 'prop'];
  let index;
  try {
    const response = await fetch(`${STORE_RAW}/index/assets.json`, { headers: { 'User-Agent': 'webkit-factory-store-pages' } });
    if (!response.ok) throw new Error(`${response.status}`);
    index = await response.json();
  } catch (error) {
    return { fetched: false, reason: String(error.message || error) };
  }
  const files = { ext: [], room: [], opening: [], prop: [] };
  for (const entry of index.assets || []) {
    const base = entry.path.split('/').pop();
    const match = base.match(/^(ext|room|opening|prop)-(.+)\.(?:jpg|png)$/);
    if (match) files[match[1]].push(match[2]);
  }
  const rooms = files.room.map((name) => {
    // The last token of a room name is its variant (`night`, `desk`), the
    // rest is the place. A family file belongs to the room when its name is
    // either that exact variant or starts with `<place>-`. `room-vannon-street`
    // therefore does NOT inherit `opening-vannon-desk-…`: the place is the same
    // word, the room is not.
    const parts = name.split('-');
    const place = parts.length > 1 ? parts.slice(0, -1).join('-') : name;
    const has = {};
    for (const family of families) {
      has[family] = files[family].filter((other) => other === name || other.startsWith(`${place}-`));
    }
    return { room: `backgrounds/room-${name}.jpg`, place, families: has, complete: families.every((family) => has[family].length > 0) };
  });
  return {
    fetched: true,
    files: Object.fromEntries(families.map((family) => [family, files[family].length])),
    rooms,
    complete: [...new Set(rooms.filter((room) => room.complete).map((room) => room.place))].sort(),
  };
}

function cameraOf(plateWidth, plateHeight, width, height) {
  const scaleX = width / plateWidth;
  const scaleY = height / plateHeight;
  return { scaleX: round(scaleX, 4), scaleY: round(scaleY, 4), anisotropy: round(Math.max(scaleX, scaleY) / Math.min(scaleX, scaleY), 3) };
}

resetStoreUsage();
const pages = [];
for (const [index, panel] of contract.panels.entries()) {
  if (!panel.stack?.length) throw new Error(`${panel.id}: kein stack`);
  if (!panel.height) throw new Error(`${panel.id}: keine height`);
  const height = panel.height;
  const { layers, used, warnings } = await compileStack(panel.stack, { light: panel.light || null });
  const canvas = await composePanel({ ...panel, layers }, { width: W });
  const pageCtx = canvas.getContext('2d');
  const pageData = pageCtx.getImageData(0, 0, W, height).data;

  const room = layers.find((layer) => layer.type === 'room');
  const opening = layers.find((layer) => layer.type === 'opening');
  const prop = layers.find((layer) => layer.storeRole === 'prop');
  const figure = layers.find((layer) => layer.type === 'cutout');
  const ext = layers.find((layer) => layer.storeRole === 'ext');
  if (!room || !opening || !prop || !figure || !ext) throw new Error(`${panel.id}: Rolle fehlt im Stack`);

  const roomRaw = await rawOf(room.src);
  const probe = panel.measure?.aperture;
  if (!probe) throw new Error(`${panel.id}: measure.aperture fehlt (ohne Messfläche keine Aussage)`);
  const aperture = M.darkComponents({ data: roomRaw.data, width: roomRaw.width, height: roomRaw.height, channels: roomRaw.channels, ...probe });
  const aperturePage = aperture.bbox ? M.mapBox(aperture.bbox, roomRaw.width, roomRaw.height, { x: 0, y: 0, w: 1, h: 1 }, W, height) : null;

  const glass = await glassOf(opening);
  const glassBoxSrc = bboxOfMask(glass.mask, glass.width, glass.height);
  const glassBoxPage = glassBoxSrc ? M.mapBox(glassBoxSrc, glass.width, glass.height, opening.rect, W, height, opening.crop) : null;
  const frameSrc = glass.bbox
    ? { ...glass.bbox, w: glass.bbox.x1 - glass.bbox.x0 + 1, h: glass.bbox.y1 - glass.bbox.y0 + 1 }
    : null;
  const frameBoxPage = frameSrc ? M.mapBox(frameSrc, glass.width, glass.height, opening.rect, W, height, opening.crop) : null;
  const holeMask = M.glassMaskToPage({ mask: glass.mask, srcW: glass.width, srcH: glass.height, rect: opening.rect, pageW: W, pageH: height, crop: opening.crop });

  const extPixels = layerPixels(ext, W, height);
  const roomBasePixels = layerPixels(room, W, height, { roomBase: true });
  const extPresent = !ext.placeholder;
  const exterior = extPresent
    ? {
      present: true,
      ...M.closestToExt({ page: pageData, ext: extPixels, room: roomBasePixels, mask: holeMask, width: W, height: height, channels: 4 }),
      shift: M.bestShift({ page: pageData, ext: extPixels, mask: holeMask, width: W, height: height, channels: 4, maxShift: 6 }),
    }
    : { present: false, ...M.placeholderTintShare({ data: pageData, mask: holeMask, width: W, height, channels: 4 }), missingId: ext.placeholder?.id || null };

  const propPixels = layerPixels(prop, W, height);
  const propBox = M.alphaBox({ data: propPixels, width: W, height, channels: 4 });
  const propPresent = !prop.placeholder;
  const floorUnder = (box) => M.floorLine({
    data: roomBasePixels, width: W, height, channels: 4,
    xFrom: box.x0, xTo: box.x1,
    yFrom: box.y1 - 0.45 * height, yTo: box.y1 + 0.04 * height,
  });
  const floorVerdict = (box) => {
    const floor = floorUnder(box);
    const baseRow = box.y1;
    const cutPx = Math.max(0, baseRow - (height - 1));
    const aboveEdgePx = floor.y === null ? null : baseRow - floor.y;
    let verdict;
    if (floor.y === null) verdict = 'no floor edge found in the band';
    else if (cutPx > 0) verdict = `base cut by the page bottom: ${cutPx} px`;
    else if (aboveEdgePx <= 0) verdict = `base ${-aboveEdgePx} px above the far floor edge: on the wall, not on the floor`;
    else verdict = `base ${aboveEdgePx} px inside the floor band`;
    return {
      farFloorEdge: { y: floor.y, strength: floor.strength, median: floor.median },
      edgeToBasePx: aboveEdgePx,
      cutByPagePx: cutPx,
      verdict,
    };
  };
  const propReport = propPresent && propBox.bottom
    ? { present: true, box: propBox.bbox, baseRow: propBox.bottom.y, ...floorVerdict(propBox.bbox) }
    : { present: false, placeholderId: prop.placeholder?.id || null };

  const body = await bodyPixels(figure, W, height);
  const figureMask = M.alphaMask({ data: body.data, width: W, height, channels: 4 });
  const figureBox = M.alphaBox({ data: body.data, width: W, height, channels: 4 });
  const propInFront = (prop.z ?? 0) > (figure.z ?? 0);
  const above = layers.filter((layer) => (layer.z ?? 0) > (figure.z ?? 0));
  let occluded = 0;
  for (const layer of above) {
    const mask = M.alphaMask({ data: layerPixels(layer, W, height), width: W, height, channels: 4 });
    occluded += M.maskOverlap(figureMask, mask);
  }
  const propMask = propPresent ? M.alphaMask({ data: propPixels, width: W, height, channels: 4 }) : new Uint8Array(W * height);
  const figureOverProp = M.maskOverlap(figureMask, propMask);

  const file = `store-page-${String(index + 1).padStart(2, '0')}-${panel.place}.jpg`;
  const jpeg = await sharp(canvas.toBuffer('image/png')).jpeg({ quality: 92, chromaSubsampling: '4:4:4', mozjpeg: true }).toBuffer();
  fs.writeFileSync(path.join(OUT, file), jpeg);

  const page = {
    id: panel.id,
    place: panel.place,
    file,
    width: W,
    height,
    outputSha256: sha256(jpeg),
    warnings,
    roles: stackRolesOf(layers),
    stack: used.map((entry) => ({
      role: entry.role,
      z: entry.z,
      family: catalogFamily.get(entry.id) || null,
      storeId: entry.id,
      storePath: entry.id,
      file: path.relative(ROOT, entry.src),
      sha256: entry.sha256,
      ref: entry.ref,
    })),
    placeholders: layers.filter((layer) => layer.placeholder).map((layer) => ({ role: layer.storeRole, id: layer.placeholder.id, reason: layer.placeholder.reason })),
    camera: cameraOf(roomRaw.width, roomRaw.height, W, height),
    window: aperturePage ? {
      probe: { threshold: probe.threshold, region: probe.region, minArea: probe.minArea },
      apertureSource: { ...aperture.bbox, source: `${roomRaw.width}x${roomRaw.height}` },
      aperturePage,
      apertureComponents: aperture.components.map((part) => ({ x0: part.x0, y0: part.y0, w: part.w, h: part.h, pixels: part.pixels })),
      glassSource: glassBoxSrc,
      glassPage: glassBoxPage,
      delta: glassBoxPage ? M.boxDelta(aperturePage, glassBoxPage) : null,
      coverage: glassBoxPage ? M.coverage(aperturePage, glassBoxPage) : null,
      openingScale: { x: glassBoxPage?.scaleX ?? null, y: glassBoxPage?.scaleY ?? null, anisotropy: glassBoxPage?.anisotropy ?? null },
      framePage: frameBoxPage,
      frameClipPx: frameBoxPage ? {
        left: Math.max(0, -frameBoxPage.x0),
        top: Math.max(0, -frameBoxPage.y0),
        right: Math.max(0, frameBoxPage.x1 - (W - 1)),
        bottom: Math.max(0, frameBoxPage.y1 - (height - 1)),
      } : null,
      glassPixels: holeMask.reduce((sum, value) => sum + value, 0),
    } : { apertureSource: null, reason: 'keine Messfläche im Fenster gefunden' },
    exterior,
    prop: propReport,
    figure: {
      box: figureBox.bbox,
      drawnBox: { x: Math.round(body.geometry.dx), y: Math.round(body.geometry.dy), w: Math.round(body.geometry.dw), h: Math.round(body.geometry.dh) },
      feet: figureBox.bottom?.y ?? null,
      placedAt: figure.rect,
      anchor: figure.anchor || 'bottom',
      z: figure.z,
      layersAboveZ: above.map((layer) => ({ role: layer.storeRole, z: layer.z })),
      occludedFromAbovePx: occluded,
      overlapWithPropPx: figureOverProp,
      propInFront,
      propZ: prop.z,
      ...(figureBox.bbox ? floorVerdict(figureBox.bbox) : { farFloorEdge: { y: null }, edgeToBasePx: null, cutByPagePx: null, verdict: 'no figure drawn' }),
    },
  };
  pages.push(page);

  console.log(`rendered ${page.id} (${page.place}) ${W}x${height} -> ${file}`);
  for (const entry of page.stack) console.log(`  ${entry.role.padEnd(7)} z ${String(entry.z).padStart(3)}  ${entry.storeId}`);
  for (const warning of warnings) console.log(`  WARN ${warning}`);
  if (page.window.delta) {
    console.log(`  window: glass vs aperture dLeft ${page.window.delta.left} dTop ${page.window.delta.top} dRight ${page.window.delta.right} dBottom ${page.window.delta.bottom}, covered ${(page.window.coverage.share * 100).toFixed(1)}%, opening scale ${page.window.openingScale.x}/${page.window.openingScale.y}`);
  }
  if (page.exterior.present) console.log(`  exterior: ${(page.exterior.shareToExt * 100).toFixed(1)}% of the hole closer to the exterior, best shift ${page.exterior.shift.best.dx},${page.exterior.shift.best.dy}`);
  else console.log(`  exterior: missing (${page.exterior.missingId}), placeholder tint in ${(page.exterior.share * 100).toFixed(1)}% of the hole`);
  console.log(`  prop: ${page.prop.present ? `base row ${page.prop.baseRow}, far floor edge ${page.prop.farFloorEdge.y}, ${page.prop.edgeToBasePx} px in front (${page.prop.verdict})` : `missing (${page.prop.placeholderId})`}`);
  console.log(`  figure: feet ${page.figure.feet}, far floor edge ${page.figure.farFloorEdge.y}, ${page.figure.edgeToBasePx} px in front (${page.figure.verdict}), occluded from above ${page.figure.occludedFromAbovePx} px, overlaps prop ${page.figure.overlapWithPropPx} px`);
}

// ---------------------------------------------------------------- contact sheet
// The tracked proof has to live inside the repo byte budget (repo-budget.json):
// one sheet, one markdown report, no page JPEGs. Measured, not guessed.
const CARD = 320;
const JPEG_QUALITY = 66;
const HEAD = 30;
const CAPTION = 34;
const FOOTNOTE = 58;
const GAP = 10;
const cardHeight = CARD * (pages[0].height / pages[0].width);
const sheetWidth = GAP + pages.length * (CARD + GAP);
const sheetHeight = HEAD + CAPTION + cardHeight + FOOTNOTE + GAP;
const sheet = createCanvas(sheetWidth, Math.round(sheetHeight));
const sctx = sheet.getContext('2d');
sctx.fillStyle = '#0b1018';
sctx.fillRect(0, 0, sheet.width, sheet.height);
sctx.fillStyle = '#f4efe3';
sctx.font = '15px BarlowSemi';
sctx.fillText('STORE PAGES — Öffnung im Fenster, Prop auf dem Boden, Figur unter allen Schichten', GAP, 20);

for (const [index, page] of pages.entries()) {
  const x = GAP + index * (CARD + GAP);
  const y = HEAD + CAPTION;
  sctx.fillStyle = '#f4efe3';
  sctx.font = '12px BarlowSemi';
  sctx.fillText(`${page.id}  ${page.place}  ·  ${page.stack.length} Store-Schichten`, x, HEAD + 14);
  sctx.fillStyle = '#9fb0c6';
  sctx.font = '11px Barlow';
  sctx.fillText(`${page.width}x${page.height}  ·  ${page.stack.map((layer) => layer.role).join(' > ')}`, x, HEAD + 28);
  const jpeg = fs.readFileSync(path.join(OUT, page.file));
  const card = await sharp(jpeg).resize(CARD, Math.round(cardHeight), { fit: 'fill' }).png().toBuffer();
  sctx.drawImage(await require('@napi-rs/canvas').loadImage(card), x, y, CARD, cardHeight);
  const sx = CARD / page.width;
  const sy = cardHeight / page.height;
  // Diagnostic overlay: aperture cyan, glass magenta, floor line yellow, prop green, figure white.
  sctx.font = '13px BarlowSemi';
  const box = (bbox, color, label) => {
    if (!bbox) return;
    sctx.strokeStyle = color;
    sctx.lineWidth = 2;
    sctx.strokeRect(x + bbox.x0 * sx, y + bbox.y0 * sy, (bbox.w ?? bbox.x1 - bbox.x0 + 1) * sx, (bbox.h ?? bbox.y1 - bbox.y0 + 1) * sy);
    if (label) {
      sctx.fillStyle = color;
      sctx.fillText(label, x + bbox.x0 * sx + 3, y + bbox.y0 * sy + 12);
    }
  };
  box(page.window.aperturePage, '#22d3ee', 'window');
  box(page.window.glassPage, '#ff00d6', 'glass');
  box(page.prop.box, '#34d399', 'prop');
  box(page.figure.box, '#f4efe3', 'figure');
  sctx.strokeStyle = '#f5c542';
  sctx.beginPath();
  const floorYs = [page.prop.farFloorEdge?.y, page.figure.farFloorEdge?.y].filter((value) => Number.isFinite(value));
  for (const floorY of floorYs) {
    sctx.moveTo(x, y + floorY * sy);
    sctx.lineTo(x + CARD, y + floorY * sy);
  }
  sctx.stroke();
  sctx.fillStyle = '#9fb0c6';
  sctx.font = '11px Barlow';
  const lines = [
    page.window.delta ? `Fenster dL${page.window.delta.left} dT${page.window.delta.top} dR${page.window.delta.right} dB${page.window.delta.bottom} px · ${(page.window.coverage.share * 100).toFixed(0)} % · ${page.window.openingScale.anisotropy}:1` : 'Fenster: nicht gemessen',
    page.exterior.present ? `Außen ${(page.exterior.shareToExt * 100).toFixed(0)} % · Versatz ${page.exterior.shift.best.dx},${page.exterior.shift.best.dy}` : `Außen fehlt: ${page.exterior.missingId.split('/').pop()}`,
    page.prop.present ? `Prop ${page.prop.edgeToBasePx} px vor der Bodenkante` : `Prop fehlt: ${page.prop.placeholderId.split('/').pop()}`,
    `Figur oben verdeckt ${page.figure.occludedFromAbovePx} px · Überlappung ${page.figure.overlapWithPropPx} px · ${page.prop.present ? (page.figure.propInFront ? 'Prop vorn' : 'Figur vorn') : 'kein Prop'}`,
  ];
  lines.forEach((line, lineIndex) => sctx.fillText(line, x, y + cardHeight + 13 + lineIndex * 11));
}
sctx.fillStyle = '#6b7c92';
sctx.font = '10px Barlow';
sctx.fillText('Cyan = Fensterfläche der Raumplatte · Magenta = Glaskante der Öffnung · Grün = Prop · Weiß = Figur · Gelb = ferne Bodenkante', GAP, sheet.height - 6);
await sharp(sheet.toBuffer('image/png')).jpeg({ quality: JPEG_QUALITY, chromaSubsampling: '4:2:0', mozjpeg: true }).toFile(path.join(DOCS, 'contact-sheet.jpg'));

const coverage = await storeCoverage();
if (coverage.fetched) {
  console.log(`store coverage: ${coverage.files.ext} ext, ${coverage.files.room} room, ${coverage.files.opening} opening, ${coverage.files.prop} prop; places with all four: ${coverage.complete.join(', ') || 'none'}`);
} else {
  console.log(`store coverage: not fetched (${coverage.reason})`);
}

/** A short, generated report. The full numbers stay in out/store-pages/report.json. */
function markdown(entry) {
  const lines = [
    '# Store-Seiten — Messbericht',
    '',
    `Erzeugt von \`npm run store:pages\`. Volle Zahlen: \`out/store-pages/report.json\`.`,
    `Katalog: \`${entry.catalog.file}\` mit ${entry.catalog.assets} Assets. Seiten: ${entry.width} px breit.`,
    '',
    '## Was der Store heute liefert',
    '',
    `Store-Stand beim Lauf: ${entry.storeCoverage.fetched ? `${entry.storeCoverage.files.ext} Außenplatten, ${entry.storeCoverage.files.room} Räume, ${entry.storeCoverage.files.opening} Öffnungen, ${entry.storeCoverage.files.prop} Möbel. Orte mit allen vier Familien: ${entry.storeCoverage.complete.join(', ') || 'keine'}` : `nicht abrufbar (${entry.storeCoverage.reason})`}.`,
    '',
  ];
  if (entry.storeCoverage.fetched) {
    lines.push('| Raum | Außen | Raum | Öffnung | Möbel | komplett |', '|---|---:|---:|---:|---:|:--:|');
    const seen = new Set();
    for (const room of entry.storeCoverage.rooms) {
      const key = `${room.place}/${room.families.ext.length}${room.families.opening.length}${room.families.prop.length}`;
      if (seen.has(key)) continue;
      seen.add(key);
      lines.push(`| ${room.place} | ${room.families.ext.length} | ${room.families.room.length} | ${room.families.opening.length} | ${room.families.prop.length} | ${room.complete ? 'ja' : 'nein'} |`);
    }
    lines.push('');
  }
  for (const page of entry.pages) {
    lines.push(`## ${page.id} — ${page.place}`, '', `\`${page.file}\` · ${page.width}x${page.height} · sha256 \`${page.outputSha256.slice(0, 16)}…\``, '');
    lines.push('| Rolle | z | Store-Pfad | sha256 |', '|---|---:|---|---|');
    for (const layer of page.stack) lines.push(`| ${layer.role} | ${layer.z} | \`${layer.storePath}\` | \`${layer.sha256.slice(0, 12)}…\` |`);
    for (const missing of page.placeholders) lines.push(`| ${missing.role} | — | fehlt: \`${missing.id}\` (Platzhalter) | — |`);
    lines.push('', '| Messwert | Ergebnis |', '|---|---|');
    if (page.window.delta) {
      lines.push(`| Öffnung im Fenster | Kanten links ${page.window.delta.left} / oben ${page.window.delta.top} / rechts ${page.window.delta.right} / unten ${page.window.delta.bottom} px; Fläche ${(page.window.coverage.share * 100).toFixed(1)} %; Achsenverzerrung ${page.window.openingScale.anisotropy}:1 |`);
      lines.push(`| Rahmen am Seitenrand | links ${page.window.frameClipPx.left} / oben ${page.window.frameClipPx.top} / rechts ${page.window.frameClipPx.right} / unten ${page.window.frameClipPx.bottom} px abgeschnitten |`);
    }
    lines.push(page.exterior.present
      ? `| Außenplatte im Loch | ${(page.exterior.shareToExt * 100).toFixed(1)} % der ${page.exterior.pixels} Lochpixel näher an der Außenplatte als am Raum; bester Versatz ${page.exterior.shift.best.dx},${page.exterior.shift.best.dy} px (Fehler ${page.exterior.shift.best.error} gegen ${page.exterior.shift.zero.error} bei 0,0) |`
      : `| Außenplatte im Loch | fehlt: \`${page.exterior.missingId}\` — Platzhalter in ${(page.exterior.share * 100).toFixed(1)} % der Lochpixel |`);
    lines.push(page.prop.present
      ? `| Prop auf dem Boden | Unterkante Zeile ${page.prop.baseRow}, ferne Bodenkante ${page.prop.farFloorEdge.y}, ${page.prop.edgeToBasePx} px davor; ${page.prop.verdict} |`
      : `| Prop auf dem Boden | fehlt: \`${page.prop.placeholderId}\` — Platzhalter gezeichnet |`);
    lines.push(`| Figur verdeckt | ${page.figure.occludedFromAbovePx} px von oben verdeckt (Layer über z ${page.figure.z}: ${page.figure.layersAboveZ.length}); ${page.figure.overlapWithPropPx} px Überlappung mit dem Prop, ${page.figure.propInFront ? `Prop liegt vor der Figur (z ${page.figure.propZ} > ${page.figure.z})` : `Figur liegt vor dem Prop (z ${page.figure.z} > ${page.figure.propZ})`} |`);
    lines.push('');
  }
  return lines.join('\n');
}

const report = {
  format: 'agent-factory.store-pages/1',
  contract: CHAPTER.storePages.contract,
  catalog: { file: CHAPTER.store.catalog, assets: listCatalog().length },
  width: W,
  storeCoverage: coverage,
  pages,
  used: usedStoreAssets().map((entry) => ({ id: entry.id, family: entry.family, sha256: entry.sha256, ref: entry.ref })),
};
fs.writeFileSync(path.join(OUT, 'report.json'), `${JSON.stringify(report, null, 2)}\n`);
fs.writeFileSync(path.join(DOCS, 'report.md'), `${markdown(report)}\n`);
console.log(`STORE PAGES: ${pages.length} page(s), ${pages.reduce((sum, page) => sum + page.stack.length, 0)} store layers, ${pages.reduce((sum, page) => sum + page.placeholders.length, 0)} placeholder(s) -> ${path.relative(ROOT, OUT)}`);
console.log(`contact sheet: ${path.relative(ROOT, path.join(DOCS, 'contact-sheet.jpg'))}`);
