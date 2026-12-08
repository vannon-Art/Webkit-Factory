import fs from 'node:fs';
import path from 'node:path';
import { loadScene, ROOT } from './validate.mjs';

const contractPath = path.resolve(ROOT, 'chapter01/v2/scene-intro.json');
const outDir = path.resolve(ROOT, 'out/chapter01-v2/intro');
const evidenceDir = path.join(outDir, 'evidence');
fs.mkdirSync(evidenceDir, { recursive: true });

const castFiles = {
  vannon: ['assets/chapter01/v2/vannon-desk-bust.png', 'assets/chapter01/v2/vannon-street-bust.png', 'assets/chapter01/v2/vannon-face-smirk.png', 'assets/chapter01/v2/vannon-face-downcast.png', 'assets/chapter01/v2/vannon-desk-silhouette.png'],
  shinon: ['assets/cutouts-webtoon/shinon.png'],
  lhytaria: ['assets/cutouts-webtoon/lhytaria.png'],
  lillith: ['assets/cutouts-webtoon/lillith.png'],
};
const expected = ['vannon', 'shinon', 'lhytaria', 'lillith'];

function coverage(scene) {
  const present = new Set();
  const panels = {};
  for (const p of scene.panels) {
    for (const layer of p.layers || []) {
      if (!layer.src) continue;
      const cast = Object.entries(castFiles).find(([, files]) => files.includes(layer.src))?.[0];
      if (!cast) continue;
      present.add(cast);
      if (!panels[cast]) panels[cast] = [];
      panels[cast].push(p.id);
    }
  }
  return {
    present: [...present],
    missing: expected.filter((id) => !present.has(id)),
    panels,
  };
}

const scene = loadScene(contractPath);
const base = coverage(scene);
const negative = JSON.parse(JSON.stringify(scene));
for (const p of negative.panels) {
  p.layers = (p.layers || []).filter((l) => l.src !== 'assets/cutouts-webtoon/lillith.png');
  p.assets = { ...(p.assets || {}), characters: (p.assets?.characters || []).filter((f) => f !== 'assets/cutouts-webtoon/lillith.png') };
  if (p.acting) delete p.acting.lillith;
  if (p.dialogue) p.dialogue = p.dialogue.filter((d) => d.speaker !== 'lillith');
}
const removed = coverage(negative);

const tests = [
  {
    name: 'base-has-all-four',
    ok: expected.every((id) => base.present.includes(id)),
    detail: `present=${base.present.join(', ')} missing=${base.missing.join(', ') || 'keine'}`,
  },
  {
    name: 'negative-missing-lillith-fails',
    ok: removed.missing.includes('lillith'),
    detail: `ohne Lillith-Layer: missing=${removed.missing.join(', ')}`,
  },
];
const report = {
  contract: path.relative(ROOT, contractPath),
  base,
  negative: removed,
  tests,
  summary: {
    passed: tests.filter((t) => t.ok).length,
    failed: tests.filter((t) => !t.ok).length,
    total: tests.length,
  },
};
fs.writeFileSync(path.join(evidenceDir, 'cast-coupling-tests.json'), JSON.stringify(report, null, 2));
for (const t of tests) console.log(`${t.ok ? 'PASS' : 'FAIL'} ${t.name}: ${t.detail}`);
console.log(`cast summary: ${report.summary.passed}/${report.summary.total} passed`);
process.exit(report.summary.failed ? 1 : 0);
