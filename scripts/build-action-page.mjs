#!/usr/bin/env node
// Render real 1080x1600 pages from action layouts: store plates, the store
// cutouts at the slot geometry, and the speech bubble inside the area the
// layout reserves. The sheet proves the markers; this proves the page.
//
//   node scripts/build-action-page.mjs                  both pages + contact sheet
//   node scripts/build-action-page.mjs act-three-prong  one page
//
// Every store id resolves through chapter01/v2/store-catalog.json and is
// sha256-checked on download. No image is generated and nothing is written to
// the store. Output: out/pages/ (gitignored).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ROOT, abs } from '../chapter.config.mjs';
import { loadChapterModule } from './chapter-modules.mjs';

const { ACTION_LAYOUTS } = await loadChapterModule('actionLayouts');
const { placeSlot } = await loadChapterModule('slotFit');
const { alphaProfile } = await loadChapterModule('slotAlpha');
const { composePanel, layoutPanel } = await loadChapterModule('composer');
const { resolveAsset } = await loadChapterModule('storeResolve');
const { bubbleHits } = await loadChapterModule('bubble');

const require = createRequire(import.meta.url);
const { createCanvas, loadImage } = require('@napi-rs/canvas');

const WIDTH = 1080;
const HEIGHT = 1600;
const OUT = abs('out/pages');

// Text is page content, not layout data. The layout says where a bubble may
// sit; the scene says what it says.
const PAGES = [
  {
    layout: 'act-triptych-clash',
    plate: { store: 'proto/proto-bg-workshop-wide.jpg', focus: [0.5, 0.42], zoom: 1.08 },
    dialogue: [{ speaker: 'lhytaria', text: 'Der Aufzug fährt ohne dich.' }],
    camera: { mode: 'low', strength: 0.34, band: 0.1 },
  },
  {
    layout: 'act-two-shot-standoff',
    plate: { store: 'backgrounds/room-corridor-lobby-night.jpg', focus: [0.5, 0.45], zoom: 1.05 },
    dialogue: [{ speaker: 'lillith', text: 'Zwei Schritte zurück. Dann reden wir.' }],
    camera: { mode: 'side', strength: 0.3, side: 'left' },
  },
];

const wanted = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
const selected = PAGES.filter((page) => !wanted.length || wanted.includes(page.layout));

function bgLayer(id, plate, focus, zoom) {
  return { id: `${id}-bg`, type: 'image', src: plate.relative, rect: { x: 0, y: 0, w: 1, h: 1 }, focus, zoom, z: -100 };
}

// The cutout layer rect is expressed in cell-fraction coordinates, but its size
// comes from the checked alpha box: `cutoutBox` fits the full PNG into the rect
// and anchors it bottom, so a rect built from the full image reproduces the
// alpha box pixel for pixel.
function cutoutRect(profile, slot, cell) {
  const placed = placeSlot(profile, slot, cell);
  const scale = placed.h / profile.bbox.h;
  const full = {
    x: placed.x - profile.bbox.x * scale,
    y: placed.y - profile.bbox.y * scale,
    w: profile.width * scale,
    h: profile.height * scale,
  };
  const cellPx = { x: cell.x * WIDTH, y: cell.y * HEIGHT, w: cell.w * WIDTH, h: cell.h * HEIGHT };
  return {
    x: (full.x - cellPx.x) / cellPx.w,
    y: (full.y - cellPx.y) / cellPx.h,
    w: full.w / cellPx.w,
    h: full.h / cellPx.h,
  };
}

async function cutoutLayer(layout, slot, cell) {
  const profile = await alphaProfile(slot.storeId);
  const asset = await resolveAsset(slot.storeId);
  return {
    id: `${layout.id}-${slot.id}`,
    type: 'cutout',
    src: asset.relative,
    rect: cutoutRect(profile, slot, cell),
    anchor: 'bottom',
    mirror: slot.mirror,
    // Raw store alpha: the checked alpha box stays the drawn alpha box.
    matteFinish: false,
    z: slot.z,
  };
}

