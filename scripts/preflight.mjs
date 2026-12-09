// Fail before the test runner with a useful message when dependencies are absent.
// A missing package is not a broken repo; it is an installation that did not run.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../chapter.config.mjs';
const require = createRequire(import.meta.url);
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const dependencies = Object.keys(pkg.dependencies || {});
const missing = [];

if (!fs.existsSync(path.join(ROOT, 'node_modules'))) {
  missing.push('node_modules');
} else {
  for (const name of dependencies) {
    try {
      require.resolve(name, { paths: [ROOT] });
    } catch {
      missing.push(name);
    }
  }
}

if (missing.length) {
  console.error(`Abhängigkeiten fehlen: ${missing.join(', ')}`);
  console.error('Bitte erst npm ci ausführen.');
  process.exit(1);
}

console.log(`preflight: ${dependencies.length} Abhängigkeiten vorhanden.`);
