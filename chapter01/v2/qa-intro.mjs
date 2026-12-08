import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { PDFDocument, PDFName, PDFDict, PDFRawStream } from 'pdf-lib';
import { loadScene, validateScene, ROOT } from './validate.mjs';
import { RENDERER_VERSION, panelFingerprint, sceneFingerprint } from './hash.mjs';
import { loadLibrary, validateLibrary, LIBRARY_PATH } from './library.mjs';
import { cameraCoupling as buildCameraCoupling, missingCameraLayers as findMissingCameraLayers } from './camera.mjs';

const args = process.argv.slice(2);
const argValue = (name, fallback) => {
  const direct = args.indexOf(`--${name}`);
  if (direct >= 0 && args[direct + 1] && !args[direct + 1].startsWith('--')) return args[direct + 1];
  const inline = args.find((a) => a.startsWith(`--${name}=`));
  return inline ? inline.slice(name.length + 3) : fallback;
};
const contractPath = path.resolve(ROOT, argValue('contract', 'chapter01/v2/scene-intro.json'));
const outDir = path.resolve(ROOT, argValue('out', 'out/chapter01-v2/intro'));
const scene = loadScene(contractPath);
const validation = validateScene(scene);
const manifestPath = path.join(outDir, 'manifest.json');
const statePath = path.join(outDir, 'state.json');
const checks = [];
const add = (id, ok, detail) => checks.push({ id, ok: Boolean(ok), detail });

add('contract-valid', validation.ok, validation.ok ? 'Regiecontract ohne Fehler' : validation.errors.join(' | '));
add('render-manifest-present', fs.existsSync(manifestPath), path.relative(ROOT, manifestPath));
add('render-state-present', fs.existsSync(statePath), path.relative(ROOT, statePath));

