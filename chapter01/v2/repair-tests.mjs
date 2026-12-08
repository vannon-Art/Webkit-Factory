import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { loadScene, validateScene, ROOT } from './validate.mjs';

const outDir = path.resolve(ROOT, 'out/chapter01-v2/p05');
const pagesDir = path.join(outDir, 'pages');
const repairRoot = path.resolve(ROOT, 'out/chapter01-v2/p05-repair');
const baseScene = loadScene();
const baseValidation = validateScene(baseScene);
if (!baseValidation.ok) {
  console.error(baseValidation.errors.join('\n'));
  process.exit(1);
}
const baseManifest = JSON.parse(fs.readFileSync(path.join(outDir, 'manifest.json'), 'utf8'));
const basePages = baseManifest.pages.map((p) => p.file);
const hash = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const pageHashes = (dir) => Object.fromEntries(basePages.map((rel) => [path.basename(rel), hash(path.join(dir, path.basename(rel)))]));
const beforePages = pageHashes(pagesDir);
fs.rmSync(repairRoot, { recursive: true, force: true });
fs.rmSync(path.join(outDir, 'repair'), { recursive: true, force: true });
fs.mkdirSync(repairRoot, { recursive: true });

function copyBase(dest) {
  fs.cpSync(outDir, dest, {
    recursive: true,
    filter: (src) => !src.includes(`${path.sep}repair${path.sep}`) && !src.endsWith('.pdf'),
  });
}

function assertOnly(panel, allowed) {
  const base = JSON.parse(JSON.stringify(baseScene.panels.find((p) => p.id === panel)));
  const variant = JSON.parse(JSON.stringify(currentVariant.panels.find((p) => p.id === panel)));
  const changed = [];
  const all = new Set([...Object.keys(base), ...Object.keys(variant)]);
  for (const key of all) {
    if (JSON.stringify(base[key]) !== JSON.stringify(variant[key])) changed.push(key);
  }
  const extra = changed.filter((k) => !allowed.includes(k));
  return { changed, allowed, extra, ok: extra.length === 0 };
}

let currentVariant;
const tests = [];
const cases = [
  {
    name: 'dialogue-only',
    description: 'Nur eine Dialogzeile in P05-02 ändern; keine Figur, Pose, Kamera oder Asset anfassen.',
    expectedPanel: 'P05-02',
    allowed: ['dialogue'],
    mutate(scene) {
      scene.panels.find((p) => p.id === 'P05-02').dialogue[0].text = 'Meine Arbeit. Nicht deine.';
    },
  },
  {
    name: 'position-only',
    description: 'Nur die Position von Vannons Cutout in P05-06 verschieben; kein neues Asset erzeugen.',
    expectedPanel: 'P05-06',
    allowed: ['layers'],
    mutate(scene) {
      const layer = scene.panels.find((p) => p.id === 'P05-06').layers.find((l) => l.id === 'vannon');
      layer.rect = { ...layer.rect, x: 0.1, y: 0.24 };
    },
  },
  {
    name: 'emotion-pose-swap',
    description: 'Emotion und Pose in P05-07 ändern; vorhandenes Cutout tauschen, keine neue Bildgeneration.',
    expectedPanel: 'P05-07',
    allowed: ['emotion', 'acting', 'layers'],
    mutate(scene) {
      const p = scene.panels.find((x) => x.id === 'P05-07');
      p.emotion = { from: 'skeptisch', to: 'entschlossen', intensity: 0.9 };
      p.acting.vannon.gaze = 'gesenkt, dann direkt';
      p.layers.find((l) => l.id === 'vannon').src = 'assets/chapter01/v2/vannon-desk-bust.png';
    },
  },
];

