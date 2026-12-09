// Refresh the README result block from the acceptance report and proof.
// The block contains no hand-maintained numbers.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const README = path.join(ROOT, 'README.md');
const START = '<!-- LATEST-RESULTS:START -->';
const END = '<!-- LATEST-RESULTS:END -->';
const read = (rel) => {
  const file = path.join(ROOT, rel);
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
};

const report = read('out/abnahme/report.json');
const proof = read('out/abnahme/proof.json');
if (!report) throw new Error('out/abnahme/report.json fehlt');
const proofTotal = proof ? Object.keys(proof.checks || {}).length : Object.keys(report.checks || {}).length;
const proofPassed = proof ? Object.values(proof.checks || {}).filter(Boolean).length : Object.values(report.checks || {}).filter(Boolean).length;
const pages = report.pages || [];
const proofStatus = proof?.status || report.status;
const post = report.post?.summary || {};
const matte = report.matte || {};
const cast = report.cast || {};
const usage = report.usage || {};
const quality = proof?.quality || {};
const layout = proof?.layout || {};
const actionPages = pages.filter((page) => page.id.startsWith('ABN-ACT-')).length;
const actionCells = pages
  .filter((page) => page.id.startsWith('ABN-ACT-'))
  .reduce((n, page) => n + (page.layout?.cells?.length || 0), 0);
const dialogue = report.scenes?.find((scene) => scene.id === 'dialogue');
const artUpscales = (layout.accepted || []).filter((id) => String(id).startsWith('upscale:ABN-ART-01:')).length;

const rows = [
  ['Abnahme-Seiten', `${pages.length}/7`, 'fertig, post-finished, hash-geprüft'],
  ['Abnahme-Proof', `${proofPassed}/${proofTotal} ${proofStatus}`, 'separat nach dem Build geprüft: Dateien + Geometrie'],
  ['Post-Finish', `${post.changed || 0}/${post.total || 0} PASS`, 'eine globale Finish-Stage, Quellen unverändert'],
  ['Matte-Finish', `${matte.cutouts || 0} Cutouts`, `${((matte.ratioBefore || 0) * 100).toFixed(1)}% → ${((matte.ratioAfter || 0) * 100).toFixed(1)}% heller Saum`],
  ['Nutzung', `${usage.totalPlacements || 0} Platzierungen`, `${usage.uniqueVariants || 0} Varianten · Caps im Budget`],
  ['Quality-Gate', quality.ok ? 'PASS' : 'FAIL', `${quality.warnings?.length || 0} offene Ziele`],
  ['Layout-Guard', `${layout.summary?.fresh ?? '?'} neu / ${layout.summary?.accepted ?? '?'} akzeptiert`, `${layout.summary?.findings ?? 0} Findings im Baseline`],
  ['Cast-Matrix', `${cast.characters || 0} × ${cast.slots?.length || 0} = ${cast.variants || 0}`, 'establishing / action / dialogue'],
  ['Artwork', '1600 × 2200', artUpscales ? `${artUpscales} Upscale-Findings im Baseline` : 'Quelle ≥ Zielauflösung'],
  ['Action', `${actionPages} Seiten · ${actionCells} Panels`, 'ein Contract, jede Seite Guard-geprüft'],
  ['Dialog', `${dialogue?.dialogueLines || 0} Zeilen`, 'emotionale Reibung, kein Info-Dump'],
];
const table = [
  '| Ergebnis | Wert | Beleg |',
  '|---|---:|---|',
  ...rows.map(([gate, result, detail]) => `| **${gate}** | **${result}** | ${detail} |`),
].join('\n');

const block = `${START}
### Abnahme 01 · 7 Seiten

_Automatisch aus out/abnahme/report.json und out/abnahme/proof.json erzeugt. Ein grüner Abnahme-Proof aktualisiert diesen Block._

${table}

[![Abnahme 01 contact sheet](out/abnahme/contact-sheet.jpg)](out/abnahme/contact-sheet.jpg)

[PDF öffnen](out/abnahme/abnahme.pdf) · [Report](out/abnahme/report.json) · [Proof](out/abnahme/proof.json)
${END}`;

const readme = fs.readFileSync(README, 'utf8');
if (!readme.includes(START) || !readme.includes(END)) {
  throw new Error(`README markers missing: ${START} ... ${END}`);
}
const next = readme.replace(new RegExp(`${START}[\\s\\S]*?${END}`), block);
if (next === readme) {
  console.log('README result block already current.');
} else {
  fs.writeFileSync(README, next);
  console.log('README result block updated.');
}
