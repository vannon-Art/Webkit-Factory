#!/usr/bin/env node
// Standalone layout gate. Reads the geometry the build wrote into
// the chapter out report, judges it against the chapter baseline
// and fails on any finding that is not accepted with a reason.
//
//   node scripts/layout-check.mjs            report
//   node scripts/layout-check.mjs --check    exit 1 on new, stale or broken entries
//   node scripts/layout-check.mjs --json     print the findings as JSON
import fs from 'node:fs';
import path from 'node:path';
import { CHAPTER, abs } from '../chapter.config.mjs';
import { loadChapterModule } from './chapter-modules.mjs';

const { guardLayout } = await loadChapterModule('layoutGuard');
const REPORT = path.join(abs(CHAPTER.out), 'report.json');
const BASELINE = abs(CHAPTER.baseline);

if (!fs.existsSync(REPORT)) {
  console.error(`layout-check: ${CHAPTER.out}/report.json fehlt. Erst \`npm run abnahme\`.`);
  process.exit(2);
}
const report = JSON.parse(fs.readFileSync(REPORT, 'utf8'));
if (!Array.isArray(report.pages) || report.pages.length === 0) {
  console.error('layout-check: report.pages ist leer. Ein Gate ohne Seiten ist kein Gate.');
  process.exit(2);
}
const baseline = fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, 'utf8')) : null;
const result = guardLayout({ pages: report.pages || [], baseline });

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(result, null, 2));
} else {
  const { summary } = result;
  console.log(`LAYOUT ${summary.pages} Seiten · ${summary.findings} Findings · ${summary.accepted} akzeptiert · ${summary.fresh} neu · ${summary.stale} veraltet`);
  for (const [rule, count] of Object.entries(summary.byRule)) console.log(`  ${String(count).padStart(2)}  ${rule}`);
  if (summary.maxAccepted !== null) console.log(`  ceiling: ${summary.accepted}/${summary.maxAccepted} akzeptiert`);
  for (const [cause, count] of Object.entries(summary.causes)) console.log(`  ${String(count).padStart(2)}  Ursache: ${cause}`);
  if (result.fresh.length) {
    console.log('\nNEU (nicht im Baseline, Build blockiert):');
    for (const finding of result.fresh) console.log(`  ${finding.id}  ${finding.detail}`);
  }
  if (result.stale.length) {
    console.log('\nVERALTET (im Baseline, aber nicht mehr vorhanden — Eintrag löschen):');
    for (const id of result.stale) console.log(`  ${id}`);
  }
  if (result.errors.length) {
    console.log('\nBASELINE FEHLER:');
    for (const error of result.errors) console.log(`  ${error}`);
  }
  if (!baseline) console.log(`\nHinweis: ${CHAPTER.baseline} fehlt, jedes Finding ist neu.`);
}

if (process.argv.includes('--check') && !result.ok) {
  console.error('LAYOUT FAIL');
  process.exit(1);
}
if (process.argv.includes('--check')) console.log('LAYOUT PASS');
