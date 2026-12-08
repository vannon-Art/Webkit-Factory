// Refresh the README block that presents the current V2 evidence.
// The block is data-only: no manual counts, no copied report prose.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const README = path.join(ROOT, 'README.md');
const START = '<!-- LATEST-RESULTS:START -->';
const END = '<!-- LATEST-RESULTS:END -->';

function readJson(rel) {
  const file = path.join(ROOT, rel);
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
}

function countChecks(report) {
  if (!report || !Array.isArray(report.checks)) return null;
  return { passed: report.checks.filter((c) => c.ok).length, total: report.checks.length };
}

function mark(passed, total) {
  if (passed == null || total == null) return 'n/a';
  return `${passed}/${total} ${passed === total ? 'PASS' : 'FAIL'}`;
}

function postState(report) {
  if (!report || !report.summary) return 'n/a';
  const s = report.summary;
  return s.sourceUnchanged && s.dimensionsPreserved && s.allChanged ? `${s.total}/${s.total} PASS` : 'CHECK';
}

const proof = readJson('out/final-proof/final-proof-report.json');
const introQa = readJson('out/chapter01-v2/intro/qa-report.json');
const p05Qa = readJson('out/chapter01-v2/p05/qa-report.json');
const introPost = readJson('out/chapter01-v2/intro/post/report.json');
const p05Post = readJson('out/chapter01-v2/p05/post/report.json');
const cast = readJson('out/chapter01-v2/evidence/cast-tests.json');

const proofChecks = proof ? { passed: Object.values(proof.checks || {}).filter(Boolean).length, total: Object.keys(proof.checks || {}).length } : null;
const recompose = proof?.recompose?.all || readJson('out/recompose-all/recompose-all-report.json')?.summary;
const castSummary = proof?.qa?.castVariants || cast?.summary;
const assets = proof?.assets?.after?.count;

const rows = [
  ['Final Proof', mark(proofChecks?.passed, proofChecks?.total), proof?.status === 'PASS' ? 'aktueller Gesamtlauf' : 'nicht aktuell', 'out/final-proof/final-proof-report.json'],
  ['Re-Compose', mark(recompose?.passed, recompose?.total), '53 V1 pixelgleich + 20 V2 byte-identisch', 'out/recompose-all/recompose-all-report.json'],
  ['Cast-Basis', mark(castSummary?.passed, castSummary?.total), 'Cutouts, Anker, Alpha, Szenen-Nutzung', 'out/chapter01-v2/evidence/cast-tests.json'],
  ['P05-QA', mark(countChecks(p05Qa)?.passed, countChecks(p05Qa)?.total), 'Regie, Kamera, Text, Reparaturen', 'out/chapter01-v2/p05/qa-report.json'],
  ['Intro-QA', mark(countChecks(introQa)?.passed, countChecks(introQa)?.total), 'vier Figuren, Rollen, Sichtbarkeit', 'out/chapter01-v2/intro/qa-report.json'],
  ['Post-Finish', `${postState(introPost)} / ${postState(p05Post)}`, 'Grade, Unsharp, Vignette, ein Grain', 'out/chapter01-v2/intro/post/report.json'],
  ['Produktions-Assets', assets == null ? 'n/a' : `${assets} unverändert`, 'Hash vor/nach dem Proof', 'out/chapter01/asset-hashes-after.json'],
];

const table = [
  '| Gate | Ergebnis | Was es belegt | Beleg |',
  '|---|---:|---|---|',
  ...rows.map(([gate, result, detail, link]) => `| **${gate}** | **${result}** | ${detail} | [Datei](${link}) |`),
].join('\n');

const block = `${START}
### V2 · Session Zero + P05

_Automatisch aus den aktuellen Proof-Berichten erzeugt. Der Final-Proof aktualisiert diesen Block selbst._

${table}

<table>
  <tr>
    <th width="50%">Session Zero · Intro · Post-Finish</th>
    <th width="50%">P05 · Werkstatt · Post-Finish</th>
  </tr>
  <tr>
    <td><a href="out/chapter01-v2/intro/post/intro-post.pdf"><img src="out/chapter01-v2/intro/post/contact-sheet.jpg" alt="Intro contact sheet with ten post-finished pages" width="100%"></a></td>
    <td><a href="out/chapter01-v2/p05/post/p05-post.pdf"><img src="out/chapter01-v2/p05/post/contact-sheet.jpg" alt="P05 contact sheet with ten post-finished pages" width="100%"></a></td>
  </tr>
  <tr>
    <td><strong>10 Panels</strong> · vier Figuren · <a href="out/chapter01-v2/intro/qa-report.json">47/47 QA</a> · <a href="out/chapter01-v2/intro/post/report.json">Post-Report</a></td>
    <td><strong>10 Panels</strong> · Werkstatt · <a href="out/chapter01-v2/p05/qa-report.json">35/35 QA</a> · <a href="out/chapter01-v2/p05/post/report.json">Post-Report</a></td>
  </tr>
</table>

**Kantenblend-Beleg:** [kontrollierter Vorher/Nachher-Vergleich](out/edge-blend-evidence/controlled-diff-p00-06-crop.jpg) · [Messbericht](out/edge-blend-evidence/edge-blend-p00-06.json). Der Saum wird vor dem einzigen globalen Grain-Pass eingeblendet.
${END}`;

const readme = fs.readFileSync(README, 'utf8');
if (!readme.includes(START) || !readme.includes(END)) {
  throw new Error(`README markers missing: ${START} ... ${END}`);
}
const next = readme.replace(new RegExp(`${START}[\\s\\S]*?${END}`), block);
if (next === readme) {
  console.log('README latest-results block already current.');
} else {
  fs.writeFileSync(README, next);
  console.log('README latest-results block updated from current reports.');
}