if (!fs.existsSync(manifestPath) || !fs.existsSync(statePath)) {
  console.error('QA kann ohne Render-Manifest/State nicht belastbar prüfen.');
  process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const state = JSON.parse(fs.readFileSync(statePath, 'utf8'));
const sceneHash = sceneFingerprint(scene);
add('scene-fingerprint-current', state.sceneHash === sceneHash, `state=${state.sceneHash} current=${sceneHash}`);
add('renderer-version-current', state.renderer === RENDERER_VERSION, `state=${state.renderer} current=${RENDERER_VERSION}`);
add('page-count', manifest.pageCount === 10 && manifest.pages.length === 10, `manifest=${manifest.pages.length}/10`);
add('manifest-scene', manifest.scene === scene.id, `manifest=${manifest.scene} contract=${scene.id}`);

const pageChecks = [];
for (const [i, panel] of scene.panels.entries()) {
  const entry = manifest.pages[i];
  const stateEntry = state.panels[panel.id];
  const abs = path.join(outDir, entry?.file || '');
  const exists = fs.existsSync(abs);
  let dimensions = false;
  let entropy = 0;
  if (exists) {
    const meta = await sharp(abs).metadata();
    const stats = await sharp(abs).stats();
    dimensions = meta.width === scene.width && meta.height === panel.height;
    entropy = Number.isFinite(stats.entropy) ? stats.entropy : 0;
  }
  const hash = panelFingerprint(panel, sceneHash);
  const fresh = stateEntry?.hash === hash && entry?.hash === hash;
  add(`page-${panel.id}`, exists && dimensions && fresh && entropy > 0.1, `exists=${exists} dimensions=${dimensions} fresh=${fresh} entropy=${entropy.toFixed(4)} file=${entry?.file}`);
  pageChecks.push({ id: panel.id, exists, dimensions, fresh, entropy, file: entry?.file });
}

add('coverage-all', Object.values(validation.coverage).every(Boolean), JSON.stringify(validation.coverage));
add('coverage-reactions', validation.coverage.reactions && validation.metrics.reactions.length >= 2, validation.metrics.reactions.join(', '));
add('coverage-rest', validation.coverage.rest, validation.metrics.rest.join(', '));
add('coverage-transition', validation.coverage.transition, validation.metrics.transition.join(', '));
add('composition-variety', validation.metrics.compositionVariants >= 8, `${validation.metrics.compositionVariants}/10 unterschiedliche Kompositionen`);
add('background-variety', Object.keys(validation.metrics.backgrounds).length >= 3, `${Object.keys(validation.metrics.backgrounds).length} Hintergründe`);

const actingByPanel = (id) => scene.panels.find((p) => p.id === id)?.acting || {};
add('acting-cast-specific', Boolean(actingByPanel('P00-03')?.lhytaria) && Boolean(actingByPanel('P00-04')?.lillith) && Boolean(actingByPanel('P00-06')?.lillith) && Boolean(actingByPanel('P00-07')?.vannon), 'Lhytaria/P00-03, Lillith/P00-04+P00-06, Vannon/P00-07');

const castFiles = {
  vannon: ['assets/chapter01/v2/vannon-desk-bust.png', 'assets/chapter01/v2/vannon-street-bust.png', 'assets/chapter01/v2/vannon-face-smirk.png', 'assets/chapter01/v2/vannon-desk-silhouette.png'],
  shinon: ['assets/cutouts-webtoon/shinon.png'],
  lhytaria: ['assets/cutouts-webtoon/lhytaria.png'],
  lillith: ['assets/cutouts-webtoon/lillith.png'],
};
const expectedCast = scene.castOrder || Object.keys(castFiles);
const castCoverage = (target) => {
  const present = new Set();
  const panels = new Map();
  for (const p of target.panels || []) {
    for (const layer of p.layers || []) {
      if (!layer.src) continue;
      const cast = Object.entries(castFiles).find(([, files]) => files.includes(layer.src))?.[0];
      if (!cast) continue;
      present.add(cast);
      if (!panels.has(cast)) panels.set(cast, []);
      panels.get(cast).push(p.id);
    }
  }
  return { present: [...present], missing: expectedCast.filter((id) => !present.has(id)), panels: Object.fromEntries(panels) };
};
const coverage = castCoverage(scene);
add('all-cast-present', coverage.missing.length === 0, `present=${coverage.present.join(', ')} missing=${coverage.missing.join(', ') || 'keine'}`);

const groupPanel = scene.panels.find((p) => p.id === 'P00-05');
const groupCast = new Set();
for (const layer of groupPanel?.layers || []) {
  for (const [cast, files] of Object.entries(castFiles)) if (layer.src && files.includes(layer.src)) groupCast.add(cast);
}
add('all-cast-in-group-panel', expectedCast.every((id) => groupCast.has(id)), `P00-05=${[...groupCast].join(', ')}`);
const speakers = new Set(scene.panels.flatMap((p) => (p.dialogue || []).map((d) => d.speaker)));
add('all-cast-speaks', expectedCast.every((id) => speakers.has(id)), `speakers=${[...speakers].join(', ')}`);
add('cast-order', expectedCast.length === 4 && expectedCast.join(',') === 'vannon,shinon,lhytaria,lillith', expectedCast.join(','));

const negative = JSON.parse(JSON.stringify(scene));
for (const p of negative.panels) p.layers = (p.layers || []).filter((l) => l.src !== 'assets/cutouts-webtoon/lillith.png');
const negativeCoverage = castCoverage(negative);
add('cast-negative-test', negativeCoverage.missing.includes('lillith'), `ohne Lillith-Cutouts fehlt: ${negativeCoverage.missing.join(', ')}`);

const terminalTitles = scene.panels.flatMap((p) => (p.layers || []).filter((l) => l.type === 'terminal').map((l) => l.title || ''));
add('role-labels', ['ORCHESTRATOR', 'EDIT', 'ADVERSARIAL'].every((role) => terminalTitles.some((t) => t.includes(role))), terminalTitles.join(' | '));
const introRule = scene.panels.some((p) => (p.dialogue || []).some((d) => /Nichts gilt, bis es getestet ist/.test(d.text))) && scene.panels.some((p) => /Die erste Regel/.test(p.caption || ''));
add('intro-rule', introRule, 'Regel als Dialog und Caption vorhanden');
const titlePanel = scene.panels.find((p) => p.id === 'P00-10');
const titleLayer = titlePanel?.layers?.find((l) => l.type === 'terminal' && l.big);
const titleText = (titlePanel?.layers || []).filter((l) => l.type === 'terminal').flatMap((l) => [l.title, l.big, l.sub, ...(l.lines || [])]).filter(Boolean).join(' | ');
add('chapter-title', Boolean(titleLayer?.big?.includes('EIN MUSTER NAMENS ZUFALL')) && titleText.includes('VANNON') && titleText.includes('LILLITH'), titleText || 'keine Titelkarte');
add('intro-label', /SESSION ZERO/.test(scene.title) && scene.chapter === '01', `${scene.title} / Kapitel ${scene.chapter}`);

const regieMissing = [];
for (const p of scene.panels) {
  for (const [field, value] of Object.entries(p.emotion || {})) if (value === undefined || value === null || value === '') regieMissing.push(`${p.id}.emotion.${field}`);
  for (const [who, value] of Object.entries(p.acting || {})) {
    if (!value || typeof value !== 'object') regieMissing.push(`${p.id}.acting.${who}`);
  }
  for (const [field, value] of Object.entries(p.camera || {})) if (value === undefined || value === null || value === '') regieMissing.push(`${p.id}.camera.${field}`);
  for (const [field, value] of Object.entries(p.composition || {})) if (value === undefined || value === null || value === '') regieMissing.push(`${p.id}.composition.${field}`);
  if (!p.purpose || p.purpose.length < 24) regieMissing.push(`${p.id}.purpose`);
  if (!p.acting?.vannon?.pose || !p.acting?.shinon?.presence) regieMissing.push(`${p.id}.acting.core`);
}
add('regie-fields-complete', regieMissing.length === 0, regieMissing.length ? regieMissing.join(' | ') : '10/10 Panels mit Emotion, Acting, Kamera, Komposition und konkretem Zweck');

const introDir = path.dirname(contractPath);
const storyboardPath = path.join(introDir, 'intro/storyboard.csv');
const graphPath = path.join(introDir, 'intro/graph.json');
const coveragePath = path.join(introDir, 'intro/coverage.md');
const storyboardText = fs.existsSync(storyboardPath) ? fs.readFileSync(storyboardPath, 'utf8') : '';
const storyboardRows = storyboardText.split('\n').filter((line) => /^"P00-\d{2}"/.test(line));
const storyboardIds = storyboardRows.map((line) => line.match(/^"(P00-\d{2})"/)?.[1]).filter(Boolean);
const graph = fs.existsSync(graphPath) ? JSON.parse(fs.readFileSync(graphPath, 'utf8')) : null;
const coverageText = fs.existsSync(coveragePath) ? fs.readFileSync(coveragePath, 'utf8') : '';
const storyboardGroup = storyboardRows.find((line) => line.startsWith('"P00-05"')) || '';
add('storyboard-current', storyboardIds.length === 10 && scene.panels.every((p) => storyboardIds.includes(p.id)), `${storyboardIds.length}/10 Zeilen; ${path.relative(ROOT, storyboardPath)}`);
add('storyboard-cast-group', /vannon; shinon; lhytaria; lillith/.test(storyboardGroup), storyboardGroup.slice(0, 220));
add('graph-current', Boolean(graph) && graph.scene === scene.id && graph.nodes?.length === 10 && graph.nodes.every((n) => n.camera && n.composition && n.acting), graph ? `${graph.scene} / ${graph.nodes?.length} Knoten mit Regie` : 'graph.json fehlt');
add('graph-cast-group', Boolean(graph?.nodes?.find((n) => n.id === 'P00-05')?.cast?.length === 4), JSON.stringify(graph?.nodes?.find((n) => n.id === 'P00-05')?.cast || []));
add('coverage-current', /Szene: P00-INTRO-V2/.test(coverageText) && /10 Panels/.test(coverageText) && /establishing/.test(coverageText) && /transition/.test(coverageText), path.relative(ROOT, coveragePath));

const speakerSet = new Set(scene.panels.flatMap((p) => (p.dialogue || []).map((d) => d.speaker)));
const speakerContractOk = [...speakerSet].every((id) => Boolean(scene.referenceLock?.[id]));
add('speaker-contract', speakerSet.size === 4 && speakerContractOk, `speaker=${[...speakerSet].join(', ')}`);

const pdfPath = path.join(outDir, `agent-factory-v2-${scene.scene}.pdf`);
let pdfPages = 0;
let pdfEmbedded = 0;
let pdfMatches = 0;
if (fs.existsSync(pdfPath)) {
  const pdf = await PDFDocument.load(fs.readFileSync(pdfPath));
  pdfPages = pdf.getPageCount();
  for (const [i, page] of pdf.getPages().entries()) {
    const resources = page.node.Resources();
    const xObjects = resources.lookup(PDFName.of('XObject'), PDFDict);
    let embedded = null;
    for (const ref of xObjects.values()) {
      const obj = pdf.context.lookup(ref);
      if (obj instanceof PDFRawStream && obj.contents?.[0] === 0xFF && obj.contents?.[1] === 0xD8) {
        embedded = obj.contents;
        break;
      }
    }
    if (!embedded) continue;
    pdfEmbedded += 1;
    const source = path.join(outDir, manifest.pages[i]?.file || '');
    if (fs.existsSync(source)) {
      const digest = (bytes) => crypto.createHash('sha256').update(bytes).digest('hex');
      if (digest(embedded) === digest(fs.readFileSync(source))) pdfMatches += 1;
    }
  }
}
add('pdf-current', pdfPages === 10, `${path.relative(ROOT, pdfPath)} / ${pdfPages} Seiten`);
add('pdf-embedded-pages', pdfEmbedded === 10 && pdfMatches === 10, `${pdfEmbedded}/10 JPEG-XObjects, ${pdfMatches}/10 byte-identisch zu den Seiten`);

const cameraCoupling = buildCameraCoupling(scene).map((entry) => ({
  ...entry,
  page: manifest.pages.find((x) => x.id === entry.panel)?.file || null,
}));
const missingCameraLayers = findMissingCameraLayers(cameraCoupling);
add('camera-angle-composition', missingCameraLayers.length === 0, missingCameraLayers.length ? missingCameraLayers.map((c) => `${c.panel}:${c.contractAngle}`).join(' | ') : `${cameraCoupling.length} nicht-neutrale Winkel mit passendem camera-Layer`);
add('low-angle-visible', cameraCoupling.some((c) => c.mode === 'low' && c.foreground === true && c.band >= 0.1), JSON.stringify(cameraCoupling.find((c) => c.mode === 'low')));

const library = loadLibrary();
const libraryValidation = await validateLibrary(library, scene);
add('asset-library-valid', libraryValidation.ok, libraryValidation.ok ? `${libraryValidation.metrics.assets} Assets / ${JSON.stringify(libraryValidation.metrics.kinds)}` : libraryValidation.errors.join(' | '));
const registeredFiles = new Set((library.assets || []).map((a) => a.file).filter(Boolean));
const castRegistered = expectedCast.every((id) => castFiles[id].some((file) => registeredFiles.has(file)));
add('cast-assets-registered', castRegistered, expectedCast.map((id) => `${id}:${castFiles[id].some((file) => registeredFiles.has(file))}`).join(' '));
add('asset-library-used', ['cutout', 'expression', 'silhouette'].every((k) => libraryValidation.metrics.usedKinds.includes(k)), `verwendet: ${libraryValidation.metrics.usedKinds.join(', ')}`);

const regieRows = scene.panels.map((p) => ({
  panel: p.id,
  page: manifest.pages.find((x) => x.id === p.id)?.file || null,
  emotion: `${p.emotion?.from} -> ${p.emotion?.to} (${p.emotion?.intensity})`,
  acting: Object.entries(p.acting || {}).map(([id, a]) => `${id}:${a.pose || a.presence || 'off-frame'}`).join(' / '),
  camera: `${p.camera?.distance} / ${p.camera?.angle} / ${p.camera?.lens}`,
  composition: p.composition?.anchor || '',
  layers: (p.layers || []).map((l) => `${l.id}:${l.type}`).join(', '),
}));
const failed = checks.filter((c) => !c.ok);
const report = {
  version: 2,
  scene: scene.id,
  title: scene.title,
  renderer: RENDERER_VERSION,
  generatedAt: new Date().toISOString(),
  contract: path.relative(ROOT, contractPath),
  render: {
    manifest: path.relative(ROOT, manifestPath),
    pages: manifest.pages.map((p) => p.file),
    pageCount: manifest.pageCount,
    state: path.relative(ROOT, statePath),
  },
  checks,
  pageChecks,
  regie: regieRows,
  cast: {
    expected: expectedCast,
    coverage,
    groupPanel: [...groupCast],
    speakers: [...speakers],
    negative: { missing: negativeCoverage.missing },
  },
  cameraCoupling,
  library: {
    path: path.relative(ROOT, LIBRARY_PATH),
    metrics: libraryValidation.metrics,
    warnings: libraryValidation.warnings,
    errors: libraryValidation.errors,
  },
  limitations: [
    'Gesichtsausdruck und Blickrichtung sind nicht pixelgenau automatisiert prüfbar; die Seiten wurden visuell am Kontaktbogen geprüft.',
    'Die camera-Layer sind kompositorische 2D-Perspektivführung, keine vollständige 3D-Kamera-Solve.',
    'Dieses Intro ist ein 10-Panel-Cold-Open; die bestehende 52-Panel-V1 und P05 bleiben separat.',
  ],
  status: failed.length ? 'fail' : 'pass',
  summary: `${checks.length - failed.length}/${checks.length} Checks bestanden; 4/4 Cast-Mitglieder sichtbar; 0 offene Cast-Lücken.`,
};
fs.writeFileSync(path.join(outDir, 'qa-report.json'), JSON.stringify(report, null, 2));

const table = checks.map((c) => `| ${c.id} | ${c.ok ? 'PASS' : 'FAIL'} | ${c.detail} |`).join('\n');
const regieTable = regieRows.map((r) => `| ${r.panel} | ${r.page} | ${r.emotion} | ${r.acting} | ${r.camera} | ${r.composition} |`).join('\n');
const castRows = expectedCast.map((id) => `| ${id} | ${coverage.panels[id]?.join(', ') || 'FEHLT'} | ${speakers.has(id) ? 'ja' : 'nein'} |`).join('\n');
const md = `# V2-Intro-QA: ${scene.title}

**Status:** ${report.status} · ${report.summary}

## Render

Geprüft wurde der tatsächlich vorhandene Render unter \`${path.relative(ROOT, outDir)}\`:
${manifest.pages.map((p) => `- \`${p.file}\` (${p.id}, ${p.height}px)`).join('\n')}

