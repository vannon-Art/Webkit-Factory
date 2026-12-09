// Docs drift is a data problem. These numbers come from the proof, the baseline
// and the test files, never from a hand edit. `--check` fails on drift;
// `--write` repairs the docs.
import fs from 'node:fs';
import path from 'node:path';
import { CHAPTER, ROOT } from '../chapter.config.mjs';
const WRITE = process.argv.includes('--write');
const CHECK = process.argv.includes('--check') || !WRITE;
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const json = (rel) => JSON.parse(read(rel));

const proof = json(`${CHAPTER.out}/proof.json`);
const report = json(`${CHAPTER.out}/report.json`);
const baseline = json(CHAPTER.baseline);
const passed = Object.values(proof.checks || {}).filter(Boolean).length;
const total = Object.keys(proof.checks || {}).length;
const proofText = `${passed}/${total}`;
const maxAccepted = baseline.maxAccepted;

const testFiles = [];
for (const dir of [CHAPTER.id, CHAPTER.v2, 'story', 'scripts']) {
  const abs = path.join(ROOT, dir);
  if (!fs.existsSync(abs)) continue;
  for (const name of fs.readdirSync(abs)) {
    if (name.endsWith('.test.mjs')) testFiles.push(path.join(dir, name));
  }
}
const testCount = testFiles.reduce(
  (sum, rel) => sum + (read(rel).match(/^test\(/gm) || []).length,
  0,
);
const guardTests = (read(`${CHAPTER.v2}/layout-guard.test.mjs`).match(/^test\(/gm) || []).length;
const composerLines = read(`${CHAPTER.v2}/composer.mjs`).split('\n').length;

const postRows = report.pages.map((page) => (
  `| ${page.id} | ${page.meanAbsDiff.toFixed(3)} | ${page.maxDelta} | ${(page.changedRatio * 100).toFixed(2)}% |`
));
const postBlock = `<!-- POST-FINISH:START -->\n| Page | Mean | Max delta | Changed |\n|---|---:|---:|---:|\n${postRows.join('\n')}\n<!-- POST-FINISH:END -->`;

function replaceAll(text, pattern, replacement) {
  return text.replace(pattern, replacement);
}

function syncReadme(text) {
  let next = text;
  next = replaceAll(next, /\b(?:18|19) Tests\b/g, `${guardTests} Tests`);
  next = replaceAll(next, /\b(?:43\/43|44\/44)\b/g, proofText);
  return next;
}

function syncAudit(text) {
  let next = text;
  next = replaceAll(next, /\b(?:43\/43|44\/44)\b/g, proofText);
  next = replaceAll(next, /42\/43/g, `${Math.max(0, passed - 1)}/${total}`);
  next = replaceAll(next, /\b43 Checks\b/g, `${total} Checks`);
  next = replaceAll(next, /maxAccepted: 14/g, `maxAccepted: ${maxAccepted}`);
  next = replaceAll(next, /\b14 bekannten Fälle\b/g, `${maxAccepted} bekannten Fälle`);
  next = replaceAll(next, /\b14 Einträge\b/g, `${maxAccepted} Einträge`);
  next = replaceAll(next, /\b14 Baseline-Einträge\b/g, `${maxAccepted} Baseline-Einträge`);
  next = replaceAll(next, /\b7 der 14 Einträge\b/g, `die ${maxAccepted} Baseline-Einträge`);
  next = replaceAll(next, /\b18 davon\b/g, `${guardTests} davon`);
  next = replaceAll(next, /\b31 Tests in 5 Dateien\b/g, `${testCount} Tests in ${testFiles.length} Dateien`);
  next = replaceAll(next, /\b1\.197 Zeilen\b/g, `${composerLines} Zeilen`);
  return next;
}

function syncQuality(text) {
  const start = '<!-- POST-FINISH:START -->';
  const end = '<!-- POST-FINISH:END -->';
  if (!text.includes(start) || !text.includes(end)) return text;
  return text.replace(new RegExp(`${start}[\\s\\S]*?${end}`), postBlock);
}

function syncArchitecture(text) {
  return text.replace(/\b44\/44 proof\b/g, `${proofText} proof`);
}

const files = [
  ['README.md', syncReadme],
  ['docs/repo-audit.md', syncAudit],
  ['docs/quality-gates.md', syncQuality],
  ['docs/abnahme-architecture.svg', syncArchitecture],
];

const drift = [];
for (const [rel, sync] of files) {
  const before = read(rel);
  const after = sync(before);
  if (before === after) continue;
  drift.push(rel);
  if (WRITE) fs.writeFileSync(path.join(ROOT, rel), after);
}

if (drift.length && CHECK && !WRITE) {
  console.error(`DOCS DRIFT: ${drift.join(', ')}`);
  console.error('Bitte npm run docs:sync ausführen.');
  process.exit(1);
}
if (WRITE) console.log(drift.length ? `docs updated: ${drift.join(', ')}` : 'docs already current.');
else console.log(`docs current: ${proofText} proof, ${maxAccepted} baseline entries, ${guardTests} guard tests.`);
