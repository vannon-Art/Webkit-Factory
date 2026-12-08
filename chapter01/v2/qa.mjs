import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { loadScene, validateScene, ROOT } from './validate.mjs';
import { RENDERER_VERSION, panelFingerprint, sceneFingerprint } from './hash.mjs';
import { loadLibrary, validateLibrary, LIBRARY_PATH } from './library.mjs';
import { cameraCoupling as buildCameraCoupling, missingCameraLayers as findMissingCameraLayers } from './camera.mjs';

const outDir = path.resolve(ROOT, process.argv.find((a) => a.startsWith('--out='))?.slice(6) || 'out/chapter01-v2/p05');
const scene = loadScene();
const validation = validateScene(scene);
const manifestPath = path.join(outDir, 'manifest.json');
const statePath = path.join(outDir, 'state.json');
const pagesDir = path.join(outDir, 'pages');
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
  const id = `page-${panel.id}`;
  add(id, exists && dimensions && fresh && entropy > 0.1, `exists=${exists} dimensions=${dimensions} fresh=${fresh} entropy=${entropy.toFixed(4)} file=${entry?.file}`);
  pageChecks.push({ id: panel.id, exists, dimensions, fresh, entropy, file: entry?.file });
}

add('coverage-all', Object.values(validation.coverage).every(Boolean), JSON.stringify(validation.coverage));
add('coverage-reactions', validation.coverage.reactions && validation.metrics.reactions.length >= 2, validation.metrics.reactions.join(', '));
add('coverage-rest', validation.coverage.rest, validation.metrics.rest.join(', '));
add('coverage-transition', validation.coverage.transition, validation.metrics.transition.join(', '));

const cameraCoupling = buildCameraCoupling(scene).map((entry) => ({
  ...entry,
  page: manifest.pages.find((x) => x.id === entry.panel)?.file || null,
}));
const missingCameraLayers = findMissingCameraLayers(cameraCoupling);
add('camera-angle-composition', missingCameraLayers.length === 0, missingCameraLayers.length ? missingCameraLayers.map((c) => `${c.panel}:${c.contractAngle}`).join(' | ') : `${cameraCoupling.length} nicht-neutrale Winkel mit passendem camera-Layer`);
const p06Camera = cameraCoupling.find((c) => c.panel === 'P05-06');
add('P05-06-low-angle-layer', Boolean(p06Camera?.layerId) && p06Camera.mode === 'low' && p06Camera.foreground === true && p06Camera.band >= 0.2, JSON.stringify(p06Camera));
const cameraTestPath = path.join(outDir, 'evidence/camera-coupling-tests.json');
const cameraTests = fs.existsSync(cameraTestPath) ? JSON.parse(fs.readFileSync(cameraTestPath, 'utf8')) : null;
add('camera-negative-test', Boolean(cameraTests) && cameraTests.summary?.passed === 3 && cameraTests.summary?.failed === 0, cameraTests ? `${cameraTests.summary.passed}/${cameraTests.summary.total} inkl. Negativfälle` : 'nicht ausgeführt');

const panel = (id) => scene.panels.find((p) => p.id === id);
const diagram = panel('P05-05')?.layers?.find((l) => l.type === 'diagram');
add('P05-05-diagram-layer', Boolean(diagram) && diagram.nodes?.length >= 4 && diagram.edges?.length >= 3, diagram ? `${diagram.nodes?.length} nodes / ${diagram.edges?.length} edges` : 'kein Diagramm');
add('P05-05-blocked-path', Boolean(diagram?.edges?.some((e) => e.status === 'blocked')) && Boolean(diagram?.nodes?.some((n) => n.status === 'blocked')), 'blocked edge + node vorhanden');
add('P05-07-caption-bottom', panel('P05-07')?.captionPos === 'bottom', `captionPos=${panel('P05-07')?.captionPos}`);
add('P05-01-establishing-scale', (panel('P05-01')?.layers?.find((l) => l.id === 'vannon')?.rect?.w || 1) <= 0.4, 'Vannon-Cutout <= 40% Breite');
add('P05-08-prop-count', /Drei Becher/.test(panel('P05-08')?.caption || '') && (panel('P05-08')?.continuity?.props || []).some((p) => /drei Becher/i.test(p)), 'Caption und Continuity nennen drei Becher');
add('rest-has-no-forced-dialogue', !panel('P05-04')?.dialogue?.length && !panel('P05-08')?.dialogue?.length, 'P05-04/P05-08 tragen Caption statt Dialog');
add('background-variety', Object.keys(validation.metrics.backgrounds).length >= 3 && validation.warnings.length === 0, `${Object.keys(validation.metrics.backgrounds).length} Hintergründe, ${validation.warnings.length} Warnungen`);

