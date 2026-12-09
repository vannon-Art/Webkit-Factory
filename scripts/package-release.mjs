// Package one built chapter part for its GitHub Release.
//
// Reads the acceptance build in out/abnahme (pages, PDF, contact sheet,
// report, proof) and stages a release folder:
//   dist/release/<slug>/
//     pages/*.jpg            the finished pages, in reading order
//     <slug>.pdf             the chapter PDF
//     contact-sheet.jpg      the local preview / prebuild image
//     abnahme.pdf            alias kept for existing download links
//     report.json proof.json review.json layouts.json 19-layouts.jpg
//     manifest.json          hashes + order + release identity
//     index.html             vertical webtoon scroll view (pages stacked)
//     README.md              release notes body for the GitHub Release
//
// This script only stages files. Publishing is the CI job's `gh release`
// step (see .github/workflows/release.yml); locally, --dry-run prints the
// plan without writing. The repo keeps inputs; releases keep artifacts.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { CHAPTER, ROOT, abs } from '../chapter.config.mjs';
import { releaseIdentity } from './release-config.mjs';

const DRY = process.argv.includes('--dry-run');
const identity = releaseIdentity();
const OUT = abs(CHAPTER.out);
const DIST = path.join(ROOT, 'dist', 'release', identity.slug);

const sha256 = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const rel = (file) => path.relative(ROOT, file).split(path.sep).join('/');

function requireFile(file, label) {
  if (!fs.existsSync(file)) {
    throw new Error(`${label} fehlt: ${rel(file)} — zuerst npm run abnahme ausführen`);
  }
  return file;
}

const reportPath = requireFile(path.join(OUT, 'report.json'), 'Report');
const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
if (!Array.isArray(report.pages) || !report.pages.length) {
  throw new Error('report.json enthält keine Seiten');
}
const proofPath = requireFile(path.join(OUT, 'proof.json'), 'Proof');
const pdfPath = requireFile(path.join(OUT, 'abnahme.pdf'), 'PDF');
const contactPath = requireFile(path.join(OUT, 'contact-sheet.jpg'), 'Kontaktbogen');
const reviewPath = abs(CHAPTER.review);
const layoutsJson = path.join(ROOT, 'out/layouts/layouts.json');
const layoutsSheet = path.join(ROOT, 'out/layouts/19-layouts.jpg');
// ZERO v0.01 is the primary story of this release (built by
// scripts/build-zero.mjs in CI/local preview). The frozen Abnahme 01 pages
// above stay in the same release as the golden acceptance cut — same slug,
// no second tag. ZERO files are optional here so an Abnahme-only local
// package still works; CI builds ZERO first, so they are present there.
const zeroDir = path.join(ROOT, 'out/zero');
const zeroReportPath = path.join(zeroDir, 'report.json');
const zeroProofPath = path.join(zeroDir, 'proof.json');
const zeroPdfPath = path.join(zeroDir, 'zero.pdf');
const zeroContactPath = path.join(zeroDir, 'contact-sheet.jpg');
const hasZero = fs.existsSync(zeroReportPath) && fs.existsSync(zeroPdfPath);
// ZERO pages as named release images (zero-01.jpg … zero-04.jpg) so the
// README comic strip can embed each finished page directly, like the
// Abnahme pages above. Names are stable: order comes from zero report.
const zeroPages = [];
if (hasZero) {
  const zeroReport = JSON.parse(fs.readFileSync(zeroReportPath, 'utf8'));
  for (const [index, zpage] of (zeroReport.pages || []).entries()) {
    const src = path.join(zeroDir, zpage.file);
    if (!fs.existsSync(src)) continue;
    zeroPages.push({ from: src, to: `zero-${String(index + 1).padStart(2, '0')}.jpg`, role: `ZERO page ${zpage.id} (${index + 1})` });
  }
}

const pageEntries = [];
for (const [index, page] of report.pages.entries()) {
  const src = requireFile(path.join(OUT, page.file), `Seite ${page.id}`);
  const meta = await sharp(src).metadata();
  pageEntries.push({
    order: index + 1,
    id: page.id,
    scene: page.scene ?? null,
    rhythm: page.rhythm ?? null,
    width: meta.width ?? page.width ?? null,
    height: meta.height ?? page.height ?? null,
    bytes: fs.statSync(src).size,
    sha256: sha256(src),
    source: rel(src),
    file: `pages/${path.basename(src)}`,
  });
}
const totalBytes = pageEntries.reduce((sum, p) => sum + p.bytes, 0);

const manifest = {
  format: 'agent-factory.release/1',
  title: identity.title,
  tag: identity.tag,
  chapter: identity.chapter,
  part: identity.part,
  chapterTitle: CHAPTER.title,
  source: CHAPTER.id,
  version: hasZero ? '0.01' : null,
  primaryStory: hasZero ? 'ZERO' : null,
  generatedAt: report.generatedAt ?? null,
  pages: pageEntries,
  files: [],
};

