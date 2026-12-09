#!/usr/bin/env node
// Repo weight gate. Measures the tracked tree, splits it into production,
// output and archive, finds byte-identical duplicates and checks the result
// against repo-budget.json.
//
// Usage:
//   node scripts/repo-size.mjs           report only
//   node scripts/repo-size.mjs --check   exit 1 on a breach, exit 2 without a budget
//
// The gate measures git-tracked files, not the working tree: an untracked
// file does not ship, a tracked one does. Deleting a file in HEAD shrinks the
// checkout, not the pack. See docs/repo-audit.md, section "Gewicht".
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUDGET_PATH = path.join(ROOT, 'repo-budget.json');
const CHECK = process.argv.includes('--check');
const MIB = 1024 * 1024;

const CLASSES = [
  { id: 'production', label: 'production (code, docs, assets)', match: (p) => !p.startsWith('archive/') && !p.startsWith('out/') },
  { id: 'output', label: 'output (out/)', match: (p) => p.startsWith('out/') },
  { id: 'archive', label: 'archive (old state)', match: (p) => p.startsWith('archive/') },
];

function size(bytes) {
  if (bytes < MIB) return `${(bytes / 1024).toFixed(1).padStart(8)} KiB`;
  return `${(bytes / MIB).toFixed(2).padStart(8)} MiB`;
}
const pct = (part, whole) => `${whole ? ((part / whole) * 100).toFixed(1) : '0.0'}%`.padStart(5);

function tracked() {
  const out = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, maxBuffer: 64 * MIB });
  return out.toString('utf8').split('\0').filter(Boolean);
}

function sizeOf(rel) {
  try {
    return fs.statSync(path.join(ROOT, rel)).size;
  } catch {
    return -1; // tracked but missing on disk: a broken checkout, not weight
  }
}

function sha(rel) {
  return createHash('sha256').update(fs.readFileSync(path.join(ROOT, rel))).digest('hex');
}

const files = tracked();
const entries = files.map((rel) => ({ rel, bytes: sizeOf(rel) })).filter((entry) => entry.bytes >= 0);
const missing = files.length - entries.length;
entries.sort((a, b) => b.bytes - a.bytes);

const classes = CLASSES.map((cls) => {
  const hit = entries.filter((entry) => cls.match(entry.rel));
  return { ...cls, files: hit.length, bytes: hit.reduce((sum, entry) => sum + entry.bytes, 0) };
});
const total = entries.reduce((sum, entry) => sum + entry.bytes, 0);

// Byte-identical duplicates. Same size first, then hash: cheap and exact.
const bySize = new Map();
for (const entry of entries) {
  if (!bySize.has(entry.bytes)) bySize.set(entry.bytes, []);
  bySize.get(entry.bytes).push(entry);
}
const groups = [];
for (const [, same] of bySize) {
  if (same.length < 2) continue;
  const byHash = new Map();
  for (const entry of same) {
    const key = sha(entry.rel);
    if (!byHash.has(key)) byHash.set(key, []);
    byHash.get(key).push(entry);
  }
  for (const [, copies] of byHash) {
    if (copies.length < 2) continue;
    // Surplus = every copy except the keeper.
    groups.push({ bytes: copies[0].bytes * (copies.length - 1), copies: copies.map((c) => c.rel) });
  }
}
groups.sort((a, b) => b.bytes - a.bytes);
const surplus = groups.reduce((sum, group) => sum + group.bytes, 0);
const duplicatedFiles = new Set(groups.flatMap((group) => group.copies)).size;

let budget = null;
if (fs.existsSync(BUDGET_PATH)) {
  try {
    budget = JSON.parse(fs.readFileSync(BUDGET_PATH, 'utf8'));
  } catch (error) {
    console.error(`repo-budget.json is not valid JSON: ${error.message}`);
    process.exit(2);
  }
}
if (!budget && CHECK) {
  console.error('repo-budget.json fehlt. Ohne Budget gibt es kein Gate.');
  process.exit(2);
}
if (!entries.length) {
  console.error('Keine versionierten Dateien gefunden. Ein Gate ohne Tree ist kein Gate.');
  process.exit(2);
}

