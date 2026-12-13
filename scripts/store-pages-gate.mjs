#!/usr/bin/env node
// Standalone gate for the store pages run. It reads the report that
// `npm run store:pages` wrote, measures four things and fails on every finding
// the baseline does not accept:
//
//   anisotropy        the opening is stretched: scaleX / scaleY > 1.10
//   frame-clip        the opening frame is cut by the page edge: more than 8 px
//   exterior-missing  the outer plate behind the opening is not there
//   exterior-hidden   the outer plate is there but does not show (share < 0.50)
//   placeholder       a role drew a marked placeholder instead of an asset
//
//   node scripts/store-pages-gate.mjs           report and judge
//   node scripts/store-pages-gate.mjs --check   exit 1 on a new, stale or broken entry
//   node scripts/store-pages-gate.mjs --json    print the findings as JSON
//
// A baseline entry accepts findings per page and per rule, with a count. A
// numeric rule also carries a ceiling in `max`: a worse value than the
// documented one is new, even on an accepted page. A new page, a new rule or
// one more placeholder is red. An entry that no longer has a finding is stale
// and also red: the baseline only goes down.
import fs from 'node:fs';
import path from 'node:path';
import { CHAPTER, abs } from '../chapter.config.mjs';

export const GATE_FORMAT = 'agent-factory.store-pages-gate/1';
export const LIMITS = Object.freeze({
  anisotropy: 1.1,
  frameClipPx: 8,
  exteriorShare: 0.5,
});

const REPORT = path.join(abs(CHAPTER.storePages.out), 'report.json');
const BASELINE = abs(CHAPTER.storePages.baseline);

function findingsFor(page) {
  const findings = [];
  const id = page?.id ?? 'ohne-id';
  const window = page?.window ?? {};
  const anisotropy = window.openingScale?.anisotropy ?? window.glassPage?.anisotropy;
  if (Number.isFinite(anisotropy) && anisotropy > LIMITS.anisotropy) {
    findings.push({
      id: `anisotropy:${id}:opening`,
      rule: 'anisotropy',
      page: id,
      value: anisotropy,
      detail: `Öffnung ${anisotropy} > ${LIMITS.anisotropy}`,
    });
  }
  for (const [side, px] of Object.entries(window.frameClipPx ?? {})) {
    if (!Number.isFinite(px) || px <= LIMITS.frameClipPx) continue;
    findings.push({
      id: `frame-clip:${id}:${side}`,
      rule: 'frame-clip',
      page: id,
      value: px,
      detail: `Rahmen ${side} ${px} px > ${LIMITS.frameClipPx} px`,
    });
  }
  const exterior = page?.exterior ?? {};
  if (exterior.present === false) {
    const missing = exterior.missingId ?? 'unbekannt';
    findings.push({
      id: `exterior-missing:${id}:${missing}`,
      rule: 'exterior-missing',
      page: id,
      detail: `Außenplatte fehlt: ${missing}`,
    });
  } else if (Number.isFinite(exterior.share) && exterior.share < LIMITS.exteriorShare) {
    findings.push({
      id: `exterior-hidden:${id}`,
      rule: 'exterior-hidden',
      page: id,
      value: exterior.share,
      detail: `Außenplatte sichtbar ${exterior.share} < ${LIMITS.exteriorShare}`,
    });
  }
  for (const placeholder of page?.placeholders ?? []) {
    const what = placeholder?.id ?? 'unbekannt';
    findings.push({
      id: `placeholder:${id}:${what}`,
      rule: 'placeholder',
      page: id,
      detail: `${placeholder?.role ?? 'Rolle'}: ${what}`,
    });
  }
  return findings;
}

export function collectFindings(report) {
  const pages = Array.isArray(report?.pages) ? report.pages : [];
  return { pages, findings: pages.flatMap(findingsFor) };
}

