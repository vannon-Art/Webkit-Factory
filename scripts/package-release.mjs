// Package one built chapter part for its GitHub Release.
//
// Release artifacts: pdf, html, jpg — plus two open asset packs as zip
// (templates, cast & production; built by scripts/build-asset-zips.mjs,
// deterministic store-zips with a SOURCE license page inside):
//   dist/release/<slug>/
//     zero-01.jpg … zero-04.jpg   ZERO v0.01 pages (primary story)
//     *.jpg (flat names)          Abnahme 01 pages (frozen golden cut);
//                                 flat because GitHub Release assets lose
//                                 folders — index.html must resolve after
//                                 downloading every asset into one folder.
//     zero-contact-sheet.jpg      ZERO preview sheet
//     contact-sheet.jpg           Abnahme preview sheet
//     <n>-layouts.jpg             layout catalog sheet (19 fixed + 20 action)
//     zero.pdf                    ZERO chapter pdf
//     <slug>.pdf                  Abnahme 01 chapter pdf
//     index.html                  vertical webtoon scroll view (ZERO first)
//     assets-templates.zip        open pack: 192 matrix + plates + refs
//     assets-cast-production.zip  open pack: cast, portraits, fonts, catalog
// Release notes are written next to the staging dir (dist/<slug>-notes.md),
// never inside it, so they are not uploaded as an asset. Internal build
// records (report.json/proof.json in out/) stay local and gate the build;
// they are not release artifacts.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { CHAPTER, ROOT, abs } from '../chapter.config.mjs';
import { releaseIdentity } from './release-config.mjs';
import { writeAssetPacks } from './build-asset-zips.mjs';
import { loadChapterModule } from './chapter-modules.mjs';

const { PAGE_SHEET } = await loadChapterModule('pageLayouts');
const layoutsSheetName = path.basename(PAGE_SHEET);

const DRY = process.argv.includes('--dry-run');
const identity = releaseIdentity();
const OUT = abs(CHAPTER.out);
const DIST = path.join(ROOT, 'dist', 'release', identity.slug);
const NOTES = path.join(ROOT, 'dist', `${identity.slug}-notes.md`);

const rel = (file) => path.relative(ROOT, file).split(path.sep).join('/');

function requireFile(file, label) {
  if (!fs.existsSync(file)) {
    throw new Error(`${label} fehlt: ${rel(file)} — zuerst npm run abnahme ausführen`);
  }
  return file;
}

// Internal only: report/proof in out/ gate the build, never ship.
const report = JSON.parse(fs.readFileSync(requireFile(path.join(OUT, 'report.json'), 'Report'), 'utf8'));
if (!Array.isArray(report.pages) || !report.pages.length) {
  throw new Error('report.json enthält keine Seiten');
}
const pdfPath = requireFile(path.join(OUT, 'abnahme.pdf'), 'PDF');
const contactPath = requireFile(path.join(OUT, 'contact-sheet.jpg'), 'Kontaktbogen');
const layoutsSheet = abs(PAGE_SHEET);

// ZERO v0.01 is the primary story of this release (built by
// scripts/build-zero.mjs in CI/local preview). The frozen Abnahme 01 pages
// stay in the same release as the golden acceptance cut — same slug, no
// second tag. ZERO files are optional here so an Abnahme-only local package
// still works; CI builds ZERO first, so they are present there.
const zeroDir = path.join(ROOT, 'out/zero');
const zeroReportPath = path.join(zeroDir, 'report.json');
const zeroPdfPath = path.join(zeroDir, 'zero.pdf');
const zeroContactPath = path.join(zeroDir, 'contact-sheet.jpg');
const hasZero = fs.existsSync(zeroReportPath) && fs.existsSync(zeroPdfPath);
const zeroPages = [];
if (hasZero) {
  const zeroReport = JSON.parse(fs.readFileSync(zeroReportPath, 'utf8'));
  for (const [index, zpage] of (zeroReport.pages || []).entries()) {
    const src = path.join(zeroDir, zpage.file);
    if (!fs.existsSync(src)) continue;
    zeroPages.push({
      src, to: `zero-${String(index + 1).padStart(2, '0')}.jpg`,
      order: index + 1, id: zpage.id, width: zpage.width ?? null, height: zpage.height ?? null,
    });
  }
}

const pageEntries = [];
for (const [index, page] of report.pages.entries()) {
  const src = requireFile(path.join(OUT, page.file), `Seite ${page.id}`);
  const meta = await sharp(src).metadata();
  pageEntries.push({
    order: index + 1, id: page.id, scene: page.scene ?? null, rhythm: page.rhythm ?? null,
    width: meta.width ?? page.width ?? null, height: meta.height ?? page.height ?? null,
    source: rel(src), file: path.basename(src),
  });
}
const totalBytes = [...pageEntries.map((p) => fs.statSync(path.join(ROOT, p.source)).size),
  ...zeroPages.map((p) => fs.statSync(p.src).size)].reduce((a, b) => a + b, 0);

// The release asset set (pdf + html + jpg only). `index.html` and the notes
// file are generated below; everything listed here is a copy.
const assets = [
  ...zeroPages.map((p) => ({ from: p.src, to: p.to })),
  ...pageEntries.map((p) => ({ from: path.join(ROOT, p.source), to: p.file })),
  { from: pdfPath, to: `${identity.slug}.pdf` },
  ...(hasZero ? [{ from: zeroPdfPath, to: 'zero.pdf' }] : []),
  { from: contactPath, to: 'contact-sheet.jpg' },
  ...(fs.existsSync(zeroContactPath) && hasZero ? [{ from: zeroContactPath, to: 'zero-contact-sheet.jpg' }] : []),
  ...(fs.existsSync(layoutsSheet) ? [{ from: layoutsSheet, to: layoutsSheetName }] : []),
];