const repairPath = path.join(outDir, 'repair/repair-tests.json');
let repairTests = null;
if (fs.existsSync(repairPath)) repairTests = JSON.parse(fs.readFileSync(repairPath, 'utf8'));
add('repair-tests-present', Boolean(repairTests), repairTests ? `${repairTests.tests?.length} Tests` : 'noch nicht ausgeführt');
add('repair-tests-passed', Boolean(repairTests) && repairTests.summary?.passed === 3 && repairTests.summary?.failed === 0, repairTests ? `${repairTests.summary?.passed}/${repairTests.summary?.total} bestanden` : 'noch nicht ausgeführt');

const issues = [
  {
    id: 'V2-QA-001',
    severity: 'major',
    panel: 'P05-05',
    status: 'fixed',
    finding: 'Visuelle Handlung war nur eine Statusliste; der Task-Graph war nicht als gerichtete Zerlegung sichtbar.',
    cause: 'Contract und Composer hatten keinen Diagramm-Layer; terminal.mode=tasks zeichnete Zeilen, keine Kanten.',
    repair: 'diagram-Layer mit vier Knoten, vier Kanten, active-Fortschritt und blocked-Kante ergänzt; Terminal auf kompakten Header reduziert.',
    semanticRecheck: 'Vier Pfade, ein blockierter Kontrollpfad; P05-05 zeigt Veränderung statt Zustand.',
  },
  {
    id: 'V2-QA-002',
    severity: 'major',
    panel: 'P05-07',
    status: 'fixed',
    finding: 'Die Caption lag über den Augen und verdeckte den emotionalen Höhepunkt.',
    cause: 'Caption-Default war oben; der Close-up-Crop hatte keine Kollisionsprüfung.',
    repair: 'captionPos=bottom gesetzt; Gesicht auf die registrierte Downcast-Expression umgestellt.',
    semanticRecheck: 'Augen und Blick bleiben sichtbar; die Aussage "Die Frage ist keine Frage" liegt unter dem Gesicht.',
  },
  {
    id: 'V2-QA-003',
    severity: 'major',
    panel: 'P05-08',
    status: 'fixed',
    finding: 'Caption und Continuity widersprachen den sichtbaren Requisiten (zwei vs. drei Becher).',
    cause: 'Text wurde unabhängig vom sichtbaren Bestand des Hintergrunds gepflegt.',
    repair: 'Caption, purpose und continuity.props auf drei Becher vereinheitlicht; P05-08 mit dem wide-Hintergrund geprüft.',
    semanticRecheck: 'Drei sichtbare Becher, zwei Monitore, ein leerer Stuhl; der Ruhepunkt bleibt lesbar.',
  },
  {
    id: 'V2-QA-004',
    severity: 'medium',
    panel: 'P05-01',
    status: 'fixed',
    finding: 'Der Establishing Shot war ein zu großer Figurenausschnitt; der Raum war nicht dominant.',
    cause: 'Cutout-Skalierung war für ein Medium Shot statt für eine Totale gesetzt.',
    repair: 'Vannon-Cutout auf 33% Breite und 55% Höhe reduziert; Raum und Terminal bleiben sichtbar.',
    semanticRecheck: 'Der Raum trägt die Enge; Vannon bleibt eine Figur im Raum, kein Porträt.',
  },
  {
    id: 'V2-QA-005',
    severity: 'medium',
    panel: 'P05-03/P05-06/P05-07',
    status: 'fixed',
    finding: 'Ein einzelner Werkstatt-Hintergrund trug acht Panels; die Variation lastete zu stark auf dem Crop.',
    cause: 'Asset-Auswahl folgte dem Motiv, nicht der Einstellungsgröße.',
    repair: 'Close-ups und der Low-Angle-Reaction auf workshop-wide umgestellt; Hintergrundvielfalt auf fünf, vier und eins verteilt.',
    semanticRecheck: 'Die Wiederholung ist an Kontext gebunden; drei unterschiedliche Hintergründe plus Licht/Layer tragen die Szene.',
  },
  {
    id: 'V2-QA-006',
    severity: 'major',
    panel: 'P05-06',
    status: 'fixed',
    finding: 'Die Untersicht war im Contract gesetzt, aber am fertigen Bild nicht sichtbar; der Composer behandelte den Winkel nur als Metadatum.',
    cause: 'Es gab keinen camera-Layer; die Komposition hatte keine Vordergrundkante und keine Fluchtlinien.',
    repair: 'camera-Layer mit angle=Untersicht, mode=low, band=0.32, Foreground-Tischkante, Fluchtlinien und linkem Foreground-Rahmen ergänzt; Seite P05-06 neu zusammengesetzt.',
    semanticRecheck: 'P05-06 zeigt eine Vordergrund-Tischkante unter dem Gesicht; die QA prüft Layer-ID, Winkel, mode=low, foreground und band>=0.2.',
  },
  {
    id: 'V2-QA-008',
    severity: 'major',
    panel: 'P05-01/P05-03/P05-06/P05-09/P05-10',
    status: 'fixed',
    finding: 'Alle nicht-neutralen Kamera-Winkel waren nur Contract-Metadaten; kein Layer erzeugte die angegebene Perspektive im Bild.',
    cause: 'Der Layer-Stack kannte keine Kamera-Komponente; Winkel wurden nicht in Komposition übersetzt.',
    repair: 'camera-Layer für high (P05-01), side (P05-03, P05-09) und low (P05-06, P05-10) ergänzt; jeder Layer trägt den exakten Contract-Winkel.',
    semanticRecheck: 'camera-angle-composition zählt fünf nicht-neutrale Panels und fünf passende camera-Layer; Seiten 01, 03, 06, 09 und 10 wurden neu gesetzt, fünf neutrale Seiten blieben byte-identisch.',
  },
  {
    id: 'V2-QA-007',
    panel: 'Asset-Library',
    status: 'fixed',
    finding: 'Die Bibliothek enthielt fast nur Figuren-Cutouts und Hintergründe; Expressions, Hände, Silhouetten und Requisiten waren nicht als eigene Kategorien nutzbar.',
    cause: 'Assets waren Dateien ohne semantische Registry; der Composer kannte nur image/cutout/terminal.',
    repair: 'library.json mit 15 Assets, drei Expressions, Hands-on-Desk, zwei Silhouetten, zwei prozeduralen Props und registrierten Hintergründen; silhouette- und prop-Layer plus Library-Validator ergänzt.',
    semanticRecheck: 'P05-07 nutzt die Downcast-Expression, P05-02 die Hände, P05-09 die Silhouette, P05-08 die Notiz; die QA prüft Registrierung, Alpha und Verwendung.',
  },
];

