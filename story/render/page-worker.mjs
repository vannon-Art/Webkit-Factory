// One worker, one page at a time. The worker owns its own image cache, so pages
// render in parallel without sharing canvas state.
import { parentPort, workerData } from 'node:worker_threads';
import { loadChapterModule } from '../../scripts/chapter-modules.mjs';
import { resolvePicks } from './asset-picker.mjs';
import { separate } from './hitbox.mjs';

const { composePanel, layoutPanel, registerSpeakerStyle } = await loadChapterModule('composer');
const { compileStack } = await loadChapterModule('layerStack');
const { loadCatalog } = await loadChapterModule('storeResolve');

const { panels, width, speakers = {}, usage = {} } = workerData;
for (const [id, style] of Object.entries(speakers)) registerSpeakerStyle(id, style);
const catalog = loadCatalog().assets;

for (const panel of panels) {
  const started = performance.now();
  const { stack, receipts } = resolvePicks(panel.stack, catalog, usage);
  // Objects that stand on the same foot line may not collide. Their rects are
  // separated before the render, so a page that would overlap is repaired, not
  // rejected. The depth gate still judges the result.
  const standing = stack.filter((item) => item.rect && (item.role === 'figure' || item.role === 'prop'));
  const floors = new Map();
  for (const item of standing) {
    const key = Math.round((item.rect.y + item.rect.h) * 1000);
    if (!floors.has(key)) floors.set(key, []);
    floors.get(key).push(item);
  }
  const moves = [];
  for (const group of floors.values()) {
    if (group.length < 2) continue;
    const { placed, moves: groupMoves } = separate(
      group.map((item) => ({ id: item.id, box: { x: item.rect.x * width, y: item.rect.y * panel.height, w: item.rect.w * width, h: item.rect.h * panel.height } })),
      { bounds: { w: width, h: panel.height } },
    );
    for (const { id, box } of placed) {
      const item = group.find((entry) => entry.id === id);
      item.rect = { x: box.x / width, y: box.y / panel.height, w: box.w / width, h: box.h / panel.height };
    }
    for (const move of groupMoves) moves.push({ floor: group[0].rect.y + group[0].rect.h, ...move });
  }
  const { layers, used, warnings } = await compileStack(stack, { light: panel.light || null });
  const extra = (panel.layers || []).map((layer, i) => ({ id: layer.id || `extra-${i}`, ...layer }));
  // The plate paints its own window frame; the opening is the hole, not a second frame.
  const drawn = panel.holeOnly ? layers.filter((layer) => layer.type !== 'opening') : layers;
  const all = [...drawn, ...extra];
  const canvas = await composePanel({ ...panel, layers: all }, { width });
  // A printed sheet, not a render: a warm paper margin with a gradient at the
  // trim, so the edge reads as paper and not as a digital rectangle.
  const ctx = canvas.getContext('2d');
  const margin = 20;
  const gTop = ctx.createLinearGradient(0, 0, 0, margin);
  gTop.addColorStop(0, '#b8ad95');
  gTop.addColorStop(1, '#efe9dc');
  ctx.fillStyle = gTop;
  ctx.fillRect(0, 0, width, margin);
  const gBot = ctx.createLinearGradient(0, canvas.height - margin, 0, canvas.height);
  gBot.addColorStop(0, '#efe9dc');
  gBot.addColorStop(1, '#b8ad95');
  ctx.fillStyle = gBot;
  ctx.fillRect(0, canvas.height - margin, width, margin);
  const gLeft = ctx.createLinearGradient(0, 0, margin, 0); gLeft.addColorStop(0, '#b8ad95'); gLeft.addColorStop(1, '#efe9dc');
  ctx.fillStyle = gLeft; ctx.fillRect(0, margin, margin, canvas.height - margin * 2);
  const gRight = ctx.createLinearGradient(width - margin, 0, width, 0); gRight.addColorStop(0, '#efe9dc'); gRight.addColorStop(1, '#b8ad95');
  ctx.fillStyle = gRight; ctx.fillRect(width - margin, margin, margin, canvas.height - margin * 2);
  const layout = await layoutPanel({ ...panel, layers: all }, { width });
  // The worker returns the drawn page; the shader line runs on the main thread,
  // where libvips can work on all pages at once. Measured: one shader per
  // worker was 2.5x slower per page than the concurrent line.
  const png = canvas.toBuffer('image/png');
  parentPort.postMessage({
    id: panel.id,
    png,
    layout,
    warnings,
    picks: receipts,
    moves,
    stack: used.map((entry) => ({ role: entry.role, id: entry.id, z: entry.z, floor: entry.floor, storeId: entry.id })),
    ms: Math.round((performance.now() - started) * 10) / 10,
  });
}
parentPort.postMessage({ done: true });
