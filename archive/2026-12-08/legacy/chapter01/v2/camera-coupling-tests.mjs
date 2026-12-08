import fs from 'node:fs';
import path from 'node:path';
import { loadScene, ROOT } from './validate.mjs';
import { cameraCoupling, missingCameraLayers } from './camera.mjs';

const base = loadScene();
const baseCoupling = cameraCoupling(base);
const baseMissing = missingCameraLayers(baseCoupling);
const removeP06 = structuredClone(base);
const p06 = removeP06.panels.find((p) => p.id === 'P05-06');
p06.layers = p06.layers.filter((l) => l.id !== 'camera-angle');
const removedMissing = missingCameraLayers(cameraCoupling(removeP06));
const wrongAngle = structuredClone(base);
const wrongP06 = wrongAngle.panels.find((p) => p.id === 'P05-06');
wrongP06.layers.find((l) => l.id === 'camera-angle').angle = 'frontal';
const wrongMissing = missingCameraLayers(cameraCoupling(wrongAngle));

const tests = [
  { name: 'base-has-five-coupled-angles', pass: baseCoupling.length === 5 && baseMissing.length === 0, detail: `${baseCoupling.length} nicht-neutrale Winkel, ${baseMissing.length} fehlend` },
  { name: 'negative-missing-p05-06-fails', pass: removedMissing.some((x) => x.panel === 'P05-06'), detail: removedMissing.map((x) => `${x.panel}:${x.contractAngle}`).join(', ') || 'kein Fehler erkannt' },
  { name: 'negative-wrong-angle-fails', pass: wrongMissing.some((x) => x.panel === 'P05-06'), detail: wrongMissing.map((x) => `${x.panel}:${x.contractAngle}`).join(', ') || 'kein Fehler erkannt' },
];
const result = {
  generatedAt: new Date().toISOString(),
  baseCoupling,
  tests,
  summary: { passed: tests.filter((t) => t.pass).length, failed: tests.filter((t) => !t.pass).length, total: tests.length },
};
const outDir = path.join(ROOT, 'out/chapter01-v2/p05/evidence');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'camera-coupling-tests.json'), JSON.stringify(result, null, 2));
for (const test of tests) console.log(`${test.pass ? 'PASS' : 'FAIL'} ${test.name}: ${test.detail}`);
process.exit(result.summary.failed ? 1 : 0);