async function pageFor(spec) {
  const layout = ACTION_LAYOUTS.find((entry) => entry.id === spec.layout);
  if (!layout) throw new Error(`build-action-page: unbekanntes Layout ${spec.layout}`);
  const plate = await resolveAsset(spec.plate.store);
  const bubble = layout.action.bubble;
  if (!bubble) throw new Error(`build-action-page: ${layout.id} reserviert keine Sprechblase`);

  const cells = layout.cells.map((cell, index) => {
    const slots = layout.action.slots.filter((slot) => slot.cell === index).sort((a, b) => a.z - b.z);
    return { index, cell, slots };
  });
  const panels = [];
  for (const { index, cell, slots } of cells) {
    const layers = [
      bgLayer(layout.id, plate, spec.plate.focus, spec.plate.zoom),
      { id: 'camera', type: 'camera', ...spec.camera, color: '#02070d', lineColor: '#38bdf8', z: -80 },
      { id: 'glow', type: 'glow', x: 0.5, y: 0.32, radius: 0.5, color: '#38bdf8', alpha: 0.14, z: -60 },
    ];
    for (const slot of slots) layers.push(await cutoutLayer(layout, slot, cell));
    layers.push(
      { id: 'vignette', type: 'vignette', strength: 0.34, z: 40 },
      { id: 'grain', type: 'grain', strength: 0.1, seed: `${layout.id}-${index}`, z: 50 },
    );
    const panel = { id: `${layout.id}-${index}`, rect: cell, height: Math.round(cell.h * HEIGHT), layers };
    if (bubble.cell === index) {
      // The reserved area comes from the layout, never from a constant.
      panel.bubble = { x: bubble.x, y: bubble.y, w: bubble.w, h: bubble.h };
      panel.dialogue = spec.dialogue;
    }
    panels.push(panel);
  }

  const page = { id: layout.id, height: HEIGHT, layoutKind: 'strip', cells: panels };
  const canvas = await composePanel(page, { width: WIDTH });
  fs.mkdirSync(OUT, { recursive: true });
  const file = path.join(OUT, `${layout.id}-${WIDTH}x${HEIGHT}.png`);
  fs.writeFileSync(file, await canvas.encode('png'));

  // Measure what was drawn: the recorder uses the same placement code as the
  // renderer, so these boxes are the pixels, not a second opinion.
  const record = await layoutPanel(page, { width: WIDTH });
  const bubbles = record.text.filter((entry) => entry.kind === 'dialogue');
  if (bubbles.length !== spec.dialogue.length) {
    throw new Error(`${layout.id}: ${bubbles.length} Blasen gezeichnet, ${spec.dialogue.length} erwartet`);
  }
  const figures = [];
  for (const slot of layout.action.slots) {
    const profile = await alphaProfile(slot.storeId);
    const rect = placeSlot(profile, slot, layout.cells[slot.cell]);
    figures.push({ id: slot.id, character: slot.character, rect });
  }
  const overlaps = [];
  for (const bubbleBox of bubbles) {
    const hits = bubbleHits(bubbleBox.box, figures);
    if (hits.length) {
      throw new Error(`${layout.id}: Blase verdeckt ${hits.map((hit) => `${hit.character || hit.id} (${hit.id})`).join(', ')} — Lage ${bubbleBox.box.x},${bubbleBox.box.y} ${bubbleBox.box.w}x${bubbleBox.box.h}`);
    }
    const reserve = bubbleBox.reserve;
    if (!reserve || bubbleBox.box.x < reserve.x - 0.5 || bubbleBox.box.y < reserve.y - 0.5 ||
      bubbleBox.box.x + bubbleBox.box.w > reserve.x + reserve.w + 0.5 ||
      bubbleBox.box.y + bubbleBox.box.h > reserve.y + reserve.h + 0.5) {
      throw new Error(`${layout.id}: Blase ${bubbleBox.box.x},${bubbleBox.box.y} ${bubbleBox.box.w}x${bubbleBox.box.h} verlässt die Reserve ${JSON.stringify(reserve)}`);
    }
  }
  return {
    layout: layout.id,
    name: layout.name,
    file,
    width: WIDTH,
    height: HEIGHT,
    plate: plate.id,
    plateSource: `${plate.width}x${plate.height}`,
    figures: layout.action.slots.length,
    bleed: layout.action.slots.filter((slot) => slot.bleed).map((slot) => `${slot.id}:${slot.bleed}`),
    bubbles: bubbles.map((entry, index) => ({
      speaker: spec.dialogue[index].speaker,
      box: entry.box,
      reserve: entry.reserve,
      lines: entry.lines,
      size: entry.size,
    })),
    overlap: [],
  };
}

