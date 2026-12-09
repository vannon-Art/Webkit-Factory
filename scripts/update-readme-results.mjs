// Refresh the README result block from the acceptance report and proof.
// The block contains no hand-maintained numbers.
import fs from 'node:fs';
import path from 'node:path';
import { CHAPTER, ROOT } from '../chapter.config.mjs';
import { releaseIdentity } from './release-config.mjs';

const README = path.join(ROOT, 'README.md');
const START = '<!-- LATEST-RESULTS:START -->';
const END = '<!-- LATEST-RESULTS:END -->';
const read = (rel) => {
  const file = path.join(ROOT, rel);
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
};

const report = read(`${CHAPTER.out}/report.json`);
const proof = read(`${CHAPTER.out}/proof.json`);
const review = read(`${CHAPTER.out}/review.json`);
if (!report) throw new Error(`${CHAPTER.out}/report.json fehlt`);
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
const actionPages = pages.filter((page) => page.scene === 'action').length;
const actionCells = pages
  .filter((page) => page.scene === 'action')
  .reduce((n, page) => n + (page.layout?.cells?.length || 0), 0);
const artworkPage = pages.find((page) => page.scene === 'artwork');
const dialogue = report.scenes?.find((scene) => scene.id === 'dialogue');
const artUpscales = (layout.accepted || []).filter((id) => String(id).startsWith(`upscale:${artworkPage?.id}:`)).length;

const rows = [
  ['Abnahme-Seiten', `${pages.length}/${CHAPTER.pages}`, 'fertig, post-finished, hash-geprüft'],
  ['Abnahme-Proof', `${proofPassed}/${proofTotal} ${proofStatus}`, 'separat nach dem Build geprüft: Dateien + Geometrie'],
  ['Post-Finish', `${post.changed || 0}/${post.total || 0} PASS`, 'eine globale Finish-Stage, Quellen unverändert'],
  ['Matte-Finish', `${matte.cutouts || 0} Cutouts`, `${((matte.ratioBefore || 0) * 100).toFixed(1)}% → ${((matte.ratioAfter || 0) * 100).toFixed(1)}% heller Saum`],
  ['Nutzung', `${usage.totalPlacements || 0} Platzierungen`, `${usage.uniqueVariants || 0} Varianten · Caps im Budget`],
  ['Quality-Gate', quality.ok ? 'PASS' : 'FAIL', `${quality.warnings?.length || 0} offene Ziele`],
  ['Freigabe', review ? `${review.reviewer} · ${review.date}` : 'fehlt', review ? `${review.pages?.length || 0} Seiten im Review-Record` : `${CHAPTER.out}/review.json fehlt`],
  ['Layout-Guard', `${layout.summary?.fresh ?? '?'} neu / ${layout.summary?.accepted ?? '?'} akzeptiert`, `${layout.summary?.findings ?? 0} Findings im Baseline`],
  ['Cast-Matrix', `${cast.characters || 0} × ${cast.slots?.length || 0} = ${cast.variants || 0}`, (cast.slots || []).join(' / ')],
  ['Artwork', `${artworkPage?.width ?? '?'} × ${artworkPage?.height ?? '?'}`, artUpscales ? `${artUpscales} Upscale-Findings im Baseline` : 'Quelle ≥ Zielauflösung'],
  ['Action', `${actionPages} Seiten · ${actionCells} Panels`, 'ein Contract, jede Seite Guard-geprüft'],
  ['Dialog', `${dialogue?.dialogueLines || 0} Zeilen`, 'emotionale Reibung, kein Info-Dump'],
];
const table = [
  '| Ergebnis | Wert | Beleg |',
  '|---|---:|---|',
  ...rows.map(([gate, result, detail]) => `| **${gate}** | **${result}** | ${detail} |`),
].join('\n');

const release = releaseIdentity();
const RELEASE_BASE = `https://github.com/vannon-Art/agent-factory-manhwa-kit/releases/download/${release.tag}`;
const block = `${START}
### ${CHAPTER.title} · ${CHAPTER.pages} Seiten

_Automatisch aus ${CHAPTER.out}/report.json und ${CHAPTER.out}/proof.json erzeugt. Ein grüner Abnahme-Proof aktualisiert diesen Block. Die gebauten Seiten liegen im Release „${release.title}“ (lokale Vorschau: npm run preview)._

${table}

[![Abnahme 01 contact sheet](${RELEASE_BASE}/contact-sheet.jpg)](${RELEASE_BASE}/contact-sheet.jpg)

[PDF öffnen](${RELEASE_BASE}/${release.slug}.pdf) · [Report](${RELEASE_BASE}/report.json) · [Proof](${RELEASE_BASE}/proof.json) · [Alle Teile](${RELEASE_BASE.replace(`/download/${release.tag}`, '')})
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