const figure = (file, caption) => `  <figure><img src="${file}" alt="${caption}" loading="lazy"><figcaption>${caption}</figcaption></figure>`;

const indexHtml = `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${identity.title} — ZERO v0.01</title>
<style>
  body{margin:0;background:#05080f;color:#f4efe3;font-family:system-ui,sans-serif}
  header{padding:2rem 1rem;text-align:center}
  .sub{color:#7dd3fc}
  main{max-width:900px;margin:0 auto;padding:0 1rem 3rem}
  h2{text-align:center;margin:2.5rem 0 1rem}
  figure{margin:0 0 1.5rem}
  img{width:100%;display:block;border-radius:4px}
  figcaption{color:#7dd3fc;font-size:.85rem;padding:.4rem 0}
</style>
</head>
<body>
<header><h1>${identity.title}</h1><p>ZERO — v0.01 · von oben nach unten lesen</p><p class="sub">Shinon × Vannon im Forum · Evil Twin · offenes Ende</p></header>
<main>
${hasZero ? `<h2>ZERO — v0.01</h2>\n${zeroPages.map((p) => figure(p.to, `${String(p.order).padStart(2, '0')} · ${p.id}`)).join('\n')}\n` : ''}<h2>${CHAPTER.title} (eingefroren)</h2>
${pageEntries.map((p) => figure(p.file, `${String(p.order).padStart(2, '0')} · ${p.id}${p.rhythm ? ` · ${p.rhythm}` : ''}`)).join('\n')}
</main>
</body>
</html>
`;

const notes = `# ${identity.title}

ZERO — v0.01 · ${CHAPTER.title} · ${pageEntries.length} Abnahme-Seiten${hasZero ? ` + ${zeroPages.length} ZERO-Seiten` : ''} · ${CHAPTER.location} · ${CHAPTER.time}

Von oben nach unten lesen: \`index.html\` ist die Scroll-Ansicht (ZERO zuerst, dann der eingefrorene Abnahme-01-Schnitt), die PDFs sind die Kapitel als ein Dokument, die JPGs die einzelnen Seiten.

- ZERO v0.01: \`zero-01.jpg\` … \`zero-04.jpg\`, \`zero.pdf\`, \`zero-contact-sheet.jpg\` — Vorstellung, zufällige Begegnung Shinon × Vannon im Forum, mysteriöser Evil Twin, harte Cuts, offenes Ende.
- Abnahme 01 (Golden, unverändert): die flachen Seiten-JPGs (\`00-artwork-hd.jpg\` … \`06-dialogue.jpg\`), \`${identity.slug}.pdf\`, \`contact-sheet.jpg\`, \`${layoutsSheetName}\`.
- Offene Asset-Packs (ZIP, mit SOURCE-Lizenzseite): \`assets-templates.zip\` (192er-Template-Matrix, Ambiente/Effekte, Referenzpack) und \`assets-cast-production.zip\` (Cast 4×3, Porträts, Visual-Assets-Katalog, Fonts mit OFL-Texten).
- Gebaut aus dem Repo-Commit, nicht von Hand zusammengestellt.
- Agent Factory (Daemon/Swarm): https://github.com/vannon091118/agent-factory.git — dieses Repo ist das Manhwa-Kit dazu (Webkit Factory).
`;

if (DRY) {
  console.log(`DRY-RUN ${identity.title} (${identity.tag}) — nur pdf + html + jpg`);
  console.log(`  ${zeroPages.length} ZERO- + ${pageEntries.length} Abnahme-Seiten, ${(totalBytes / 1024 / 1024).toFixed(2)} MiB → dist/release/${identity.slug}/`);
  for (const p of zeroPages) console.log(`  Z${p.id} ${p.to} ${p.width}x${p.height}`);
  for (const p of pageEntries) console.log(`  ${String(p.order).padStart(2, '0')} ${p.file} ${p.width}x${p.height}`);
  console.log(`  + ${assets.length - zeroPages.length - pageEntries.length} Dateien (PDFs, Kontaktbögen, Layouts)`);
  console.log('  + index.html (Scroll-Ansicht) + 2 Asset-ZIPs (templates, cast & production)');
  console.log('  Notes: dist/' + `${identity.slug}-notes.md (wird nicht hochgeladen)`);
} else {
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });
  for (const asset of assets) {
    const target = path.join(DIST, asset.to);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(asset.from, target);
  }
  fs.writeFileSync(path.join(DIST, 'index.html'), indexHtml);
  const packs = await writeAssetPacks(DIST);
  for (const p of packs) console.log(`  ${p.file}: ${p.entries} Einträge, ${(p.bytes / 1024 / 1024).toFixed(2)} MiB`);
  fs.mkdirSync(path.dirname(NOTES), { recursive: true });
  fs.writeFileSync(NOTES, notes);
  console.log(`RELEASE ${identity.title} (${identity.tag})`);
  console.log(`  ${assets.length + packs.length + 1} Dateien (pdf/html/jpg + 2 Asset-ZIPs) → ${rel(DIST)}/`);
  console.log(`  Notes (nicht als Asset): ${rel(NOTES)}`);
}