async function drawSheet(results) {
  if (!results.length) return null;
  const gap = 40;
  const pad = 28;
  const labelH = 190;
  const width = pad * 2 + results.length * WIDTH + (results.length - 1) * gap;
  const height = pad * 2 + HEIGHT + labelH;
  const sheet = createCanvas(width, height);
  const ctx = sheet.getContext('2d');
  ctx.fillStyle = '#05080f';
  ctx.fillRect(0, 0, width, height);
  let x = pad;
  for (const result of results) {
    const image = await loadImage(result.file);
    ctx.drawImage(image, x, pad, WIDTH, HEIGHT);
    ctx.strokeStyle = 'rgba(148,163,184,0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, pad + 0.5, WIDTH - 1, HEIGHT - 1);
    const bubble = result.bubbles[0];
    const box = bubble.box;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f4efe3';
    ctx.font = '30px BarlowSemi';
    ctx.fillText(`${result.layout} — ${result.name}`, x, pad + HEIGHT + 44);
    ctx.font = '20px Barlow';
    ctx.fillStyle = '#9fb2c6';
    const lines = [
      `Blase ${box.w}x${box.h} px bei ${box.x},${box.y} · Reserve ${Math.round(bubble.reserve.w)}x${Math.round(bubble.reserve.h)} · ${bubble.lines} Zeile(n) ${bubble.size}px`,
      `Sprecher ${bubble.speaker} · Figuren ${result.figures} · Pop-out ${result.bleed.join(', ') || 'keine'}`,
      `Platte ${result.plate} (${result.plateSource}) · Figur-Overlap: keine`,
    ];
    lines.forEach((text, index) => ctx.fillText(text, x, pad + HEIGHT + 78 + index * 28));
    x += WIDTH + gap;
  }
  const file = path.join(OUT, 'contact-sheet.jpg');
  fs.writeFileSync(file, await sheet.encode('jpeg', 90));
  return { file, width, height };
}

const results = [];
for (const spec of selected) results.push(await pageFor(spec));

for (const result of results) {
  const bubble = result.bubbles[0];
  console.log(`page: ${path.relative(ROOT, result.file)} (${result.width}x${result.height}, ${result.layout}, ${result.figures} Figuren, Pop-out ${result.bleed.join(', ') || 'keine'})`);
  console.log(`  Blase: ${bubble.box.w}x${bubble.box.h} px bei ${bubble.box.x},${bubble.box.y}; Reserve ${Math.round(bubble.reserve.w)}x${Math.round(bubble.reserve.h)}; ${bubble.lines} Zeile(n) ${bubble.size}px; Figur-Overlap: keine`);
  console.log(`  Platte: ${result.plate} (${result.plateSource}, Store-ID)`);
}

const sheet = await drawSheet(results);
if (sheet) console.log(`contact sheet: ${path.relative(ROOT, sheet.file)} (${sheet.width}x${sheet.height})`);
fs.writeFileSync(path.join(OUT, 'report.json'), `${JSON.stringify({ pages: results.map(({ file, ...rest }) => ({ file: path.relative(ROOT, file), ...rest })) }, null, 2)}\n`);
