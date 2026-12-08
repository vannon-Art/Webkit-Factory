// Build standalone prototype ZIPs from the current tree.
// Files are staged outside the repository, so the only output is Prototypen/*.zip.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'Prototypen');
const STAGING = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-factory-prototypes-'));

const common = ['LICENSE.md', 'package.json', 'package-lock.json'];
const v2Shared = [
  ...common,
  'chapter01/chapter.json',
  'chapter01/build-graph.mjs',
  'chapter01/storyboard.csv',
  'chapter01/graph.json',
  'chapter01/connections.mmd',
  'chapter01/post-production.mjs',
  'chapter01/post-production.test.mjs',
  'chapter01/v2',
  'webtoon/layouts.mjs',
  'webtoon/shuffle.mjs',
  'assets',
  // Keep the V1 master and auditable summaries, but not its 90+ MiB
  // recompose/post trees in every V2 package. Those are V1 evidence,
  // not inputs for the V2 prototype.
  'out/chapter01/agent-factory-kapitel-01.pdf',
  'out/chapter01/contact-sheet.jpg',
  'out/chapter01/coverage.md',
  'out/chapter01/layer-plans',
  'out/chapter01/recompose-report.json',
  'out/chapter01/layer-qa-report.json',
  'out/chapter01/layer-swap-report.json',
  'out/chapter01/asset-hashes-before.json',
  'out/chapter01/asset-hashes-after.json',
  'out/final-proof',
  'out/recompose-all/recompose-all-report.json',
];

const packages = [
  {
    name: 'agent-factory-v2-intro',
    title: 'Agent Factory V2 — Session Zero',
    description: 'V2-Vertikalschnitt mit Intro-Render, Layer-Plänen, Re-Compose, QA, PDF und Post-Finish.',
    include: [...v2Shared, 'out/chapter01-v2/evidence', 'out/chapter01-v2/intro'],
    exclude: [],
  },
  {
    name: 'agent-factory-v2-p05',
    title: 'Agent Factory V2 — P05',
    description: 'V2-Vertikalschnitt P05 mit Render, Layer-Plänen, Re-Compose, QA, PDF und Post-Finish.',
    include: [...v2Shared, 'out/chapter01-v2/evidence', 'out/chapter01-v2/p05'],
    exclude: [],
  },
  {
    name: 'agent-factory-manhwa-kit',
    title: 'Agent Factory — Dossier + Webtoon Kit',
    description: 'Dossiers, Kapitel-00-Webtoon, Contract-Formate und Galerie.',
    include: [
      ...common,
      'index.html',
      'dossier',
      'webtoon',
      'kit',
      'assets/cutouts-webtoon',
      'assets/fonts',
      'assets/portraits',
      'assets/webtoon',
      'out/dossiers',
      'out/webtoon',
    ],
  },
  {
    name: 'gekiga-kit',
    title: 'Gekiga Kit',
    description: 'Sechs Figuren, drei Hintergründe und drei Looks als lokaler Gekiga-Baukasten.',
    include: [
      ...common,
      'index.html',
      'kit',
      'assets/background-crop',
      'assets/backgrounds',
      'assets/cutouts',
      'assets/fonts',
      'assets/masters',
      'assets/sources.json',
      'out/cards',
      'out/pages',
      'out/portraits',
      'out/index.json',
    ],
  },
  {
    name: 'agent-factory-dossier-kit',
    title: 'Agent Factory — Dossier Kit',
    description: 'Gerenderte Agenten-Dossiers, Porträts und der Canvas-Renderer.',
    include: [
      ...common,
      'index.html',
      'dossier',
      'kit/serve.mjs',
      'assets/fonts',
      'assets/portraits',
      'out/dossiers',
    ],
  },
];

function rel(p) {
  return p.split(path.sep).join('/');
}

function isExcluded(relativePath, exclusions) {
  return exclusions.some((entry) => relativePath === entry || relativePath.startsWith(`${entry}/`));
}