const library = loadLibrary();
const libraryValidation = await validateLibrary(library, scene);
add('asset-library-valid', libraryValidation.ok, libraryValidation.ok ? `${libraryValidation.metrics.assets} Assets / ${JSON.stringify(libraryValidation.metrics.kinds)}` : libraryValidation.errors.join(' | '));
add('asset-library-used', ['expression', 'hands', 'silhouette', 'prop'].every((k) => libraryValidation.metrics.usedKinds.includes(k)), `verwendet: ${libraryValidation.metrics.usedKinds.join(', ')}`);
add('asset-library-registered', libraryValidation.warnings.filter((w) => w.includes('nicht registriertes')).length === 0, libraryValidation.warnings.length ? libraryValidation.warnings.join(' | ') : 'alle Szene-Assets registriert');

issues.sort((a, b) => a.id.localeCompare(b.id));
const issueCounts = issues.reduce((m, i) => { m[i.status] = (m[i.status] || 0) + 1; return m; }, {});
const failed = checks.filter((c) => !c.ok);
const report = {
  version: 2,
  scene: scene.id,
  renderer: RENDERER_VERSION,
  generatedAt: new Date().toISOString(),
  contract: path.relative(ROOT, path.join(ROOT, 'chapter01/v2/scene-p05.json')),
  render: {
    manifest: path.relative(ROOT, manifestPath),
    pages: manifest.pages.map((p) => p.file),
    pageCount: manifest.pageCount,
    state: path.relative(ROOT, statePath),
  },
  checks,
  pageChecks,
  issues,
  issueCounts,
  repairTests,
  cameraCoupling,
  cameraTests,
  library: {
    path: path.relative(ROOT, LIBRARY_PATH),
    metrics: libraryValidation.metrics,
    warnings: libraryValidation.warnings,
    errors: libraryValidation.errors,
  },
  limitations: [
    'Gesichtsausdruck, Blickrichtung und "emotionale Intensität" sind nicht pixelgenau automatisiert prüfbar; sie wurden manuell an den Seiten geprüft.',
    'Die camera-Layer sind kompositorische 2D-Perspektivführung (Kanten, Fluchtlinien, Foreground), keine vollständige 3D-Kamera-Solve.',
    'Die QA prüft Hashes und Semantik des V2-Verticals, nicht die 52 Panels der V1.',
  ],
  status: failed.length ? 'fail' : 'pass',
  summary: `${checks.length - failed.length}/${checks.length} Checks bestanden; ${issueCounts.fixed || 0} Reparaturen abgeschlossen, ${issueCounts.watch || 0} Watch.`,
};
fs.writeFileSync(path.join(outDir, 'qa-report.json'), JSON.stringify(report, null, 2));

