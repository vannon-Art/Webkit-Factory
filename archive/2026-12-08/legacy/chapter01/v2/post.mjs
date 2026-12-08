// V2 post-production adapter. The finish pass itself is generic; this wrapper
// applies it to the two V2 render targets and fails if either target is stale.
//
// Usage:
//   node chapter01/v2/post.mjs
//   node chapter01/v2/post.mjs --check
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, checkTarget, processTarget } from '../post-production.mjs';

const TARGETS = [
  { id: 'intro', out: path.join(ROOT, 'out/chapter01-v2/intro') },
  { id: 'p05', out: path.join(ROOT, 'out/chapter01-v2/p05') },
];

const check = process.argv.includes('--check');
let failed = false;

for (const target of TARGETS) {
  const manifest = path.join(target.out, 'manifest.json');
  if (!fs.existsSync(manifest)) {
    console.error(`post-production V2 ${target.id}: Manifest fehlt: ${manifest}`);
    failed = true;
    continue;
  }
  try {
    if (check) {
      const result = await checkTarget(target.out);
      console.log(`post-check V2 ${target.id} ${result.ok ? 'PASS' : 'FAIL'}${result.errors.length ? ` — ${result.errors.join(' | ')}` : ''}`);
      if (!result.ok) failed = true;
    } else {
      const result = await processTarget(target.out, { pdf: true, contact: true });
      const { report } = result;
      console.log(`post V2 ${target.id}: ${report.summary.total} pages, mean Δ${report.summary.meanAbsDiff}, max Δ${report.summary.maxDelta}`);
      if (!report.checks.sourceUnchanged || !report.checks.dimensionsPreserved || !report.checks.allChanged) failed = true;
    }
  } catch (error) {
    console.error(`post-production V2 ${target.id} FAIL: ${error.message}`);
    failed = true;
  }
}

process.exit(failed ? 1 : 0);
