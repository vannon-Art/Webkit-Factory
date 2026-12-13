#!/usr/bin/env node
// Depth gate over every stack page.
//
//   node scripts/depth-gate.mjs
//
// For each panel it compiles the stack, records the geometry with the same
// code the renderer uses, and judges the record:
//   - an object that stands nearer (lower foot line) must be painted later;
//     a pair on the same foot line that overlaps is refused, not guessed;
//   - every object standing on the visible floor must carry a contact shadow
//     that sits on its own foot line.
// Exit 0 only when every page is clean. Runs in `npm run verify`.
import fs from 'node:fs';
import { CHAPTER, ROOT, abs } from '../chapter.config.mjs';
import { loadChapterModule } from './chapter-modules.mjs';

const { compileStack } = await loadChapterModule('layerStack');
const { layoutPanel } = await loadChapterModule('composer');
const { guardDepth } = await loadChapterModule('depthGate');

const CONTRACTS = [
  CHAPTER.storeProof.contract,
  CHAPTER.storePages.contract,
  'chapter01/v2/scene-depth-proof.json',
];

const failures = [];
const rows = [];
for (const rel of CONTRACTS) {
  if (!fs.existsSync(abs(rel))) continue;
  const contract = JSON.parse(fs.readFileSync(abs(rel), 'utf8'));
  const width = contract.width || 1080;
  for (const panel of contract.panels || []) {
    if (!panel.stack?.length) continue;
    const label = `${panel.id} (${rel.split('/').pop().replace('.json', '')})`;
    let layers;
    try {
      ({ layers } = await compileStack(panel.stack, { light: panel.light || null }));
    } catch (error) {
      failures.push(`${label}: ${error.message}`);
      continue;
    }
    const record = await layoutPanel({ ...panel, layers }, { width });
    const verdict = guardDepth({ page: { id: panel.id, width, height: record.height }, depth: record.depth });
    for (const item of verdict.standing) {
      rows.push({ page: panel.id, ...item });
    }
    if (!verdict.ok) {
      for (const finding of verdict.findings) failures.push(`${label}: ${finding.rule} ${finding.id} — ${finding.detail}`);
    }
    console.log(`${label}: ${verdict.standing.length} stehende Objekte, ${verdict.findings.length} Befund(e)`);
  }
}

const header = ['Seite', 'Objekt', 'Rolle', 'Fusslinie px', 'z', 'Schatten'];
const widths = [24, 26, 8, 13, 7, 8];
const line = (cells) => cells.map((cell, index) => String(cell).padEnd(widths[index])).join(' ');
console.log('');
console.log(line(header));
console.log(line(widths.map((w) => '-'.repeat(w))));
for (const row of rows) {
  console.log(line([row.page, row.id, row.role, row.floorY, row.z, row.shadow || '—']));
}

if (failures.length) {
  console.error('');
  console.error('DEPTH GATE FAIL');
  for (const failure of failures) console.error(`  ${failure}`);
  console.error(`${failures.length} Befund(e). Eine falsche Tiefe oder ein fehlender Kontaktschatten ist ein Fehlschlag, kein Hinweis.`);
  process.exit(1);
}
console.log('');
console.log(`DEPTH GATE PASS: ${rows.length} stehende Objekte in ${new Set(rows.map((row) => row.page)).size} Seite(n), Reihenfolge aus der Fusslinie, jeder Schatten auf seiner Fusslinie.`);
void ROOT;
