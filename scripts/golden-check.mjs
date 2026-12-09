#!/usr/bin/env node
// The golden snapshot is a frozen fixture, not the live chapter. It holds the
// seven page hashes, the acceptance report without generatedAt, and the proof.
// A refactor that changes a page or a check fails here before it can rewrite
// its own baseline.
//
//   node scripts/golden-check.mjs           compare live output with the fixture
//   node scripts/golden-check.mjs --freeze  write a new fixture (deliberate act)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { CHAPTER, abs } from '../chapter.config.mjs';
import { generatedAt } from './generated-at.mjs';

const FORMAT = 'agent-factory.abnahme-golden/1';
const MAX_DIFFS = 8;
const FREEZE = process.argv.includes('--freeze');
const GOLDEN = abs(CHAPTER.golden);
const OUT = abs(CHAPTER.out);
const REPORT = path.join(OUT, 'report.json');
const PROOF = path.join(OUT, 'proof.json');
const sha = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

function withoutGeneratedAt(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
  const { generatedAt, ...rest } = value;
  return rest;
}

function pageSnapshot(report) {
  return (report.pages || []).map((page) => {
    const file = path.join(OUT, page.file);
    if (!fs.existsSync(file)) throw new Error(`Seite fehlt: ${CHAPTER.out}/${page.file}`);
    return { id: page.id, file: page.file, width: page.width, height: page.height, hash: sha(file) };
  });
}

function snapshot() {
  if (!fs.existsSync(REPORT)) throw new Error(`${CHAPTER.out}/report.json fehlt. Zuerst npm run abnahme.`);
  if (!fs.existsSync(PROOF)) throw new Error(`${CHAPTER.out}/proof.json fehlt. Zuerst npm run abnahme:check.`);
  const report = read(REPORT);
  const proof = read(PROOF);
  if (report.status !== 'PASS') throw new Error(`report.status=${report.status}, ein Snapshot braucht PASS.`);
  if (proof.status !== 'PASS') throw new Error(`proof.status=${proof.status}, ein Snapshot braucht PASS.`);
  const pages = pageSnapshot(report);
  if (pages.length !== CHAPTER.pages) throw new Error(`${pages.length}/${CHAPTER.pages} Seiten im Report.`);
  // The fixture must not bless a report or proof that disagrees with the files.
  const reportHashes = new Map((report.pages || []).map((page) => [page.id, page.hash]));
  const proofHashes = new Map((proof.pages || []).map((page) => [page.id, page.hash]));
  if (proofHashes.size !== pages.length) throw new Error(`${proofHashes.size}/${pages.length} Seiten im Proof.`);
  for (const page of pages) {
    if (reportHashes.get(page.id) !== page.hash) {
      throw new Error(`report.pages.${page.id}.hash passt nicht zur Datei.`);
    }
    if (proofHashes.get(page.id) !== page.hash) {
      throw new Error(`proof.pages.${page.id}.hash passt nicht zur Datei.`);
    }
  }
  return {
    format: FORMAT,
    chapter: CHAPTER.id,
    title: CHAPTER.title,
    frozenAt: CHAPTER.generatedAt,
    note: 'Phase 0 fixture. Page hashes are measured from disk; report is stored without generatedAt; proof is stored whole.',
    pages,
    report: withoutGeneratedAt(report),
    proof,
  };
}

function differences(a, b, at = '$', out = []) {
  if (out.length >= MAX_DIFFS || a === b) return out;
  const type = (value) => (Array.isArray(value) ? 'array' : value === null ? 'null' : typeof value);
  const ta = type(a);
  const tb = type(b);
  if (ta !== tb) {
    out.push(`${at}: ${ta} != ${tb}`);
    return out;
  }
  if (ta === 'object') {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const key of keys) {
      if (!(key in a)) out.push(`${at}.${key}: fehlt im Snapshot`);
      else if (!(key in b)) out.push(`${at}.${key}: fehlt live`);
      else differences(a[key], b[key], `${at}.${key}`, out);
      if (out.length >= MAX_DIFFS) break;
    }
    return out;
  }
  if (ta === 'array') {
    if (a.length !== b.length) out.push(`${at}.length: ${a.length} != ${b.length}`);
    const end = Math.min(a.length, b.length);
    for (let index = 0; index < end; index += 1) {
      differences(a[index], b[index], `${at}[${index}]`, out);
      if (out.length >= MAX_DIFFS) break;
    }
    return out;
  }
  out.push(`${at}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`);
  return out;
}

try {
  if (FREEZE && process.env.SOURCE_DATE_EPOCH) {
    throw new Error('SOURCE_DATE_EPOCH ist gesetzt; die Fixture hat einen festen frozenAt. Ohne die Variable einfrieren.');
  }
  const live = snapshot();
  if (FREEZE) {
    fs.mkdirSync(path.dirname(GOLDEN), { recursive: true });
    fs.writeFileSync(GOLDEN, `${JSON.stringify(live, null, 2)}\n`);
    console.log(`GOLDEN FROZEN: ${live.pages.length} Seiten, Report ohne generatedAt, Proof -> ${CHAPTER.golden}`);
    process.exit(0);
  }

  if (!fs.existsSync(GOLDEN)) {
    console.error(`GOLDEN FAIL: ${CHAPTER.golden} fehlt. Einmalig einfrieren: npm run golden:freeze`);
    process.exit(1);
  }
  const golden = read(GOLDEN);
  const errors = [];
  if (golden.format !== FORMAT) errors.push(`format: ${golden.format} != ${FORMAT}`);
  if (golden.chapter !== CHAPTER.id) errors.push(`chapter: ${golden.chapter} != ${CHAPTER.id}`);
  if (golden.pages?.length !== CHAPTER.pages) errors.push(`pages: ${golden.pages?.length ?? 0} != ${CHAPTER.pages}`);

  const expectedAt = generatedAt();
  const report = read(REPORT);
  const proof = read(PROOF);
  if (report.generatedAt !== expectedAt) {
    errors.push(`report.generatedAt: ${report.generatedAt} != ${expectedAt} (erwartet aus chapter.config.mjs oder SOURCE_DATE_EPOCH)`);
  }
  if (proof.generatedAt !== expectedAt) {
    errors.push(`proof.generatedAt: ${proof.generatedAt} != ${expectedAt} (erwartet aus chapter.config.mjs oder SOURCE_DATE_EPOCH)`);
  }

  errors.push(...differences(golden.pages, live.pages, 'pages'));
  errors.push(...differences(golden.report, live.report, 'report'));
  errors.push(...differences(withoutGeneratedAt(golden.proof), withoutGeneratedAt(proof), 'proof'));

  if (errors.length) {
    console.error(`GOLDEN FAIL: ${golden.pages?.length ?? 0} Seiten-Fixture weicht vom Live-Build ab.`);
    for (const error of errors.slice(0, MAX_DIFFS)) console.error(`  ${error}`);
    if (errors.length > MAX_DIFFS) console.error(`  … ${errors.length - MAX_DIFFS} weitere`);
    console.error('Wenn die Änderung gewollt ist: npm run golden:freeze und den Diff prüfen.');
    process.exit(1);
  }
  console.log(`GOLDEN PASS: ${live.pages.length} Seiten-Hashes, Report und Proof unverändert (${expectedAt}).`);
} catch (error) {
  console.error(`GOLDEN FAIL: ${error.message}`);
  process.exit(1);
}
