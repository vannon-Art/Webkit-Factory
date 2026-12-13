#!/usr/bin/env node
// Judges the 20 action layouts against the five hard placement rules, using the
// real alpha channel of every cutout. Writes the result as JSON to out/ and as
// a tracked table to docs/action-layout-pruefung.md, so the sheet and the proof
// cannot drift apart.
//
//   node scripts/action-layouts-report.mjs            print + write JSON + doc
//   node scripts/action-layouts-report.mjs --check    exit 1 on a broken rule
//   node scripts/action-layouts-report.mjs --write    refresh the tracked doc
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, CHAPTER } from '../chapter.config.mjs';
import { loadChapterModule } from './chapter-modules.mjs';

const { ACTION_LAYOUTS, ACTION_TECHNIQUES } = await loadChapterModule('actionLayouts');
const { checkActionLayout } = await loadChapterModule('slotFit');
const { profilesFor } = await loadChapterModule('slotAlpha');

const DOC = path.join(ROOT, 'docs/action-layout-pruefung.md');
const OUT = path.join(ROOT, 'out/layouts/action-checks.json');
const CHECK = process.argv.includes('--check');
const WRITE = process.argv.includes('--write');

const profiles = await profilesFor(ACTION_LAYOUTS);
const results = ACTION_LAYOUTS.map((layout) => checkActionLayout(layout, profiles));
const techniqueById = new Map(ACTION_TECHNIQUES.map((entry) => [entry.id, entry]));

const mark = (ok) => (ok ? 'PASS' : 'FAIL');
const table = [
  '| Layout | Figuren | Framing | Winkel | Slots | 1 Ein-Kante | 2 Reihenfolge | 3 Hände | 4 Kopffreiheit | 5 Blase |',
  '|---|---:|---|---|---:|---|---|---|---|---|',
  ...results.map((result) => {
    const layout = ACTION_LAYOUTS.find((entry) => entry.id === result.id);
    const rule = (id) => mark(result.rules.find((entry) => entry.id === id).ok);
    return `| \`${result.id}\` | ${layout.action.figures} | ${layout.action.framing} | ${layout.action.angle} | ${layout.action.slots.length} | ${rule('single-bleed')} | ${rule('overlap-order')} | ${rule('hands-visible')} | ${rule('headroom-4pct')} | ${rule('bubble-clear')} |`;
  }),
];

const detailLines = [];
for (const result of results) {
  const layout = ACTION_LAYOUTS.find((entry) => entry.id === result.id);
  detailLines.push(`### \`${result.id}\` — ${layout.name}`, '');
  if (layout.action.situation) detailLines.push(`> ${layout.action.situation}`, '');
  detailLines.push(`Technik ${layout.action.technique} (${techniqueById.get(layout.action.technique).source}).`, '');
  for (const rule of result.rules) detailLines.push(`- **${rule.id}**: ${mark(rule.ok)} — ${rule.detail}`);
  detailLines.push('');
}

const doc = [
  '# Action-Layouts — maschinelle Prüfung',
  '',
  'Erzeugt von `npm run layouts:slots -- --write` aus `chapter01/v2/action-layouts.mjs`.',
  'Die Silhouetten kommen aus dem echten Alpha-Kanal der Cutouts im Store',
  '`vannon-Art/factory-assets`; `chapter01/v2/store-alpha.json` hält Store-Pfad,',
  'sha256 und Alpha-Maske je Datei, die Regeln prüft `chapter01/v2/slot-fit.mjs`.',
  '',
  '## Ergebnis pro Layout',
  '',
  ...table,
  '',
  `Gesamt: ${results.filter((result) => result.ok).length}/${results.length} Layouts bestehen alle fünf Regeln.`,
  '',
  '## Details',
  '',
  ...detailLines,
].join('\n');

const json = {
  format: 'agent-factory.action-layouts/1',
  chapter: CHAPTER.id,
  rules: ['single-bleed', 'overlap-order', 'hands-visible', 'headroom-4pct', 'bubble-clear'],
  pass: results.filter((result) => result.ok).length,
  total: results.length,
  results,
};

if (!CHECK && !WRITE) fs.mkdirSync(path.dirname(OUT), { recursive: true });
if (!CHECK && !WRITE) fs.writeFileSync(OUT, `${JSON.stringify(json, null, 2)}\n`);

console.log(table.join('\n'));
console.log(`\n${json.pass}/${json.total} Layouts bestehen alle fünf Regeln.`);

let failed = false;
for (const result of results) {
  if (result.ok) continue;
  failed = true;
  console.error(`\nFAIL ${result.id}`);
  for (const rule of result.rules.filter((entry) => !entry.ok)) {
    console.error(`  ${rule.id}: ${rule.detail}`);
  }
}

if (WRITE) {
  fs.writeFileSync(DOC, `${doc}\n`);
  console.log(`\ngeschrieben: ${path.relative(ROOT, DOC)}`);
} else if (CHECK) {
  const current = fs.existsSync(DOC) ? fs.readFileSync(DOC, 'utf8') : null;
  if (current !== `${doc}\n`) {
    console.error(`\nPRUEFUNG FAIL: docs/action-layout-pruefung.md ist nicht der aktuelle Stand (npm run layouts:slots -- --write)`);
    failed = true;
  }
  if (failed) process.exit(1);
  console.log('LAYOUTS SLOTS PASS');
}