let untrackedBytes = 0;
let untrackedCount = 0;
try {
  const others = execFileSync('git', ['ls-files', '--others', '--exclude-standard', '-z'], { cwd: ROOT, maxBuffer: 64 * MIB })
    .toString('utf8')
    .split('\0')
    .filter(Boolean);
  untrackedCount = others.length;
  untrackedBytes = others.reduce((sum, rel) => sum + Math.max(0, sizeOf(rel)), 0);
} catch {
  // Not a git checkout: the tracked list above would have failed already.
}

const breaches = [];
const lines = [];
const row = (label, count, bytes, note) =>
  `${label.padEnd(36)}${String(count).padStart(5)}${size(bytes)}  ${pct(bytes, total)}  ${note}`;

lines.push(`repo-weight  ${entries.length} tracked files  ${size(total).trim()}`);
lines.push('');
lines.push(`${'class'.padEnd(36)}${'files'.padStart(5)}     size   share  status`);
for (const cls of classes) {
  const rule = budget?.[cls.id];
  let note = 'no budget';
  if (rule && Number.isFinite(rule.maxBytes)) {
    const okBytes = cls.bytes <= rule.maxBytes;
    const okFiles = !Number.isFinite(rule.maxFiles) || cls.files <= rule.maxFiles;
    const reason = [okBytes ? null : 'bytes', okFiles ? null : 'files'].filter(Boolean).join('+');
    if (reason) breaches.push(`${cls.id}: ${reason} over budget (${cls.bytes} B / ${cls.files} files vs ${rule.maxBytes} B / ${rule.maxFiles ?? '-'} files)`);
    if (reason) note = `OVER ${reason}  budget ${size(rule.maxBytes).trim()}${Number.isFinite(rule.maxFiles) ? ` / ${rule.maxFiles} files` : ''}`;
    else if (rule.frozen) note = `freeze  ${size(rule.maxBytes).trim()}${Number.isFinite(rule.maxFiles) ? ` / ${rule.maxFiles} files` : ''}`;
    else note = `${cls.bytes > rule.maxBytes * 0.9 ? 'near' : 'ok'}  budget ${size(rule.maxBytes).trim()}`;
  }
  lines.push(row(cls.label, cls.files, cls.bytes, note));
}
lines.push(row('total', entries.length, total, ''));
lines.push('');

const dupRule = budget?.duplicates;
const dupOver = Number.isFinite(dupRule?.maxSurplusBytes) && surplus > dupRule.maxSurplusBytes;
if (dupOver) breaches.push(`duplicates: ${surplus} B surplus over budget ${dupRule.maxSurplusBytes} B`);
lines.push(
  `duplicate surplus: ${size(surplus).trim()} in ${groups.length} groups (${duplicatedFiles} of ${entries.length} files)  ` +
    (Number.isFinite(dupRule?.maxSurplusBytes) ? `budget ${size(dupRule.maxSurplusBytes).trim()}  ${dupOver ? 'OVER' : 'ok'}` : 'no budget'),
);
for (const group of groups.slice(0, 5)) {
  lines.push(`  ${size(group.bytes).trim()} surplus  ${group.copies[0]}  (${group.copies.length} copies)`);
}

lines.push('');
lines.push('largest tracked files:');
for (const entry of entries.slice(0, 8)) lines.push(`  ${size(entry.bytes)}  ${entry.rel}`);
if (missing) lines.push(`\nwarning: ${missing} tracked file(s) missing on disk`);
if (untrackedCount) lines.push(`untracked (not counted): ${untrackedCount} files, ${size(untrackedBytes).trim()}`);
if (!budget) lines.push('\nwarning: repo-budget.json missing, report only');

console.log(lines.join('\n'));

if (CHECK && breaches.length) {
  console.error('\nREPO SIZE FAIL');
  for (const breach of breaches) console.error(`  ${breach}`);
  process.exit(1);
}
if (CHECK) console.log('\nREPO SIZE PASS');