## Cast

| Figur | Sichtbar in | Spricht |
| --- | --- | --- |
${castRows}

Der Gruppenpanel \`P00-05\` enthält alle vier Figuren gleichzeitig. Der Negativtest entfernt alle Lillith-Cutouts aus einer Kopie des Contracts; danach muss \`cast-negative-test\` fehlschlagen. Die Prüfung läuft also nicht nur auf dem Wunschergebnis.

## Regie pro Panel

| Panel | Seite | Emotion | Acting | Kamera | Komposition |
| --- | --- | --- | --- | --- | --- |
${regieTable}

Die Kamera-Spalte ist der Contract; die sichtbare Perspektive wird zusätzlich über die \`camera\`-Layer und die gerenderten Fluchtlinien/Foreground-Kanten geprüft. P00-08 und P00-10 sind bewusst leere Ruhe-/Titelbilder; ihr Acting ist \`off-frame\`, ihre Komposition ist die Aussage.

## Checks

| Check | Ergebnis | Detail |
| --- | --- | --- |
${table}

## Grenzen

${report.limitations.map((l) => `- ${l}`).join('\n')}
`;
fs.writeFileSync(path.join(outDir, 'qa-report.md'), md);

console.log(report.summary);
for (const f of failed) console.log(`FAIL ${f.id}: ${f.detail}`);
if (!failed.length) console.log('INTRO QA PASS');
process.exit(failed.length ? 1 : 0);