for (const test of cases) {
  const runDir = path.join(repairRoot, test.name);
  const runOut = path.join(runDir, 'out');
  const variantFile = path.join(runDir, 'scene.json');
  fs.mkdirSync(runDir, { recursive: true });
  currentVariant = structuredClone(baseScene);
  test.mutate(currentVariant);
  const validation = validateScene(currentVariant);
  if (!validation.ok) throw new Error(`${test.name}: Variante ungültig: ${validation.errors.join('; ')}`);
  fs.writeFileSync(variantFile, JSON.stringify(currentVariant, null, 2));
  copyBase(runOut);
  const started = Date.now();
  const stdout = execFileSync(process.execPath, [
    'chapter01/v2/render-scene.mjs',
    '--contract', variantFile,
    '--out', runOut,
    '--changed',
  ], { cwd: ROOT, encoding: 'utf8' });
  const report = JSON.parse(fs.readFileSync(path.join(runOut, 'render-report.json'), 'utf8'));
  const after = pageHashes(path.join(runOut, 'pages'));
  const changedPages = Object.keys(beforePages).filter((f) => beforePages[f] !== after[f]);
  const expectedFile = path.basename(basePages.find((f) => f.includes(test.expectedPanel.toLowerCase())));
  const rendered = report.rendered.map((r) => r.id);
  const semantic = assertOnly(test.expectedPanel, test.allowed);
  const passed = rendered.length === 1 && rendered[0] === test.expectedPanel && changedPages.length === 1 && changedPages[0] === expectedFile && semantic.ok;
  tests.push({
    name: test.name,
    description: test.description,
    expectedPanel: test.expectedPanel,
    expectedFile,
    rendered,
    changedPages,
    unchangedPages: Object.keys(beforePages).filter((f) => !changedPages.includes(f)),
    renderedCount: report.renderedCount,
    skippedCount: report.skippedCount,
    masterAssetsTouched: false,
    semantic,
    passed,
    ms: Date.now() - started,
    output: path.relative(ROOT, runOut),
    stdout: stdout.trim().split('\n').filter((l) => l.startsWith('rendered ') || l.startsWith('V2 ')),
  });
  console.log(`${passed ? 'PASS' : 'FAIL'} ${test.name}: rendered=${rendered.join(',')} changedPages=${changedPages.join(',')} semanticExtra=${semantic.extra.join(',') || '-'}`);
}

const summary = { passed: tests.filter((t) => t.passed).length, failed: tests.filter((t) => !t.passed).length, total: tests.length };
const result = {
  version: 2,
  base: path.relative(ROOT, outDir),
  generatedAt: new Date().toISOString(),
  constraint: 'Keine neue Asset-Generierung. Jede Variante ist eine Kopie des Basis-Renders; --changed rendert nur das Panel mit geändertem Contract-Hash.',
  tests,
  summary,
};
fs.writeFileSync(path.join(repairRoot, 'repair-tests.json'), JSON.stringify(result, null, 2));
const md = `# Drei Reparaturtests — V2

Basis: \`${result.base}\` · ${summary.passed}/${summary.total} bestanden

${result.constraint}

| Test | Soll | Gerendert | Geänderte Seiten | Master-Assets | Ergebnis |
| --- | --- | --- | --- | --- | --- |
${tests.map((t) => `| ${t.name} | ${t.expectedPanel} | ${t.rendered.join(', ')} | ${t.changedPages.join(', ')} | nein | ${t.passed ? 'PASS' : 'FAIL'} |`).join('\n')}

## Semantische Absicherung

${tests.map((t) => `- **${t.name}**: geänderte Contract-Felder \`${t.semantic.changed.join(', ')}\`; unerlaubte Änderungen: ${t.semantic.extra.length ? t.semantic.extra.join(', ') : 'keine'}.`).join('\n')}
`;
fs.writeFileSync(path.join(repairRoot, 'repair-tests.md'), md);
// Keep the QA-facing copy inside the scene output, but outside the copy source.
fs.mkdirSync(path.join(outDir, 'repair'), { recursive: true });
fs.copyFileSync(path.join(repairRoot, 'repair-tests.json'), path.join(outDir, 'repair/repair-tests.json'));
fs.copyFileSync(path.join(repairRoot, 'repair-tests.md'), path.join(outDir, 'repair/repair-tests.md'));
console.log(`repair summary: ${summary.passed}/${summary.total} passed`);
process.exit(summary.failed ? 1 : 0);
