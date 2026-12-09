#!/usr/bin/env node
// Compile the storyboard (chapter01/v2/story-abnahme01.mjs) into the three
// scene contracts. The contracts are generated: edit the story, not the JSON.
//
//   node scripts/build-scenes.mjs           write the contracts
//   node scripts/build-scenes.mjs --check   fail when disk and story differ
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scenes } from '../chapter01/v2/story-abnahme01.mjs';
import { dressPanel } from '../chapter01/v2/page-dressing.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILES = {
  artwork: 'chapter01/v2/scene-abnahme-artwork.json',
  action: 'chapter01/v2/scene-abnahme-action.json',
  dialogue: 'chapter01/v2/scene-abnahme-dialogue.json',
};
const CHECK = process.argv.includes('--check');

// The layout library's overlay and shade become real layers here, once, so the
// renderer, the usage counter and the guard read the same contract.
const compiled = Object.fromEntries(
  Object.entries(scenes).map(([key, scene]) => [key, { ...scene, panels: scene.panels.map(dressPanel) }]),
);

const problems = [];
for (const [key, rel] of Object.entries(FILES)) {
  const scene = compiled[key];
  if (!scene?.panels?.length) problems.push(`${rel}: keine Panels in der Story`);
  for (const panel of scene.panels || []) {
    if (!Number.isFinite(panel.height)) problems.push(`${panel.id}: height fehlt`);
    // The compiler, not the page, must inject the dressing: a page that
    // declares an overlay without a silhouette layer is a broken contract.
    if (panel.overlay) {
      const dressed = (panel.cells || []).some((cell) =>
        (cell.layers || []).some((layer) => layer.type === 'silhouette'));
      if (!dressed) problems.push(`${panel.id}: overlay ${panel.overlay} ohne silhouette-Layer`);
    }
    for (const [index, cell] of (panel.cells || []).entries()) {
      const { x, y, w, h } = cell.rect || {};
      if (![x, y, w, h].every(Number.isFinite)) problems.push(`${panel.id} cell ${index + 1}: rect unvollständig`);
      else if (x < 0 || y < 0 || x + w > 1.0001 || y + h > 1.0001) problems.push(`${panel.id} cell ${index + 1}: rect verlässt die Seite`);
      if (!cell.layers?.length) problems.push(`${panel.id} cell ${index + 1}: keine Layer`);
      for (const layer of cell.layers || []) {
        if (layer.type === 'cutout' && !layer.src) problems.push(`${panel.id} cell ${index + 1}: cutout ohne src`);
        if (layer.type === 'image' && !layer.src) problems.push(`${panel.id} cell ${index + 1}: image ohne src`);
      }
    }
  }
}
if (problems.length) {
  console.error('SCENES FAIL');
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}

let drift = 0;
for (const [key, rel] of Object.entries(FILES)) {
  const target = path.join(ROOT, rel);
  const next = `${JSON.stringify(compiled[key], null, 2)}\n`;
  const current = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : '';
  if (current === next) continue;
  drift += 1;
  if (CHECK) {
    console.error(`drift: ${rel} weicht von der Story ab`);
    continue;
  }
  fs.writeFileSync(target, next);
  console.log(`wrote ${rel}`);
}

if (CHECK) {
  if (drift) {
    console.error('SCENES FAIL: Story und Contracts sind nicht synchron (npm run scenes:build)');
    process.exit(1);
  }
  console.log('SCENES PASS: Contracts = Story');
} else {
  console.log(`scenes: ${Object.keys(FILES).length} contracts, ${Object.values(scenes).reduce((n, scene) => n + scene.panels.length, 0)} pages`);
}