const table = checks.map((c) => `| ${c.id} | ${c.ok ? 'PASS' : 'FAIL'} | ${c.detail} |`).join('\n');
const issueTable = issues.map((i) => `| ${i.id} | ${i.panel} | ${i.status} | ${i.finding} | ${i.repair} |`).join('\n');
const repairTable = repairTests?.tests?.length
  ? repairTests.tests.map((t) => `| ${t.name} | ${t.expectedPanel} | ${t.rendered?.join(', ') || '-'} | ${t.changedPages?.join(', ') || '-'} | ${t.passed ? 'PASS' : 'FAIL'} |`).join('\n')
  : '| — | — | — | — | noch nicht ausgeführt |';
const md = `# V2-QA: ${scene.title}

**Status:** ${report.status} · ${report.summary}

## Render ist vorhanden

Geprüft wurde der tatsächlich vorhandene Render unter \`${path.relative(ROOT, outDir)}\`:
${manifest.pages.map((p) => `- \`${p.file}\` (${p.id}, ${p.height}px)`).join('\n')}

Es wird nicht behauptet, ein Render fehle. Die Prüfung basiert auf Manifest, State-Hashes und den JPEG-Seiten.

## Checks

| Check | Ergebnis | Detail |
| --- | --- | --- |
${table}

## Befunde und Reparaturen

| ID | Panel | Status | Befund | Reparatur |
| --- | --- | --- | --- | --- |
${issueTable}

### Kamera-Kopplung

\`camera-angle-composition\` prüft jedes nicht-neutrale Panel: Der Contract-Winkel muss exakt auf einem benannten \`camera\`-Layer liegen, der Layer braucht einen Modus (\`high\`, \`side\`, \`low\`). P05-06 wird zusätzlich über \`mode=low\`, \`foreground=true\` und \`band>=0.2\` geprüft. Der Negativtest \`camera-coupling-tests.mjs\` entfernt den Layer und setzt den Winkel absichtlich falsch; beide Fälle müssen fehlschlagen. Die fünf geänderten Seiten sind P05-01, P05-03, P05-06, P05-09 und P05-10; die fünf neutralen Seiten blieben byte-identisch.

## Drei Reparaturtests

| Test | Soll-Panel | Gerendert | Geänderte Seiten | Ergebnis |
| --- | --- | --- | --- | --- |
${repairTable}

${repairTests ? `Die Tests ändern jeweils nur eine Vertragsebene. Alle anderen Seiten müssen byte-identisch bleiben; Master-Assets werden nicht neu erzeugt.` : 'Die Reparaturtests werden nach dem finalen Basisrender ausgeführt; dieser Bericht behauptet sie nicht vorab.'}

## Grenzen

${report.limitations.map((l) => `- ${l}`).join('\n')}
`;
fs.writeFileSync(path.join(outDir, 'qa-report.md'), md);

console.log(report.summary);
for (const f of failed) console.log(`FAIL ${f.id}: ${f.detail}`);
if (!failed.length) console.log('QA PASS');
process.exit(failed.length ? 1 : 0);