function copyEntry(entry, stage, exclusions) {
  const source = path.join(ROOT, entry);
  if (!fs.existsSync(source)) {
    console.warn(`skip missing ${entry}`);
    return;
  }

  const copyFile = (from, to, relativePath) => {
    if (isExcluded(relativePath, exclusions) || path.basename(from) === '.DS_Store') return;
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(from, to);
  };

  const walk = (dir, relativeDir) => {
    for (const dirent of fs.readdirSync(dir, { withFileTypes: true })) {
      const from = path.join(dir, dirent.name);
      const relativePath = rel(path.join(relativeDir, dirent.name));
      if (isExcluded(relativePath, exclusions) || dirent.name === '.DS_Store') continue;
      if (dirent.isDirectory()) {
        walk(from, relativePath);
      } else if (dirent.isFile()) {
        copyFile(from, path.join(stage, relativePath), relativePath);
      }
    }
  };

  if (fs.statSync(source).isDirectory()) {
    walk(source, entry);
  } else {
    copyFile(source, path.join(stage, entry), entry);
  }
}

function packageReadme(pkg, commit) {
  return `# ${pkg.title}

${pkg.description}

Dieses ZIP ist ein eigenständiger Snapshot aus dem Agent-Factory-Repository (Commit \`${commit}\`).
Enthalten sind die Quellen, der gebaute Output und die Belege für dieses Paket; \`node_modules\` ist nicht enthalten.

## Start

\`\`\`bash
npm install
\`\`\`

Die konkreten Render- und Prüfkommandos stehen in \`package.json\` und in den READMEs der enthaltenen Quellordner.

## Ergebnisablage

Die ZIPs werden aus dem Repository nach \`Prototypen/\` geschrieben und bleiben dort unversioniert.
`;
}

function findStrayZips(dir, relative = '') {
  const found = [];
  for (const dirent of fs.readdirSync(dir, { withFileTypes: true })) {
    const relativePath = rel(path.join(relative, dirent.name));
    if (dirent.isDirectory()) {
      if (['.git', 'node_modules', '.venv', '.fontcache', 'Prototypen'].includes(dirent.name)) continue;
      found.push(...findStrayZips(path.join(dir, dirent.name), relativePath));
    } else if (dirent.isFile() && dirent.name.endsWith('.zip')) {
      found.push(relativePath);
    }
  }
  return found;
}

function main() {
  const zipCheck = spawnSync('zip', ['-v'], { encoding: 'utf8' });
  if (zipCheck.error || zipCheck.status !== 0) {
    throw new Error('Das `zip`-Kommando fehlt. Installiere es, bevor du den Export startest.');
  }

  fs.mkdirSync(OUT, { recursive: true });

  for (const stray of findStrayZips(ROOT)) {
    fs.rmSync(path.join(ROOT, stray), { force: true });
    console.log(`removed stray ${stray}`);
  }

  const commit = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim() || 'unknown';

  for (const pkg of packages) {
    const stage = path.join(STAGING, pkg.name);
    const target = path.join(OUT, `${pkg.name}.zip`);
    fs.mkdirSync(stage, { recursive: true });
    for (const entry of pkg.include) copyEntry(entry, stage, pkg.exclude || []);
    fs.writeFileSync(path.join(stage, 'README.md'), packageReadme(pkg, commit));

    fs.rmSync(target, { force: true });
    const zip = spawnSync('zip', ['-r', '-q', '-X', target, '.'], { cwd: stage, stdio: 'inherit' });
    if (zip.status !== 0) throw new Error(`zip failed for ${pkg.name} (status=${zip.status})`);

    const size = fs.statSync(target).size;
    console.log(`built Prototypen/${pkg.name}.zip (${(size / 1024 / 1024).toFixed(2)} MiB)`);
  }
}

try {
  main();
} finally {
  fs.rmSync(STAGING, { recursive: true, force: true });
}
