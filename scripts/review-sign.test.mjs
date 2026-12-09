import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { runReviewSign } from './review-sign.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const CLI = path.join(HERE, 'review-sign.mjs');
const NOW = new Date(2026, 11, 9, 12, 0, 0);
const PAGE_IDS = [
  'ABN-ART-01',
  'ABN-ACT-01',
  'ABN-ACT-02',
  'ABN-ACT-03',
  'ABN-ACT-04',
  'ABN-ACT-05',
  'ABN-DLG-01',
];

const proof = (overrides = {}) => ({
  format: 'agent-factory.abnahme-proof/1',
  status: 'PASS',
  pages: PAGE_IDS.map((id) => ({ id })),
  ...overrides,
});

function localDate(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function pair(t, { proofValue = proof(), reviewValue } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'review-sign-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const proofPath = path.join(dir, 'proof.json');
  const reviewPath = path.join(dir, 'review.json');
  if (proofValue !== null) {
    fs.writeFileSync(proofPath, typeof proofValue === 'string' ? proofValue : JSON.stringify(proofValue));
  }
  if (reviewValue !== undefined) {
    fs.writeFileSync(reviewPath, JSON.stringify(reviewValue));
  }
  return { proofPath, reviewPath };
}

function run(argv, paths) {
  return runReviewSign(argv, {
    ...paths,
    now: NOW,
    out: () => {},
    err: () => {},
  });
}

function spawnCli(t, args, options = {}) {
  const paths = pair(t, options);
  const result = spawnSync(process.execPath, [CLI, ...args], {
    cwd: ROOT,
    encoding: 'utf8',
    env: {
      ...process.env,
      REVIEW_PROOF: paths.proofPath,
      REVIEW_REVIEW: paths.reviewPath,
    },
  });
  return { result, paths };
}

test('review:sign CLI rejects a missing reviewer without writing', (t) => {
  const { result, paths } = spawnCli(t, []);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /reviewer name missing/);
  assert.equal(fs.existsSync(paths.reviewPath), false);
});

test('review:sign CLI rejects a blank reviewer without writing', (t) => {
  const { result, paths } = spawnCli(t, ['   ']);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /reviewer name missing/);
  assert.equal(fs.existsSync(paths.reviewPath), false);
});

test('review:sign CLI writes the reviewer, local date and exact proof page IDs', (t) => {
  const before = localDate();
  const { result, paths } = spawnCli(t, ['Review Test'], {
    reviewValue: {
      format: 'agent-factory.abnahme-review/1',
      reviewer: 'Old Reviewer',
      role: 'owner',
      date: '2025-01-01',
      pages: ['OLD'],
      note: 'Keep this note.',
    },
  });
  const after = localDate();
  assert.equal(result.status, 0);
  const review = JSON.parse(fs.readFileSync(paths.reviewPath, 'utf8'));
  assert.equal(review.format, 'agent-factory.abnahme-review/1');
  assert.equal(review.reviewer, 'Review Test');
  assert.ok([before, after].includes(review.date));
  assert.deepEqual(review.pages, PAGE_IDS);
  assert.equal(review.role, 'owner');
  assert.equal(review.note, 'Keep this note.');
});

test('review:sign creates a valid record without a previous review', (t) => {
  const paths = pair(t);
  const code = run(['Fresh Reviewer'], paths);
  assert.equal(code, 0);
  const review = JSON.parse(fs.readFileSync(paths.reviewPath, 'utf8'));
  assert.equal(review.format, 'agent-factory.abnahme-review/1');
  assert.equal(review.reviewer, 'Fresh Reviewer');
  assert.equal(review.date, '2026-12-09');
  assert.deepEqual(review.pages, PAGE_IDS);
  assert.equal('role' in review, false);
  assert.equal('note' in review, false);
});

test('review:sign rejects an unreadable proof and writes nothing', (t) => {
  const paths = pair(t, { proofValue: '{' });
  const code = run(['Review Test'], paths);
  assert.equal(code, 2);
  assert.equal(fs.existsSync(paths.reviewPath), false);
});

test('review:sign rejects a missing proof and writes nothing', (t) => {
  const paths = pair(t, { proofValue: null });
  const code = run(['Review Test'], paths);
  assert.equal(code, 2);
  assert.equal(fs.existsSync(paths.reviewPath), false);
});

test('review:sign rejects the wrong proof format and writes nothing', (t) => {
  const paths = pair(t, { proofValue: proof({ format: 'wrong/format' }) });
  const code = run(['Review Test'], paths);
  assert.equal(code, 2);
  assert.equal(fs.existsSync(paths.reviewPath), false);
});

test('review:sign rejects the wrong page count and writes nothing', (t) => {
  const paths = pair(t, { proofValue: proof({ pages: PAGE_IDS.slice(0, 6).map((id) => ({ id })) }) });
  const code = run(['Review Test'], paths);
  assert.equal(code, 2);
  assert.equal(fs.existsSync(paths.reviewPath), false);
});

test('review:sign rejects duplicate page IDs and writes nothing', (t) => {
  const paths = pair(t, {
    proofValue: proof({ pages: [PAGE_IDS[0], ...PAGE_IDS.slice(0, 6)].map((id) => ({ id })) }),
  });
  const code = run(['Review Test'], paths);
  assert.equal(code, 2);
  assert.equal(fs.existsSync(paths.reviewPath), false);
});

test('review:sign reports a write failure without replacing the path', (t) => {
  const paths = pair(t);
  fs.mkdirSync(paths.reviewPath);
  const code = run(['Review Test'], paths);
  assert.equal(code, 1);
  assert.equal(fs.statSync(paths.reviewPath).isDirectory(), true);
  assert.deepEqual(fs.readdirSync(path.dirname(paths.reviewPath)).sort(), ['proof.json', 'review.json']);
});
