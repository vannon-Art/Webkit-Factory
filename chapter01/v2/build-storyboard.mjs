import fs from 'node:fs';
import path from 'node:path';
import { loadScene, validateScene, ROOT } from './validate.mjs';
import { compilePanelLayers } from './composer.mjs';

const args = process.argv.slice(2);
const argValue = (name, fallback) => {
  const direct = args.indexOf(`--${name}`);
  if (direct >= 0 && args[direct + 1] && !args[direct + 1].startsWith('--')) return args[direct + 1];
  const inline = args.find((a) => a.startsWith(`--${name}=`));
  return inline ? inline.slice(name.length + 3) : fallback;
};
const contractPath = path.resolve(ROOT, argValue('contract', 'chapter01/v2/scene-p05.json'));
const outDir = path.resolve(ROOT, argValue('out', 'chapter01/v2'));
fs.mkdirSync(outDir, { recursive: true });
const scene = loadScene(contractPath);
const validation = validateScene(scene);
if (!validation.ok) {
  console.error(validation.errors.join('\n'));
  process.exit(1);
}

const q = (v) => `"${String(v ?? '').replaceAll('"', '""').replaceAll(/\r?\n/g, ' ')}"`;
const panelById = new Map(scene.panels.map((p) => [p.id, p]));
const castFiles = {
  vannon: ['assets/chapter01/v2/vannon-desk-bust.png', 'assets/chapter01/v2/vannon-street-bust.png', 'assets/chapter01/v2/vannon-face-smirk.png', 'assets/chapter01/v2/vannon-face-downcast.png', 'assets/chapter01/v2/vannon-desk-silhouette.png'],
  shinon: ['assets/cutouts-webtoon/shinon.png'],
  lhytaria: ['assets/cutouts-webtoon/lhytaria.png'],
  lillith: ['assets/cutouts-webtoon/lillith.png'],
};
const castOf = (p) => {
  const ids = new Set();
  for (const file of p.assets?.characters || []) {
    const hit = Object.entries(castFiles).find(([, files]) => files.includes(file));
    if (hit) ids.add(hit[0]);
  }
  return [...ids];
};
const voicesOf = (p) => [...new Set((p.dialogue || []).map((d) => d.speaker).filter(Boolean))];
const columns = [
  'panel', 'height', 'cast', 'voices', 'rhythm', 'purpose', 'emotion_from', 'emotion_to', 'intensity',
  'pose', 'gesture', 'gaze', 'action', 'camera_distance', 'camera_angle', 'lens',
  'perspective', 'focus', 'composition_anchor', 'negative_space', 'eyeline',
  'continuity_time', 'continuity_location', 'continuity_props', 'layers', 'assets',
  'dialogue', 'caption', 'transition_to', 'transition_change', 'not_needed',
];
const compiledLayers = new Map(scene.panels.map((p) => [p.id, compilePanelLayers(p)]));
const rows = scene.panels.map((p) => [
  p.id, p.height, castOf(p).join('; '), voicesOf(p).join('; '), p.rhythm, p.purpose, p.emotion?.from, p.emotion?.to, p.emotion?.intensity,
  p.acting?.vannon?.pose, p.acting?.vannon?.gesture, p.acting?.vannon?.gaze, p.acting?.vannon?.movement,
  p.camera?.distance, p.camera?.angle, p.camera?.lens, p.camera?.perspective, p.camera?.focus,
  p.composition?.anchor, p.composition?.negativeSpace, p.composition?.eyeline,
  p.continuity?.time, p.continuity?.location, (p.continuity?.props || []).join('; '),
  compiledLayers.get(p.id).map((l) => `${l.id}:${l.type}`).join('; '),
  (p.assets?.characters || []).concat(p.assets?.background || []).join('; '),
  (p.dialogue || []).map((d) => `${d.speaker}: ${d.text}`).join(' | '),
  p.caption || '', p.transition?.to || '', p.transition?.change || '',
  JSON.stringify(p.not_needed || {}),
]);
fs.writeFileSync(path.join(outDir, 'storyboard.csv'), [columns, ...rows].map((r) => r.map(q).join(',')).join('\n') + '\n');