// Extra release assets (copied when present; the core set above is required).
const extras = [
  { from: pdfPath, to: `${identity.slug}.pdf`, role: 'chapter pdf (release-named)' },
  { from: pdfPath, to: 'abnahme.pdf', role: 'chapter pdf (legacy alias)' },
  { from: contactPath, to: 'contact-sheet.jpg', role: 'preview / prebuild' },
  { from: reportPath, to: 'report.json', role: 'build report' },
  { from: proofPath, to: 'proof.json', role: 'acceptance proof' },
  ...(fs.existsSync(reviewPath) ? [{ from: reviewPath, to: 'review.json', role: 'human review record' }] : []),
  ...(fs.existsSync(layoutsJson) ? [{ from: layoutsJson, to: 'layouts.json', role: 'layout catalog' }] : []),
  ...(fs.existsSync(layoutsSheet) ? [{ from: layoutsSheet, to: '19-layouts.jpg', role: 'layout contact sheet' }] : []),
  // ZERO v0.01 primary artifacts (present after `node scripts/build-zero.mjs`).
  ...(hasZero
    ? [
        { from: zeroPdfPath, to: 'zero.pdf', role: 'ZERO v0.01 chapter pdf (primary)' },
        ...(fs.existsSync(zeroContactPath) ? [{ from: zeroContactPath, to: 'zero-contact-sheet.jpg', role: 'ZERO v0.01 preview / contact sheet' }] : []),
        { from: zeroReportPath, to: 'zero-report.json', role: 'ZERO v0.01 build report' },
        ...(fs.existsSync(zeroProofPath) ? [{ from: zeroProofPath, to: 'zero-proof.json', role: 'ZERO v0.01 proof' }] : []),
        ...zeroPages,
      ]
    : []),
];
for (const extra of extras) {
  manifest.files.push({
    file: extra.to, role: extra.role,
    bytes: fs.statSync(extra.from).size, sha256: sha256(extra.from), source: rel(extra.from),
  });
}

const indexHtml = `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${identity.title} — ${CHAPTER.title}</title>
<style>
  body{margin:0;background:#05080f;color:#f4efe3;font-family:system-ui,sans-serif}
  header{padding:2rem 1rem;text-align:center}
  main{max-width:900px;margin:0 auto;padding:0 1rem 3rem}
  figure{margin:0 0 1.5rem}
  img{width:100%;display:block;border-radius:4px}
  figcaption{color:#7dd3fc;font-size:.85rem;padding:.4rem 0}
</style>
</head>
<body>
<header><h1>${identity.title}</h1><p>${CHAPTER.title} · ${pageEntries.length} Seiten · von oben nach unten lesen</p></header>
<main>
${pageEntries.map((p) => `  <figure><img src="${p.file}" alt="${p.id}" loading="lazy"><figcaption>${String(p.order).padStart(2, '0')} · ${p.id}${p.rhythm ? ` · ${p.rhythm}` : ''}</figcaption></figure>`).join('\n')}
</main>
</body>
</html>
`;

const readme = `# ${identity.title}

${CHAPTER.title} · ${pageEntries.length} Seiten · ${CHAPTER.location} · ${CHAPTER.time}
${hasZero ? '\n**Primär: ZERO — v0.01** (`zero-01.jpg` … `zero-04.jpg`, `zero.pdf`, `zero-contact-sheet.jpg`, `zero-report.json`, `zero-proof.json`): die neue Story — Vorstellung, zufällige Begegnung Shinon × Vannon im Forum, mysteriöser Evil Twin, harte Cuts, offenes Ende. Die Seiten unten sind der eingefrorene Abnahme-01-Schnitt (Golden, unverändert).\n' : ''}
Von oben nach unten lesen — die Seiten stehen im \`pages/\`-Ordner in Lesereihenfolge,
\`index.html\` zeigt dieselbe Reihenfolge als Scroll-Ansicht, die PDF ist das ganze Teil in einem Dokument.

| # | Seite | Szene | Rhythmus | Größe |
|---|---|---|---|---|
${pageEntries.map((p) => `| ${String(p.order).padStart(2, '0')} | ${p.id} | ${p.scene ?? ''} | ${p.rhythm ?? ''} | ${p.width}×${p.height} |`).join('\n')}

- Beweis: \`proof.json\` (Abnahme-Checks) und \`report.json\` (Build-Report mit Hashes je Seite).
- Quelle: \`manifest.json\` führt jede Datei mit SHA-256 und Lesereihenfolge.
- Gebaut aus dem Repo-Commit, nicht von Hand zusammengestellt.
- Agent Factory (Daemon/Swarm): https://github.com/vannon091118/agent-factory.git — dieses Repo ist das Manhwa-Kit dazu (Webkit Factory).
`;

if (DRY) {
  console.log(`DRY-RUN ${identity.title} (${identity.tag})`);
  console.log(`  ${pageEntries.length} Seiten, ${(totalBytes / 1024 / 1024).toFixed(2)} MiB → dist/release/${identity.slug}/`);
  for (const p of pageEntries) console.log(`  ${String(p.order).padStart(2, '0')} ${p.file} ${p.width}x${p.height}`);
  console.log(`  + ${extras.length} Dateien (PDF, Kontaktbogen, Report, Proof${fs.existsSync(reviewPath) ? ', Review' : ''})`);
  console.log('  + index.html (Scroll-Ansicht), manifest.json, README.md');
} else {
  fs.mkdirSync(path.join(DIST, 'pages'), { recursive: true });
  for (const page of pageEntries) {
    fs.copyFileSync(path.join(ROOT, page.source), path.join(DIST, page.file));
  }
  for (const extra of extras) {
    fs.copyFileSync(extra.from, path.join(DIST, extra.to));
  }
  fs.writeFileSync(path.join(DIST, 'index.html'), indexHtml);
  fs.writeFileSync(path.join(DIST, 'README.md'), readme);
  fs.writeFileSync(path.join(DIST, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  console.log(`RELEASE ${identity.title} (${identity.tag})`);
  console.log(`  ${pageEntries.length} Seiten → ${rel(DIST)}/`);
  console.log(`  Hinweis für CI: gh release create ${identity.tag} ${rel(DIST)}/* --title "${identity.title}"`);
}
