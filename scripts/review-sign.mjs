#!/usr/bin/env node
// Sign the human acceptance review without hand-editing JSON.
//
//   npm run review:sign -- "Reviewer Name"
//
// The reviewer is the only human input. The date is the signing date (local).
// The page IDs come from proof.json, never from a copy.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CHAPTER, abs } from '../chapter.config.mjs';

const REVIEW_FORMAT = 'agent-factory.abnahme-review/1';
const PROOF_FORMAT = 'agent-factory.abnahme-proof/1';

const OUT = abs(CHAPTER.out);
// These env paths are test seams. Normal use reads the proof from CHAPTER.out
// and writes the review as the tracked input CHAPTER.review (not under out/).
const PROOF = process.env.REVIEW_PROOF
  ? path.resolve(process.env.REVIEW_PROOF)
  : path.join(OUT, 'proof.json');
const REVIEW = process.env.REVIEW_REVIEW
  ? path.resolve(process.env.REVIEW_REVIEW)
  : abs(CHAPTER.review);

function localDate(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function runReviewSign(argv, {
  proofPath = PROOF,
  reviewPath = REVIEW,
  now = new Date(),
  out = console.log,
  err = console.error,
} = {}) {
  const reviewer = (argv ?? []).join(' ').trim();

  if (!reviewer) {
    err('review:sign: reviewer name missing.');
    err('Usage: npm run review:sign -- "Reviewer Name"');
    return 2;
  }
  if (reviewer.length > 120 || /[\u0000-\u001f\u007f]/.test(reviewer)) {
    err('review:sign: reviewer name must be 1-120 printable characters.');
    return 2;
  }

  if (!fs.existsSync(proofPath)) {
    err(`review:sign: ${proofPath} is missing. Run npm run abnahme first.`);
    return 2;
  }

  let proof;
  try {
    proof = JSON.parse(fs.readFileSync(proofPath, 'utf8'));
  } catch (error) {
    err(`review:sign: ${proofPath} is not valid JSON: ${error.message}`);
    return 2;
  }

  if (proof.format !== PROOF_FORMAT) {
    err(`review:sign: ${proofPath} has ${proof.format}, expected ${PROOF_FORMAT}.`);
    return 2;
  }

  const pages = Array.isArray(proof.pages) ? proof.pages.map((page) => page?.id) : [];
  if (pages.length !== CHAPTER.pages) {
    err(`review:sign: ${pages.length} pages in proof, expected ${CHAPTER.pages}.`);
    return 2;
  }
  if (pages.some((id) => typeof id !== 'string' || !id.trim())) {
    err('review:sign: proof.json contains an empty or invalid page ID.');
    return 2;
  }
  if (new Set(pages).size !== pages.length) {
    err('review:sign: proof.json contains a duplicate page ID.');
    return 2;
  }

  let previous = null;
  if (fs.existsSync(reviewPath)) {
    try {
      previous = JSON.parse(fs.readFileSync(reviewPath, 'utf8'));
    } catch {
      previous = null;
    }
  }

  const review = { format: REVIEW_FORMAT, reviewer };
  if (previous?.format === REVIEW_FORMAT && typeof previous.role === 'string' && previous.role.trim()) {
    review.role = previous.role;
  }
  review.date = localDate(now);
  review.pages = pages;
  if (previous?.format === REVIEW_FORMAT && typeof previous.note === 'string' && previous.note.trim()) {
    review.note = previous.note;
  }

  const tempPath = path.join(path.dirname(reviewPath), `.${path.basename(reviewPath)}.${process.pid}.tmp`);
  try {
    fs.writeFileSync(tempPath, `${JSON.stringify(review, null, 2)}\n`);
    fs.renameSync(tempPath, reviewPath);
  } catch (error) {
    fs.rmSync(tempPath, { force: true });
    err(`review:sign: could not write ${reviewPath}: ${error.message}`);
    return 1;
  }

  const label = path.relative(process.cwd(), reviewPath) || reviewPath;
  out(`REVIEW SIGNED: ${reviewer} / ${review.date} / ${pages.length} pages -> ${label}`);
  if (proof.status !== 'PASS') {
    err(`WARNING: proof status is ${proof.status}. Run npm run abnahme:check.`);
  }
  out('Next: npm run abnahme:check (refresh proof.json and README).');
  return 0;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  process.exit(runReviewSign(process.argv.slice(2), { proofPath: PROOF, reviewPath: REVIEW }));
}