export function judge(findings, baseline) {
  const errors = [];
  const accepted = Array.isArray(baseline?.accepted) ? baseline.accepted : [];
  if (baseline && !Number.isInteger(baseline.maxAccepted)) errors.push('baseline.maxAccepted fehlt');
  else if (baseline && accepted.length > baseline.maxAccepted) {
    errors.push(`baseline: ${accepted.length} Einträge > maxAccepted ${baseline.maxAccepted} (Decke nur nach unten)`);
  }
  for (const entry of accepted) {
    if (!entry?.page || typeof entry.page !== 'string') errors.push('baseline: Eintrag ohne page');
    if (!entry?.expires || !/^\d{4}-\d{2}-\d{2}$/.test(entry.expires)) errors.push(`baseline: ${entry?.page}: expires fehlt`);
    if (!entry?.reason) errors.push(`baseline: ${entry?.page}: reason fehlt`);
    if (!entry?.rules || typeof entry.rules !== 'object') errors.push(`baseline: ${entry?.page}: rules fehlt`);
  }
  const budget = new Map();
  const ceilings = new Map();
  for (const entry of accepted) {
    for (const [rule, count] of Object.entries(entry.rules ?? {})) {
      const key = `${entry.page}|${rule}`;
      budget.set(key, (budget.get(key) ?? 0) + (Number(count) || 0));
    }
    for (const [rule, max] of Object.entries(entry.max ?? {})) {
      if (!Number.isFinite(max)) errors.push(`baseline: ${entry.page}: max.${rule} ist keine Zahl`);
      ceilings.set(`${entry.page}|${rule}`, max);
    }
  }
  const allowed = [];
  const fresh = [];
  for (const finding of findings) {
    const key = `${finding.page}|${finding.rule}`;
    const left = budget.get(key) ?? 0;
    const ceiling = ceilings.get(key);
    // A numeric finding must stay at or below the documented value. A count
    // alone would accept a worse number on an accepted page.
    const withinCeiling = ceiling === undefined || !Number.isFinite(finding.value) || finding.value <= ceiling;
    // A slot is spent as soon as a finding of that page and rule exists, also
    // when its number got worse. Otherwise the reported "stale" entry would
    // hide the real cause.
    if (left > 0) budget.set(key, left - 1);
    if (left > 0 && withinCeiling) {
      allowed.push(finding);
    } else {
      fresh.push({
        ...finding,
        detail: left > 0 && !withinCeiling ? `${finding.detail} (Baseline erlaubt höchstens ${ceiling})` : finding.detail,
      });
    }
  }
  const stale = [...budget.entries()]
    .filter(([, left]) => left > 0)
    .map(([key, left]) => `${key.split('|').join(' ')} ×${left}`);
  return { findings, allowed, fresh, stale, errors, ok: fresh.length === 0 && stale.length === 0 && errors.length === 0 };
}

function summarize(findings) {
  const byRule = {};
  for (const finding of findings) byRule[finding.rule] = (byRule[finding.rule] ?? 0) + 1;
  return byRule;
}

function main() {
  const json = process.argv.includes('--json');
  if (!fs.existsSync(REPORT)) {
    console.error(`store-pages-gate: ${path.relative(process.cwd(), REPORT)} fehlt. Erst \`npm run store:pages\`.`);
    process.exit(2);
  }
  const report = JSON.parse(fs.readFileSync(REPORT, 'utf8'));
  if (report.format !== 'agent-factory.store-pages/1') {
    console.error(`store-pages-gate: format ${report.format} != agent-factory.store-pages/1`);
    process.exit(2);
  }
  const { pages, findings } = collectFindings(report);
  if (pages.length === 0) {
    console.error('store-pages-gate: report.pages ist leer. Ein Gate ohne Seiten ist kein Gate.');
    process.exit(2);
  }
  const baseline = fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, 'utf8')) : null;
  const result = judge(findings, baseline);

  if (json) {
    console.log(JSON.stringify({ format: GATE_FORMAT, limits: LIMITS, ...result }, null, 2));
  } else {
    console.log(`STORE-PAGES GATE: ${pages.length} Seite(n) · ${findings.length} Befund(e) · ${result.allowed.length} akzeptiert · ${result.fresh.length} neu · ${result.stale.length} veraltet`);
    for (const [rule, count] of Object.entries(summarize(findings))) {
      console.log(`  ${String(count).padStart(2)}  ${rule}`);
    }
    if (!baseline) console.log(`  Hinweis: ${CHAPTER.storePages.baseline} fehlt, jeder Befund ist neu.`);
    if (result.fresh.length) {
      console.log('\nNEU (nicht in der Baseline, Lauf blockiert):');
      for (const finding of result.fresh) console.log(`  ${finding.id}  ${finding.detail}`);
    }
    if (result.stale.length) {
      console.log('\nVERALTET (in der Baseline, aber nicht mehr vorhanden — Eintrag löschen):');
      for (const entry of result.stale) console.log(`  ${entry}`);
    }
    if (result.errors.length) {
      console.log('\nBASELINE FEHLER:');
      for (const error of result.errors) console.log(`  ${error}`);
    }
  }

  if (!result.ok) {
    if (!json) console.error('STORE-PAGES GATE FAIL');
    process.exit(1);
  }
  if (!json) console.log('STORE-PAGES GATE PASS');
}

main();