const mermaidId = (id) => id.replaceAll('-', '_');
const mermaid = [];
mermaid.push('flowchart TD');
mermaid.push('  classDef establish fill:#10243a,stroke:#38bdf8,color:#eaf6ff');
mermaid.push('  classDef reaction fill:#2a1620,stroke:#ff9d2e,color:#fff3e6');
mermaid.push('  classDef peak fill:#3a1020,stroke:#ff3d5a,color:#ffe8ed');
mermaid.push('  classDef rest fill:#17201b,stroke:#7bd88f,color:#effff3');
mermaid.push('  classDef action fill:#16222f,stroke:#8b5cf6,color:#f4efff');
for (const p of scene.panels) {
  const label = `${p.id}<br/>${p.rhythm} · ${p.emotion?.from} → ${p.emotion?.to}<br/>${p.camera?.distance} · ${p.camera?.angle}`;
  mermaid.push(`  ${mermaidId(p.id)}["${label}"]`);
  const cls = p.rhythm === 'establishing' ? 'establish' : p.rhythm === 'reaction' ? 'reaction' : p.rhythm === 'peak' ? 'peak' : p.rhythm === 'rest' ? 'rest' : p.rhythm === 'action' ? 'action' : '';
  if (cls) mermaid.push(`  class ${mermaidId(p.id)} ${cls}`);
}
for (const p of scene.panels) {
  const to = p.transition?.to;
  if (to && panelById.has(to)) {
    const label = `${p.transition.change || 'Übergang'}`.replaceAll('"', "'");
    mermaid.push(`  ${mermaidId(p.id)} -->|"${label}"| ${mermaidId(to)}`);
  } else if (to) {
    mermaid.push(`  ${mermaidId(p.id)} -.->|"${p.transition.change || 'Übergang'} → ${to}"| END["${to}"]`);
  }
}
fs.writeFileSync(path.join(outDir, 'connections.mmd'), mermaid.join('\n') + '\n');

const graph = {
  version: 2,
  scene: scene.id,
  title: scene.title,
  time: scene.time,
  location: scene.location,
  coverage: validation.coverage,
  metrics: validation.metrics,
  warnings: validation.warnings,
  nodes: scene.panels.map((p, i) => ({
    id: p.id,
    index: i + 1,
    kind: 'panel',
    purpose: p.purpose,
    rhythm: p.rhythm,
    emotion: p.emotion,
    camera: p.camera,
    composition: p.composition,
    acting: p.acting,
    cast: castOf(p),
    voices: voicesOf(p),
    continuity: p.continuity,
    layers: compiledLayers.get(p.id).map((l) => ({ id: l.id, type: l.type, subtype: l.subtype || null, intent: l.intent })),
    dialogue: (p.dialogue || []).map((d) => ({ speaker: d.speaker, text: d.text })),
    caption: p.caption || null,
    transition: p.transition,
  })),
  edges: scene.panels.map((p) => ({
    id: `${p.id}->${p.transition?.to || 'END'}`,
    from: p.id,
    to: p.transition?.to || 'END',
    kind: 'transition',
    label: p.transition?.change || '',
    cause: p.purpose,
  })),
};
fs.writeFileSync(path.join(outDir, 'graph.json'), JSON.stringify(graph, null, 2));

const checkRows = Object.entries(validation.coverage).map(([k, v]) => `| ${k} | ${v ? 'ja' : 'nein'} |`);
const md = `# V2-Regieabdeckung: ${scene.title}

Szene: ${scene.id} · ${scene.time} · ${scene.location} · ${scene.panels.length} Panels

| Kriterium | Erfüllt |
| --- | --- |
${checkRows.join('\n')}

## Rhythmus

| Rhythmus | Panels |
| --- | --- |
${Object.entries(validation.metrics.rhythm).map(([k, v]) => `| ${k} | ${v} |`).join('\n')}

## Layer

- Gesamt: ${[...compiledLayers.values()].reduce((n, l) => n + l.length, 0)} Layer
- Text-Layer: ${[...compiledLayers.values()].flat().filter((l) => l.type === 'text').length}
- Panels mit Text-Layern: ${scene.panels.filter((p) => compiledLayers.get(p.id).some((l) => l.type === 'text')).length}/${scene.panels.length}
- Panel-Sonderlogik im Composer: keine (Layer-Compiler + generischer Dispatch)

## Kamera

- Distanzen: ${validation.metrics.distances.join(', ')}
- Winkel: ${validation.metrics.angles.join(', ')}
- Kompositionsvarianten: ${validation.metrics.compositionVariants}/10

## Cast

${(scene.castOrder || []).map((id) => `- \`${id}\`: ${scene.referenceLock?.[id]?.mode || scene.referenceLock?.[id]?.jacket || 'Figur'}`).join('\n')}

## Hintergründe

${Object.entries(validation.metrics.backgrounds).map(([k, v]) => `- \`${k}\`: ${v}x`).join('\n')}

## Warnungen

${validation.warnings.length ? validation.warnings.map((w) => `- ${w}`).join('\n') : '- keine'}
`;
fs.writeFileSync(path.join(outDir, 'coverage.md'), md);
console.log(`storyboard: ${path.relative(ROOT, path.join(outDir, 'storyboard.csv'))}`);
console.log(`mermaid: ${path.relative(ROOT, path.join(outDir, 'connections.mmd'))}`);
console.log(`graph: ${path.relative(ROOT, path.join(outDir, 'graph.json'))}`);
console.log(`coverage: ${path.relative(ROOT, path.join(outDir, 'coverage.md'))}`);
console.log(`panels=${scene.panels.length} variants=${validation.metrics.compositionVariants} warnings=${validation.warnings.length}`);
