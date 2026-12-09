// A test may not be deleted to make a run green. This is a floor, not a target:
// the number may grow, never shrink. It counts test declarations, not assertions.
import fs from 'node:fs';
import path from 'node:path';
import { CHAPTER, ROOT } from '../chapter.config.mjs';
const BUDGET = path.join(ROOT, 'repo-budget.json');
const budget = JSON.parse(fs.readFileSync(BUDGET, 'utf8'));
const rule = budget.tests || {};

const files = [];
for (const dir of [CHAPTER.id, CHAPTER.v2, 'story', 'scripts']) {
  const abs = path.join(ROOT, dir);
  if (!fs.existsSync(abs)) continue;
  for (const name of fs.readdirSync(abs)) {
    if (name.endsWith('.test.mjs')) files.push(path.join(dir, name));
  }
}
files.sort();

const counts = files.map((rel) => {
  const text = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  return { rel, tests: (text.match(/^test\(/gm) || []).length };
});
const total = counts.reduce((sum, entry) => sum + entry.tests, 0);
const guard = counts.find((entry) => entry.rel.endsWith('layout-guard.test.mjs'))?.tests || 0;

const failures = [];
if (Number.isInteger(rule.minTotal) && total < rule.minTotal) {
  failures.push(`tests: ${total} < minTotal ${rule.minTotal}`);
}
if (Number.isInteger(rule.minFiles) && files.length < rule.minFiles) {
  failures.push(`test files: ${files.length} < minFiles ${rule.minFiles}`);
}
if (Number.isInteger(rule.minLayoutGuard) && guard < rule.minLayoutGuard) {
  failures.push(`layout-guard tests: ${guard} < minLayoutGuard ${rule.minLayoutGuard}`);
}

console.log(`test-budget: ${total} tests in ${files.length} files; layout-guard ${guard}.`);
if (failures.length) {
  console.error('TEST BUDGET FAIL');
  for (const failure of failures) console.error(`  ${failure}`);
  console.error('Ein Test darf nicht entfernt werden, um einen Lauf grün zu machen.');
  process.exit(1);
}
console.log('TEST BUDGET PASS');
